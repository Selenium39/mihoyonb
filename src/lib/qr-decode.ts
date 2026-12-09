import jsQR, { type QRCode } from 'jsqr'

export interface QrDecodeResult {
  text: string
  isUrl: boolean
  url: string | null
  width: number
  height: number
  location: QRCode['location']
}

/**
 * Check if decoded text is a valid http/https URL safe to open in a new tab.
 * Returns the normalized href if valid, or null otherwise.
 */
export function extractHttpUrl(text: string): string | null {
  const trimmed = text.trim()
  if (!trimmed || /\s/.test(trimmed)) return null
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.href
    }
    return null
  } catch {
    return null
  }
}

/**
 * Load an image Blob/File into an HTMLImageElement purely in the browser.
 */
export function loadImageFromBlob(blob: Blob): Promise<{ img: HTMLImageElement; objectUrl: string }> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(blob)
    const img = new Image()
    img.onload = () => resolve({ img, objectUrl })
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      reject(new Error('IMAGE_LOAD_FAILED'))
    }
    img.src = objectUrl
  })
}

function drawToImageData(
  img: HTMLImageElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  dw: number,
  dh: number,
  bgColor: string
): ImageData | null {
  const canvas = document.createElement('canvas')
  canvas.width = dw
  canvas.height = dh
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return null
  ctx.fillStyle = bgColor
  ctx.fillRect(0, 0, dw, dh)
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, dw, dh)
  return ctx.getImageData(0, 0, dw, dh)
}

/**
 * Stretch grayscale contrast to help decode low-contrast or unevenly lit photos
 * of paper QR codes.
 */
function enhanceContrast(source: ImageData): ImageData {
  const { width, height, data } = source
  const out = new Uint8ClampedArray(data.length)
  let min = 255
  let max = 0

  for (let i = 0; i < data.length; i += 4) {
    const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]
    if (lum < min) min = lum
    if (lum > max) max = lum
  }

  const range = max - min || 1
  for (let i = 0; i < data.length; i += 4) {
    const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]
    const norm = ((lum - min) / range) * 255
    // Push toward black/white with a gentle S-curve around midtone
    const boosted = norm < 128 ? Math.max(0, norm * 0.75) : Math.min(255, 255 - (255 - norm) * 0.75)
    out[i] = boosted
    out[i + 1] = boosted
    out[i + 2] = boosted
    out[i + 3] = 255
  }

  return new ImageData(out, width, height)
}

/**
 * Local-mean adaptive threshold binarization for shadowed/unevenly lit photos.
 */
function adaptiveBinarize(source: ImageData): ImageData {
  const { width, height, data } = source
  const gray = new Uint8Array(width * height)
  for (let i = 0, p = 0; i < data.length; i += 4, p++) {
    gray[p] = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2])
  }

  // Build integral image for O(1) local box average
  const integral = new Float64Array((width + 1) * (height + 1))
  const stride = width + 1
  for (let y = 0; y < height; y++) {
    let rowSum = 0
    for (let x = 0; x < width; x++) {
      rowSum += gray[y * width + x]
      integral[(y + 1) * stride + (x + 1)] = integral[y * stride + (x + 1)] + rowSum
    }
  }

  const radius = Math.max(8, Math.round(Math.min(width, height) / 24))
  const out = new Uint8ClampedArray(data.length)
  for (let y = 0; y < height; y++) {
    const y0 = Math.max(0, y - radius)
    const y1 = Math.min(height - 1, y + radius)
    for (let x = 0; x < width; x++) {
      const x0 = Math.max(0, x - radius)
      const x1 = Math.min(width - 1, x + radius)
      const count = (x1 - x0 + 1) * (y1 - y0 + 1)
      const sum =
        integral[(y1 + 1) * stride + (x1 + 1)] -
        integral[y0 * stride + (x1 + 1)] -
        integral[(y1 + 1) * stride + x0] +
        integral[y0 * stride + x0]
      const mean = sum / count
      const val = gray[y * width + x] < mean * 0.92 ? 0 : 255
      const idx = (y * width + x) * 4
      out[idx] = val
      out[idx + 1] = val
      out[idx + 2] = val
      out[idx + 3] = 255
    }
  }

  return new ImageData(out, width, height)
}

function tryDecode(imageData: ImageData | null): QRCode | null {
  if (!imageData) return null
  return jsQR(imageData.data, imageData.width, imageData.height, {
    inversionAttempts: 'attemptBoth',
  })
}

/**
 * Decode a QR code from an already-loaded HTMLImageElement using jsQR.
 * Uses multi-scale, background composite, contrast boost, adaptive threshold,
 * and center-crop fallbacks to handle screenshots, transparent PNGs, inverted
 * codes, and slightly tilted phone photos.
 */
export function decodeQrFromImage(img: HTMLImageElement): QrDecodeResult | null {
  const natW = img.naturalWidth || img.width
  const natH = img.naturalHeight || img.height
  if (!natW || !natH) return null

  const maxDim = Math.max(natW, natH)

  // Build candidate target max dimensions (original capped at 1600, then downscaled for noisy phone photos)
  const targetDims: number[] = []
  const primaryDim = Math.min(maxDim, 1600)
  targetDims.push(primaryDim)
  if (maxDim > 1000) targetDims.push(1000)
  if (maxDim > 640) targetDims.push(640)
  if (maxDim < 320) targetDims.push(Math.min(maxDim * 2, 640))

  // Pass 1: Standard white-background composite across scales (with inversionAttempts: attemptBoth)
  let primaryData: ImageData | null = null
  for (const dim of targetDims) {
    const scale = dim / maxDim
    const dw = Math.max(1, Math.round(natW * scale))
    const dh = Math.max(1, Math.round(natH * scale))
    const data = drawToImageData(img, 0, 0, natW, natH, dw, dh, '#FFFFFF')
    if (!primaryData) primaryData = data
    const code = tryDecode(data)
    if (code && code.data) {
      return toResult(code, natW, natH)
    }
  }

  // Pass 2: Contrast enhancement & adaptive binarization (helps tilted/shadowed paper photos)
  const enhanceDim = Math.min(maxDim, 1000)
  const enhanceScale = enhanceDim / maxDim
  const ew = Math.max(1, Math.round(natW * enhanceScale))
  const eh = Math.max(1, Math.round(natH * enhanceScale))
  const baseEnhanceData =
    primaryData && primaryData.width === ew && primaryData.height === eh
      ? primaryData
      : drawToImageData(img, 0, 0, natW, natH, ew, eh, '#FFFFFF')

  if (baseEnhanceData) {
    const contrastCode = tryDecode(enhanceContrast(baseEnhanceData))
    if (contrastCode && contrastCode.data) {
      return toResult(contrastCode, natW, natH)
    }

    const binaryCode = tryDecode(adaptiveBinarize(baseEnhanceData))
    if (binaryCode && binaryCode.data) {
      return toResult(binaryCode, natW, natH)
    }
  }

  // Pass 3: Black-background composite (handles light-colored QR on transparent PNG)
  const blackBgData = drawToImageData(img, 0, 0, natW, natH, ew, eh, '#000000')
  const blackBgCode = tryDecode(blackBgData)
  if (blackBgCode && blackBgCode.data) {
    return toResult(blackBgCode, natW, natH)
  }

  // Pass 4: Center 75% crop (helps when QR is surrounded by busy poster/photo margins)
  const cropW = Math.round(natW * 0.75)
  const cropH = Math.round(natH * 0.75)
  const cropX = Math.round((natW - cropW) / 2)
  const cropY = Math.round((natH - cropH) / 2)
  const cropMax = Math.max(cropW, cropH)
  const cropScale = Math.min(cropMax, 1000) / cropMax
  const cw = Math.max(1, Math.round(cropW * cropScale))
  const ch = Math.max(1, Math.round(cropH * cropScale))
  const cropData = drawToImageData(img, cropX, cropY, cropW, cropH, cw, ch, '#FFFFFF')
  const cropCode = tryDecode(cropData) ?? (cropData ? tryDecode(adaptiveBinarize(cropData)) : null)
  if (cropCode && cropCode.data) {
    return toResult(cropCode, natW, natH)
  }

  return null
}

function toResult(code: QRCode, width: number, height: number): QrDecodeResult {
  const url = extractHttpUrl(code.data)
  return {
    text: code.data,
    isUrl: url !== null,
    url,
    width,
    height,
    location: code.location,
  }
}

/**
 * Generate a compact JPEG/PNG thumbnail data URL for the in-memory session history.
 */
export function createThumbnailDataUrl(img: HTMLImageElement, maxSize = 96): string {
  const natW = img.naturalWidth || img.width
  const natH = img.naturalHeight || img.height
  if (!natW || !natH) return ''
  const scale = Math.min(1, maxSize / Math.max(natW, natH))
  const w = Math.max(1, Math.round(natW * scale))
  const h = Math.max(1, Math.round(natH * scale))
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''
  ctx.fillStyle = '#FFFFFF'
  ctx.fillRect(0, 0, w, h)
  ctx.drawImage(img, 0, 0, w, h)
  return canvas.toDataURL('image/jpeg', 0.75)
}
