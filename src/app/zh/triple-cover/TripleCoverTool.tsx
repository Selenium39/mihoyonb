'use client'

import Link from 'next/link'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Slider } from '@/components/ui/slider'
import { trackToolExport } from '@/lib/analytics'
import { localizedPath, type Locale } from '@/lib/i18n'
import {
  downloadBlob,
  formatBytes,
  getFileBaseName,
  loadImageFile,
  type LoadedImage,
  type SliceRect,
} from '@/lib/image-split'
import {
  buildTriplePanelFilename,
  clampTransform,
  computeFrameDimensions,
  computeImageDrawRect,
  computeTripleSlices,
  DEFAULT_TRANSFORM,
  detectExportFormat,
  MAX_ZOOM,
  MIN_ZOOM,
  renderAllTriplePanelBlobs,
  renderTriplePanelBlob,
  TRIPLE_COVER_PRESETS,
  zoomAroundPoint,
  type TripleCoverFormat,
  type TripleCoverPresetId,
  type ViewTransform,
} from '@/lib/triple-cover'
import {
  ArrowRight,
  Columns,
  Download,
  FileArchive,
  ImagePlus,
  Loader2,
  Move,
  RefreshCw,
  RotateCcw,
  Scissors,
  ShieldCheck,
  Sparkles,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import { getTripleCoverCopy } from './copy'

const EXPORT_FORMATS: ReadonlyArray<{ value: TripleCoverFormat; label: string }> = [
  { value: 'png', label: 'PNG' },
  { value: 'jpeg', label: 'JPEG' },
]

const FEATURE_ICONS = [Columns, Move, Sparkles, ShieldCheck]

function localizeError(
  error: unknown,
  fallback: string,
  libErrors: Readonly<Record<string, string>>
): string {
  if (!(error instanceof Error)) return fallback
  return libErrors[error.message] ?? error.message
}

interface PointerPoint {
  x: number
  y: number
}

export interface TripleCoverToolProps {
  locale: Locale
}

export default function TripleCoverTool({ locale }: TripleCoverToolProps) {
  const copy = getTripleCoverCopy(locale)

  const [file, setFile] = useState<File | null>(null)
  const [image, setImage] = useState<LoadedImage | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [isDragOver, setIsDragOver] = useState(false)

  // 画幅预设与取景变换
  const [preset, setPreset] = useState<TripleCoverPresetId>('16:9')
  const [transform, setTransform] = useState<ViewTransform>(DEFAULT_TRANSFORM)

  // 导出设置
  const [format, setFormat] = useState<TripleCoverFormat>('png')
  const [quality, setQuality] = useState(0.92)
  const [isZipping, setIsZipping] = useState(false)
  const [downloadingIndex, setDownloadingIndex] = useState<number | null>(null)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const imageRef = useRef<LoadedImage | null>(null)
  const stageWrapperRef = useRef<HTMLDivElement>(null)
  const stageCanvasRef = useRef<HTMLCanvasElement>(null)
  const panelCanvasRefs = useRef<Array<HTMLCanvasElement | null>>([null, null, null])

  // 指针交互状态（支持鼠标拖拽、单指平移、双指缩放）
  const activePointersRef = useRef<Map<number, PointerPoint>>(new Map())
  const pinchStateRef = useRef<{
    distance: number
    midX: number
    midY: number
    startTransform: ViewTransform
  } | null>(null)
  const dragLastRef = useRef<PointerPoint | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [stageTick, setStageTick] = useState(0)

  const applyImage = (next: LoadedImage | null) => {
    imageRef.current?.dispose()
    imageRef.current = next
    setImage(next)
  }

  useEffect(() => {
    return () => {
      imageRef.current?.dispose()
    }
  }, [])

  // 解码上传图片
  useEffect(() => {
    if (!file) {
      applyImage(null)
      return
    }
    let cancelled = false
    setLoadError(null)
    loadImageFile(file)
      .then((loaded) => {
        if (cancelled) {
          loaded.dispose()
          return
        }
        applyImage(loaded)
        setTransform(DEFAULT_TRANSFORM)
        setFormat(detectExportFormat(file))
      })
      .catch((error) => {
        if (cancelled) return
        setLoadError(localizeError(error, copy.errors.decodeFailed, copy.errors.libErrors))
      })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file])

  const frame = useMemo(() => {
    if (!image) return { width: 0, height: 0 }
    return computeFrameDimensions(image.width, image.height, preset)
  }, [image, preset])

  const slices = useMemo<SliceRect[]>(() => {
    if (!frame.width || !frame.height) return []
    return computeTripleSlices(frame.width, frame.height)
  }, [frame.width, frame.height])

  const clampedTransform = useMemo(() => {
    if (!image || !frame.width || !frame.height) return DEFAULT_TRANSFORM
    return clampTransform(image.width, image.height, frame.width, frame.height, transform)
  }, [image, frame.width, frame.height, transform])

  // 监听画布容器尺寸变化，触发重绘
  useEffect(() => {
    const el = stageWrapperRef.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => {
      setStageTick((n) => n + 1)
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [image, preset])

  // 绘制主取景画布（带三等分竖线引导）与下方 3 个实时分格预览画布
  useEffect(() => {
    if (!image || !frame.width || !frame.height || slices.length !== 3) return

    const drawRect = computeImageDrawRect(
      image.width,
      image.height,
      frame.width,
      frame.height,
      clampedTransform
    )

    // 1) 主交互画布
    const stageCanvas = stageCanvasRef.current
    if (stageCanvas) {
      const rect = stageCanvas.getBoundingClientRect()
      const cssW = Math.max(1, Math.round(rect.width))
      const cssH = Math.max(1, Math.round(rect.height))
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const targetW = Math.max(1, Math.round(cssW * dpr))
      const targetH = Math.max(1, Math.round(cssH * dpr))

      if (stageCanvas.width !== targetW || stageCanvas.height !== targetH) {
        stageCanvas.width = targetW
        stageCanvas.height = targetH
      }

      const ctx = stageCanvas.getContext('2d')
      if (ctx) {
        ctx.clearRect(0, 0, targetW, targetH)
        const scaleX = targetW / frame.width
        const scaleY = targetH / frame.height

        ctx.imageSmoothingEnabled = true
        ctx.imageSmoothingQuality = 'high'
        ctx.drawImage(
          image.source,
          drawRect.dx * scaleX,
          drawRect.dy * scaleY,
          drawRect.dw * scaleX,
          drawRect.dh * scaleY
        )

        // 绘制两条三等分竖线（深色描边 + 亮白虚线，深浅背景都清晰可见）
        const dividerXs = [slices[1].sx * scaleX, slices[2].sx * scaleX]
        for (const x of dividerXs) {
          const lineX = Math.round(x) + 0.5
          ctx.save()
          ctx.beginPath()
          ctx.moveTo(lineX, 0)
          ctx.lineTo(lineX, targetH)
          ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)'
          ctx.lineWidth = Math.max(2, 2.5 * dpr)
          ctx.stroke()

          ctx.beginPath()
          ctx.moveTo(lineX, 0)
          ctx.lineTo(lineX, targetH)
          ctx.setLineDash([8 * dpr, 5 * dpr])
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)'
          ctx.lineWidth = Math.max(1.25, 1.5 * dpr)
          ctx.stroke()
          ctx.restore()
        }
      }
    }

    // 2) 三格成图实时预览画布
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    slices.forEach((slice, idx) => {
      const panelCanvas = panelCanvasRefs.current[idx]
      if (!panelCanvas) return
      const rect = panelCanvas.getBoundingClientRect()
      const cssW = Math.max(1, Math.round(rect.width))
      const cssH = Math.max(1, Math.round(rect.height))
      const targetW = Math.max(1, Math.round(cssW * dpr))
      const targetH = Math.max(1, Math.round(cssH * dpr))
      if (panelCanvas.width !== targetW || panelCanvas.height !== targetH) {
        panelCanvas.width = targetW
        panelCanvas.height = targetH
      }
      const ctx = panelCanvas.getContext('2d')
      if (!ctx) return
      ctx.clearRect(0, 0, targetW, targetH)
      if (format === 'jpeg') {
        ctx.fillStyle = '#FFFFFF'
        ctx.fillRect(0, 0, targetW, targetH)
      }
      const scaleX = targetW / slice.sw
      const scaleY = targetH / slice.sh
      ctx.imageSmoothingEnabled = true
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(
        image.source,
        (drawRect.dx - slice.sx) * scaleX,
        (drawRect.dy - slice.sy) * scaleY,
        drawRect.dw * scaleX,
        drawRect.dh * scaleY
      )
    })
  }, [image, frame.width, frame.height, slices, clampedTransform, format, stageTick])

  // 滚轮缩放（注册为 non-passive，避免触发页面滚动）
  useEffect(() => {
    const canvas = stageCanvasRef.current
    if (!canvas || !image || !frame.width || !frame.height) return

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault()
      const rect = canvas.getBoundingClientRect()
      if (rect.width <= 0 || rect.height <= 0) return

      const focalX = ((e.clientX - rect.left) / rect.width - 0.5) * frame.width
      const focalY = ((e.clientY - rect.top) / rect.height - 0.5) * frame.height
      const zoomFactor = e.deltaY < 0 ? 1.1 : 1 / 1.1

      setTransform((prev) =>
        zoomAroundPoint(
          image.width,
          image.height,
          frame.width,
          frame.height,
          prev,
          prev.zoom * zoomFactor,
          focalX,
          focalY
        )
      )
    }

    canvas.addEventListener('wheel', handleWheel, { passive: false })
    return () => {
      canvas.removeEventListener('wheel', handleWheel)
    }
  }, [image, frame.width, frame.height])

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (!image || !frame.width || !frame.height) return
      e.currentTarget.setPointerCapture(e.pointerId)
      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY })

      const points = Array.from(activePointersRef.current.values())
      if (points.length === 1) {
        dragLastRef.current = { x: e.clientX, y: e.clientY }
        pinchStateRef.current = null
        setIsDragging(true)
      } else if (points.length === 2) {
        const [p1, p2] = points
        const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y)
        pinchStateRef.current = {
          distance: Math.max(1, dist),
          midX: (p1.x + p2.x) / 2,
          midY: (p1.y + p2.y) / 2,
          startTransform: clampedTransform,
        }
        dragLastRef.current = null
        setIsDragging(true)
      }
    },
    [image, frame.width, frame.height, clampedTransform]
  )

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (!image || !frame.width || !frame.height) return
      if (!activePointersRef.current.has(e.pointerId)) return

      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
      const canvas = stageCanvasRef.current
      if (!canvas) return
      const rect = canvas.getBoundingClientRect()
      if (rect.width <= 0 || rect.height <= 0) return

      const points = Array.from(activePointersRef.current.values())

      // 双指捏合缩放 + 平移
      if (points.length >= 2 && pinchStateRef.current) {
        const [p1, p2] = points
        const currentDist = Math.max(1, Math.hypot(p2.x - p1.x, p2.y - p1.y))
        const currentMidX = (p1.x + p2.x) / 2
        const currentMidY = (p1.y + p2.y) / 2
        const pinch = pinchStateRef.current

        const scaleRatio = currentDist / pinch.distance
        const focalX = ((pinch.midX - rect.left) / rect.width - 0.5) * frame.width
        const focalY = ((pinch.midY - rect.top) / rect.height - 0.5) * frame.height

        const zoomed = zoomAroundPoint(
          image.width,
          image.height,
          frame.width,
          frame.height,
          pinch.startTransform,
          pinch.startTransform.zoom * scaleRatio,
          focalX,
          focalY
        )

        const panDx = ((currentMidX - pinch.midX) / rect.width) * frame.width
        const panDy = ((currentMidY - pinch.midY) / rect.height) * frame.height

        setTransform(
          clampTransform(image.width, image.height, frame.width, frame.height, {
            zoom: zoomed.zoom,
            offsetX: zoomed.offsetX + panDx,
            offsetY: zoomed.offsetY + panDy,
          })
        )
        return
      }

      // 单指 / 鼠标拖拽平移
      if (points.length === 1 && dragLastRef.current) {
        const dxCss = e.clientX - dragLastRef.current.x
        const dyCss = e.clientY - dragLastRef.current.y
        dragLastRef.current = { x: e.clientX, y: e.clientY }

        const dxFrame = (dxCss / rect.width) * frame.width
        const dyFrame = (dyCss / rect.height) * frame.height

        setTransform((prev) =>
          clampTransform(image.width, image.height, frame.width, frame.height, {
            zoom: prev.zoom,
            offsetX: prev.offsetX + dxFrame,
            offsetY: prev.offsetY + dyFrame,
          })
        )
      }
    },
    [image, frame.width, frame.height]
  )

  const handlePointerEnd = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    activePointersRef.current.delete(e.pointerId)
    const remaining = Array.from(activePointersRef.current.values())
    if (remaining.length === 1) {
      dragLastRef.current = { x: remaining[0].x, y: remaining[0].y }
      pinchStateRef.current = null
    } else if (remaining.length === 0) {
      dragLastRef.current = null
      pinchStateRef.current = null
      setIsDragging(false)
    }
  }, [])

  const handleZoomChange = (nextZoom: number) => {
    if (!image || !frame.width || !frame.height) return
    setTransform((prev) =>
      zoomAroundPoint(image.width, image.height, frame.width, frame.height, prev, nextZoom, 0, 0)
    )
  }

  const handlePresetChange = (nextPreset: TripleCoverPresetId) => {
    setPreset(nextPreset)
    if (image) {
      const nextFrame = computeFrameDimensions(image.width, image.height, nextPreset)
      setTransform((prev) =>
        clampTransform(image.width, image.height, nextFrame.width, nextFrame.height, prev)
      )
    }
  }

  const handleFile = (next: File | null | undefined) => {
    if (!next) return
    if (!next.type.startsWith('image/')) {
      setLoadError(copy.errors.invalidType)
      return
    }
    setActionError(null)
    setFile(next)
  }

  const clearFile = () => {
    setFile(null)
    setLoadError(null)
    setActionError(null)
    setTransform(DEFAULT_TRANSFORM)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handleDownloadPanel = async (rect: SliceRect) => {
    if (!image || !file || !frame.width || !frame.height || isZipping) return
    setActionError(null)
    setDownloadingIndex(rect.index)
    try {
      const blob = await renderTriplePanelBlob(
        image.source,
        image.width,
        image.height,
        frame.width,
        frame.height,
        clampedTransform,
        rect,
        format,
        quality
      )
      const base = getFileBaseName(file.name)
      downloadBlob(blob, buildTriplePanelFilename(base, rect.index, format))
      trackToolExport('triple_cover', 'single', { format, preset, panel: rect.index })
    } catch (error) {
      setActionError(localizeError(error, copy.errors.exportFailed, copy.errors.libErrors))
    } finally {
      setDownloadingIndex(null)
    }
  }

  const handleDownloadZip = async () => {
    if (!image || !file || !frame.width || !frame.height || slices.length !== 3 || isZipping) return
    setIsZipping(true)
    setActionError(null)
    try {
      const [{ default: JSZip }, panels] = await Promise.all([
        import('jszip'),
        renderAllTriplePanelBlobs(
          image.source,
          image.width,
          image.height,
          frame.width,
          frame.height,
          clampedTransform,
          slices,
          format,
          quality
        ),
      ])
      const zip = new JSZip()
      const base = getFileBaseName(file.name)
      for (const { rect, blob } of panels) {
        zip.file(buildTriplePanelFilename(base, rect.index, format), blob)
      }
      const zipBlob = await zip.generateAsync({ type: 'blob' })
      downloadBlob(zipBlob, copy.fileNames.zip(base))
      trackToolExport('triple_cover', 'zip', { format, preset, count: slices.length })
    } catch (error) {
      setActionError(localizeError(error, copy.errors.zipFailed, copy.errors.libErrors))
    } finally {
      setIsZipping(false)
    }
  }

  const baseName = file ? getFileBaseName(file.name) : ''
  const panelWidths = slices.map((s) => s.sw)
  const isDefaultView =
    clampedTransform.zoom === 1 &&
    Math.abs(clampedTransform.offsetX) < 0.5 &&
    Math.abs(clampedTransform.offsetY) < 0.5

  // 限制竖版 3:4 预设下的画布最大宽度，避免竖向占满整屏
  const stageMaxWidthStyle =
    frame.width && frame.height
      ? {
          aspectRatio: `${frame.width} / ${frame.height}`,
          maxWidth: frame.height > frame.width ? '360px' : '100%',
        }
      : undefined

  return (
    <div className="bg-background min-h-screen">
      <div className="container mx-auto py-8 px-4">
        {/* 标题区 */}
        <div className="mb-8 text-center">
          <div className="flex items-center justify-center gap-3 mb-4 flex-wrap">
            <h1 className="text-3xl md:text-4xl font-bold text-foreground">{copy.hero.title}</h1>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-3 py-1 text-xs text-emerald-600 dark:text-emerald-400">
              <ShieldCheck size={13} />
              {copy.hero.badge}
            </span>
          </div>
          <p className="text-base md:text-lg text-muted-foreground max-w-2xl mx-auto">
            {copy.hero.intro}
          </p>
        </div>

        {/* 工具主工作区 */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-start">
          {/* 左侧：比例预设、缩放与导出设置 */}
          <div className="col-span-1 lg:col-span-4 order-2 lg:order-1">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Columns size={18} />
                  {copy.settings.cardTitle}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                {/* 比例预设 */}
                <div className="space-y-2">
                  <label className="text-sm font-medium">{copy.settings.presetLabel}</label>
                  <div className="grid grid-cols-3 gap-2">
                    {TRIPLE_COVER_PRESETS.map((item) => (
                      <Button
                        key={item.id}
                        type="button"
                        variant={preset === item.id ? 'default' : 'outline'}
                        size="sm"
                        className="text-xs font-medium"
                        onClick={() => handlePresetChange(item.id)}
                      >
                        {copy.settings.presets[item.id].label}
                      </Button>
                    ))}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {copy.settings.presets[preset].hint}
                  </p>
                </div>

                {/* 缩放与重置 */}
                <div className="space-y-2 border-t pt-4">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-medium">{copy.settings.zoomLabel}</label>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {Math.round(clampedTransform.zoom * 100)}%
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="h-8 w-8 flex-shrink-0"
                      disabled={!image || clampedTransform.zoom <= MIN_ZOOM}
                      onClick={() => handleZoomChange(clampedTransform.zoom - 0.15)}
                      aria-label="Zoom out"
                    >
                      <ZoomOut size={14} />
                    </Button>
                    <Slider
                      value={[clampedTransform.zoom]}
                      min={MIN_ZOOM}
                      max={MAX_ZOOM}
                      step={0.05}
                      disabled={!image}
                      onValueChange={([v]) => handleZoomChange(v)}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="h-8 w-8 flex-shrink-0"
                      disabled={!image || clampedTransform.zoom >= MAX_ZOOM}
                      onClick={() => handleZoomChange(clampedTransform.zoom + 0.15)}
                      aria-label="Zoom in"
                    >
                      <ZoomIn size={14} />
                    </Button>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <p className="text-xs text-muted-foreground">{copy.settings.zoomHint}</p>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-xs flex-shrink-0"
                      disabled={!image || isDefaultView}
                      onClick={() => setTransform(DEFAULT_TRANSFORM)}
                    >
                      <RotateCcw size={12} className="mr-1" />
                      {copy.settings.resetView}
                    </Button>
                  </div>
                </div>

                {/* 输出像素信息 */}
                {image && frame.width > 0 && panelWidths.length === 3 && (
                  <div className="rounded-md bg-muted/40 border px-3 py-2 text-xs text-muted-foreground">
                    {copy.settings.frameSizeLabel(frame.width, frame.height, panelWidths)}
                  </div>
                )}

                {/* 导出格式与 ZIP */}
                <div className="space-y-4 border-t pt-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">{copy.settings.export.formatLabel}</label>
                    <div className="grid grid-cols-2 gap-2">
                      {EXPORT_FORMATS.map((item) => (
                        <Button
                          key={item.value}
                          type="button"
                          variant={format === item.value ? 'default' : 'outline'}
                          size="sm"
                          className="text-xs"
                          onClick={() => setFormat(item.value)}
                        >
                          {item.label}
                        </Button>
                      ))}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {copy.settings.export.formatAutoHint}
                    </p>
                  </div>

                  {format === 'jpeg' && (
                    <div className="space-y-2">
                      <label className="text-sm font-medium flex items-center justify-between">
                        <span>{copy.settings.export.qualityLabel}</span>
                        <span className="text-muted-foreground tabular-nums">
                          {Math.round(quality * 100)}%
                        </span>
                      </label>
                      <Slider
                        value={[quality]}
                        min={0.5}
                        max={1}
                        step={0.02}
                        onValueChange={([v]) => setQuality(v)}
                      />
                    </div>
                  )}

                  <Button
                    type="button"
                    className="w-full flex items-center gap-2"
                    disabled={!image || slices.length !== 3 || isZipping}
                    onClick={() => void handleDownloadZip()}
                  >
                    {isZipping ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <FileArchive size={16} />
                    )}
                    {isZipping ? copy.settings.export.zipBusy : copy.settings.export.zipIdle}
                  </Button>
                  <p className="text-xs text-muted-foreground">
                    {copy.settings.export.filenameHint(baseName)}
                  </p>
                  {actionError && <p className="text-xs text-destructive">{actionError}</p>}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* 右侧：上传 / 取景画布 / 三格实时预览 */}
          <div className="col-span-1 lg:col-span-8 order-1 lg:order-2 space-y-4">
            {/* 上传 / 文件信息栏 */}
            <Card>
              <CardContent className="p-4">
                {!image ? (
                  <div
                    className={`border-2 border-dashed rounded-lg flex flex-col items-center justify-center cursor-pointer transition-colors ${
                      isDragOver
                        ? 'border-primary bg-primary/5'
                        : 'border-muted-foreground/25 hover:border-primary/50'
                    }`}
                    style={{ minHeight: '240px' }}
                    onClick={() => fileInputRef.current?.click()}
                    onDragOver={(e) => {
                      e.preventDefault()
                      setIsDragOver(true)
                    }}
                    onDragLeave={() => setIsDragOver(false)}
                    onDrop={(e) => {
                      e.preventDefault()
                      setIsDragOver(false)
                      handleFile(e.dataTransfer.files?.[0])
                    }}
                  >
                    {loadError ? (
                      <div className="text-center text-destructive px-4">
                        <p className="text-sm font-medium">{loadError}</p>
                        <p className="text-xs mt-1 text-muted-foreground">
                          {copy.upload.reselectHint}
                        </p>
                      </div>
                    ) : (
                      <div className="text-center text-muted-foreground px-4">
                        {file ? (
                          <Loader2 size={40} className="mx-auto animate-spin" />
                        ) : (
                          <ImagePlus size={40} className="mx-auto" />
                        )}
                        <p className="mt-3 text-sm">
                          {file ? copy.upload.decoding : copy.upload.idle}
                        </p>
                        <p className="text-xs opacity-70 mt-1">{copy.upload.supported}</p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-sm font-medium truncate" title={file?.name}>
                        {file?.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {copy.upload.originalSize(
                          image.width,
                          image.height,
                          file ? formatBytes(file.size) : ''
                        )}
                      </p>
                      {loadError && <p className="text-xs text-destructive">{loadError}</p>}
                    </div>
                    <div className="flex gap-2 flex-shrink-0">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="text-xs flex items-center gap-1"
                        onClick={() => fileInputRef.current?.click()}
                      >
                        <RefreshCw size={13} />
                        {copy.upload.reselect}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="text-xs flex items-center gap-1"
                        onClick={clearFile}
                      >
                        <X size={13} />
                        {copy.upload.clear}
                      </Button>
                    </div>
                  </div>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    handleFile(e.target.files?.[0])
                    e.target.value = ''
                  }}
                />
              </CardContent>
            </Card>

            {/* 交互式三等分取景画布 */}
            {image && frame.width > 0 && slices.length === 3 && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center justify-between gap-2 text-base flex-wrap">
                    <span className="flex items-center gap-2">
                      <Move size={16} />
                      {copy.canvas.cardTitle}
                    </span>
                    <span className="text-xs font-normal text-muted-foreground">
                      {copy.canvas.dragHint}
                    </span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div
                    ref={stageWrapperRef}
                    className="relative mx-auto w-full overflow-hidden rounded-lg border bg-muted/30 select-none"
                    style={stageMaxWidthStyle}
                  >
                    <canvas
                      ref={stageCanvasRef}
                      aria-label={copy.canvas.ariaLabel}
                      className={`block w-full h-full touch-none ${
                        isDragging ? 'cursor-grabbing' : 'cursor-grab'
                      }`}
                      onPointerDown={handlePointerDown}
                      onPointerMove={handlePointerMove}
                      onPointerUp={handlePointerEnd}
                      onPointerCancel={handlePointerEnd}
                    />

                    {/* 三列序号角标（不拦截拖拽事件） */}
                    <div className="pointer-events-none absolute inset-0 grid grid-cols-3">
                      {slices.map((slice) => (
                        <div key={slice.index} className="p-2 flex items-start justify-start">
                          <span className="rounded bg-black/60 px-1.5 py-0.5 text-[11px] font-medium text-white backdrop-blur-sm">
                            {copy.canvas.panelBadge(slice.index)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* 三格成图实时预览与单独下载 */}
            {image && slices.length === 3 && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center justify-between gap-2 text-base flex-wrap">
                    <span className="flex items-center gap-2">
                      <Columns size={16} />
                      {copy.preview.cardTitle}
                    </span>
                    <span className="text-xs font-normal text-muted-foreground">
                      {copy.preview.subtitle}
                    </span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-3 gap-2 sm:gap-3">
                    {slices.map((slice, idx) => (
                      <div
                        key={slice.index}
                        className="rounded-lg border overflow-hidden bg-muted/10 flex flex-col"
                      >
                        <div className="relative bg-muted/20 p-1.5 flex-1 flex items-center justify-center">
                          <span className="absolute top-1.5 left-1.5 z-10 rounded bg-background/90 border px-1.5 py-0.5 text-[10px] font-medium text-foreground">
                            {slice.index}
                          </span>
                          <canvas
                            ref={(node) => {
                              panelCanvasRefs.current[idx] = node
                            }}
                            aria-label={copy.preview.panelLabel(slice.index)}
                            className="w-full h-auto rounded-sm"
                            style={{ aspectRatio: `${slice.sw} / ${slice.sh}` }}
                          />
                        </div>
                        <div className="px-2 py-2 border-t bg-background space-y-1.5">
                          <div className="text-[11px] text-muted-foreground text-center tabular-nums">
                            {slice.sw} × {slice.sh}
                          </div>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="w-full h-7 text-[11px] px-1.5 flex items-center justify-center gap-1"
                            disabled={isZipping || downloadingIndex !== null}
                            onClick={() => void handleDownloadPanel(slice)}
                          >
                            {downloadingIndex === slice.index ? (
                              <Loader2 size={12} className="animate-spin" />
                            ) : (
                              <Download size={12} />
                            )}
                            <span className="truncate">
                              {copy.preview.downloadButton(slice.index)}
                            </span>
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* 与 /image-split 互链卡片 */}
            <Card className="border-dashed bg-muted/20">
              <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-sm font-semibold flex items-center gap-1.5 text-foreground">
                    <Scissors size={15} className="text-primary" />
                    {copy.crossLink.title}
                  </p>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {copy.crossLink.description}
                  </p>
                </div>
                <Button asChild variant="outline" size="sm" className="flex-shrink-0 text-xs">
                  <Link href={localizedPath(locale, '/image-split')}>
                    {copy.crossLink.cta}
                    <ArrowRight size={13} className="ml-1" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* SEO 内容区：步骤 + 特性 + 常见问题 */}
        <div className="mt-12 space-y-12">
          {/* 使用步骤 */}
          <section>
            <h2 className="text-2xl font-bold text-foreground mb-6 text-center">
              {copy.steps.sectionTitle}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {copy.steps.items.map((step) => (
                <Card key={step.title}>
                  <CardContent className="p-5 space-y-2">
                    <h3 className="text-sm font-semibold text-foreground">{step.title}</h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {step.description}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>

          {/* 核心特性 */}
          <section>
            <h2 className="text-2xl font-bold text-foreground mb-6 text-center">
              {copy.features.sectionTitle}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {copy.features.items.map((feature, index) => {
                const Icon = FEATURE_ICONS[index] ?? Sparkles
                return (
                  <Card key={feature.title}>
                    <CardContent className="p-5 space-y-2">
                      <Icon size={22} className="text-primary" />
                      <h3 className="text-sm font-semibold">{feature.title}</h3>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {feature.description}
                      </p>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          </section>

          {/* 常见问题 */}
          <section>
            <h2 className="text-2xl font-bold text-foreground mb-6 text-center">
              {copy.faqs.sectionTitle}
            </h2>
            <div className="max-w-3xl mx-auto space-y-3">
              {copy.faqs.items.map((faq) => (
                <details key={faq.question} className="group rounded-lg border bg-card px-5 py-4">
                  <summary className="flex items-center justify-between cursor-pointer list-none text-sm font-medium">
                    {faq.question}
                    <span className="text-muted-foreground transition-transform group-open:rotate-45">
                      +
                    </span>
                  </summary>
                  <p className="mt-3 text-sm text-muted-foreground leading-relaxed">{faq.answer}</p>
                </details>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
