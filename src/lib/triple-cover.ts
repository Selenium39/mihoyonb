/**
 * 三联封面制作核心逻辑：画幅比例预设、平移/缩放坐标计算、无损/无缝三等分切图与导出。
 *
 * 切片与导出直接复用 `src/lib/image-split.ts` 的既有实现：
 * - `computeSlices('horizontal', ...)` 使用累积四舍五入边界（divideRange），
 *   保证 3 格均为整数像素宽、无缝拼接、无重叠、无丢列，且三格宽度之和严格等于总宽：
 *   - `width % 3 === 0`：三格等宽（如 1920 -> 640 / 640 / 640）
 *   - `width % 3 === 1`：余数 +1 落在中间格（如 1000 -> 333 / 334 / 333）
 *   - `width % 3 === 2`：余数 +1 分别落在左右两侧格（如 1001 -> 334 / 333 / 334）
 */

import {
  buildSliceFilename,
  computeSlices,
  renderSliceBlob,
  type SliceRect,
} from './image-split'

export type TripleCoverPresetId = '16:9' | '4:3' | '3:4'

export type TripleCoverFormat = 'png' | 'jpeg'

export interface TripleCoverPreset {
  id: TripleCoverPresetId
  ratioW: number
  ratioH: number
  ratio: number
}

export const TRIPLE_COVER_PRESETS: readonly TripleCoverPreset[] = [
  { id: '16:9', ratioW: 16, ratioH: 9, ratio: 16 / 9 },
  { id: '4:3', ratioW: 4, ratioH: 3, ratio: 4 / 3 },
  { id: '3:4', ratioW: 3, ratioH: 4, ratio: 3 / 4 },
]

export const MIN_ZOOM = 1
export const MAX_ZOOM = 4

export interface FrameDimensions {
  width: number
  height: number
}

export interface ViewTransform {
  zoom: number
  /** 图片相对裁切框中心的水平偏移（输出像素坐标，正值向右） */
  offsetX: number
  /** 图片相对裁切框中心的垂直偏移（输出像素坐标，正值向下） */
  offsetY: number
}

export const DEFAULT_TRANSFORM: ViewTransform = {
  zoom: 1,
  offsetX: 0,
  offsetY: 0,
}

export interface DrawRect {
  dx: number
  dy: number
  dw: number
  dh: number
}

export function getPreset(id: TripleCoverPresetId): TripleCoverPreset {
  return TRIPLE_COVER_PRESETS.find((item) => item.id === id) ?? TRIPLE_COVER_PRESETS[0]
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min === 0 ? 0 : min
  const clamped = Math.min(max, Math.max(min, value))
  return clamped === 0 ? 0 : clamped
}

/**
 * 在原图 (imgW × imgH) 内拟合目标比例的最大整数画幅：
 * - 不放大原图，保证 zoom=1 时 1:1 像素对齐；
 * - 1920×1080 + 16:9 -> 1920×1080（三格各 640×1080）；
 * - 1000×1000 + 16:9 -> 1000×563（三格 333 / 334 / 333，宽度之和等于原宽 1000）。
 */
export function computeFrameDimensions(
  imgW: number,
  imgH: number,
  presetId: TripleCoverPresetId
): FrameDimensions {
  if (imgW <= 0 || imgH <= 0) {
    return { width: 0, height: 0 }
  }
  const preset = getPreset(presetId)
  // 用交叉乘法避免浮点误差（例如 1920*9 === 1080*16）
  if (imgW * preset.ratioH >= imgH * preset.ratioW) {
    const height = imgH
    const rawW = Math.round((imgH * preset.ratioW) / preset.ratioH)
    const minW = Math.min(imgW, 3)
    const width = clamp(rawW, minW, imgW)
    return { width, height }
  }
  const width = imgW
  const rawH = Math.round((imgW * preset.ratioH) / preset.ratioW)
  const height = clamp(rawH, 1, imgH)
  return { width, height }
}

/**
 * 复用 `image-split.ts` 的横向三等分算法，计算三格的精确像素区域。
 */
export function computeTripleSlices(frameW: number, frameH: number): SliceRect[] {
  if (frameW <= 0 || frameH <= 0) return []
  return computeSlices('horizontal', frameW, frameH, {
    grid: { rows: 1, cols: 3 },
    vertical: { mode: 'count', count: 1, sliceHeight: frameH },
    horizontalCount: 3,
  })
}

export function computeTransformBounds(
  imgW: number,
  imgH: number,
  frameW: number,
  frameH: number,
  zoom: number
): { maxOffsetX: number; maxOffsetY: number } {
  const safeZoom = clamp(zoom, MIN_ZOOM, MAX_ZOOM)
  return {
    maxOffsetX: Math.max(0, (imgW * safeZoom - frameW) / 2),
    maxOffsetY: Math.max(0, (imgH * safeZoom - frameH) / 2),
  }
}

export function clampTransform(
  imgW: number,
  imgH: number,
  frameW: number,
  frameH: number,
  transform: ViewTransform
): ViewTransform {
  const zoom = clamp(transform.zoom, MIN_ZOOM, MAX_ZOOM)
  const { maxOffsetX, maxOffsetY } = computeTransformBounds(imgW, imgH, frameW, frameH, zoom)
  return {
    zoom,
    offsetX: clamp(transform.offsetX, -maxOffsetX, maxOffsetX),
    offsetY: clamp(transform.offsetY, -maxOffsetY, maxOffsetY),
  }
}

/**
 * 围绕裁切框内的指定焦点 (focalX, focalY)（相对框中心，单位为输出像素）进行缩放，
 * 保持焦点处图像内容不动，再按边界约束裁剪偏移量。
 */
export function zoomAroundPoint(
  imgW: number,
  imgH: number,
  frameW: number,
  frameH: number,
  current: ViewTransform,
  nextZoom: number,
  focalX = 0,
  focalY = 0
): ViewTransform {
  const clampedCurrent = clampTransform(imgW, imgH, frameW, frameH, current)
  const targetZoom = clamp(nextZoom, MIN_ZOOM, MAX_ZOOM)
  if (targetZoom === clampedCurrent.zoom) return clampedCurrent

  const ratio = targetZoom / clampedCurrent.zoom
  const nextOffsetX = focalX - (focalX - clampedCurrent.offsetX) * ratio
  const nextOffsetY = focalY - (focalY - clampedCurrent.offsetY) * ratio
  return clampTransform(imgW, imgH, frameW, frameH, {
    zoom: targetZoom,
    offsetX: nextOffsetX,
    offsetY: nextOffsetY,
  })
}

/**
 * 计算原图在 (frameW × frameH) 输出画布中的绘制矩形。
 * 预览画布与导出画布共用同一份坐标，确保导出结果与预览取景严格一致。
 */
export function computeImageDrawRect(
  imgW: number,
  imgH: number,
  frameW: number,
  frameH: number,
  transform: ViewTransform
): DrawRect {
  const clamped = clampTransform(imgW, imgH, frameW, frameH, transform)
  const dw = imgW * clamped.zoom
  const dh = imgH * clamped.zoom
  let dx = (frameW - dw) / 2 + clamped.offsetX
  let dy = (frameH - dh) / 2 + clamped.offsetY

  // 1:1 缩放时对齐到整数像素，避免非必要重采样模糊
  if (clamped.zoom === 1) {
    dx = clamp(Math.round(dx), frameW - dw, 0)
    dy = clamp(Math.round(dy), frameH - dh, 0)
  }

  return { dx, dy, dw, dh }
}

/**
 * 根据上传文件自动推断默认导出格式：JPEG 跟随 JPEG，其余默认 PNG。
 */
export function detectExportFormat(file: Pick<File, 'type' | 'name'>): TripleCoverFormat {
  if (file.type === 'image/jpeg' || /\.jpe?g$/i.test(file.name)) {
    return 'jpeg'
  }
  return 'png'
}

/**
 * 把当前取景结果绘制到 (frameW × frameH) 离屏画布，供切分与导出使用。
 */
export function renderFramedComposite(
  source: CanvasImageSource,
  imgW: number,
  imgH: number,
  frameW: number,
  frameH: number,
  transform: ViewTransform,
  options: { fillBackground?: string } = {}
): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = frameW
  canvas.height = frameH
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('无法创建画布上下文，请更换浏览器重试')
  }
  if (options.fillBackground) {
    ctx.fillStyle = options.fillBackground
    ctx.fillRect(0, 0, frameW, frameH)
  }
  const { dx, dy, dw, dh } = computeImageDrawRect(imgW, imgH, frameW, frameH, transform)
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(source, dx, dy, dw, dh)
  return canvas
}

/**
 * 导出单个面板（1 / 2 / 3）的完整分辨率 Blob。
 */
export async function renderTriplePanelBlob(
  source: CanvasImageSource,
  imgW: number,
  imgH: number,
  frameW: number,
  frameH: number,
  transform: ViewTransform,
  rect: SliceRect,
  format: TripleCoverFormat,
  quality: number
): Promise<Blob> {
  const composite = renderFramedComposite(source, imgW, imgH, frameW, frameH, transform, {
    fillBackground: format === 'jpeg' ? '#FFFFFF' : undefined,
  })
  try {
    return await renderSliceBlob(composite, rect, format, quality)
  } finally {
    composite.width = 0
    composite.height = 0
  }
}

/**
 * 一次性导出全部 3 个面板的完整分辨率 Blob（仅合成一次离屏画布）。
 */
export async function renderAllTriplePanelBlobs(
  source: CanvasImageSource,
  imgW: number,
  imgH: number,
  frameW: number,
  frameH: number,
  transform: ViewTransform,
  rects: readonly SliceRect[],
  format: TripleCoverFormat,
  quality: number
): Promise<Array<{ rect: SliceRect; blob: Blob }>> {
  const composite = renderFramedComposite(source, imgW, imgH, frameW, frameH, transform, {
    fillBackground: format === 'jpeg' ? '#FFFFFF' : undefined,
  })
  try {
    const results: Array<{ rect: SliceRect; blob: Blob }> = []
    for (const rect of rects) {
      const blob = await renderSliceBlob(composite, rect, format, quality)
      results.push({ rect, blob })
    }
    return results
  } finally {
    composite.width = 0
    composite.height = 0
  }
}

export function buildTriplePanelFilename(
  base: string,
  index: number,
  format: TripleCoverFormat
): string {
  return buildSliceFilename(base, index, format)
}
