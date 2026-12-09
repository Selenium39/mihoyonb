'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Slider } from '@/components/ui/slider'
import {
  Crop,
  Download,
  FlipHorizontal2,
  ImagePlus,
  Loader2,
  RefreshCw,
  RotateCcw,
  RotateCw,
  ShieldCheck,
  Smartphone,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import type { Locale } from '@/lib/i18n'
import { trackToolExport, trackToolUse } from '@/lib/analytics'
import {
  ACCEPTED_IMAGE_INPUT,
  CROP_PRESETS,
  MAX_IMAGE_FILE_SIZE,
  computeInitialCropRect,
  downloadBlob,
  exportCroppedBlob,
  getExtensionForMime,
  getFileBaseName,
  inferOriginalOutputMime,
  isSupportedImageFile,
  loadImageElement,
  renderTransformedCanvas,
  type CropPreset,
  type CropPresetId,
  type CropRect,
  type LoadedImageInfo,
  type OutputMime,
  type RotationDegrees,
} from '@/lib/image-tools'
import { ToolSeoSections } from '@/components/image-tools/ToolSeoSections'
import { getImageCropCopy } from '@/app/zh/image-crop/copy'

type DragHandle = 'move' | 'nw' | 'ne' | 'sw' | 'se' | 'n' | 's' | 'e' | 'w'

interface DragState {
  handle: DragHandle
  pointerId: number
  startClientX: number
  startClientY: number
  startCrop: CropRect
  displayScale: number
}

const EXPORT_FORMATS: ReadonlyArray<{ value: OutputMime; label: string }> = [
  { value: 'image/png', label: 'PNG' },
  { value: 'image/jpeg', label: 'JPEG' },
  { value: 'image/webp', label: 'WebP' },
]

const FEATURE_ICONS = [Crop, Smartphone, RotateCw, ShieldCheck]

function computeDraggedCrop(
  handle: DragHandle,
  startCrop: CropRect,
  dx: number,
  dy: number,
  imgW: number,
  imgH: number,
  preset: CropPreset
): CropRect {
  if (handle === 'move') {
    const x = Math.max(0, Math.min(imgW - startCrop.width, Math.round(startCrop.x + dx)))
    const y = Math.max(0, Math.min(imgH - startCrop.height, Math.round(startCrop.y + dy)))
    return { x, y, width: startCrop.width, height: startCrop.height }
  }

  // 预设比例模式：严格对齐到比例的整数倍（0 像素误差）
  if (preset.ratioW && preset.ratioH) {
    const rw = preset.ratioW
    const rh = preset.ratioH

    if (handle === 'se' || handle === 'sw' || handle === 'ne' || handle === 'nw') {
      const anchorX =
        handle === 'se' || handle === 'ne' ? startCrop.x : startCrop.x + startCrop.width
      const anchorY =
        handle === 'se' || handle === 'sw' ? startCrop.y : startCrop.y + startCrop.height

      const availW = handle === 'se' || handle === 'ne' ? imgW - anchorX : anchorX
      const availH = handle === 'se' || handle === 'sw' ? imgH - anchorY : anchorY
      const maxK = Math.floor(Math.min(availW / rw, availH / rh))
      if (maxK < 1) return startCrop

      const rawW =
        handle === 'se' || handle === 'ne' ? startCrop.width + dx : startCrop.width - dx
      const rawH =
        handle === 'se' || handle === 'sw' ? startCrop.height + dy : startCrop.height - dy

      const rawK = Math.abs(dx / rw) >= Math.abs(dy / rh) ? rawW / rw : rawH / rh
      const k = Math.max(1, Math.min(maxK, Math.round(rawK)))
      const width = k * rw
      const height = k * rh

      const x = handle === 'se' || handle === 'ne' ? anchorX : anchorX - width
      const y = handle === 'se' || handle === 'sw' ? anchorY : anchorY - height
      return { x, y, width, height }
    }

    // 四条边手柄（按比例联动，另一轴居中并钳制在画布内）
    const cx = startCrop.x + startCrop.width / 2
    const cy = startCrop.y + startCrop.height / 2

    if (handle === 'e') {
      const anchorX = startCrop.x
      const maxK = Math.floor(Math.min((imgW - anchorX) / rw, imgH / rh))
      if (maxK < 1) return startCrop
      const k = Math.max(1, Math.min(maxK, Math.round((startCrop.width + dx) / rw)))
      const width = k * rw
      const height = k * rh
      const y = Math.max(0, Math.min(imgH - height, Math.round(cy - height / 2)))
      return { x: anchorX, y, width, height }
    }

    if (handle === 'w') {
      const anchorX = startCrop.x + startCrop.width
      const maxK = Math.floor(Math.min(anchorX / rw, imgH / rh))
      if (maxK < 1) return startCrop
      const k = Math.max(1, Math.min(maxK, Math.round((startCrop.width - dx) / rw)))
      const width = k * rw
      const height = k * rh
      const y = Math.max(0, Math.min(imgH - height, Math.round(cy - height / 2)))
      return { x: anchorX - width, y, width, height }
    }

    if (handle === 's') {
      const anchorY = startCrop.y
      const maxK = Math.floor(Math.min(imgW / rw, (imgH - anchorY) / rh))
      if (maxK < 1) return startCrop
      const k = Math.max(1, Math.min(maxK, Math.round((startCrop.height + dy) / rh)))
      const width = k * rw
      const height = k * rh
      const x = Math.max(0, Math.min(imgW - width, Math.round(cx - width / 2)))
      return { x, y: anchorY, width, height }
    }

    if (handle === 'n') {
      const anchorY = startCrop.y + startCrop.height
      const maxK = Math.floor(Math.min(imgW / rw, anchorY / rh))
      if (maxK < 1) return startCrop
      const k = Math.max(1, Math.min(maxK, Math.round((startCrop.height - dy) / rh)))
      const width = k * rw
      const height = k * rh
      const x = Math.max(0, Math.min(imgW - width, Math.round(cx - width / 2)))
      return { x, y: anchorY - height, width, height }
    }
  }

  // 自由裁剪模式
  const minSize = Math.min(16, imgW, imgH)
  let left = startCrop.x
  let top = startCrop.y
  let right = startCrop.x + startCrop.width
  let bottom = startCrop.y + startCrop.height

  if (handle.includes('w')) {
    left = Math.max(0, Math.min(right - minSize, Math.round(startCrop.x + dx)))
  }
  if (handle.includes('e')) {
    right = Math.min(imgW, Math.max(left + minSize, Math.round(startCrop.x + startCrop.width + dx)))
  }
  if (handle.includes('n')) {
    top = Math.max(0, Math.min(bottom - minSize, Math.round(startCrop.y + dy)))
  }
  if (handle.includes('s')) {
    bottom = Math.min(
      imgH,
      Math.max(top + minSize, Math.round(startCrop.y + startCrop.height + dy))
    )
  }

  return {
    x: left,
    y: top,
    width: Math.max(1, right - left),
    height: Math.max(1, bottom - top),
  }
}

export function ImageCropTool({ locale }: { locale: Locale }) {
  const copy = getImageCropCopy(locale)

  const [file, setFile] = useState<File | null>(null)
  const [loaded, setLoaded] = useState<LoadedImageInfo | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [isDragOver, setIsDragOver] = useState(false)

  const [presetId, setPresetId] = useState<CropPresetId>('free')
  const [rotation, setRotation] = useState<RotationDegrees>(0)
  const [flipH, setFlipH] = useState(false)
  const [crop, setCrop] = useState<CropRect>({ x: 0, y: 0, width: 0, height: 0 })

  const [format, setFormat] = useState<OutputMime>('image/png')
  const [quality, setQuality] = useState(0.92)
  const [isExporting, setIsExporting] = useState(false)
  const [exportError, setExportError] = useState<string | null>(null)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const loadedRef = useRef<LoadedImageInfo | null>(null)
  const transformedCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const displayCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const stageContainerRef = useRef<HTMLDivElement | null>(null)
  const dragRef = useRef<DragState | null>(null)

  const [stageSize, setStageSize] = useState<{ width: number; height: number }>({
    width: 0,
    height: 0,
  })
  const [transformedDims, setTransformedDims] = useState<{ width: number; height: number }>({
    width: 0,
    height: 0,
  })

  const preset = useMemo(
    () => CROP_PRESETS.find((p) => p.id === presetId) ?? CROP_PRESETS[0],
    [presetId]
  )

  useEffect(() => {
    trackToolUse('image_crop', 'open')
  }, [])

  useEffect(() => {
    return () => {
      loadedRef.current?.dispose()
      loadedRef.current = null
    }
  }, [])

  const handleIncomingFile = useCallback(
    async (incoming: File | undefined | null) => {
      if (!incoming) return
      setLoadError(null)
      setExportError(null)

      if (!isSupportedImageFile(incoming)) {
        setLoadError(copy.upload.errorInvalidType)
        return
      }
      if (incoming.size > MAX_IMAGE_FILE_SIZE) {
        setLoadError(copy.upload.errorTooLarge)
        return
      }

      try {
        const info = await loadImageElement(incoming)
        loadedRef.current?.dispose()
        loadedRef.current = info
        setFile(incoming)
        setLoaded(info)
        setRotation(0)
        setFlipH(false)
        setFormat(inferOriginalOutputMime(incoming))
      } catch {
        setLoadError(copy.upload.errorDecode)
      }
    },
    [copy.upload.errorDecode, copy.upload.errorInvalidType, copy.upload.errorTooLarge]
  )

  // 全局粘贴支持
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return
      }
      const items = e.clipboardData?.items
      if (!items) return
      for (let i = 0; i < items.length; i += 1) {
        const item = items[i]
        if (item.kind === 'file' && item.type.startsWith('image/')) {
          const f = item.getAsFile()
          if (f) {
            e.preventDefault()
            void handleIncomingFile(f)
            return
          }
        }
      }
    }
    window.addEventListener('paste', handlePaste)
    return () => window.removeEventListener('paste', handlePaste)
  }, [handleIncomingFile])

  // 当图片、旋转或翻转变化时，重新渲染离屏变换 Canvas 并初始化裁剪框
  useEffect(() => {
    if (!loaded) {
      transformedCanvasRef.current = null
      setTransformedDims({ width: 0, height: 0 })
      setCrop({ x: 0, y: 0, width: 0, height: 0 })
      return
    }

    const canvas = renderTransformedCanvas(
      loaded.img,
      loaded.width,
      loaded.height,
      rotation,
      flipH
    )
    transformedCanvasRef.current = canvas
    setTransformedDims({ width: canvas.width, height: canvas.height })
    setCrop(computeInitialCropRect(canvas.width, canvas.height, preset))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, rotation, flipH])

  // 当预设比例变化时，按新比例重置居中裁剪框
  const handleSelectPreset = (nextId: CropPresetId) => {
    setPresetId(nextId)
    const nextPreset = CROP_PRESETS.find((p) => p.id === nextId) ?? CROP_PRESETS[0]
    if (transformedDims.width > 0 && transformedDims.height > 0) {
      setCrop(computeInitialCropRect(transformedDims.width, transformedDims.height, nextPreset))
    }
  }

  // 计算画布显示尺寸（响应式适配容器宽度与最大高度）
  const updateStageSize = useCallback(() => {
    const container = stageContainerRef.current
    if (!container || transformedDims.width === 0 || transformedDims.height === 0) return

    const maxW = Math.max(240, container.clientWidth)
    const maxH = typeof window !== 'undefined' && window.innerWidth < 640 ? 360 : 520
    const scale = Math.min(maxW / transformedDims.width, maxH / transformedDims.height, 1)
    setStageSize({
      width: Math.max(1, Math.round(transformedDims.width * scale)),
      height: Math.max(1, Math.round(transformedDims.height * scale)),
    })
  }, [transformedDims.height, transformedDims.width])

  useEffect(() => {
    updateStageSize()
    const observer = new ResizeObserver(() => updateStageSize())
    if (stageContainerRef.current) {
      observer.observe(stageContainerRef.current)
    }
    return () => observer.disconnect()
  }, [updateStageSize])

  // 将变换后的图像绘制到可见 Canvas 上
  useEffect(() => {
    const srcCanvas = transformedCanvasRef.current
    const dstCanvas = displayCanvasRef.current
    if (!srcCanvas || !dstCanvas || stageSize.width === 0 || stageSize.height === 0) return

    const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1
    dstCanvas.width = Math.round(stageSize.width * dpr)
    dstCanvas.height = Math.round(stageSize.height * dpr)
    const ctx = dstCanvas.getContext('2d')
    if (!ctx) return

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, stageSize.width, stageSize.height)
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(srcCanvas, 0, 0, stageSize.width, stageSize.height)
  }, [stageSize, transformedDims, rotation, flipH, loaded])

  const displayScale =
    transformedDims.width > 0 && stageSize.width > 0
      ? stageSize.width / transformedDims.width
      : 1

  // Pointer Events 拖拽（桌面鼠标 + 移动端触屏统一支持）
  const startDrag = (handle: DragHandle) => (e: React.PointerEvent) => {
    if (transformedDims.width === 0 || transformedDims.height === 0) return
    e.preventDefault()
    e.stopPropagation()
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    dragRef.current = {
      handle,
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startCrop: crop,
      displayScale,
    }
  }

  const onPointerMove = (e: React.PointerEvent) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== e.pointerId) return
    e.preventDefault()

    const dxImg = (e.clientX - drag.startClientX) / drag.displayScale
    const dyImg = (e.clientY - drag.startClientY) / drag.displayScale

    const next = computeDraggedCrop(
      drag.handle,
      drag.startCrop,
      dxImg,
      dyImg,
      transformedDims.width,
      transformedDims.height,
      preset
    )
    setCrop(next)
  }

  const endDrag = (e: React.PointerEvent) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== e.pointerId) return
    dragRef.current = null
    if ((e.currentTarget as HTMLElement).hasPointerCapture(e.pointerId)) {
      ;(e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId)
    }
  }

  const handleRotate = (delta: 90 | -90) => {
    setRotation((prev) => (((prev + delta) % 360) + 360) % 360 as RotationDegrees)
  }

  const handleResetCrop = () => {
    if (transformedDims.width > 0 && transformedDims.height > 0) {
      setCrop(computeInitialCropRect(transformedDims.width, transformedDims.height, preset))
    }
  }

  const handleClear = () => {
    loadedRef.current?.dispose()
    loadedRef.current = null
    setFile(null)
    setLoaded(null)
    setLoadError(null)
    setExportError(null)
    setRotation(0)
    setFlipH(false)
  }

  const handleExport = async () => {
    const srcCanvas = transformedCanvasRef.current
    if (!srcCanvas || !file || crop.width <= 0 || crop.height <= 0) return
    setIsExporting(true)
    setExportError(null)
    try {
      const blob = await exportCroppedBlob(srcCanvas, crop, format, quality)
      const ext = getExtensionForMime(format)
      const base = getFileBaseName(file.name)
      downloadBlob(blob, `${base}-cropped.${ext}`)
      trackToolUse('image_crop', 'crop', { preset: presetId, rotation, flipH })
      trackToolExport('image_crop', 'single', { format, preset: presetId })
    } catch {
      setExportError(copy.settings.exportError)
    } finally {
      setIsExporting(false)
    }
  }

  const showQuality = format === 'image/jpeg' || format === 'image/webp'

  // 裁剪框在显示画布上的像素位置
  const boxLeft = crop.x * displayScale
  const boxTop = crop.y * displayScale
  const boxW = crop.width * displayScale
  const boxH = crop.height * displayScale

  return (
    <div className="bg-background min-h-screen">
      <div className="container mx-auto py-8 px-4">
        {/* 标题区 */}
        <div className="mb-8 text-center">
          <div className="flex items-center justify-center gap-3 mb-4 flex-wrap">
            <h1 className="text-3xl md:text-4xl font-bold text-foreground">
              {copy.hero.title}
            </h1>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-3 py-1 text-xs text-emerald-600 dark:text-emerald-400">
              <ShieldCheck size={13} />
              {copy.hero.badge}
            </span>
          </div>
          <p className="text-base md:text-lg text-muted-foreground max-w-2xl mx-auto">
            {copy.hero.intro}
          </p>
        </div>

        {/* 主工作区 */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* 左侧：裁剪与导出控制 */}
          <div className="col-span-1 lg:col-span-4 order-2 lg:order-1">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <SlidersHorizontal size={18} />
                  {copy.settings.cardTitle}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                {/* 比例预设 */}
                <div className="space-y-2">
                  <label className="text-sm font-medium block">
                    {copy.settings.ratioLabel}
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {CROP_PRESETS.map((p) => (
                      <Button
                        key={p.id}
                        type="button"
                        size="sm"
                        variant={presetId === p.id ? 'default' : 'outline'}
                        className="text-xs px-2"
                        onClick={() => handleSelectPreset(p.id)}
                      >
                        {p.id === 'free' ? copy.settings.freeLabel : p.label}
                      </Button>
                    ))}
                  </div>
                </div>

                {/* 旋转与翻转 */}
                <div className="space-y-2 pt-1 border-t">
                  <label className="text-sm font-medium block">
                    {copy.settings.transformLabel}
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={!loaded}
                      onClick={() => handleRotate(-90)}
                    >
                      <RotateCcw size={14} className="mr-1.5" />
                      {copy.settings.rotateLeft}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={!loaded}
                      onClick={() => handleRotate(90)}
                    >
                      <RotateCw size={14} className="mr-1.5" />
                      {copy.settings.rotateRight}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={flipH ? 'default' : 'outline'}
                      disabled={!loaded}
                      onClick={() => setFlipH((prev) => !prev)}
                    >
                      <FlipHorizontal2 size={14} className="mr-1.5" />
                      {copy.settings.flipH}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={!loaded}
                      onClick={handleResetCrop}
                    >
                      <RefreshCw size={14} className="mr-1.5" />
                      {copy.settings.resetCrop}
                    </Button>
                  </div>
                </div>

                {/* 导出格式与质量 */}
                <div className="space-y-3 pt-1 border-t">
                  <div className="space-y-2">
                    <label className="text-sm font-medium block">
                      {copy.settings.formatLabel}
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {EXPORT_FORMATS.map((opt) => (
                        <Button
                          key={opt.value}
                          type="button"
                          size="sm"
                          variant={format === opt.value ? 'default' : 'outline'}
                          onClick={() => setFormat(opt.value)}
                        >
                          {opt.label}
                        </Button>
                      ))}
                    </div>
                  </div>

                  {showQuality && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <label className="font-medium">{copy.settings.qualityLabel}</label>
                        <span className="font-mono text-xs text-muted-foreground">
                          {Math.round(quality * 100)}%
                        </span>
                      </div>
                      <Slider
                        value={[Math.round(quality * 100)]}
                        min={10}
                        max={100}
                        step={1}
                        onValueChange={([v]) => setQuality(v / 100)}
                      />
                    </div>
                  )}

                  <Button
                    type="button"
                    className="w-full"
                    disabled={!loaded || isExporting || crop.width <= 0}
                    onClick={() => void handleExport()}
                  >
                    {isExporting ? (
                      <>
                        <Loader2 size={16} className="mr-2 animate-spin" />
                        {copy.settings.exporting}
                      </>
                    ) : (
                      <>
                        <Download size={16} className="mr-2" />
                        {copy.settings.downloadBtn}
                      </>
                    )}
                  </Button>

                  {exportError && (
                    <p role="alert" className="text-xs text-destructive">
                      {exportError}
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* 右侧：上传 / 交互裁剪画布 */}
          <div className="col-span-1 lg:col-span-8 order-1 lg:order-2">
            <Card>
              <CardContent className="p-4 sm:p-5 space-y-4">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept={ACCEPTED_IMAGE_INPUT}
                  className="hidden"
                  onChange={(e) => {
                    void handleIncomingFile(e.target.files?.[0])
                    e.target.value = ''
                  }}
                />

                {!loaded ? (
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => fileInputRef.current?.click()}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        fileInputRef.current?.click()
                      }
                    }}
                    onDragOver={(e) => {
                      e.preventDefault()
                      setIsDragOver(true)
                    }}
                    onDragLeave={(e) => {
                      e.preventDefault()
                      setIsDragOver(false)
                    }}
                    onDrop={(e) => {
                      e.preventDefault()
                      setIsDragOver(false)
                      void handleIncomingFile(e.dataTransfer.files?.[0])
                    }}
                    className={`rounded-xl border-2 border-dashed px-6 py-14 text-center cursor-pointer transition-colors ${
                      isDragOver
                        ? 'border-primary bg-primary/5'
                        : 'border-muted-foreground/25 hover:border-primary/60 hover:bg-muted/30'
                    }`}
                  >
                    <div className="flex flex-col items-center justify-center gap-2">
                      <div className="rounded-full bg-primary/10 p-3 text-primary">
                        <ImagePlus size={28} />
                      </div>
                      <p className="text-sm sm:text-base font-medium text-foreground">
                        {copy.upload.idleTitle}
                      </p>
                      <p className="text-xs text-muted-foreground">{copy.upload.idleHint}</p>
                      <p className="text-[11px] text-muted-foreground/80">
                        {copy.upload.pasteHint}
                      </p>
                    </div>
                  </div>
                ) : (
                  <>
                    {/* 顶部信息栏：实时输出像素尺寸 + 更换/清除 */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b">
                      <div className="flex items-center gap-3 flex-wrap text-xs">
                        <span className="inline-flex items-center gap-1.5 rounded-md bg-primary/10 px-2.5 py-1 font-mono font-semibold text-primary">
                          <span>{copy.canvas.outputSizeLabel}:</span>
                          <span data-testid="crop-output-dimensions">
                            {crop.width} × {crop.height} px
                          </span>
                        </span>
                        <span className="text-muted-foreground font-mono">
                          {copy.canvas.originalSizeLabel}: {transformedDims.width} ×{' '}
                          {transformedDims.height} px
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => fileInputRef.current?.click()}
                        >
                          {copy.upload.reselect}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={handleClear}
                        >
                          <X size={14} className="mr-1" />
                          {copy.upload.clear}
                        </Button>
                      </div>
                    </div>

                    {/* 交互裁剪舞台 */}
                    <div
                      ref={stageContainerRef}
                      className="w-full flex items-center justify-center rounded-lg bg-muted/40 p-2 sm:p-4 overflow-hidden select-none"
                    >
                      <div
                        className="relative touch-none select-none overflow-hidden shadow-sm"
                        style={{
                          width: stageSize.width,
                          height: stageSize.height,
                        }}
                      >
                        {/* 底层可见 Canvas */}
                        <canvas
                          ref={displayCanvasRef}
                          style={{
                            width: stageSize.width,
                            height: stageSize.height,
                          }}
                          className="block"
                        />

                        {/* 暗色遮罩（四周） */}
                        <div
                          className="pointer-events-none absolute inset-0 bg-black/50"
                          style={{
                            clipPath: `polygon(
                              0% 0%, 100% 0%, 100% 100%, 0% 100%, 0% 0%,
                              ${boxLeft}px ${boxTop}px,
                              ${boxLeft}px ${boxTop + boxH}px,
                              ${boxLeft + boxW}px ${boxTop + boxH}px,
                              ${boxLeft + boxW}px ${boxTop}px,
                              ${boxLeft}px ${boxTop}px
                            )`,
                          }}
                        />

                        {/* 可拖拽裁剪框 */}
                        <div
                          role="presentation"
                          data-testid="crop-box"
                          onPointerDown={startDrag('move')}
                          onPointerMove={onPointerMove}
                          onPointerUp={endDrag}
                          onPointerCancel={endDrag}
                          style={{
                            left: boxLeft,
                            top: boxTop,
                            width: boxW,
                            height: boxH,
                          }}
                          className="absolute border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.4)] cursor-move touch-none"
                        >
                          {/* 三分参考线 */}
                          <div className="pointer-events-none absolute inset-0">
                            <div className="absolute left-1/3 top-0 bottom-0 w-px bg-white/40" />
                            <div className="absolute left-2/3 top-0 bottom-0 w-px bg-white/40" />
                            <div className="absolute top-1/3 left-0 right-0 h-px bg-white/40" />
                            <div className="absolute top-2/3 left-0 right-0 h-px bg-white/40" />
                          </div>

                          {/* 4 个角手柄（扩大触控命中区） */}
                          {(
                            [
                              {
                                id: 'nw',
                                pos: '-top-3 -left-3 cursor-nwse-resize',
                                dot: 'top-1.5 left-1.5',
                              },
                              {
                                id: 'ne',
                                pos: '-top-3 -right-3 cursor-nesw-resize',
                                dot: 'top-1.5 right-1.5',
                              },
                              {
                                id: 'sw',
                                pos: '-bottom-3 -left-3 cursor-nesw-resize',
                                dot: 'bottom-1.5 left-1.5',
                              },
                              {
                                id: 'se',
                                pos: '-bottom-3 -right-3 cursor-nwse-resize',
                                dot: 'bottom-1.5 right-1.5',
                              },
                            ] as const
                          ).map((h) => (
                            <div
                              key={h.id}
                              data-testid={`crop-handle-${h.id}`}
                              onPointerDown={startDrag(h.id)}
                              onPointerMove={onPointerMove}
                              onPointerUp={endDrag}
                              onPointerCancel={endDrag}
                              className={`absolute h-7 w-7 touch-none ${h.pos}`}
                            >
                              <span
                                className={`pointer-events-none absolute h-3.5 w-3.5 rounded-sm bg-white border border-black/60 shadow ${h.dot}`}
                              />
                            </div>
                          ))}

                          {/* 4 个边中点手柄 */}
                          {(
                            [
                              {
                                id: 'n',
                                pos: '-top-2.5 left-1/2 -translate-x-1/2 h-5 w-10 cursor-ns-resize',
                                bar: 'top-2 left-1/2 -translate-x-1/2 h-1 w-6',
                              },
                              {
                                id: 's',
                                pos: '-bottom-2.5 left-1/2 -translate-x-1/2 h-5 w-10 cursor-ns-resize',
                                bar: 'bottom-2 left-1/2 -translate-x-1/2 h-1 w-6',
                              },
                              {
                                id: 'w',
                                pos: '-left-2.5 top-1/2 -translate-y-1/2 w-5 h-10 cursor-ew-resize',
                                bar: 'left-2 top-1/2 -translate-y-1/2 w-1 h-6',
                              },
                              {
                                id: 'e',
                                pos: '-right-2.5 top-1/2 -translate-y-1/2 w-5 h-10 cursor-ew-resize',
                                bar: 'right-2 top-1/2 -translate-y-1/2 w-1 h-6',
                              },
                            ] as const
                          ).map((h) => (
                            <div
                              key={h.id}
                              data-testid={`crop-handle-${h.id}`}
                              onPointerDown={startDrag(h.id)}
                              onPointerMove={onPointerMove}
                              onPointerUp={endDrag}
                              onPointerCancel={endDrag}
                              className={`absolute touch-none ${h.pos}`}
                            >
                              <span
                                className={`pointer-events-none absolute rounded-full bg-white border border-black/50 shadow ${h.bar}`}
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    <p className="text-xs text-center text-muted-foreground">
                      {copy.canvas.dragHint}
                    </p>
                  </>
                )}

                {loadError && (
                  <p role="alert" className="text-xs text-destructive text-center">
                    {loadError}
                  </p>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* SEO 内容区 */}
        <ToolSeoSections seo={copy.seo} featureIcons={FEATURE_ICONS} />
      </div>
    </div>
  )
}
