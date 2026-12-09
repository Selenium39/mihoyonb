'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Slider } from '@/components/ui/slider'
import {
  ShieldCheck,
  SlidersHorizontal,
  Archive,
  Maximize2,
  Sparkles,
  Info,
} from 'lucide-react'
import type { Locale } from '@/lib/i18n'
import { trackToolExport, trackToolUse } from '@/lib/analytics'
import {
  compressImageElement,
  downloadBlob,
  downloadZip,
  isGifFile,
  loadImageElement,
  type CompressOptions,
  type LoadedImageInfo,
  type OutputMime,
} from '@/lib/image-tools'
import { BatchImageDropzone } from '@/components/image-tools/BatchImageDropzone'
import {
  BatchImageList,
  type BatchImageItem,
} from '@/components/image-tools/BatchImageList'
import { ToolSeoSections } from '@/components/image-tools/ToolSeoSections'
import { getImageCompressCopy } from '@/app/zh/image-compress/copy'

interface InternalCompressEntry {
  id: string
  file: File
  loaded: LoadedImageInfo
  isGif: boolean
}

const FEATURE_ICONS = [ShieldCheck, Archive, Maximize2, Sparkles]

export function ImageCompressTool({ locale }: { locale: Locale }) {
  const copy = getImageCompressCopy(locale)

  const [quality, setQuality] = useState(0.8)
  const [maxWidthInput, setMaxWidthInput] = useState('')
  const [maxHeightInput, setMaxHeightInput] = useState('')
  const [format, setFormat] = useState<'original' | OutputMime>('original')

  const [items, setItems] = useState<BatchImageItem[]>([])
  const [isZipping, setIsZipping] = useState(false)
  const [zipError, setZipError] = useState<string | null>(null)

  const entriesRef = useRef<Map<string, InternalCompressEntry>>(new Map())
  const runIdRef = useRef(0)

  // 工具打开埋点（仅一次）
  useEffect(() => {
    trackToolUse('image_compress', 'open')
  }, [])

  // 卸载时释放所有 objectURL
  useEffect(() => {
    const entries = entriesRef.current
    return () => {
      entries.forEach((entry) => entry.loaded.dispose())
      entries.clear()
    }
  }, [])

  const parsedMaxWidth = parseInt(maxWidthInput, 10)
  const maxWidth =
    Number.isFinite(parsedMaxWidth) && parsedMaxWidth > 0 ? parsedMaxWidth : undefined
  const parsedMaxHeight = parseInt(maxHeightInput, 10)
  const maxHeight =
    Number.isFinite(parsedMaxHeight) && parsedMaxHeight > 0 ? parsedMaxHeight : undefined

  const getCurrentOptions = useCallback(
    (): CompressOptions => ({
      quality,
      maxWidth,
      maxHeight,
      format,
    }),
    [quality, maxWidth, maxHeight, format]
  )

  const runCompressionForIds = useCallback(
    async (ids: string[], options: CompressOptions) => {
      const currentRun = ++runIdRef.current
      if (ids.length === 0) return

      setItems((prev) =>
        prev.map((item) =>
          ids.includes(item.id)
            ? { ...item, status: 'processing', error: undefined }
            : item
        )
      )

      for (const id of ids) {
        if (runIdRef.current !== currentRun) return
        const entry = entriesRef.current.get(id)
        if (!entry) continue

        try {
          const result = await compressImageElement(
            entry.loaded.img,
            entry.loaded.width,
            entry.loaded.height,
            entry.file,
            options
          )
          if (runIdRef.current !== currentRun) return
          setItems((prev) =>
            prev.map((item) =>
              item.id === id ? { ...item, status: 'done', result, error: undefined } : item
            )
          )
        } catch {
          if (runIdRef.current !== currentRun) return
          setItems((prev) =>
            prev.map((item) =>
              item.id === id
                ? { ...item, status: 'error', error: copy.errors.compressFailed }
                : item
            )
          )
        }
      }
    },
    [copy.errors.compressFailed]
  )

  // 参数变更时自动防抖重算已有图片
  useEffect(() => {
    const ids = Array.from(entriesRef.current.keys())
    if (ids.length === 0) return
    const options = getCurrentOptions()
    const timer = setTimeout(() => {
      void runCompressionForIds(ids, options)
    }, 150)
    return () => clearTimeout(timer)
  }, [getCurrentOptions, runCompressionForIds])

  const handleFilesAccepted = async (files: File[]) => {
    setZipError(null)
    const options = getCurrentOptions()
    const newIds: string[] = []

    for (const file of files) {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
      const gif = isGifFile(file)
      try {
        const loaded = await loadImageElement(file)
        entriesRef.current.set(id, { id, file, loaded, isGif: gif })
        newIds.push(id)
        setItems((prev) => [
          ...prev,
          {
            id,
            file,
            previewUrl: loaded.previewUrl,
            srcWidth: loaded.width,
            srcHeight: loaded.height,
            isGif: gif,
            status: 'processing',
          },
        ])
      } catch {
        setItems((prev) => [
          ...prev,
          {
            id,
            file,
            previewUrl: '',
            srcWidth: 0,
            srcHeight: 0,
            isGif: gif,
            status: 'error',
            error: copy.errors.decodeFailed,
          },
        ])
      }
    }

    if (newIds.length > 0) {
      trackToolUse('image_compress', 'compress', { count: newIds.length, format })
      void runCompressionForIds(newIds, options)
    }
  }

  const handleRemoveOne = (id: string) => {
    const entry = entriesRef.current.get(id)
    if (entry) {
      entry.loaded.dispose()
      entriesRef.current.delete(id)
    }
    setItems((prev) => prev.filter((item) => item.id !== id))
  }

  const handleClearAll = () => {
    runIdRef.current += 1
    entriesRef.current.forEach((entry) => entry.loaded.dispose())
    entriesRef.current.clear()
    setItems([])
    setZipError(null)
  }

  const handleDownloadOne = (item: BatchImageItem) => {
    if (!item.result) return
    downloadBlob(item.result.blob, item.result.filename)
    trackToolExport('image_compress', 'single', { format: item.result.mime })
  }

  const handleDownloadZip = async () => {
    const doneItems = items.filter((item) => item.status === 'done' && item.result)
    if (doneItems.length === 0) return
    setIsZipping(true)
    setZipError(null)
    try {
      await downloadZip(
        doneItems.map((item) => ({
          filename: item.result!.filename,
          blob: item.result!.blob,
        })),
        copy.zipFilename
      )
      trackToolExport('image_compress', 'zip', { count: doneItems.length, format })
    } catch {
      setZipError(copy.errors.zipFailed)
    } finally {
      setIsZipping(false)
    }
  }

  const hasGif = items.some((item) => item.isGif)
  const hasPngOriginal =
    format === 'original' &&
    items.some(
      (item) =>
        item.file.type === 'image/png' || item.file.name.toLowerCase().endsWith('.png')
    )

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
          {/* 左侧：压缩参数 */}
          <div className="col-span-1 lg:col-span-4 order-2 lg:order-1">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <SlidersHorizontal size={18} />
                  {copy.settings.cardTitle}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                {/* 质量滑杆 */}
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
                  <p className="text-xs text-muted-foreground">
                    {copy.settings.qualityHint}
                  </p>
                </div>

                {/* 输出格式 */}
                <div className="space-y-2">
                  <label className="text-sm font-medium block">
                    {copy.settings.formatLabel}
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { value: 'original', label: copy.settings.formatOriginal },
                        { value: 'image/webp', label: copy.settings.formatWebp },
                        { value: 'image/jpeg', label: copy.settings.formatJpeg },
                      ] as const
                    ).map((opt) => (
                      <Button
                        key={opt.value}
                        type="button"
                        size="sm"
                        variant={format === opt.value ? 'default' : 'outline'}
                        className="text-xs px-2"
                        onClick={() => setFormat(opt.value)}
                      >
                        {opt.label}
                      </Button>
                    ))}
                  </div>
                </div>

                {/* 可选最大宽高 */}
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-foreground block">
                        {copy.settings.maxWidthLabel}
                      </label>
                      <Input
                        type="number"
                        min={1}
                        max={20000}
                        placeholder={copy.settings.maxPlaceholder}
                        value={maxWidthInput}
                        onChange={(e) => setMaxWidthInput(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-foreground block">
                        {copy.settings.maxHeightLabel}
                      </label>
                      <Input
                        type="number"
                        min={1}
                        max={20000}
                        placeholder={copy.settings.maxPlaceholder}
                        value={maxHeightInput}
                        onChange={(e) => setMaxHeightInput(e.target.value)}
                      />
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {copy.settings.resizeHint}
                  </p>
                </div>

                {hasPngOriginal && (
                  <div className="flex items-start gap-2 rounded-lg border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                    <Info size={14} className="mt-0.5 flex-shrink-0 text-primary" />
                    <span>{copy.settings.pngTip}</span>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* 右侧：上传 + 列表 */}
          <div className="col-span-1 lg:col-span-8 order-1 lg:order-2 space-y-5">
            <Card>
              <CardContent className="p-4 sm:p-5">
                <BatchImageDropzone
                  copy={copy.dropzone}
                  onFilesAccepted={handleFilesAccepted}
                  compact={items.length > 0}
                  hasGif={hasGif}
                />
              </CardContent>
            </Card>

            {zipError && (
              <p role="alert" className="text-xs text-destructive">
                {zipError}
              </p>
            )}

            <BatchImageList
              items={items}
              copy={copy.list}
              showSavings
              isZipping={isZipping}
              onDownloadOne={handleDownloadOne}
              onDownloadZip={handleDownloadZip}
              onRemoveOne={handleRemoveOne}
              onClearAll={handleClearAll}
            />
          </div>
        </div>

        {/* SEO 内容区 */}
        <ToolSeoSections seo={copy.seo} featureIcons={FEATURE_ICONS} />
      </div>
    </div>
  )
}
