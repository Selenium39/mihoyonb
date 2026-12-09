'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Slider } from '@/components/ui/slider'
import {
  ShieldCheck,
  RefreshCw,
  Palette,
  Archive,
  SlidersHorizontal,
} from 'lucide-react'
import type { Locale } from '@/lib/i18n'
import { trackToolExport, trackToolUse } from '@/lib/analytics'
import {
  convertImageElement,
  downloadBlob,
  downloadZip,
  isGifFile,
  loadImageElement,
  type ConvertOptions,
  type LoadedImageInfo,
  type OutputMime,
} from '@/lib/image-tools'
import { BatchImageDropzone } from '@/components/image-tools/BatchImageDropzone'
import {
  BatchImageList,
  type BatchImageItem,
} from '@/components/image-tools/BatchImageList'
import { ToolSeoSections } from '@/components/image-tools/ToolSeoSections'
import { getImageConvertCopy } from '@/app/zh/image-convert/copy'

interface InternalConvertEntry {
  id: string
  file: File
  loaded: LoadedImageInfo
  isGif: boolean
}

const FEATURE_ICONS = [ShieldCheck, Palette, Archive, SlidersHorizontal]

const FORMAT_OPTIONS: ReadonlyArray<{ value: OutputMime; label: string }> = [
  { value: 'image/jpeg', label: 'JPEG' },
  { value: 'image/png', label: 'PNG' },
  { value: 'image/webp', label: 'WebP' },
]

export function ImageConvertTool({ locale }: { locale: Locale }) {
  const copy = getImageConvertCopy(locale)

  const [format, setFormat] = useState<OutputMime>('image/webp')
  const [quality, setQuality] = useState(0.9)
  const [backgroundColor, setBackgroundColor] = useState('#ffffff')

  const [items, setItems] = useState<BatchImageItem[]>([])
  const [isZipping, setIsZipping] = useState(false)
  const [zipError, setZipError] = useState<string | null>(null)

  const entriesRef = useRef<Map<string, InternalConvertEntry>>(new Map())
  const runIdRef = useRef(0)

  useEffect(() => {
    trackToolUse('image_convert', 'open')
  }, [])

  useEffect(() => {
    const entries = entriesRef.current
    return () => {
      entries.forEach((entry) => entry.loaded.dispose())
      entries.clear()
    }
  }, [])

  const getCurrentOptions = useCallback(
    (): ConvertOptions => ({
      format,
      quality,
      backgroundColor,
    }),
    [format, quality, backgroundColor]
  )

  const runConversionForIds = useCallback(
    async (ids: string[], options: ConvertOptions) => {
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
          const result = await convertImageElement(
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
                ? { ...item, status: 'error', error: copy.errors.convertFailed }
                : item
            )
          )
        }
      }
    },
    [copy.errors.convertFailed]
  )

  useEffect(() => {
    const ids = Array.from(entriesRef.current.keys())
    if (ids.length === 0) return
    const options = getCurrentOptions()
    const timer = setTimeout(() => {
      void runConversionForIds(ids, options)
    }, 150)
    return () => clearTimeout(timer)
  }, [getCurrentOptions, runConversionForIds])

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
      trackToolUse('image_convert', 'convert', { count: newIds.length, format })
      void runConversionForIds(newIds, options)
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
    trackToolExport('image_convert', 'single', { format: item.result.mime })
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
      trackToolExport('image_convert', 'zip', { count: doneItems.length, format })
    } catch {
      setZipError(copy.errors.zipFailed)
    } finally {
      setIsZipping(false)
    }
  }

  const showQuality = format === 'image/jpeg' || format === 'image/webp'
  const showBgColor = format === 'image/jpeg'
  const hasGif = items.some((item) => item.isGif)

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
          {/* 左侧：转换参数 */}
          <div className="col-span-1 lg:col-span-4 order-2 lg:order-1">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <RefreshCw size={18} />
                  {copy.settings.cardTitle}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                {/* 目标格式 */}
                <div className="space-y-2">
                  <label className="text-sm font-medium block">
                    {copy.settings.targetFormatLabel}
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {FORMAT_OPTIONS.map((opt) => (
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

                {/* 质量滑杆（JPEG / WebP 显示） */}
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
                    <p className="text-xs text-muted-foreground">
                      {copy.settings.qualityHint}
                    </p>
                  </div>
                )}

                {/* 透明底转 JPEG 填充色 */}
                {showBgColor && (
                  <div className="space-y-2.5 pt-1 border-t">
                    <label className="text-sm font-medium block">
                      {copy.settings.bgColorLabel}
                    </label>
                    <div className="flex items-center gap-2 flex-wrap">
                      <Button
                        type="button"
                        size="sm"
                        variant={
                          backgroundColor.toLowerCase() === '#ffffff' ? 'default' : 'outline'
                        }
                        onClick={() => setBackgroundColor('#ffffff')}
                      >
                        <span className="h-3.5 w-3.5 rounded-full border bg-white mr-1.5" />
                        {copy.settings.bgWhite}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant={
                          backgroundColor.toLowerCase() === '#000000' ? 'default' : 'outline'
                        }
                        onClick={() => setBackgroundColor('#000000')}
                      >
                        <span className="h-3.5 w-3.5 rounded-full border bg-black mr-1.5" />
                        {copy.settings.bgBlack}
                      </Button>
                      <label className="inline-flex items-center gap-1.5 rounded-md border px-2.5 h-8 text-xs cursor-pointer hover:bg-muted/50">
                        <input
                          type="color"
                          value={backgroundColor}
                          onChange={(e) => setBackgroundColor(e.target.value)}
                          className="h-4 w-4 cursor-pointer border-0 bg-transparent p-0"
                          aria-label={copy.settings.bgCustom}
                        />
                        <span>{copy.settings.bgCustom}</span>
                      </label>
                    </div>
                    <div className="flex items-center gap-2">
                      <Input
                        type="text"
                        value={backgroundColor}
                        onChange={(e) => setBackgroundColor(e.target.value)}
                        className="h-8 text-xs font-mono max-w-[130px]"
                        aria-label="Background hex color"
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {copy.settings.bgColorHint}
                    </p>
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
              showSavings={false}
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
