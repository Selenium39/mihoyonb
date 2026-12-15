/**
 * 画面引擎：把「背景版式 → 倾斜/虚化 → 锚点 → 颗粒」串成一帧。
 *
 * 锚点锁中心的实现（核心卖点）：
 * 1. 每一帧用当帧真实字体 measureText 量出锚点的墨迹范围（actualBoundingBox*）；
 * 2. computeAnchorBox 反推文字原点与基线，让墨迹框中心 = 画面中心（浮点，不取整）；
 * 3. 倾斜围绕画面中心旋转、背景放大也围绕画面中心，中心是不动点；
 * 4. 锚点只跟随旋转、不跟随背景放大，所以字号与锁定结果不被倾斜影响。
 *
 * 引擎层留了可测接口：
 * - renderCut 返回锚点框与画面中心，偏差可直接断言；
 * - probeAnchorPixels 在干净画布上只画锚点，再扫描像素求真实墨迹包围盒中心，
 *   用来验证 measureText 与实际栅格化是否一致（验收脚本抽帧用）。
 */

import {
  anchorTextOf,
  clampAnchorRange,
  computeAnchorBox,
  coverScale,
  fitAnchorFontSize,
  inkRectOf,
} from './anchor'
import { CORPORA } from './corpus'
import { hashSeed, mulberry32, pick, randRange, type Rng } from './rng'
import { resolveFillerLang, resolveThemeForCut } from './params'
import { setTextLang, THEMES, type ThemeDefinition } from './themes'
import type { AnchorBox, AnchorInk, FillerLang, MatchCutParams, ThemeId } from './types'

export type CanvasFactory = (width: number, height: number) => HTMLCanvasElement

/** 复用的离屏画布，避免每帧重新分配 */
export interface Scratch {
  factory: CanvasFactory
  background: HTMLCanvasElement | null
  small: HTMLCanvasElement | null
  noise: HTMLCanvasElement | null
}

const NOISE_SIZE = 192

function defaultFactory(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas
}

export function createScratch(factory: CanvasFactory = defaultFactory): Scratch {
  return { factory, background: null, small: null, noise: null }
}

function ensureCanvas(
  scratch: Scratch,
  slot: 'background' | 'small',
  width: number,
  height: number,
): HTMLCanvasElement {
  const current = scratch[slot]
  if (current && current.width === width && current.height === height) return current
  const canvas = scratch.factory(width, height)
  scratch[slot] = canvas
  return canvas
}

/** 颗粒噪声贴图：固定种子，跨会话一致 */
function ensureNoise(scratch: Scratch): HTMLCanvasElement {
  if (scratch.noise) return scratch.noise
  const canvas = scratch.factory(NOISE_SIZE, NOISE_SIZE)
  const ctx = canvas.getContext('2d')
  if (ctx && typeof ctx.createImageData === 'function') {
    const image = ctx.createImageData(NOISE_SIZE, NOISE_SIZE)
    const data = image.data
    const rng = mulberry32(0x9e3779b9)
    for (let i = 0; i < data.length; i += 4) {
      const value = rng()
      const dark = value < 0.5
      const alpha = Math.round(Math.abs(value - 0.5) * 2 * 255)
      data[i] = dark ? 0 : 255
      data[i + 1] = dark ? 0 : 255
      data[i + 2] = dark ? 0 : 255
      data[i + 3] = alpha
    }
    ctx.putImageData(image, 0, 0)
  }
  scratch.noise = canvas
  return canvas
}

function supportsFilter(ctx: CanvasRenderingContext2D): boolean {
  return typeof ctx.filter === 'string'
}

/** 背景虚化半径：0–100 映射到 0–16px（@1080p） */
export function blurRadius(blur: number, u: number): number {
  if (!Number.isFinite(blur) || blur <= 0) return 0
  return (Math.min(100, blur) / 100) * 16 * u
}

function drawPaperTexture(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  vignette: string,
): void {
  const cx = width / 2
  const cy = height / 2
  const gradient = ctx.createRadialGradient(
    cx,
    cy,
    Math.min(width, height) * 0.3,
    cx,
    cy,
    Math.max(width, height) * 0.78,
  )
  gradient.addColorStop(0, 'rgba(0,0,0,0)')
  gradient.addColorStop(1, vignette)
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, width, height)
}

function drawBackground(
  ctx: CanvasRenderingContext2D,
  scratch: Scratch,
  background: HTMLCanvasElement,
  width: number,
  height: number,
  blurPx: number,
): void {
  if (blurPx <= 0.5) {
    ctx.drawImage(background, 0, 0)
    return
  }
  if (supportsFilter(ctx)) {
    ctx.filter = `blur(${blurPx.toFixed(2)}px)`
    ctx.drawImage(background, 0, 0)
    ctx.filter = 'none'
    return
  }
  // ctx.filter 不可用（如旧版 Safari）：缩小再放大近似虚化
  const factor = Math.max(2, Math.min(16, Math.round(blurPx * 1.5)))
  const smallW = Math.max(2, Math.round(width / factor))
  const smallH = Math.max(2, Math.round(height / factor))
  const small = ensureCanvas(scratch, 'small', smallW, smallH)
  const sctx = small.getContext('2d')
  if (!sctx) {
    ctx.drawImage(background, 0, 0)
    return
  }
  sctx.setTransform(1, 0, 0, 1, 0, 0)
  sctx.clearRect(0, 0, smallW, smallH)
  sctx.drawImage(background, 0, 0, smallW, smallH)
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(small, 0, 0, width, height)
}

function pickTiltAngle(rng: Rng): number {
  const magnitude = randRange(rng, 2.2, 5.2) * (Math.PI / 180)
  return rng() < 0.5 ? -magnitude : magnitude
}

function readInk(metrics: TextMetrics, size: number): AnchorInk {
  const advance = metrics.width
  const left = metrics.actualBoundingBoxLeft
  const right = metrics.actualBoundingBoxRight
  const ascent = metrics.actualBoundingBoxAscent
  const descent = metrics.actualBoundingBoxDescent
  const usable =
    typeof left === 'number' &&
    typeof right === 'number' &&
    typeof ascent === 'number' &&
    typeof descent === 'number' &&
    Number.isFinite(left) &&
    Number.isFinite(right) &&
    Number.isFinite(ascent) &&
    Number.isFinite(descent) &&
    right - left !== 0 &&
    ascent + descent > 0
  if (usable) {
    return { inkLeft: left, inkRight: right, inkAscent: ascent, inkDescent: descent, advance }
  }
  // 极老浏览器没有 actualBoundingBox：退回到前进宽度 + 字号近似
  return {
    inkLeft: 0,
    inkRight: advance,
    inkAscent: size * 0.72,
    inkDescent: size * 0.22,
    advance,
  }
}

interface AnchorLayout {
  size: number
  ink: AnchorInk
  box: AnchorBox
  padX: number
  padY: number
}

interface AnchorGeometry {
  theme: ThemeDefinition
  anchorText: string
  width: number
  height: number
  u: number
  lang: FillerLang
}

/** 量出当帧锚点的字号与锁定框（不绘制） */
function layoutAnchor(
  ctx: CanvasRenderingContext2D,
  geometry: AnchorGeometry,
): AnchorLayout | null {
  const { theme, anchorText, width, height, u } = geometry
  if (!anchorText) return null
  const baseSize = theme.anchorSize * u
  const minSize = 24 * u
  const maxWidth = width * theme.anchorMaxWidth
  const makeFont = (size: number) =>
    `${theme.anchorItalic ? 'italic ' : ''}${theme.anchorWeight} ${size.toFixed(2)}px ${theme.anchorFamily}`

  ctx.save()
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  // 每帧用当帧真实字体量宽，超宽就等比缩小
  const size = fitAnchorFontSize(
    (candidate) => {
      ctx.font = makeFont(candidate)
      return ctx.measureText(anchorText).width
    },
    baseSize,
    maxWidth,
    minSize,
  )
  ctx.font = makeFont(size)
  const metrics = ctx.measureText(anchorText)
  ctx.restore()

  const ink = readInk(metrics, size)
  const padX = size * 0.16
  const padY = size * 0.12
  const box = computeAnchorBox({ frameWidth: width, frameHeight: height, ink, padX, padY })
  return { size, ink, box, padX, padY }
}

function drawHighlighter(
  ctx: CanvasRenderingContext2D,
  rect: { left: number; top: number; width: number; height: number },
  padX: number,
  padY: number,
  theme: ThemeDefinition,
  rng: Rng,
  u: number,
): void {
  const x0 = rect.left - padX
  const x1 = rect.left + rect.width + padX
  const y0 = rect.top - padY
  const y1 = rect.top + rect.height + padY
  const jitter = (amount: number) => randRange(rng, -amount, amount) * u

  ctx.save()
  ctx.globalCompositeOperation = theme.highlightBlend
  ctx.fillStyle = theme.highlightColor
  ctx.globalAlpha = theme.highlightAlpha
  ctx.beginPath()
  ctx.moveTo(x0 + jitter(5), y0 + jitter(3))
  ctx.lineTo(x1 + jitter(6), y0 + jitter(4))
  ctx.lineTo(x1 + jitter(6), y1 + jitter(4))
  ctx.lineTo(x0 + jitter(5), y1 + jitter(3))
  ctx.closePath()
  ctx.fill()

  // 第二笔：马克笔来回的叠色
  ctx.globalAlpha = theme.highlightAlpha * 0.5
  const midY = y0 + (y1 - y0) * 0.5
  ctx.beginPath()
  ctx.moveTo(x0 + jitter(8), midY + jitter(3))
  ctx.lineTo(x1 + jitter(8), midY + jitter(3))
  ctx.lineTo(x1 + jitter(8), y1 + jitter(3))
  ctx.lineTo(x0 + jitter(8), y1 + jitter(3))
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

interface AnchorPaint extends AnchorGeometry {
  angle: number
  rng: Rng
  highlight: boolean
  /** 探针用：强制颜色 / 关闭光晕 */
  color?: string
  halo?: boolean
}

/** 按锁定结果绘制锚点（高亮 → 光晕描边 → 文字） */
function paintAnchor(
  ctx: CanvasRenderingContext2D,
  options: AnchorPaint,
  layout: AnchorLayout,
): void {
  const { theme, anchorText, width, height, angle, rng, highlight } = options
  const { box, ink, size, padX, padY } = layout
  const centerX = width / 2
  const centerY = height / 2

  ctx.save()
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  // 只跟随旋转，不跟随背景放大：中心是不动点，锁定不受倾斜影响
  ctx.translate(centerX, centerY)
  ctx.rotate(angle)
  ctx.translate(-centerX, -centerY)
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  ctx.font = `${theme.anchorItalic ? 'italic ' : ''}${theme.anchorWeight} ${size.toFixed(2)}px ${theme.anchorFamily}`
  setTextLang(ctx, options.lang)

  if (highlight) {
    drawHighlighter(ctx, inkRectOf(box, ink), padX, padY, theme, rng, options.u)
  }

  const halo = options.halo ?? true
  if (halo) {
    ctx.lineJoin = 'round'
    ctx.lineWidth = highlight ? size * 0.05 : size * 0.09
    ctx.strokeStyle = theme.paper
    ctx.globalAlpha = highlight ? 0.55 : 0.9
    ctx.strokeText(anchorText, box.textX, box.baselineY)
    ctx.globalAlpha = 1
  }

  ctx.fillStyle = options.color ?? pick(rng, theme.anchorColors)
  ctx.fillText(anchorText, box.textX, box.baselineY)
  ctx.restore()
}

function drawGrain(
  ctx: CanvasRenderingContext2D,
  scratch: Scratch,
  width: number,
  height: number,
  rng: Rng,
  alpha: number,
): void {
  const tile = ensureNoise(scratch)
  ctx.save()
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.globalAlpha = alpha
  ctx.globalCompositeOperation = 'source-over'
  const offsetX = -Math.floor(rng() * tile.width)
  const offsetY = -Math.floor(rng() * tile.height)
  for (let y = offsetY; y < height; y += tile.height) {
    for (let x = offsetX; x < width; x += tile.width) {
      ctx.drawImage(tile, x, y)
    }
  }
  ctx.restore()
}

export interface RenderEnv {
  params: MatchCutParams
  cutIndex: number
  width: number
  height: number
  date: Date
}

export interface RenderResult {
  cutIndex: number
  themeId: ThemeId
  lang: FillerLang
  anchorText: string
  fontSize: number
  ink: AnchorInk | null
  box: AnchorBox | null
  /** 画面中心（px）：与 box.centerX/centerY 对照即为锁定偏差 */
  frameCenterX: number
  frameCenterY: number
  angle: number
  scale: number
}

/**
 * 画出一整切。
 * 同一个 params + cutIndex + 尺寸 + 日期 → 同一帧，预览与导出逐帧一致。
 */
export function renderCut(
  ctx: CanvasRenderingContext2D,
  env: RenderEnv,
  scratch: Scratch,
): RenderResult {
  const { params, cutIndex, width, height } = env
  const themeId = resolveThemeForCut(params.theme, cutIndex, params.seed)
  const theme = THEMES[themeId]
  const range = clampAnchorRange(params.sentence, params.anchorStart, params.anchorEnd)
  const anchorText = anchorTextOf(params.sentence, range)
  const lang = resolveFillerLang(params.fillerLang, anchorText, params.sentence)
  const corpus = CORPORA[lang]
  const rng = mulberry32(hashSeed(params.seed, cutIndex * 7919 + 17))
  const u = Math.min(width, height) / 1080
  const portrait = height > width
  const centerX = width / 2
  const centerY = height / 2

  // 1) 背景层：纸张 + 版式 + 暗角
  const background = ensureCanvas(scratch, 'background', width, height)
  const bctx = background.getContext('2d')
  if (!bctx) throw new Error('无法创建背景画布')
  bctx.setTransform(1, 0, 0, 1, 0, 0)
  bctx.globalAlpha = 1
  bctx.globalCompositeOperation = 'source-over'
  if (supportsFilter(bctx)) bctx.filter = 'none'
  bctx.fillStyle = theme.paper
  bctx.fillRect(0, 0, width, height)
  theme.draw({ ctx: bctx, width, height, u, rng, corpus, lang, date: env.date, portrait })
  drawPaperTexture(bctx, width, height, theme.vignette)

  // 2) 合成到目标画布：倾斜（围绕中心）+ 背景虚化
  const angle = params.tilt ? pickTiltAngle(rng) : 0
  const scale = angle === 0 ? 1 : coverScale(width, height, angle)
  ctx.save()
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.globalAlpha = 1
  ctx.globalCompositeOperation = 'source-over'
  ctx.fillStyle = theme.paper
  ctx.fillRect(0, 0, width, height)
  ctx.translate(centerX, centerY)
  ctx.rotate(angle)
  ctx.scale(scale, scale)
  ctx.translate(-centerX, -centerY)
  drawBackground(ctx, scratch, background, width, height, blurRadius(params.blur, u))
  ctx.restore()

  // 3) 锚点：量宽 → 锁中心 → 绘制
  const geometry: AnchorGeometry = { theme, anchorText, width, height, u, lang }
  const layout = layoutAnchor(ctx, geometry)
  if (layout) {
    paintAnchor(ctx, { ...geometry, angle, rng, highlight: params.highlight }, layout)
  }

  // 4) 颗粒
  if (params.grain) drawGrain(ctx, scratch, width, height, rng, 0.1)

  return {
    cutIndex,
    themeId,
    lang,
    anchorText,
    fontSize: layout ? layout.size : 0,
    ink: layout ? layout.ink : null,
    box: layout ? layout.box : null,
    frameCenterX: centerX,
    frameCenterY: centerY,
    angle,
    scale,
  }
}

export interface ProbeOptions {
  cutIndices: readonly number[]
  width: number
  height: number
  date?: Date
  /** 探针用的倾斜角（弧度），默认 0 */
  angle?: number
  factory?: CanvasFactory
}

export interface ProbeEntry {
  cutIndex: number
  themeId: ThemeId
  lang: FillerLang
  anchorText: string
  fontSize: number
  frameCenterX: number
  frameCenterY: number
  /** 引擎计算出的锚点墨迹框中心 */
  centerX: number
  centerY: number
  /** 像素扫描得到的真实墨迹包围盒中心 */
  pixelCenterX: number
  pixelCenterY: number
  pixelWidth: number
  pixelHeight: number
  /** 像素中心与画面中心的偏差（px） */
  deviationX: number
  deviationY: number
  deviation: number
}

/**
 * 像素级锚点锁定探针：在干净画布上只画锚点，扫描像素求真实墨迹包围盒中心，
 * 与画面中心比较。用于验收「逐帧中心偏差 ≤1px」。
 */
export function probeAnchorPixels(
  params: MatchCutParams,
  options: ProbeOptions,
): ProbeEntry[] {
  const factory = options.factory ?? defaultFactory
  const { width, height } = options
  const canvas = factory(width, height)
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('无法创建 2D 画布')
  const u = Math.min(width, height) / 1080
  const angle = options.angle ?? 0
  const frameCenterX = width / 2
  const frameCenterY = height / 2

  return options.cutIndices.map((cutIndex) => {
    const themeId = resolveThemeForCut(params.theme, cutIndex, params.seed)
    const theme = THEMES[themeId]
    const range = clampAnchorRange(params.sentence, params.anchorStart, params.anchorEnd)
    const anchorText = anchorTextOf(params.sentence, range)
    const lang = resolveFillerLang(params.fillerLang, anchorText, params.sentence)
    const geometry: AnchorGeometry = { theme, anchorText, width, height, u, lang }
    const layout = layoutAnchor(ctx, geometry)
    if (!layout) {
      return {
        cutIndex,
        themeId,
        lang,
        anchorText,
        fontSize: 0,
        frameCenterX,
        frameCenterY,
        centerX: frameCenterX,
        centerY: frameCenterY,
        pixelCenterX: frameCenterX,
        pixelCenterY: frameCenterY,
        pixelWidth: 0,
        pixelHeight: 0,
        deviationX: 0,
        deviationY: 0,
        deviation: 0,
      }
    }

    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.globalAlpha = 1
    ctx.globalCompositeOperation = 'source-over'
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, width, height)
    paintAnchor(
      ctx,
      {
        ...geometry,
        angle,
        rng: mulberry32(hashSeed(params.seed, cutIndex)),
        highlight: false,
        halo: false,
        color: '#000000',
      },
      layout,
    )

    const image = ctx.getImageData(0, 0, width, height)
    const data = image.data
    let minX = width
    let maxX = -1
    let minY = height
    let maxY = -1
    for (let y = 0; y < height; y++) {
      const rowOffset = y * width * 4
      for (let x = 0; x < width; x++) {
        // 亮度低于 50% 视为墨迹
        if (data[rowOffset + x * 4] < 128) {
          if (x < minX) minX = x
          if (x > maxX) maxX = x
          if (y < minY) minY = y
          if (y > maxY) maxY = y
        }
      }
    }
    const hasInk = maxX >= minX && maxY >= minY
    const pixelCenterX = hasInk ? (minX + maxX + 1) / 2 : frameCenterX
    const pixelCenterY = hasInk ? (minY + maxY + 1) / 2 : frameCenterY
    const deviationX = Math.abs(pixelCenterX - frameCenterX)
    const deviationY = Math.abs(pixelCenterY - frameCenterY)

    return {
      cutIndex,
      themeId,
      lang,
      anchorText,
      fontSize: layout.size,
      frameCenterX,
      frameCenterY,
      centerX: layout.box.centerX,
      centerY: layout.box.centerY,
      pixelCenterX,
      pixelCenterY,
      pixelWidth: hasInk ? maxX - minX + 1 : 0,
      pixelHeight: hasInk ? maxY - minY + 1 : 0,
      deviationX,
      deviationY,
      deviation: Math.max(deviationX, deviationY),
    }
  })
}
