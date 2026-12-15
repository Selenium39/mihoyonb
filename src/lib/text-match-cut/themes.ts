/**
 * 版式主题：Canvas 2D 程序化绘制。
 *
 * 7 套主题（全部免费开放）：
 * - newspaper-en 英文报纸 / magazine 杂志跨页 / book 书籍页 / terminal 终端·打字机
 * - newspaper-zh 中文报纸（横排正文 + 竖排大标题）
 * - newspaper-ja 日文报纸（竖排正文，列从右往左）
 * - newspaper-ko 韩文报纸（粗黑报头 + 带框副标题）
 *
 * 约定：
 * - 所有尺寸以 1080p 为基准写死，再乘 u（= min(宽, 高) / 1080），预览与导出共用同一套版式；
 * - 假文语言跟随锚点词语言（env.lang），主题只负责版式；
 * - 刊名、标题、正文全部来自 corpus.ts 的虚构语料，版面底部有「虚构示例」声明；
 * - 锚点词不在这里画：引擎在所有版面之上单独绘制并锁中心。
 */

import { buildParagraphs, type LangCorpus } from './corpus'
import { pick, randInt, randRange, type Rng } from './rng'
import type { FillerLang, ThemeId } from './types'

export interface ThemeEnv {
  ctx: CanvasRenderingContext2D
  width: number
  height: number
  /** 版面单位：1080p 下 u = 1 */
  u: number
  rng: Rng
  corpus: LangCorpus
  lang: FillerLang
  date: Date
  portrait: boolean
}

export interface ThemeDefinition {
  id: ThemeId
  /** 纸张底色（同时用作锚点描边光晕） */
  paper: string
  ink: string
  accent: string
  anchorFamily: string
  anchorWeight: number
  anchorItalic: boolean
  /** 锚点基准字号（px @1080p，实际乘 u） */
  anchorSize: number
  /** 锚点最大宽度 / 画面宽度 */
  anchorMaxWidth: number
  anchorColors: readonly string[]
  highlightColor: string
  highlightBlend: GlobalCompositeOperation
  highlightAlpha: number
  vignette: string
  draw: (env: ThemeEnv) => void
}

/* ------------------------------------------------------------------ 字体栈 */

export type FontRole = 'serif' | 'sans' | 'mono'

/** 系统字体栈，不引入 webfont；CJK 走 PingFang / 微软雅黑 / Noto CJK 系列 */
export const SERIF_EN =
  'Georgia, "Iowan Old Style", "Palatino Linotype", Palatino, "Book Antiqua", "Times New Roman", serif'
export const SANS_EN =
  '"Helvetica Neue", Helvetica, Arial, "Segoe UI", Roboto, "Noto Sans", sans-serif'
export const MONO =
  'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", "DejaVu Sans Mono", monospace'
export const SERIF_ZH =
  '"Songti SC", STSong, SimSun, "Noto Serif CJK SC", "Source Han Serif SC", "PingFang SC", "Microsoft YaHei", serif'
export const SANS_ZH =
  '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", "Source Han Sans SC", sans-serif'
export const SERIF_JA =
  '"Hiragino Mincho ProN", "Yu Mincho", YuMincho, "Noto Serif CJK JP", "Source Han Serif JP", "Noto Serif JP", serif'
export const SANS_JA =
  '"Hiragino Kaku Gothic ProN", "Yu Gothic", YuGothic, "Noto Sans CJK JP", "Source Han Sans JP", "Noto Sans JP", sans-serif'
export const SERIF_KO =
  'Batang, "AppleMyungjo", "Noto Serif KR", "Source Han Serif KR", "Noto Serif CJK KR", serif'
export const SANS_KO =
  '"Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", "Source Han Sans KR", "Noto Sans CJK KR", sans-serif'

export function familyFor(lang: FillerLang, role: FontRole): string {
  if (role === 'mono') return MONO
  if (lang === 'zh') return role === 'serif' ? SERIF_ZH : SANS_ZH
  if (lang === 'ja') return role === 'serif' ? SERIF_JA : SANS_JA
  if (lang === 'ko') return role === 'serif' ? SERIF_KO : SANS_KO
  return role === 'serif' ? SERIF_EN : SANS_EN
}

export function fontOf(
  lang: FillerLang,
  role: FontRole,
  size: number,
  weight = 400,
  italic = false,
): string {
  const px = Math.max(1, size).toFixed(2)
  return `${italic ? 'italic ' : ''}${weight} ${px}px ${familyFor(lang, role)}`
}

/* ------------------------------------------------------------------ 文字工具 */

type LangCapableContext = CanvasRenderingContext2D & { lang?: string }

/** 告诉浏览器这段文字的语言，影响 CJK 汉字的字形选择（ctx.lang，非标准但 Chrome/Safari 支持） */
export function setTextLang(ctx: CanvasRenderingContext2D, lang: FillerLang): void {
  const target = ctx as LangCapableContext
  if ('lang' in target) target.lang = lang
}

/** 字间距文本：逐字绘制，兼容不支持 ctx.letterSpacing 的浏览器 */
export function spacedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  spacing: number,
  align: 'left' | 'center' | 'right' = 'left',
): void {
  const chars = Array.from(text)
  const widths = chars.map((ch) => ctx.measureText(ch).width)
  let total = 0
  for (const width of widths) total += width
  total += spacing * Math.max(0, chars.length - 1)
  let cursor = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x
  const previous = ctx.textAlign
  ctx.textAlign = 'left'
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], cursor, y)
    cursor += widths[i] + spacing
  }
  ctx.textAlign = previous
}

/** 单行自适应字号：超出 maxWidth 就等比缩小 */
export function fitFontSize(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  baseSize: number,
  minSize: number,
  makeFont: (size: number) => string,
): number {
  ctx.font = makeFont(baseSize)
  const width = ctx.measureText(text).width
  if (width > maxWidth && width > 0) {
    const size = Math.max(minSize, Math.floor((baseSize * maxWidth) / width))
    ctx.font = makeFont(size)
    return size
  }
  return baseSize
}

/** 行首禁则：这些字符不能出现在行首 */
const NO_LINE_START = '、。，．！？；：）」』】》〉”’ー〜%'
/** 行尾禁则：这些字符不能出现在行尾 */
const NO_LINE_END = '（「『【《〈“‘'
/** 竖排时需要旋转 90° 的字符 */
const VERTICAL_ROTATE = '「」『』（）【】《》〈〉—…ー〜～＝'
/** 竖排时需要挪到格子右上角的标点 */
const VERTICAL_SHIFT = '、。，．'

export interface Atom {
  text: string
  width: number
  /** 能否在这个 atom 之前断行 */
  breakBefore: boolean
  /** 断行处的额外间距（拉丁/韩文词间空格；CJK 为 0） */
  gapBefore: number
}

/** 把一段文字切成排版原子：拉丁/韩文按词，CJK 按字并带避头尾 */
export function segmentAtoms(
  ctx: CanvasRenderingContext2D,
  text: string,
  lang: FillerLang,
): Atom[] {
  const atoms: Atom[] = []
  if (lang === 'zh' || lang === 'ja') {
    const chars = Array.from(text)
    let previous = ''
    for (const ch of chars) {
      if (ch === '\n' || ch === '\r') continue
      const noStart = NO_LINE_START.indexOf(ch) >= 0
      const noEnd = NO_LINE_END.indexOf(previous) >= 0
      atoms.push({
        text: ch,
        width: ctx.measureText(ch).width,
        breakBefore: atoms.length > 0 && !noStart && !noEnd,
        gapBefore: 0,
      })
      previous = ch
    }
    return atoms
  }
  const spaceWidth = ctx.measureText(' ').width
  const words = text.split(/\s+/).filter(Boolean)
  for (let i = 0; i < words.length; i++) {
    atoms.push({
      text: words[i],
      width: ctx.measureText(words[i]).width,
      breakBefore: i > 0,
      gapBefore: spaceWidth,
    })
  }
  return atoms
}

/** 按宽度折行 */
export function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  lang: FillerLang,
): string[] {
  const atoms = segmentAtoms(ctx, text, lang)
  const lines: string[] = []
  let current: string[] = []
  let width = 0
  const flush = () => {
    if (current.length > 0) {
      lines.push(current.join(''))
      current = []
      width = 0
    }
  }
  for (const atom of atoms) {
    if (current.length === 0) {
      current.push(atom.text)
      width = atom.width
      continue
    }
    if (atom.breakBefore && width + atom.gapBefore + atom.width > maxWidth) {
      flush()
      current.push(atom.text)
      width = atom.width
      continue
    }
    const gap = atom.breakBefore ? atom.gapBefore : 0
    const prefix = atom.breakBefore && atom.gapBefore > 0 ? ' ' : ''
    current.push(prefix + atom.text)
    width += gap + atom.width
  }
  flush()
  return lines
}

/** 标题排版：从 baseSize 往下试，直到不超过 maxLines 行 */
export function layoutHeadline(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  baseSize: number,
  minSize: number,
  maxLines: number,
  lang: FillerLang,
  makeFont: (size: number) => string,
): { size: number; lines: string[] } {
  let size = baseSize
  for (let guard = 0; guard < 14; guard++) {
    ctx.font = makeFont(size)
    const lines = wrapLines(ctx, text, maxWidth, lang)
    if (lines.length <= maxLines || size <= minSize) {
      return { size, lines: lines.slice(0, maxLines) }
    }
    size = Math.max(minSize, Math.floor(size * 0.9))
  }
  ctx.font = makeFont(size)
  return { size, lines: wrapLines(ctx, text, maxWidth, lang).slice(0, maxLines) }
}

export interface FlowOptions {
  paragraphs: readonly string[]
  x: number
  y: number
  width: number
  height: number
  font: string
  lineHeight: number
  color: string
  lang: FillerLang
  columns: number
  gutter: number
  justify: boolean
  /** 段落首行缩进 */
  indent: number
}

/** 多栏横排正文：逐原子绘制，支持两端对齐与首行缩进 */
export function flowParagraphs(ctx: CanvasRenderingContext2D, options: FlowOptions): void {
  const { paragraphs, x, y, width, height, lineHeight, columns, gutter, justify, indent } = options
  const columnCount = Math.max(1, columns)
  const columnWidth = (width - gutter * (columnCount - 1)) / columnCount
  const maxLines = Math.max(0, Math.floor(height / lineHeight))
  if (maxLines === 0 || columnWidth <= 0) return

  ctx.font = options.font
  ctx.fillStyle = options.color
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  setTextLang(ctx, options.lang)

  const baselineOffset = lineHeight * 0.78
  let column = 0
  let line = 0

  for (const paragraph of paragraphs) {
    const atoms = segmentAtoms(ctx, paragraph, options.lang)
    let index = 0
    let firstLine = true
    while (index < atoms.length) {
      if (line >= maxLines) {
        column++
        line = 0
        if (column >= columnCount) return
      }
      const lineIndent = firstLine ? indent : 0
      const lineAtoms: Atom[] = []
      let lineWidth = lineIndent
      while (index < atoms.length) {
        const atom = atoms[index]
        const gap = lineAtoms.length > 0 && atom.breakBefore ? atom.gapBefore : 0
        if (lineAtoms.length > 0 && atom.breakBefore && lineWidth + gap + atom.width > columnWidth) {
          break
        }
        lineAtoms.push(atom)
        lineWidth += gap + atom.width
        index++
      }
      if (lineAtoms.length === 0) break

      const x0 = x + column * (columnWidth + gutter)
      const baseline = y + line * lineHeight + baselineOffset
      const isLastLine = index >= atoms.length
      let gaps = 0
      for (let k = 1; k < lineAtoms.length; k++) {
        if (lineAtoms[k].breakBefore) gaps++
      }
      const extra =
        justify && !isLastLine && gaps > 0
          ? Math.max(0, (columnWidth - lineWidth) / gaps)
          : 0
      let cursor = x0 + lineIndent
      for (let k = 0; k < lineAtoms.length; k++) {
        const atom = lineAtoms[k]
        if (k > 0 && atom.breakBefore) cursor += atom.gapBefore + extra
        ctx.fillText(atom.text, cursor, baseline)
        cursor += atom.width
      }
      line++
      firstLine = false
    }
  }
}

export interface VerticalFlowOptions {
  paragraphs: readonly string[]
  /** 竖排块的右边界（列从右往左排） */
  right: number
  top: number
  /** 可用宽度（决定列数） */
  width: number
  /** 每列高度 */
  columnHeight: number
  font: string
  /** 字格高度 */
  charSize: number
  /** 列距 */
  columnPitch: number
  color: string
  lang: FillerLang
}

/** 竖排正文：逐字叠排，标点挪到格子右上角、括号与拉丁字符旋转 90° */
export function flowVertical(ctx: CanvasRenderingContext2D, options: VerticalFlowOptions): void {
  const { paragraphs, right, top, width, columnHeight, charSize, columnPitch } = options
  const maxColumns = Math.max(1, Math.floor(width / columnPitch))
  const maxRows = Math.max(1, Math.floor(columnHeight / charSize))

  ctx.font = options.font
  ctx.fillStyle = options.color
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  setTextLang(ctx, options.lang)

  let column = 0
  let row = 0
  const advance = (): boolean => {
    row++
    if (row >= maxRows) {
      row = 0
      column++
      if (column >= maxColumns) return false
    }
    return true
  }

  for (const paragraph of paragraphs) {
    const chars = Array.from(paragraph)
    for (const ch of chars) {
      if (ch === ' ' || ch === '\n' || ch === '\r') continue
      const cx = right - column * columnPitch - columnPitch / 2
      const cy = top + row * charSize + charSize / 2
      if (VERTICAL_ROTATE.indexOf(ch) >= 0 || (ch >= ' ' && ch <= '~')) {
        ctx.save()
        ctx.translate(cx, cy)
        ctx.rotate(Math.PI / 2)
        ctx.fillText(ch, 0, 0)
        ctx.restore()
      } else if (VERTICAL_SHIFT.indexOf(ch) >= 0) {
        ctx.fillText(ch, cx + charSize * 0.42, cy - charSize * 0.42)
      } else {
        ctx.fillText(ch, cx, cy)
      }
      if (!advance()) return
    }
  }
}

/* ------------------------------------------------------------------ 图形工具 */

interface Rect {
  x: number
  y: number
  w: number
  h: number
}

/** 半调网点「照片」占位：纯程序化，不含任何真实图片 */
export function drawPhotoBlock(
  ctx: CanvasRenderingContext2D,
  rect: Rect,
  rng: Rng,
  ink: string,
  paper: string,
  u: number,
): void {
  ctx.save()
  ctx.beginPath()
  ctx.rect(rect.x, rect.y, rect.w, rect.h)
  ctx.clip()
  ctx.fillStyle = paper
  ctx.fillRect(rect.x, rect.y, rect.w, rect.h)

  const pitch = Math.max(4, 9 * u)
  const phaseA = randRange(rng, 0, Math.PI * 2)
  const phaseB = randRange(rng, 0, Math.PI * 2)
  const freqA = (randRange(rng, 1.4, 3.2) * Math.PI * 2) / rect.w
  const freqB = (randRange(rng, 1.4, 3.2) * Math.PI * 2) / rect.h
  const subjectX = rect.x + randRange(rng, 0.25, 0.75) * rect.w
  const subjectY = rect.y + randRange(rng, 0.3, 0.7) * rect.h
  const subjectR = Math.min(rect.w, rect.h) * randRange(rng, 0.22, 0.4)

  ctx.fillStyle = ink
  for (let py = rect.y + pitch / 2; py < rect.y + rect.h; py += pitch) {
    for (let px = rect.x + pitch / 2; px < rect.x + rect.w; px += pitch) {
      const wave =
        0.5 + 0.28 * Math.sin(px * freqA + phaseA) + 0.22 * Math.sin(py * freqB + phaseB)
      const dx = px - subjectX
      const dy = py - subjectY
      const subject = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) / subjectR)
      const tone = Math.max(0, Math.min(1, wave * 0.55 + subject * 0.75))
      const radius = pitch * 0.5 * tone
      if (radius < pitch * 0.08) continue
      ctx.beginPath()
      ctx.arc(px, py, radius, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  ctx.restore()

  ctx.strokeStyle = ink
  ctx.lineWidth = Math.max(1, 1.2 * u)
  ctx.strokeRect(rect.x, rect.y, rect.w, rect.h)
}

/** 版面底部的「虚构示例」声明 */
export function drawColophon(env: ThemeEnv, color: string, y?: number): void {
  const { ctx, width, height, u, corpus, lang } = env
  const size = 12 * u
  ctx.font = fontOf(lang, 'sans', size, 500)
  ctx.fillStyle = color
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  setTextLang(ctx, lang)
  ctx.fillText(corpus.colophon, width / 2, y ?? height - 18 * u, width * 0.92)
}

/** 竖排大标题带：返回带内竖排标题占用后的左边界 */
function drawVerticalHeadlineBand(
  env: ThemeEnv,
  bandX: number,
  bandW: number,
  top: number,
  bandH: number,
  color: string,
  role: FontRole,
): void {
  const { ctx, u, rng, corpus, lang } = env
  const headline = pick(rng, corpus.headlines)
  const chars = Array.from(headline.replace(/\s+/g, ''))
  const maxChar = Math.min(bandW * 0.62, 84 * u)
  let columns = 1
  let size = Math.min(maxChar, bandH / Math.max(1, chars.length))
  if (size < 40 * u) {
    columns = 2
    size = Math.min(maxChar, bandH / Math.max(1, Math.ceil(chars.length / 2)))
  }
  size = Math.max(28 * u, size)
  const pitch = size * 1.18
  const blockWidth = columns * pitch
  flowVertical(ctx, {
    paragraphs: [chars.join('')],
    right: bandX + bandW - (bandW - blockWidth) / 2,
    top,
    width: bandW,
    columnHeight: bandH,
    font: fontOf(lang, role, size, 900),
    charSize: size,
    columnPitch: pitch,
    color,
    lang,
  })
}

/* ------------------------------------------------------------------ 主题 */

/** 英文报纸 */
const newspaperEn: ThemeDefinition = {
  id: 'newspaper-en',
  paper: '#f1ede2',
  ink: '#1b1a17',
  accent: '#8f2d22',
  anchorFamily: SERIF_EN,
  anchorWeight: 700,
  anchorItalic: false,
  anchorSize: 136,
  anchorMaxWidth: 0.6,
  anchorColors: ['#1b1a17', '#8f2d22'],
  highlightColor: '#ffe14d',
  highlightBlend: 'multiply',
  highlightAlpha: 0.82,
  vignette: 'rgba(60, 45, 20, 0.14)',
  draw(env) {
    const { ctx, width, height, u, rng, corpus, date, portrait } = env
    const ink = '#1b1a17'
    const paper = '#f1ede2'
    const m = 44 * u
    const cw = width - m * 2
    let y = m

    ctx.fillStyle = ink
    ctx.fillRect(m, y, cw, 3 * u)
    y += 8 * u

    // 报头
    const mast = pick(rng, corpus.mastheads)
    const mastSize = fitFontSize(
      ctx,
      mast,
      cw * 0.7,
      (portrait ? 74 : 100) * u,
      28 * u,
      (s) => fontOf('en', 'serif', s, 700),
    )
    ctx.font = fontOf('en', 'serif', mastSize, 700)
    ctx.fillStyle = ink
    ctx.textAlign = 'center'
    ctx.textBaseline = 'alphabetic'
    setTextLang(ctx, 'en')
    ctx.fillText(mast, width / 2, y + mastSize * 0.86)
    y += mastSize * 0.86 + 12 * u

    // 报眉行
    const metaSize = 14 * u
    ctx.font = fontOf('en', 'sans', metaSize, 600)
    ctx.textAlign = 'left'
    ctx.fillText(`VOL. ${randInt(rng, 3, 48)} · NO. ${randInt(rng, 2, 96)}`, m, y + metaSize)
    ctx.textAlign = 'center'
    ctx.fillText(corpus.dateline(date), width / 2, y + metaSize)
    ctx.textAlign = 'right'
    ctx.fillText('SAMPLE EDITION', m + cw, y + metaSize)
    y += metaSize + 9 * u
    ctx.fillRect(m, y, cw, 1.2 * u)
    y += 4 * u
    ctx.fillRect(m, y, cw, 3 * u)
    y += 16 * u

    // 大标题
    const headline = pick(rng, corpus.headlines)
    const headLayout = layoutHeadline(
      ctx,
      headline,
      cw * 0.94,
      (portrait ? 58 : 82) * u,
      30 * u,
      2,
      'en',
      (s) => fontOf('en', 'serif', s, 700),
    )
    ctx.font = fontOf('en', 'serif', headLayout.size, 700)
    ctx.textAlign = 'center'
    ctx.fillStyle = ink
    for (const line of headLayout.lines) {
      y += headLayout.size * 0.88
      ctx.fillText(line, width / 2, y)
      y += headLayout.size * 0.14
    }

    // 副标题 + 署名
    const subSize = Math.max(15 * u, Math.min(25 * u, headLayout.size * 0.33))
    ctx.font = fontOf('en', 'serif', subSize, 400, true)
    ctx.fillStyle = '#4a463e'
    y += subSize
    ctx.fillText(pick(rng, corpus.subheads), width / 2, y, cw * 0.92)
    y += subSize * 0.55 + 14 * u
    ctx.font = fontOf('en', 'sans', 13 * u, 700)
    ctx.fillStyle = ink
    ctx.fillText(pick(rng, corpus.bylines).toUpperCase(), width / 2, y + 13 * u)
    y += 13 * u + 12 * u
    ctx.fillRect(m, y, cw, 1.2 * u)
    y += 14 * u

    // 分栏正文
    const bottom = height - m - 26 * u
    const bodyH = bottom - y
    const columns = portrait ? 2 : Math.max(3, Math.min(6, Math.round(cw / (285 * u))))
    const gutter = 24 * u
    const columnWidth = (cw - gutter * (columns - 1)) / columns
    ctx.fillStyle = ink
    for (let i = 1; i < columns; i++) {
      const ruleX = m + i * (columnWidth + gutter) - gutter / 2
      ctx.fillRect(ruleX - 0.5 * u, y, 1 * u, bodyH)
    }
    const bodySize = (portrait ? 17 : 16) * u
    flowParagraphs(ctx, {
      paragraphs: buildParagraphs(corpus.sentences, rng, 14),
      x: m,
      y,
      width: cw,
      height: bodyH,
      font: fontOf('en', 'serif', bodySize, 400),
      lineHeight: bodySize * 1.42,
      color: '#2b2925',
      lang: 'en',
      columns,
      gutter,
      justify: true,
      indent: bodySize * 1.4,
    })

    // 图片 + 图注（盖在正文之上）
    const photoColumns = Math.min(columns, portrait ? 1 : 2)
    const photoW = photoColumns * columnWidth + (photoColumns - 1) * gutter
    const photoH = Math.min(bodyH * 0.44, photoW * randRange(rng, 0.5, 0.68))
    const photoColumn = randInt(rng, 0, Math.max(0, columns - photoColumns))
    const photoX = m + photoColumn * (columnWidth + gutter)
    const photoY =
      rng() < 0.5 ? y : y + randRange(rng, 0, Math.max(0, bodyH - photoH - 44 * u))
    drawPhotoBlock(ctx, { x: photoX, y: photoY, w: photoW, h: photoH }, rng, ink, paper, u)

    const captionSize = 13 * u
    ctx.fillStyle = paper
    ctx.fillRect(photoX, photoY + photoH, photoW, captionSize * 2.1)
    ctx.font = fontOf('en', 'serif', captionSize, 400, true)
    ctx.fillStyle = '#3d3a34'
    ctx.textAlign = 'left'
    ctx.fillText(
      pick(rng, corpus.captions),
      photoX + 4 * u,
      photoY + photoH + captionSize * 1.35,
      photoW - 8 * u,
    )

    drawColophon(env, '#6b655a')
  },
}

/** 杂志跨页 */
const magazine: ThemeDefinition = {
  id: 'magazine',
  paper: '#fbfaf6',
  ink: '#141414',
  accent: '#e4572e',
  anchorFamily: SANS_EN,
  anchorWeight: 800,
  anchorItalic: false,
  anchorSize: 150,
  anchorMaxWidth: 0.6,
  anchorColors: ['#141414', '#e4572e', '#2e86ab'],
  highlightColor: '#ffe14d',
  highlightBlend: 'multiply',
  highlightAlpha: 0.8,
  vignette: 'rgba(0, 0, 0, 0.08)',
  draw(env) {
    const { ctx, width, height, u, rng, corpus, lang, portrait } = env
    const ink = '#141414'
    const paper = '#fbfaf6'
    const accent = pick(rng, ['#e4572e', '#2e86ab', '#3d5a80', '#c81d25', '#0f7173'])
    const m = 40 * u
    const half = width / 2

    // 中缝阴影
    const shade = ctx.createLinearGradient(half - 30 * u, 0, half + 30 * u, 0)
    shade.addColorStop(0, 'rgba(0,0,0,0)')
    shade.addColorStop(0.5, 'rgba(0,0,0,0.18)')
    shade.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = shade
    ctx.fillRect(half - 30 * u, 0, 60 * u, height)

    const bodySize = (portrait ? 15 : 16) * u
    const lineHeight = bodySize * 1.5
    const pageColumns = portrait ? 1 : 2

    // 左页：栏目标签 + 大引言 + 正文
    const leftX = m
    const leftW = half - m * 1.6
    let ly = m
    ctx.font = fontOf(lang, 'sans', 13 * u, 700)
    ctx.fillStyle = accent
    ctx.textAlign = 'left'
    ctx.textBaseline = 'alphabetic'
    setTextLang(ctx, lang)
    spacedText(ctx, pick(rng, corpus.sections).toUpperCase(), leftX, ly + 13 * u, 3 * u, 'left')
    ly += 20 * u
    ctx.fillStyle = accent
    ctx.fillRect(leftX, ly, leftW * 0.28, 5 * u)
    ly += 26 * u

    const quoteLayout = layoutHeadline(
      ctx,
      pick(rng, corpus.pullQuotes),
      leftW,
      (portrait ? 46 : 62) * u,
      26 * u,
      3,
      lang,
      (s) => fontOf(lang, 'sans', s, 800),
    )
    ctx.font = fontOf(lang, 'sans', quoteLayout.size, 800)
    ctx.fillStyle = ink
    ctx.textAlign = 'left'
    for (const line of quoteLayout.lines) {
      ly += quoteLayout.size * 0.92
      ctx.fillText(line, leftX, ly)
      ly += quoteLayout.size * 0.12
    }
    ly += 22 * u

    const pageBottom = height - m - 30 * u
    flowParagraphs(ctx, {
      paragraphs: buildParagraphs(corpus.sentences, rng, 10),
      x: leftX,
      y: ly,
      width: leftW,
      height: pageBottom - ly,
      font: fontOf(lang, 'serif', bodySize, 400),
      lineHeight,
      color: '#2a2a2a',
      lang,
      columns: pageColumns,
      gutter: 22 * u,
      justify: true,
      indent: bodySize * 1.3,
    })
    ctx.font = fontOf('en', 'sans', 13 * u, 600)
    ctx.fillStyle = '#6a6a6a'
    ctx.textAlign = 'left'
    ctx.fillText(String(randInt(rng, 12, 96)), leftX, height - m)

    // 右页：大图 + 图注 + 正文
    const rightX = half + m * 0.6
    const rightW = width - rightX - m
    let ry = m
    const photoH = Math.min(height * 0.42, rightW * randRange(rng, 0.62, 0.82))
    drawPhotoBlock(ctx, { x: rightX, y: ry, w: rightW, h: photoH }, rng, ink, paper, u)
    ry += photoH + 10 * u
    const captionSize = 13 * u
    ctx.font = fontOf(lang, 'sans', captionSize, 400, true)
    ctx.fillStyle = '#555555'
    ctx.textAlign = 'left'
    ctx.fillText(pick(rng, corpus.captions), rightX, ry + captionSize, rightW)
    ry += captionSize * 2.4
    ctx.fillStyle = accent
    ctx.fillRect(rightX, ry, rightW, 2 * u)
    ry += 16 * u
    flowParagraphs(ctx, {
      paragraphs: buildParagraphs(corpus.sentences, rng, 10),
      x: rightX,
      y: ry,
      width: rightW,
      height: pageBottom - ry,
      font: fontOf(lang, 'serif', bodySize, 400),
      lineHeight,
      color: '#2a2a2a',
      lang,
      columns: pageColumns,
      gutter: 22 * u,
      justify: true,
      indent: bodySize * 1.3,
    })
    ctx.font = fontOf('en', 'sans', 13 * u, 600)
    ctx.fillStyle = '#6a6a6a'
    ctx.textAlign = 'right'
    ctx.fillText(String(randInt(rng, 12, 96)), width - m, height - m)

    drawColophon(env, '#8a8a8a', height - m + 18 * u)
  },
}

/** 书籍页（横屏时为跨页） */
const book: ThemeDefinition = {
  id: 'book',
  paper: '#f5efe0',
  ink: '#2a2622',
  accent: '#7a4b2a',
  anchorFamily: SERIF_EN,
  anchorWeight: 400,
  anchorItalic: true,
  anchorSize: 128,
  anchorMaxWidth: 0.56,
  anchorColors: ['#2a2622', '#7a4b2a'],
  highlightColor: '#ffe98a',
  highlightBlend: 'multiply',
  highlightAlpha: 0.75,
  vignette: 'rgba(90, 60, 20, 0.16)',
  draw(env) {
    const { ctx, width, height, u, rng, corpus, lang, portrait } = env
    const ink = '#2a2622'
    const pages = portrait ? 1 : 2
    const pageWidth = width / pages
    const sideMargin = (portrait ? 86 : 70) * u
    const topMargin = 74 * u
    const bottomMargin = 84 * u

    for (let page = 0; page < pages; page++) {
      const x0 = page * pageWidth + sideMargin
      const w = pageWidth - sideMargin * 2
      let y = topMargin

      // 页眉
      ctx.font = fontOf(lang, 'serif', 13 * u, 400)
      ctx.fillStyle = '#7b7163'
      ctx.textBaseline = 'alphabetic'
      setTextLang(ctx, lang)
      spacedText(ctx, pick(rng, corpus.runningHeads), x0 + w / 2, y, 2.5 * u, 'center')
      y += 12 * u
      ctx.fillStyle = '#b9ae99'
      ctx.fillRect(x0, y, w, 1 * u)
      y += 34 * u

      if (page === 0) {
        // 章节标题 + 菱形装饰（不用生僻字形，避免缺字）
        const title = pick(rng, corpus.runningHeads)
        const titleSize = fitFontSize(ctx, title, w * 0.9, 34 * u, 18 * u, (s) =>
          fontOf(lang, 'serif', s, 600),
        )
        ctx.font = fontOf(lang, 'serif', titleSize, 600)
        ctx.fillStyle = ink
        ctx.textAlign = 'center'
        ctx.fillText(title, x0 + w / 2, y + titleSize)
        y += titleSize + 20 * u
        const midX = x0 + w / 2
        ctx.fillStyle = '#7a4b2a'
        ctx.fillRect(midX - 46 * u, y + 10 * u, 30 * u, 1.2 * u)
        ctx.fillRect(midX + 16 * u, y + 10 * u, 30 * u, 1.2 * u)
        ctx.beginPath()
        ctx.moveTo(midX, y + 3 * u)
        ctx.lineTo(midX + 7 * u, y + 10.6 * u)
        ctx.lineTo(midX, y + 18 * u)
        ctx.lineTo(midX - 7 * u, y + 10.6 * u)
        ctx.closePath()
        ctx.fill()
        y += 40 * u
      }

      const bodySize = 19 * u
      flowParagraphs(ctx, {
        paragraphs: buildParagraphs(corpus.sentences, rng, 8),
        x: x0,
        y,
        width: w,
        height: height - bottomMargin - y,
        font: fontOf(lang, 'serif', bodySize, 400),
        lineHeight: bodySize * 1.62,
        color: '#322d27',
        lang,
        columns: 1,
        gutter: 0,
        justify: true,
        indent: bodySize * 1.6,
      })

      ctx.font = fontOf('en', 'serif', 14 * u, 400)
      ctx.fillStyle = '#7b7163'
      ctx.textAlign = 'center'
      ctx.fillText(String(randInt(rng, 20, 320)), x0 + w / 2, height - bottomMargin + 30 * u)
    }

    if (!portrait) {
      const half = width / 2
      const shade = ctx.createLinearGradient(half - 26 * u, 0, half + 26 * u, 0)
      shade.addColorStop(0, 'rgba(60,40,10,0)')
      shade.addColorStop(0.5, 'rgba(60,40,10,0.16)')
      shade.addColorStop(1, 'rgba(60,40,10,0)')
      ctx.fillStyle = shade
      ctx.fillRect(half - 26 * u, 0, 52 * u, height)
    }

    drawColophon(env, '#9c917d', height - 22 * u)
  },
}

/** 终端 / 打字机 */
const terminal: ThemeDefinition = {
  id: 'terminal',
  paper: '#0d1117',
  ink: '#c9d1d9',
  accent: '#7ee787',
  anchorFamily: MONO,
  anchorWeight: 700,
  anchorItalic: false,
  anchorSize: 124,
  anchorMaxWidth: 0.62,
  anchorColors: ['#7ee787', '#e3b341', '#79c0ff'],
  highlightColor: '#e3b341',
  highlightBlend: 'screen',
  highlightAlpha: 0.5,
  vignette: 'rgba(0, 0, 0, 0.45)',
  draw(env) {
    const { ctx, width, height, u, rng, corpus, lang, portrait } = env
    const bg = '#0d1117'
    const fg = '#c9d1d9'
    const green = '#7ee787'
    const amber = '#e3b341'
    const dim = '#6e7681'

    ctx.fillStyle = bg
    ctx.fillRect(0, 0, width, height)
    const m = 46 * u
    const win = { x: m, y: m, w: width - m * 2, h: height - m * 2 }
    ctx.fillStyle = '#111823'
    ctx.fillRect(win.x, win.y, win.w, win.h)
    ctx.strokeStyle = '#2b3440'
    ctx.lineWidth = Math.max(1, 1.5 * u)
    ctx.strokeRect(win.x, win.y, win.w, win.h)

    // 标题栏
    const barH = 40 * u
    ctx.fillStyle = '#161d29'
    ctx.fillRect(win.x, win.y, win.w, barH)
    const dots = ['#ff5f57', '#febc2e', '#28c840']
    for (let i = 0; i < dots.length; i++) {
      ctx.fillStyle = dots[i]
      ctx.beginPath()
      ctx.arc(win.x + (22 + i * 22) * u, win.y + barH / 2, 6.5 * u, 0, Math.PI * 2)
      ctx.fill()
    }

    const fontSize = (portrait ? 19 : 21) * u
    const lineHeight = fontSize * 1.6
    const cols = Math.max(20, Math.floor((win.w - 48 * u) / (fontSize * 0.6)))
    const rows = Math.max(8, Math.floor((win.h - barH - 40 * u) / lineHeight))
    ctx.font = fontOf('en', 'mono', 14 * u, 500)
    ctx.fillStyle = dim
    ctx.textAlign = 'center'
    ctx.textBaseline = 'alphabetic'
    ctx.fillText(
      `tty${randInt(rng, 1, 6)} — /var/log — ${cols}×${rows}`,
      width / 2,
      win.y + barH * 0.66,
    )

    // 内容
    ctx.font = fontOf(lang, 'mono', fontSize, 500)
    ctx.textAlign = 'left'
    setTextLang(ctx, lang)
    const lines = corpus.terminalLines
    const start = randInt(rng, 0, lines.length - 1)
    let y = win.y + barH + lineHeight * 0.95
    let lastX = win.x + 24 * u
    let i = 0
    while (y < win.y + win.h - lineHeight * 0.9 && i < rows) {
      const line = lines[(start + i) % lines.length]
      const isPrompt = line.charAt(0) === '$'
      const isOk = line.indexOf('ok') === 0
      ctx.fillStyle = isPrompt ? green : isOk ? amber : fg
      ctx.fillText(line, win.x + 24 * u, y, win.w - 48 * u)
      lastX = win.x + 24 * u + ctx.measureText(line).width
      y += lineHeight
      i++
    }

    // 光标
    ctx.fillStyle = green
    ctx.globalAlpha = 0.85
    ctx.fillRect(lastX + fontSize * 0.3, y - lineHeight * 0.86, fontSize * 0.55, fontSize * 1.05)
    ctx.globalAlpha = 1

    drawColophon(env, dim, win.y + win.h - 12 * u)
  },
}

/** 中文报纸：横排正文 + 右侧竖排大标题 */
const newspaperZh: ThemeDefinition = {
  id: 'newspaper-zh',
  paper: '#f3efe4',
  ink: '#1c1b19',
  accent: '#b3261e',
  anchorFamily: SANS_ZH,
  anchorWeight: 900,
  anchorItalic: false,
  anchorSize: 148,
  anchorMaxWidth: 0.6,
  anchorColors: ['#1c1b19', '#b3261e'],
  highlightColor: '#ffe14d',
  highlightBlend: 'multiply',
  highlightAlpha: 0.82,
  vignette: 'rgba(70, 40, 20, 0.14)',
  draw(env) {
    const { ctx, width, height, u, rng, corpus, date, portrait } = env
    const ink = '#1c1b19'
    const red = '#b3261e'
    const paper = '#f3efe4'
    const m = 44 * u
    const cw = width - m * 2
    let y = m

    // 报头：红色印章 + 报名
    const mast = pick(rng, corpus.mastheads)
    const mastSize = fitFontSize(
      ctx,
      mast,
      cw * 0.46,
      (portrait ? 66 : 84) * u,
      28 * u,
      (s) => fontOf('zh', 'serif', s, 900),
    )
    const seal = mastSize * 0.92
    ctx.fillStyle = red
    ctx.fillRect(m, y, seal, seal)
    ctx.fillStyle = '#fff6ea'
    ctx.font = fontOf('zh', 'serif', seal * 0.66, 900)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'alphabetic'
    setTextLang(ctx, 'zh')
    ctx.fillText(Array.from(mast)[0], m + seal / 2, y + seal * 0.74)
    ctx.font = fontOf('zh', 'serif', mastSize, 900)
    ctx.fillStyle = ink
    ctx.textAlign = 'left'
    ctx.fillText(mast, m + seal + 20 * u, y + mastSize * 0.84)

    // 右侧报眉
    ctx.font = fontOf('zh', 'sans', 15 * u, 500)
    ctx.fillStyle = ink
    ctx.textAlign = 'right'
    ctx.fillText(corpus.dateline(date), m + cw, y + mastSize * 0.34)
    ctx.fillText(
      `第 ${randInt(rng, 1200, 9800)} 期 · ${pick(rng, corpus.sections)}`,
      m + cw,
      y + mastSize * 0.34 + 26 * u,
    )
    y += Math.max(seal, mastSize) + 14 * u
    ctx.fillStyle = ink
    ctx.fillRect(m, y, cw, 1.4 * u)
    y += 4 * u
    ctx.fillRect(m, y, cw, 4 * u)
    y += 18 * u

    const bottom = height - m - 26 * u
    const bodyH = bottom - y

    // 右侧竖排大标题带
    const bandW = Math.min(cw * 0.2, 150 * u)
    const bandX = m + cw - bandW
    drawVerticalHeadlineBand(env, bandX, bandW, y, bodyH, ink, 'serif')
    ctx.fillStyle = ink
    ctx.fillRect(bandX - 13 * u, y, 1.2 * u, bodyH)

    // 左侧：横排副标题 + 分栏正文
    const leftW = bandX - 13 * u - m - 24 * u
    let ly = y
    const subLayout = layoutHeadline(
      ctx,
      pick(rng, corpus.headlines),
      leftW,
      (portrait ? 40 : 52) * u,
      24 * u,
      2,
      'zh',
      (s) => fontOf('zh', 'sans', s, 900),
    )
    ctx.font = fontOf('zh', 'sans', subLayout.size, 900)
    ctx.fillStyle = ink
    ctx.textAlign = 'left'
    for (const line of subLayout.lines) {
      ly += subLayout.size * 0.95
      ctx.fillText(line, m, ly)
      ly += subLayout.size * 0.1
    }
    ly += 10 * u
    ctx.fillStyle = red
    ctx.fillRect(m, ly, leftW, 2.5 * u)
    ly += 14 * u

    const bodySize = (portrait ? 17 : 16) * u
    const columns = Math.max(2, Math.round(leftW / (250 * u)))
    const gutter = 22 * u
    const columnWidth = (leftW - gutter * (columns - 1)) / columns
    flowParagraphs(ctx, {
      paragraphs: buildParagraphs(corpus.sentences, rng, 14, ''),
      x: m,
      y: ly,
      width: leftW,
      height: bottom - ly,
      font: fontOf('zh', 'serif', bodySize, 400),
      lineHeight: bodySize * 1.55,
      color: '#2a2825',
      lang: 'zh',
      columns,
      gutter,
      justify: true,
      indent: bodySize * 2,
    })

    // 图片 + 图注
    const photoColumns = Math.min(columns, portrait ? 1 : 2)
    const photoW = photoColumns * columnWidth + (photoColumns - 1) * gutter
    const photoH = Math.min((bottom - ly) * 0.42, photoW * randRange(rng, 0.5, 0.66))
    const photoColumn = randInt(rng, 0, Math.max(0, columns - photoColumns))
    const photoX = m + photoColumn * (columnWidth + gutter)
    const photoY =
      rng() < 0.5 ? ly : ly + randRange(rng, 0, Math.max(0, bottom - ly - photoH - 44 * u))
    drawPhotoBlock(ctx, { x: photoX, y: photoY, w: photoW, h: photoH }, rng, ink, paper, u)
    const captionSize = 13 * u
    ctx.fillStyle = paper
    ctx.fillRect(photoX, photoY + photoH, photoW, captionSize * 2.1)
    ctx.font = fontOf('zh', 'sans', captionSize, 400)
    ctx.fillStyle = '#3d3a34'
    ctx.textAlign = 'left'
    ctx.fillText(
      pick(rng, corpus.captions),
      photoX + 4 * u,
      photoY + photoH + captionSize * 1.35,
      photoW - 8 * u,
    )

    drawColophon(env, '#6b655a')
  },
}

/** 日文报纸：竖排正文，列从右往左 */
const newspaperJa: ThemeDefinition = {
  id: 'newspaper-ja',
  paper: '#f4f1e8',
  ink: '#1a1a1a',
  accent: '#1f4e79',
  anchorFamily: SERIF_JA,
  anchorWeight: 900,
  anchorItalic: false,
  anchorSize: 148,
  anchorMaxWidth: 0.6,
  anchorColors: ['#1a1a1a', '#1f4e79'],
  highlightColor: '#ffe14d',
  highlightBlend: 'multiply',
  highlightAlpha: 0.82,
  vignette: 'rgba(60, 50, 30, 0.14)',
  draw(env) {
    const { ctx, width, height, u, rng, corpus, date, portrait } = env
    const ink = '#1a1a1a'
    const paper = '#f4f1e8'
    const m = 44 * u
    const cw = width - m * 2
    let y = m

    // 横排报头
    const mast = pick(rng, corpus.mastheads)
    const mastSize = fitFontSize(
      ctx,
      mast,
      cw * 0.4,
      (portrait ? 60 : 76) * u,
      26 * u,
      (s) => fontOf('ja', 'serif', s, 900),
    )
    ctx.font = fontOf('ja', 'serif', mastSize, 900)
    ctx.fillStyle = ink
    ctx.textAlign = 'left'
    ctx.textBaseline = 'alphabetic'
    setTextLang(ctx, 'ja')
    ctx.fillText(mast, m, y + mastSize * 0.86)
    ctx.font = fontOf('ja', 'sans', 14 * u, 500)
    ctx.textAlign = 'right'
    ctx.fillText(corpus.dateline(date), m + cw, y + mastSize * 0.4)
    ctx.fillText(
      `第${randInt(rng, 1000, 9000)}号 · ${pick(rng, corpus.sections)}`,
      m + cw,
      y + mastSize * 0.4 + 24 * u,
    )
    y += mastSize + 12 * u
    ctx.fillStyle = ink
    ctx.fillRect(m, y, cw, 1.2 * u)
    y += 4 * u
    ctx.fillRect(m, y, cw, 3.5 * u)
    y += 16 * u

    const bottom = height - m - 26 * u
    const bodyH = bottom - y

    // 右侧竖排大标题
    const bandW = Math.min(cw * 0.18, 140 * u)
    const bandX = m + cw - bandW
    drawVerticalHeadlineBand(env, bandX, bandW, y, bodyH, ink, 'serif')
    ctx.fillStyle = ink
    ctx.fillRect(bandX - 13 * u, y, 1.2 * u, bodyH)

    // 竖排正文（先铺满，再用图片盖住）
    const bodyW = bandX - 13 * u - m - 22 * u
    const bodySize = (portrait ? 19 : 18) * u
    flowVertical(ctx, {
      paragraphs: buildParagraphs(corpus.sentences, rng, 12, ''),
      right: m + bodyW,
      top: y,
      width: bodyW,
      columnHeight: bodyH,
      font: fontOf('ja', 'serif', bodySize, 400),
      charSize: bodySize * 1.08,
      columnPitch: bodySize * 1.78,
      color: '#2a2a2a',
      lang: 'ja',
    })

    const photoW = Math.min(bodyW * 0.36, 380 * u)
    const photoH = Math.min(bodyH * 0.5, photoW * randRange(rng, 0.6, 0.8))
    const photoX = m + randRange(rng, 0, Math.max(0, bodyW - photoW))
    const photoY = y + randRange(rng, 0, Math.max(0, bodyH - photoH - 60 * u))
    drawPhotoBlock(ctx, { x: photoX, y: photoY, w: photoW, h: photoH }, rng, ink, paper, u)
    const captionSize = 13 * u
    ctx.fillStyle = paper
    ctx.fillRect(photoX, photoY + photoH, photoW, captionSize * 2.1)
    ctx.font = fontOf('ja', 'sans', captionSize, 400)
    ctx.fillStyle = '#3d3a34'
    ctx.textAlign = 'left'
    ctx.fillText(
      pick(rng, corpus.captions),
      photoX + 4 * u,
      photoY + photoH + captionSize * 1.35,
      photoW - 8 * u,
    )

    drawColophon(env, '#6b655a')
  },
}

/** 韩文报纸：粗黑报头 + 带框副标题 */
const newspaperKo: ThemeDefinition = {
  id: 'newspaper-ko',
  paper: '#f2f0ea',
  ink: '#161616',
  accent: '#1d4ed8',
  anchorFamily: SANS_KO,
  anchorWeight: 900,
  anchorItalic: false,
  anchorSize: 144,
  anchorMaxWidth: 0.6,
  anchorColors: ['#161616', '#1d4ed8'],
  highlightColor: '#ffe14d',
  highlightBlend: 'multiply',
  highlightAlpha: 0.82,
  vignette: 'rgba(40, 40, 40, 0.12)',
  draw(env) {
    const { ctx, width, height, u, rng, corpus, date, portrait } = env
    const ink = '#161616'
    const paper = '#f2f0ea'
    const m = 44 * u
    const cw = width - m * 2
    let y = m

    ctx.fillStyle = ink
    ctx.fillRect(m, y, cw, 6 * u)
    y += 14 * u

    const mast = pick(rng, corpus.mastheads)
    const mastSize = fitFontSize(
      ctx,
      mast,
      cw * 0.5,
      (portrait ? 64 : 84) * u,
      28 * u,
      (s) => fontOf('ko', 'sans', s, 900),
    )
    ctx.font = fontOf('ko', 'sans', mastSize, 900)
    ctx.fillStyle = ink
    ctx.textAlign = 'center'
    ctx.textBaseline = 'alphabetic'
    setTextLang(ctx, 'ko')
    ctx.fillText(mast, width / 2, y + mastSize * 0.86)
    y += mastSize * 0.86 + 10 * u

    const metaSize = 14 * u
    ctx.font = fontOf('ko', 'sans', metaSize, 500)
    ctx.textAlign = 'left'
    ctx.fillText(`제 ${randInt(rng, 1200, 9800)} 호`, m, y + metaSize)
    ctx.textAlign = 'center'
    ctx.fillText(corpus.dateline(date), width / 2, y + metaSize)
    ctx.textAlign = 'right'
    ctx.fillText(pick(rng, corpus.sections), m + cw, y + metaSize)
    y += metaSize + 10 * u
    ctx.fillRect(m, y, cw, 2 * u)
    y += 5 * u
    ctx.fillRect(m, y, cw, 1 * u)
    y += 16 * u

    // 大标题
    const headLayout = layoutHeadline(
      ctx,
      pick(rng, corpus.headlines),
      cw * 0.94,
      (portrait ? 54 : 76) * u,
      28 * u,
      2,
      'ko',
      (s) => fontOf('ko', 'sans', s, 900),
    )
    ctx.font = fontOf('ko', 'sans', headLayout.size, 900)
    ctx.textAlign = 'center'
    ctx.fillStyle = ink
    for (const line of headLayout.lines) {
      y += headLayout.size * 0.92
      ctx.fillText(line, width / 2, y)
      y += headLayout.size * 0.12
    }
    y += 8 * u

    // 带框副标题
    const boxH = (portrait ? 44 : 48) * u
    ctx.strokeStyle = ink
    ctx.lineWidth = Math.max(1, 2.5 * u)
    ctx.strokeRect(m, y, cw, boxH)
    ctx.font = fontOf('ko', 'sans', 20 * u, 700)
    ctx.textAlign = 'center'
    ctx.fillStyle = ink
    ctx.fillText(pick(rng, corpus.subheads), width / 2, y + boxH * 0.64, cw * 0.92)
    y += boxH + 16 * u

    // 分栏正文
    const bottom = height - m - 26 * u
    const bodyH = bottom - y
    const columns = portrait ? 2 : Math.max(3, Math.min(5, Math.round(cw / (300 * u))))
    const gutter = 24 * u
    const columnWidth = (cw - gutter * (columns - 1)) / columns
    ctx.fillStyle = ink
    for (let i = 1; i < columns; i++) {
      const ruleX = m + i * (columnWidth + gutter) - gutter / 2
      ctx.fillRect(ruleX - 0.5 * u, y, 1 * u, bodyH)
    }
    const bodySize = (portrait ? 17 : 16) * u
    flowParagraphs(ctx, {
      paragraphs: buildParagraphs(corpus.sentences, rng, 14),
      x: m,
      y,
      width: cw,
      height: bodyH,
      font: fontOf('ko', 'serif', bodySize, 400),
      lineHeight: bodySize * 1.5,
      color: '#262626',
      lang: 'ko',
      columns,
      gutter,
      justify: true,
      indent: bodySize * 1.4,
    })

    const photoColumns = Math.min(columns, portrait ? 1 : 2)
    const photoW = photoColumns * columnWidth + (photoColumns - 1) * gutter
    const photoH = Math.min(bodyH * 0.42, photoW * randRange(rng, 0.5, 0.68))
    const photoColumn = randInt(rng, 0, Math.max(0, columns - photoColumns))
    const photoX = m + photoColumn * (columnWidth + gutter)
    const photoY =
      rng() < 0.5 ? y : y + randRange(rng, 0, Math.max(0, bodyH - photoH - 44 * u))
    drawPhotoBlock(ctx, { x: photoX, y: photoY, w: photoW, h: photoH }, rng, ink, paper, u)
    const captionSize = 13 * u
    ctx.fillStyle = paper
    ctx.fillRect(photoX, photoY + photoH, photoW, captionSize * 2.1)
    ctx.font = fontOf('ko', 'sans', captionSize, 400)
    ctx.fillStyle = '#3d3a34'
    ctx.textAlign = 'left'
    ctx.fillText(
      pick(rng, corpus.captions),
      photoX + 4 * u,
      photoY + photoH + captionSize * 1.35,
      photoW - 8 * u,
    )

    drawColophon(env, '#6b655a')
  },
}

export const THEMES: Readonly<Record<ThemeId, ThemeDefinition>> = {
  'newspaper-en': newspaperEn,
  magazine,
  book,
  terminal,
  'newspaper-zh': newspaperZh,
  'newspaper-ja': newspaperJa,
  'newspaper-ko': newspaperKo,
}
