/**
 * 浏览器本地图片处理核心库（压缩 / 格式转换 / 裁剪共用）
 * 所有处理均基于 Canvas API 在本地完成，不发起任何网络上传请求。
 */

export type OutputMime = 'image/jpeg' | 'image/png' | 'image/webp'

export const MAX_IMAGE_FILE_SIZE = 30 * 1024 * 1024 // 30MB

export const ACCEPTED_IMAGE_MIMES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/bmp',
] as const

export const ACCEPTED_IMAGE_EXTENSIONS = [
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.gif',
  '.bmp',
] as const

export const ACCEPTED_IMAGE_INPUT =
  'image/jpeg,image/png,image/webp,image/gif,image/bmp,.jpg,.jpeg,.png,.webp,.gif,.bmp'

export interface LoadedImageInfo {
  img: HTMLImageElement
  width: number
  height: number
  previewUrl: string
  dispose: () => void
}

export interface CompressOptions {
  /** 0.1 - 1.0 */
  quality: number
  /** 可选最大宽度（像素），留空或 <=0 表示不限制 */
  maxWidth?: number
  /** 可选最大高度（像素），留空或 <=0 表示不限制 */
  maxHeight?: number
  /** 'original' 表示尽量保持原格式（GIF/BMP 浏览器无法直接编码，回退为 PNG） */
  format: 'original' | OutputMime
}

export interface ConvertOptions {
  format: OutputMime
  /** 0.1 - 1.0，仅 JPEG / WebP 生效 */
  quality: number
  /** 透明图转 JPEG 时的背景填充色，默认 #ffffff */
  backgroundColor: string
}

export interface ProcessedImageResult {
  blob: Blob
  width: number
  height: number
  mime: OutputMime
  size: number
  filename: string
}

export type CropPresetId = 'free' | '1:1' | '4:3' | '3:2' | '16:9' | '9:16' | '3:4'

export interface CropPreset {
  id: CropPresetId
  label: string
  ratioW: number | null
  ratioH: number | null
}

export const CROP_PRESETS: readonly CropPreset[] = [
  { id: 'free', label: 'Free', ratioW: null, ratioH: null },
  { id: '1:1', label: '1:1', ratioW: 1, ratioH: 1 },
  { id: '4:3', label: '4:3', ratioW: 4, ratioH: 3 },
  { id: '3:2', label: '3:2', ratioW: 3, ratioH: 2 },
  { id: '16:9', label: '16:9', ratioW: 16, ratioH: 9 },
  { id: '9:16', label: '9:16', ratioW: 9, ratioH: 16 },
  { id: '3:4', label: '3:4', ratioW: 3, ratioH: 4 },
]

export interface CropRect {
  x: number
  y: number
  width: number
  height: number
}

export type RotationDegrees = 0 | 90 | 180 | 270

export function isSupportedImageFile(file: File): boolean {
  if (file.type && (ACCEPTED_IMAGE_MIMES as readonly string[]).includes(file.type.toLowerCase())) {
    return true
  }
  const lowerName = file.name.toLowerCase()
  return ACCEPTED_IMAGE_EXTENSIONS.some((ext) => lowerName.endsWith(ext))
}

export function isGifFile(file: File): boolean {
  return file.type.toLowerCase() === 'image/gif' || file.name.toLowerCase().endsWith('.gif')
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B'
  if (bytes < 1024) return `${bytes} B`
  const kb = bytes / 1024
  if (kb < 1024) return `${kb.toFixed(1)} KB`
  return `${(kb / 1024).toFixed(2)} MB`
}

export function getFileBaseName(filename: string): string {
  const trimmed = filename.trim()
  const lastDot = trimmed.lastIndexOf('.')
  if (lastDot <= 0) return trimmed || 'image'
  return trimmed.slice(0, lastDot) || 'image'
}

export function getExtensionForMime(mime: OutputMime): 'jpg' | 'png' | 'webp' {
  switch (mime) {
    case 'image/jpeg':
      return 'jpg'
    case 'image/webp':
      return 'webp'
    case 'image/png':
    default:
      return 'png'
  }
}

export function getFormatLabel(mime: OutputMime): 'JPEG' | 'PNG' | 'WebP' {
  switch (mime) {
    case 'image/jpeg':
      return 'JPEG'
    case 'image/webp':
      return 'WebP'
    case 'image/png':
    default:
      return 'PNG'
  }
}

export function inferOriginalOutputMime(file: File): OutputMime {
  const mime = file.type.toLowerCase()
  if (mime === 'image/jpeg' || mime === 'image/jpg') return 'image/jpeg'
  if (mime === 'image/webp') return 'image/webp'
  if (mime === 'image/png') return 'image/png'
  const lowerName = file.name.toLowerCase()
  if (lowerName.endsWith('.jpg') || lowerName.endsWith('.jpeg')) return 'image/jpeg'
  if (lowerName.endsWith('.webp')) return 'image/webp'
  // GIF / BMP 浏览器 Canvas 不支持原格式编码，统一回退 PNG 以保留首帧/无损细节
  return 'image/png'
}

export function loadImageElement(file: File): Promise<LoadedImageInfo> {
  return new Promise((resolve, reject) => {
    const previewUrl = URL.createObjectURL(file)
    const img = new Image()
    let disposed = false

    const dispose = () => {
      if (!disposed) {
        disposed = true
        URL.revokeObjectURL(previewUrl)
      }
    }

    img.onload = () => {
      const width = img.naturalWidth || img.width
      const height = img.naturalHeight || img.height
      if (width <= 0 || height <= 0) {
        dispose()
        reject(new Error('IMAGE_DECODE_FAILED'))
        return
      }
      resolve({ img, width, height, previewUrl, dispose })
    }

    img.onerror = () => {
      dispose()
      reject(new Error('IMAGE_DECODE_FAILED'))
    }

    img.src = previewUrl
  })
}

export function canvasToBlob(
  canvas: HTMLCanvasElement,
  mime: OutputMime,
  quality?: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const q = mime === 'image/png' ? undefined : Math.min(1, Math.max(0.05, quality ?? 0.85))
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('CANVAS_EXPORT_FAILED'))
          return
        }
        resolve(blob)
      },
      mime,
      q
    )
  })
}

export function computeScaledDimensions(
  srcWidth: number,
  srcHeight: number,
  maxWidth?: number,
  maxHeight?: number
): { width: number; height: number } {
  let scale = 1
  if (maxWidth && Number.isFinite(maxWidth) && maxWidth > 0 && srcWidth > maxWidth) {
    scale = Math.min(scale, maxWidth / srcWidth)
  }
  if (maxHeight && Number.isFinite(maxHeight) && maxHeight > 0 && srcHeight > maxHeight) {
    scale = Math.min(scale, maxHeight / srcHeight)
  }
  const width = Math.max(1, Math.round(srcWidth * scale))
  const height = Math.max(1, Math.round(srcHeight * scale))
  return { width, height }
}

export async function compressImageElement(
  img: HTMLImageElement,
  srcWidth: number,
  srcHeight: number,
  file: File,
  options: CompressOptions
): Promise<ProcessedImageResult> {
  const targetMime: OutputMime =
    options.format === 'original' ? inferOriginalOutputMime(file) : options.format

  const { width, height } = computeScaledDimensions(
    srcWidth,
    srcHeight,
    options.maxWidth,
    options.maxHeight
  )

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('CANVAS_CONTEXT_UNAVAILABLE')

  if (targetMime === 'image/jpeg') {
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, width, height)
  }

  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, 0, 0, width, height)

  const blob = await canvasToBlob(canvas, targetMime, options.quality)
  const ext = getExtensionForMime(targetMime)
  const baseName = getFileBaseName(file.name)

  return {
    blob,
    width,
    height,
    mime: targetMime,
    size: blob.size,
    filename: `${baseName}-compressed.${ext}`,
  }
}

export async function convertImageElement(
  img: HTMLImageElement,
  srcWidth: number,
  srcHeight: number,
  file: File,
  options: ConvertOptions
): Promise<ProcessedImageResult> {
  const canvas = document.createElement('canvas')
  canvas.width = srcWidth
  canvas.height = srcHeight
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('CANVAS_CONTEXT_UNAVAILABLE')

  if (options.format === 'image/jpeg') {
    ctx.fillStyle = options.backgroundColor || '#ffffff'
    ctx.fillRect(0, 0, srcWidth, srcHeight)
  }

  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, 0, 0, srcWidth, srcHeight)

  const blob = await canvasToBlob(canvas, options.format, options.quality)
  const ext = getExtensionForMime(options.format)
  const baseName = getFileBaseName(file.name)

  return {
    blob,
    width: srcWidth,
    height: srcHeight,
    mime: options.format,
    size: blob.size,
    filename: `${baseName}.${ext}`,
  }
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export async function downloadZip(
  items: ReadonlyArray<{ filename: string; blob: Blob }>,
  zipFilename: string
): Promise<void> {
  const { default: JSZip } = await import('jszip')
  const zip = new JSZip()
  const usedNames = new Set<string>()

  for (const item of items) {
    let name = item.filename
    if (usedNames.has(name.toLowerCase())) {
      const dotIdx = name.lastIndexOf('.')
      const base = dotIdx > 0 ? name.slice(0, dotIdx) : name
      const ext = dotIdx > 0 ? name.slice(dotIdx) : ''
      let suffix = 2
      while (usedNames.has(`${base}_${suffix}${ext}`.toLowerCase())) {
        suffix += 1
      }
      name = `${base}_${suffix}${ext}`
    }
    usedNames.add(name.toLowerCase())
    zip.file(name, item.blob)
  }

  const content = await zip.generateAsync({ type: 'blob' })
  downloadBlob(content, zipFilename)
}

/** 计算经过 90° 步进旋转后的有效图像尺寸 */
export function getTransformedDimensions(
  origWidth: number,
  origHeight: number,
  rotation: RotationDegrees
): { width: number; height: number } {
  if (rotation === 90 || rotation === 270) {
    return { width: origHeight, height: origWidth }
  }
  return { width: origWidth, height: origHeight }
}

/**
 * 计算满足精确整数比例（0 像素误差）的居中初始裁剪框。
 * 对于预设比例 rw:rh，输出宽度 = k * rw，输出高度 = k * rh（k 为正整数），
 * 严格满足 width * rh === height * rw。
 */
export function computeInitialCropRect(
  imgWidth: number,
  imgHeight: number,
  preset: CropPreset
): CropRect {
  if (!preset.ratioW || !preset.ratioH) {
    return { x: 0, y: 0, width: imgWidth, height: imgHeight }
  }

  const rw = preset.ratioW
  const rh = preset.ratioH
  const maxK = Math.floor(Math.min(imgWidth / rw, imgHeight / rh))

  if (maxK < 1) {
    // 极端小图兜底（例如 5x5 图片选 16:9）
    return { x: 0, y: 0, width: imgWidth, height: imgHeight }
  }

  const width = maxK * rw
  const height = maxK * rh
  const x = Math.floor((imgWidth - width) / 2)
  const y = Math.floor((imgHeight - height) / 2)
  return { x, y, width, height }
}

/**
 * 将裁剪框约束到有效图像范围内，且对预设比例保持严格整数倍（0 像素误差）。
 */
export function clampCropRect(
  rect: CropRect,
  imgWidth: number,
  imgHeight: number,
  preset: CropPreset
): CropRect {
  if (preset.ratioW && preset.ratioH) {
    const rw = preset.ratioW
    const rh = preset.ratioH
    const maxK = Math.floor(Math.min(imgWidth / rw, imgHeight / rh))
    if (maxK >= 1) {
      const k = Math.max(1, Math.min(maxK, Math.round(rect.width / rw)))
      const width = k * rw
      const height = k * rh
      const x = Math.max(0, Math.min(imgWidth - width, Math.round(rect.x)))
      const y = Math.max(0, Math.min(imgHeight - height, Math.round(rect.y)))
      return { x, y, width, height }
    }
  }

  const minSize = Math.min(16, imgWidth, imgHeight)
  const width = Math.max(minSize, Math.min(imgWidth, Math.round(rect.width)))
  const height = Math.max(minSize, Math.min(imgHeight, Math.round(rect.height)))
  const x = Math.max(0, Math.min(imgWidth - width, Math.round(rect.x)))
  const y = Math.max(0, Math.min(imgHeight - height, Math.round(rect.y)))
  return { x, y, width, height }
}

/**
 * 将原图经旋转和水平翻转后渲染到离屏 Canvas，方便裁剪预览与精确导出共用。
 */
export function renderTransformedCanvas(
  img: HTMLImageElement,
  origWidth: number,
  origHeight: number,
  rotation: RotationDegrees,
  flipH: boolean
): HTMLCanvasElement {
  const { width, height } = getTransformedDimensions(origWidth, origHeight, rotation)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('CANVAS_CONTEXT_UNAVAILABLE')

  ctx.save()
  ctx.translate(width / 2, height / 2)
  if (flipH) {
    ctx.scale(-1, 1)
  }
  ctx.rotate((rotation * Math.PI) / 180)
  ctx.drawImage(img, -origWidth / 2, -origHeight / 2, origWidth, origHeight)
  ctx.restore()

  return canvas
}

/**
 * 按精确整数像素坐标裁剪并导出 Blob。
 */
export async function exportCroppedBlob(
  transformedCanvas: HTMLCanvasElement,
  crop: CropRect,
  format: OutputMime,
  quality: number
): Promise<Blob> {
  const outW = Math.max(1, Math.round(crop.width))
  const outH = Math.max(1, Math.round(crop.height))
  const sx = Math.max(0, Math.min(transformedCanvas.width - outW, Math.round(crop.x)))
  const sy = Math.max(0, Math.min(transformedCanvas.height - outH, Math.round(crop.y)))

  const outCanvas = document.createElement('canvas')
  outCanvas.width = outW
  outCanvas.height = outH
  const ctx = outCanvas.getContext('2d')
  if (!ctx) throw new Error('CANVAS_CONTEXT_UNAVAILABLE')

  if (format === 'image/jpeg') {
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, outW, outH)
  }

  ctx.drawImage(transformedCanvas, sx, sy, outW, outH, 0, 0, outW, outH)
  return canvasToBlob(outCanvas, format, quality)
}
