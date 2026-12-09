'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import {
  Upload,
  Clipboard,
  Copy,
  Check,
  ExternalLink,
  QrCode as QrCodeIcon,
  Trash2,
  AlertCircle,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  Clock,
  Image as ImageIcon,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react'
import { trackToolExport, trackToolUse } from '@/lib/analytics'
import { localizedPath, type Locale } from '@/lib/i18n'
import {
  createThumbnailDataUrl,
  decodeQrFromImage,
  loadImageFromBlob,
  type QrDecodeResult,
} from '@/lib/qr-decode'
import { getQrDecodeCopy } from './copy'

type InputSource = 'upload' | 'drop' | 'paste'

interface HistoryItem {
  id: string
  text: string
  isUrl: boolean
  url: string | null
  sourceName: string
  thumbnail: string
  timeLabel: string
}

const FEATURE_ICONS = [Clipboard, Sparkles, Clock, ShieldCheck]

export interface QrDecodeToolProps {
  locale: Locale
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      // Fallback below
    }
  }
  try {
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(textarea)
    return ok
  } catch {
    return false
  }
}

export default function QrDecodeTool({ locale }: QrDecodeToolProps) {
  const copy = getQrDecodeCopy(locale)

  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [sourceName, setSourceName] = useState<string>('')
  const [imageDims, setImageDims] = useState<{ width: number; height: number } | null>(null)
  const [decoding, setDecoding] = useState(false)
  const [result, setResult] = useState<QrDecodeResult | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [copiedMain, setCopiedMain] = useState(false)
  const [copiedHistoryId, setCopiedHistoryId] = useState<string | null>(null)
  const [history, setHistory] = useState<HistoryItem[]>([])

  const fileInputRef = useRef<HTMLInputElement>(null)
  const previewUrlRef = useRef<string | null>(null)
  const decodeSeqRef = useRef(0)

  // Revoke object URL on unmount
  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current)
      }
    }
  }, [])

  const updatePreviewUrl = useCallback((nextUrl: string | null) => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current)
    }
    previewUrlRef.current = nextUrl
    setPreviewUrl(nextUrl)
  }, [])

  const processBlob = useCallback(
    async (blob: Blob, label: string, source: InputSource) => {
      if (blob.type && !blob.type.startsWith('image/')) {
        setErrorMsg(copy.errors.notImage)
        setResult(null)
        return
      }

      const seq = ++decodeSeqRef.current
      setDecoding(true)
      setErrorMsg(null)
      setResult(null)
      setSourceName(label)
      setImageDims(null)

      try {
        const { img, objectUrl } = await loadImageFromBlob(blob)
        if (seq !== decodeSeqRef.current) {
          URL.revokeObjectURL(objectUrl)
          return
        }

        updatePreviewUrl(objectUrl)
        setImageDims({
          width: img.naturalWidth || img.width,
          height: img.naturalHeight || img.height,
        })

        // Yield a tick so the preview renders before synchronous pixel decode
        await new Promise((r) => setTimeout(r, 0))
        if (seq !== decodeSeqRef.current) return

        const decoded = decodeQrFromImage(img)
        if (seq !== decodeSeqRef.current) return

        if (!decoded) {
          setResult(null)
          setErrorMsg(copy.errors.noQrFound)
          setDecoding(false)
          return
        }

        setResult(decoded)
        setErrorMsg(null)
        setDecoding(false)

        const thumbnail = createThumbnailDataUrl(img, 96)
        const timeLabel = new Date().toLocaleTimeString(locale === 'zh' ? 'zh-CN' : 'en-US', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
        setHistory((prev) => [
          {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            text: decoded.text,
            isUrl: decoded.isUrl,
            url: decoded.url,
            sourceName: label,
            thumbnail,
            timeLabel,
          },
          ...prev,
        ])

        trackToolUse('qr_decode', 'decode_success', {
          source,
          is_url: decoded.isUrl,
        })
      } catch {
        if (seq !== decodeSeqRef.current) return
        updatePreviewUrl(null)
        setImageDims(null)
        setResult(null)
        setErrorMsg(copy.errors.loadFailed)
        setDecoding(false)
      }
    },
    [copy, locale, updatePreviewUrl]
  )

  const handleFileSelected = useCallback(
    (file: File | undefined, source: InputSource) => {
      if (!file) return
      if (!file.type.startsWith('image/')) {
        setErrorMsg(copy.errors.notImage)
        setResult(null)
        return
      }
      void processBlob(file, file.name || copy.upload.clipboardSource, source)
    },
    [copy, processBlob]
  )

  // Global paste listener (Ctrl+V / Cmd+V anywhere on the page)
  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      const clipboard = event.clipboardData
      if (!clipboard) return

      let imageFile: File | null = null
      if (clipboard.items) {
        for (let i = 0; i < clipboard.items.length; i++) {
          const item = clipboard.items[i]
          if (item.type.startsWith('image/')) {
            imageFile = item.getAsFile()
            if (imageFile) break
          }
        }
      }
      if (!imageFile && clipboard.files?.length) {
        for (let i = 0; i < clipboard.files.length; i++) {
          if (clipboard.files[i].type.startsWith('image/')) {
            imageFile = clipboard.files[i]
            break
          }
        }
      }

      if (!imageFile) return
      event.preventDefault()
      void processBlob(
        imageFile,
        imageFile.name && imageFile.name !== 'image.png'
          ? imageFile.name
          : copy.upload.clipboardSource,
        'paste'
      )
    }

    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [copy.upload.clipboardSource, processBlob])

  const handlePasteButtonClick = async () => {
    if (typeof navigator === 'undefined' || !navigator.clipboard?.read) {
      setErrorMsg(copy.errors.clipboardUnsupported)
      return
    }
    try {
      const items = await navigator.clipboard.read()
      for (const item of items) {
        const imageType = item.types.find((t) => t.startsWith('image/'))
        if (imageType) {
          const blob = await item.getType(imageType)
          await processBlob(blob, copy.upload.clipboardSource, 'paste')
          return
        }
      }
      setErrorMsg(copy.errors.clipboardNoImage)
    } catch {
      setErrorMsg(copy.errors.clipboardDenied)
    }
  }

  const handleClearCurrent = () => {
    decodeSeqRef.current++
    updatePreviewUrl(null)
    setSourceName('')
    setImageDims(null)
    setResult(null)
    setErrorMsg(null)
    setDecoding(false)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const handleCopyMain = async () => {
    if (!result) return
    const ok = await copyTextToClipboard(result.text)
    if (ok) {
      setCopiedMain(true)
      trackToolExport('qr_decode', 'copy_text', { is_url: result.isUrl })
      setTimeout(() => setCopiedMain(false), 2000)
    }
  }

  const handleCopyHistory = async (item: HistoryItem) => {
    const ok = await copyTextToClipboard(item.text)
    if (ok) {
      setCopiedHistoryId(item.id)
      trackToolExport('qr_decode', 'copy_history_text', { is_url: item.isUrl })
      setTimeout(() => {
        setCopiedHistoryId((current) => (current === item.id ? null : current))
      }, 2000)
    }
  }

  const qrGeneratorHref = localizedPath(locale, '/qr-code')

  return (
    <div className="bg-background min-h-screen">
      <div className="container mx-auto py-8 px-4">
        {/* Hero */}
        <div className="mb-8 text-center">
          <h1 className="text-4xl font-bold text-foreground mb-4">{copy.hero.title}</h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">{copy.hero.intro}</p>
        </div>

        {/* Main Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-start">
          {/* Left: Image Input */}
          <div className="col-span-1 lg:col-span-6 space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between text-lg">
                  <span className="flex items-center gap-2">
                    <ImageIcon size={18} className="text-primary" />
                    {copy.upload.cardTitle}
                  </span>
                  {previewUrl && (
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 px-2.5 text-xs"
                        onClick={() => fileInputRef.current?.click()}
                      >
                        <RefreshCw size={13} className="mr-1" />
                        {copy.upload.replaceImage}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 px-2.5 text-xs"
                        onClick={handleClearCurrent}
                      >
                        <Trash2 size={13} className="mr-1" />
                        {copy.upload.clearImage}
                      </Button>
                    </div>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    handleFileSelected(e.target.files?.[0], 'upload')
                    // Reset input value so re-uploading the same file still fires onChange
                    e.currentTarget.value = ''
                  }}
                />

                {/* Dropzone / Preview */}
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
                    e.stopPropagation()
                    setIsDragging(true)
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault()
                    e.stopPropagation()
                    setIsDragging(false)
                  }}
                  onDrop={(e) => {
                    e.preventDefault()
                    e.stopPropagation()
                    setIsDragging(false)
                    const file = e.dataTransfer.files?.[0]
                    handleFileSelected(file, 'drop')
                  }}
                  className={`relative rounded-lg border-2 border-dashed transition-colors cursor-pointer ${
                    isDragging
                      ? 'border-primary bg-primary/5'
                      : 'border-muted-foreground/25 hover:border-primary/60 hover:bg-muted/30'
                  } ${previewUrl ? 'p-4' : 'p-8 sm:p-10'}`}
                >
                  {previewUrl ? (
                    <div className="flex flex-col items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={previewUrl}
                        alt={copy.upload.previewAlt}
                        className="max-h-[300px] w-auto object-contain rounded-md border bg-white shadow-sm"
                      />
                      <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-muted-foreground">
                        <span className="truncate max-w-[240px] font-medium text-foreground">
                          {sourceName}
                        </span>
                        {imageDims && (
                          <span className="font-mono">
                            ({copy.upload.dimensions(imageDims.width, imageDims.height)})
                          </span>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center text-center gap-3">
                      <div className="rounded-full bg-primary/10 p-3 text-primary">
                        <Upload size={26} />
                      </div>
                      <div className="space-y-1">
                        <p className="text-sm font-medium text-foreground">
                          {copy.upload.dropTitle}
                        </p>
                        <p className="text-xs text-muted-foreground max-w-md">
                          {copy.upload.dropSubtitle}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    variant="default"
                    className="w-full"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload size={15} className="mr-1.5" />
                    {copy.upload.selectFile}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={handlePasteButtonClick}
                  >
                    <Clipboard size={15} className="mr-1.5" />
                    {copy.upload.pasteButton}
                  </Button>
                </div>

                <div className="flex flex-col gap-1.5 pt-1 text-xs text-muted-foreground">
                  <p>{copy.upload.pasteShortcutHint}</p>
                  <p className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
                    <ShieldCheck size={14} className="flex-shrink-0" />
                    {copy.upload.privacyBadge}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right: Decoded Result + Cross-link */}
          <div className="col-span-1 lg:col-span-6 space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between text-lg">
                  <span className="flex items-center gap-2">
                    <QrCodeIcon size={18} className="text-primary" />
                    {copy.result.cardTitle}
                  </span>
                  {result && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 size={13} />
                      {copy.result.detectedBadge}
                    </span>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {decoding ? (
                  <div className="flex flex-col items-center justify-center py-12 text-muted-foreground gap-3">
                    <RefreshCw size={24} className="animate-spin text-primary" />
                    <p className="text-sm">{copy.result.decoding}</p>
                  </div>
                ) : errorMsg ? (
                  <div
                    role="alert"
                    className="rounded-lg border border-destructive/40 bg-destructive/10 p-4 space-y-1.5"
                  >
                    <div className="flex items-center gap-2 text-sm font-semibold text-destructive">
                      <AlertCircle size={16} className="flex-shrink-0" />
                      {copy.result.errorTitle}
                    </div>
                    <p className="text-xs text-destructive/90 leading-relaxed">{errorMsg}</p>
                  </div>
                ) : result ? (
                  <>
                    <div className="space-y-1.5">
                      <Textarea
                        readOnly
                        value={result.text}
                        aria-label={copy.result.cardTitle}
                        className="min-h-[140px] font-mono text-sm bg-muted/30"
                        onFocus={(e) => e.currentTarget.select()}
                      />
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>{copy.result.charCount(result.text.length)}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Button type="button" onClick={handleCopyMain} className="flex-1 min-w-[140px]">
                        {copiedMain ? (
                          <>
                            <Check size={15} className="mr-1.5" />
                            {copy.result.copied}
                          </>
                        ) : (
                          <>
                            <Copy size={15} className="mr-1.5" />
                            {copy.result.copy}
                          </>
                        )}
                      </Button>

                      {result.isUrl && result.url && (
                        <Button asChild variant="outline" className="flex-1 min-w-[140px]">
                          <a href={result.url} target="_blank" rel="noopener noreferrer">
                            <ExternalLink size={15} className="mr-1.5" />
                            {copy.result.openLink}
                          </a>
                        </Button>
                      )}
                    </div>

                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {copy.result.multiQrNote}
                    </p>
                  </>
                ) : (
                  <div className="flex flex-col items-center justify-center rounded-lg border bg-muted/20 py-12 px-4 text-center gap-2">
                    <QrCodeIcon size={36} className="text-muted-foreground/40" />
                    <p className="text-sm font-medium text-foreground">{copy.result.emptyTitle}</p>
                    <p className="text-xs text-muted-foreground max-w-sm">
                      {copy.result.emptyHint}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Cross-link to QR Code Generator */}
            <Card className="border-primary/20 bg-primary/5">
              <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold text-foreground">{copy.crossLink.title}</p>
                  <p className="text-xs text-muted-foreground">{copy.crossLink.description}</p>
                </div>
                <Button asChild variant="outline" size="sm" className="flex-shrink-0">
                  <Link href={qrGeneratorHref}>
                    {copy.crossLink.cta}
                    <ArrowRight size={14} className="ml-1.5" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Session History (In-Memory) */}
        {history.length > 0 && (
          <div className="mt-8">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between text-lg">
                  <span className="flex items-center gap-2">
                    <Clock size={18} className="text-primary" />
                    {copy.history.cardTitle}
                    <span className="text-xs font-normal text-muted-foreground">
                      ({copy.history.count(history.length)})
                    </span>
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 px-2.5 text-xs"
                    onClick={() => setHistory([])}
                  >
                    <Trash2 size={13} className="mr-1" />
                    {copy.history.clearAll}
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="divide-y rounded-md border">
                  {history.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-col sm:flex-row sm:items-center gap-3 p-3"
                    >
                      {item.thumbnail && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.thumbnail}
                          alt={item.sourceName}
                          className="w-12 h-12 rounded border object-contain bg-white flex-shrink-0"
                        />
                      )}
                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="text-sm font-mono break-all line-clamp-2 text-foreground">
                          {item.text}
                        </p>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <span className="truncate max-w-[200px]">{item.sourceName}</span>
                          <span>·</span>
                          <span>{item.timeLabel}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-8 text-xs"
                          onClick={() => void handleCopyHistory(item)}
                        >
                          {copiedHistoryId === item.id ? (
                            <>
                              <Check size={13} className="mr-1" />
                              {copy.history.copied}
                            </>
                          ) : (
                            <>
                              <Copy size={13} className="mr-1" />
                              {copy.history.copy}
                            </>
                          )}
                        </Button>
                        {item.isUrl && item.url && (
                          <Button asChild variant="outline" size="sm" className="h-8 text-xs">
                            <a href={item.url} target="_blank" rel="noopener noreferrer">
                              <ExternalLink size={13} className="mr-1" />
                              {copy.history.openLink}
                            </a>
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">{copy.history.sessionNote}</p>
              </CardContent>
            </Card>
          </div>
        )}

        {/* SEO Content Sections */}
        <div className="mt-12 space-y-12">
          {/* Steps */}
          <section>
            <h2 className="text-2xl font-bold text-foreground mb-6 text-center">
              {copy.sections.steps}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {copy.steps.map((step) => (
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

          {/* Features */}
          <section>
            <h2 className="text-2xl font-bold text-foreground mb-6 text-center">
              {copy.sections.features}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {copy.features.map((feature, index) => {
                const Icon = FEATURE_ICONS[index] ?? ShieldCheck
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

          {/* FAQs */}
          <section>
            <h2 className="text-2xl font-bold text-foreground mb-6 text-center">
              {copy.sections.faqs}
            </h2>
            <div className="max-w-3xl mx-auto space-y-3">
              {copy.faqs.map((faq) => (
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
