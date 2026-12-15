'use client'

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Textarea } from '@/components/ui/textarea'
import {
  Crosshair,
  Download,
  Film,
  Languages,
  Layers,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Shuffle,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { trackToolExport, trackToolUse } from '@/lib/analytics'
import { cn } from '@/lib/utils'
import type { Locale } from '@/lib/i18n'
import { getTextMatchCutCopy } from './copy'
import {
  clampAnchorRange,
  containsCjk,
  tokenAt,
  tokenizeSentence,
  type AnchorRange,
  type SentenceToken,
  type TokenMode,
} from '@/lib/text-match-cut/anchor'
import { createLiveAudioContext, playCutSound } from '@/lib/text-match-cut/audio'
import {
  detectExportSupport,
  exportMatchCut,
  type ExportProgress,
  type ExportResult,
  type ExportSupport,
} from '@/lib/text-match-cut/export'
import { DEFAULT_PARAMS, FILLER_LANGS, THEME_IDS } from '@/lib/text-match-cut/params'
import {
  createScratch,
  probeAnchorPixels,
  renderCut,
  type Scratch,
} from '@/lib/text-match-cut/render'
import {
  ASPECT_RATIOS,
  clampCutCount,
  clampCutMs,
  clampPercent,
  CUT_COUNT_MAX,
  CUT_COUNT_MIN,
  CUT_MS_MAX,
  CUT_MS_MIN,
  CUT_MS_STEP,
  cutIndexAtTime,
  EXPORT_DIMENSIONS,
  previewDimensions,
  totalFrames,
  videoDurationMs,
} from '@/lib/text-match-cut/timeline'
import type {
  AspectRatioId,
  FillerLangSetting,
  MatchCutParams,
  SoundKind,
  ThemeSetting,
} from '@/lib/text-match-cut/types'

const MAX_SENTENCE_LENGTH = 120
const PREVIEW_LONG_SIDE = 960
const THEME_SETTINGS: readonly ThemeSetting[] = ['mix', ...THEME_IDS]
const FILLER_SETTINGS: readonly FillerLangSetting[] = ['auto', ...FILLER_LANGS]
const SOUND_KINDS: readonly SoundKind[] = ['page', 'shutter', 'typewriter']
const FEATURE_ICONS = [Crosshair, Layers, Sparkles, Languages, Film, ShieldCheck]

type Settings = Omit<MatchCutParams, 'sentence' | 'anchorStart' | 'anchorEnd'>
type ExportResultState = ExportResult & { url: string }

function initialRange(sentence: string, anchor: string): AnchorRange {
  const index = sentence.indexOf(anchor)
  return index >= 0 ? { start: index, end: index + anchor.length } : { start: 0, end: 0 }
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / (1024 * 1024)).toFixed(2) + ' MB'
}

export interface TextMatchCutToolProps {
  locale: Locale
}

export default function TextMatchCutTool({ locale }: TextMatchCutToolProps) {
  const copy = getTextMatchCutCopy(locale)
  const initialSample = locale === 'zh' ? copy.sentence.samples.zh : copy.sentence.samples.en

  const [sentence, setSentence] = useState(initialSample.sentence)
  const [anchor, setAnchor] = useState<AnchorRange>(() =>
    initialRange(initialSample.sentence, initialSample.anchor),
  )
  const [tokenMode, setTokenMode] = useState<TokenMode>('word')
  const [settings, setSettings] = useState<Settings>(() => ({
    theme: DEFAULT_PARAMS.theme,
    aspect: DEFAULT_PARAMS.aspect,
    cutMs: DEFAULT_PARAMS.cutMs,
    cutCount: DEFAULT_PARAMS.cutCount,
    highlight: DEFAULT_PARAMS.highlight,
    tilt: DEFAULT_PARAMS.tilt,
    grain: DEFAULT_PARAMS.grain,
    blur: DEFAULT_PARAMS.blur,
    sound: DEFAULT_PARAMS.sound,
    volume: DEFAULT_PARAMS.volume,
    soundKind: DEFAULT_PARAMS.soundKind,
    fillerLang: DEFAULT_PARAMS.fillerLang,
    seed: DEFAULT_PARAMS.seed,
  }))

  const [date] = useState(() => new Date())
  const [fontsReady, setFontsReady] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const [cutIndex, setCutIndex] = useState(0)
  const [showGuide, setShowGuide] = useState(false)

  const [support, setSupport] = useState<ExportSupport | null>(null)
  const [exporting, setExporting] = useState(false)
  const [progress, setProgress] = useState<ExportProgress | null>(null)
  const [result, setResult] = useState<ExportResultState | null>(null)
  const [exportError, setExportError] = useState<string | null>(null)

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const scratchRef = useRef<Scratch | null>(null)
  const audioRef = useRef<AudioContext | null>(null)
  const cutRef = useRef(0)
  const abortRef = useRef<AbortController | null>(null)
  const dragRef = useRef<{ active: boolean; start: number; moved: boolean }>({
    active: false,
    start: 0,
    moved: false,
  })

  const params = useMemo<MatchCutParams>(
    () => ({
      sentence,
      anchorStart: anchor.start,
      anchorEnd: anchor.end,
      ...settings,
    }),
    [sentence, anchor, settings],
  )

  const anchorText = sentence.slice(anchor.start, anchor.end)
  const hasCjk = useMemo(() => containsCjk(sentence), [sentence])
  const tokens = useMemo(() => tokenizeSentence(sentence, tokenMode), [sentence, tokenMode])
  const previewDims = useMemo(
    () => previewDimensions(params.aspect, PREVIEW_LONG_SIDE),
    [params.aspect],
  )
  const frames = totalFrames(params.cutMs, params.cutCount)
  const durationMs = videoDurationMs(frames)
  const safeCutIndex = Math.min(cutIndex, params.cutCount - 1)

  /* ------------------------------------------------------------ 字体就绪 */

  useEffect(() => {
    let cancelled = false
    const ready: Promise<unknown> =
      document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()
    ready
      .then(() => {
        if (!cancelled) setFontsReady(true)
      })
      .catch(() => {
        if (!cancelled) setFontsReady(true)
      })
    return () => {
      cancelled = true
    }
  }, [])

  /* ------------------------------------------------------------ 绘制当前切 */

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !fontsReady) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    if (!scratchRef.current) scratchRef.current = createScratch()
    if (canvas.width !== previewDims.width || canvas.height !== previewDims.height) {
      canvas.width = previewDims.width
      canvas.height = previewDims.height
    }
    const rendered = renderCut(
      ctx,
      {
        params,
        cutIndex: safeCutIndex,
        width: previewDims.width,
        height: previewDims.height,
        date,
      },
      scratchRef.current,
    )
    if (!showGuide) return
    // 中心参考线只画在预览上，不进导出
    ctx.save()
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.strokeStyle = 'rgba(255, 0, 80, 0.9)'
    ctx.lineWidth = 1
    const cx = previewDims.width / 2
    const cy = previewDims.height / 2
    ctx.beginPath()
    ctx.moveTo(cx - 26, cy)
    ctx.lineTo(cx + 26, cy)
    ctx.moveTo(cx, cy - 26)
    ctx.lineTo(cx, cy + 26)
    ctx.stroke()
    if (rendered.box) {
      ctx.strokeRect(rendered.box.left, rendered.box.top, rendered.box.width, rendered.box.height)
    }
    ctx.restore()
  }, [params, safeCutIndex, fontsReady, showGuide, previewDims, date])

  /* ------------------------------------------------------------ rAF 实时播放 */

  const playSound = useCallback((kind: SoundKind, volume: number) => {
    if (!audioRef.current) audioRef.current = createLiveAudioContext()
    const ctx = audioRef.current
    if (!ctx) return
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {})
    }
    playCutSound(ctx, kind, volume)
  }, [])

  useEffect(() => {
    if (!isPlaying) return
    const total = params.cutMs * params.cutCount
    const startedAt = performance.now() - cutRef.current * params.cutMs
    let raf = 0
    const tick = () => {
      const elapsed = performance.now() - startedAt
      const next = cutIndexAtTime(elapsed % total, params.cutMs, params.cutCount)
      if (next !== cutRef.current) {
        cutRef.current = next
        setCutIndex(next)
        if (params.sound) playSound(params.soundKind, params.volume)
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [
    isPlaying,
    params.cutMs,
    params.cutCount,
    params.sound,
    params.soundKind,
    params.volume,
    playSound,
  ])

  /* ------------------------------------------------------------ 句子与锚点 */

  const handleSentenceChange = (value: string) => {
    const next = value.slice(0, MAX_SENTENCE_LENGTH)
    setSentence(next)
    const previous = sentence.slice(anchor.start, anchor.end)
    if (previous) {
      const index = next.indexOf(previous)
      if (index >= 0) {
        setAnchor({ start: index, end: index + previous.length })
        return
      }
    }
    const nextTokens = tokenizeSentence(next, tokenMode)
    const firstWord = nextTokens.find((token) => token.kind === 'word')
    setAnchor(firstWord ? { start: firstWord.start, end: firstWord.end } : { start: 0, end: 0 })
  }

  const applySample = (key: 'en' | 'zh') => {
    const sample = copy.sentence.samples[key]
    setSentence(sample.sentence)
    setAnchor(initialRange(sample.sentence, sample.anchor))
    trackToolUse('text_match_cut', 'sample', { sample: key })
  }

  const charIndexFromElement = (target: EventTarget | null): number | null => {
    const element = (target as HTMLElement | null)?.closest?.('[data-char-index]') as
      | HTMLElement
      | null
    if (!element) return null
    const index = Number(element.dataset.charIndex)
    return Number.isFinite(index) ? index : null
  }

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    const index = charIndexFromElement(event.target)
    if (index === null) return
    event.currentTarget.setPointerCapture(event.pointerId)
    dragRef.current = { active: true, start: index, moved: false }
    setAnchor({ start: index, end: index + 1 })
  }

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    if (!drag.active) return
    const element = document.elementFromPoint(event.clientX, event.clientY)
    const index = charIndexFromElement(element)
    if (index === null) return
    if (index !== drag.start) drag.moved = true
    if (drag.moved) {
      setAnchor(
        clampAnchorRange(sentence, Math.min(drag.start, index), Math.max(drag.start, index) + 1),
      )
    }
  }

  const handlePointerUp = () => {
    const drag = dragRef.current
    if (!drag.active) return
    dragRef.current = { active: false, start: 0, moved: false }
    if (drag.moved) return
    // 单击：按当前选区模式取整个 token（词组 / 单词 / 单字）
    const token = tokenAt(tokens, drag.start)
    if (token && token.kind === 'word') {
      setAnchor({ start: token.start, end: token.end })
    } else {
      setAnchor(clampAnchorRange(sentence, drag.start, drag.start + 1))
    }
  }

  const handlePointerCancel = () => {
    dragRef.current = { active: false, start: 0, moved: false }
  }

  const renderToken = (token: SentenceToken) => {
    const spans: ReactNode[] = []
    let offset = 0
    for (const ch of Array.from(token.text)) {
      const index = token.start + offset
      const inRange = index >= anchor.start && index < anchor.end
      spans.push(
        <span
          key={index}
          data-char-index={index}
          className={cn(inRange && 'bg-yellow-200 text-neutral-900')}
        >
          {ch === ' ' ? String.fromCharCode(160) : ch}
        </span>,
      )
      offset += ch.length
    }
    if (token.kind === 'space') {
      return (
        <span key={'space-' + token.start} className="inline-block" aria-hidden="true">
          {spans}
        </span>
      )
    }
    const selected = token.start >= anchor.start && token.end <= anchor.end
    return (
      <button
        key={'word-' + token.start}
        type="button"
        aria-pressed={selected}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            setAnchor({ start: token.start, end: token.end })
          }
        }}
        onClick={(event) => {
          // 键盘触发的 click（detail 为 0）才走这里，鼠标/触摸由 pointer 事件处理
          if (event.detail === 0) setAnchor({ start: token.start, end: token.end })
        }}
        className="rounded px-0.5 transition-colors hover:bg-muted"
      >
        {spans}
      </button>
    )
  }

  /* ------------------------------------------------------------ 导出 */

  useEffect(() => {
    let cancelled = false
    detectExportSupport()
      .then((value) => {
        if (!cancelled) setSupport(value)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    return () => {
      if (result) URL.revokeObjectURL(result.url)
    }
  }, [result])

  // 验收脚本用：逐帧像素探针，验证锚点锁定偏差
  useEffect(() => {
    const scope = window as unknown as {
      __textMatchCutProbe?: (
        probeParams: MatchCutParams,
        options?: { cutIndices?: number[]; width?: number; height?: number },
      ) => unknown
    }
    scope.__textMatchCutProbe = (probeParams, options) => {
      const dims = EXPORT_DIMENSIONS[probeParams.aspect]
      const width = options?.width ?? dims.width
      const height = options?.height ?? dims.height
      const cutIndices =
        options?.cutIndices ??
        Array.from({ length: probeParams.cutCount }, (_, index) => index)
      return probeAnchorPixels(probeParams, { cutIndices, width, height })
    }
    return () => {
      delete scope.__textMatchCutProbe
    }
  }, [])

  const startExport = async () => {
    if (exporting) return
    setExporting(true)
    setExportError(null)
    setProgress(null)
    const controller = new AbortController()
    abortRef.current = controller
    try {
      const output = await exportMatchCut(params, {
        onProgress: setProgress,
        signal: controller.signal,
      })
      const url = URL.createObjectURL(output.blob)
      setResult((previous) => {
        if (previous) URL.revokeObjectURL(previous.url)
        return { ...output, url }
      })
      trackToolExport('text_match_cut', output.format, {
        engine: output.engine,
        audio: output.hasAudio,
        aspect: params.aspect,
      })
    } catch (error) {
      if ((error as Error | null)?.name !== 'AbortError') {
        setExportError(error instanceof Error ? error.message : String(error))
      }
    } finally {
      setExporting(false)
      abortRef.current = null
    }
  }

  const cancelExport = () => {
    abortRef.current?.abort()
  }

  const format: 'mp4' | 'webm' = support?.format ?? 'mp4'
  const noteCode = result?.note ?? support?.reasonCode ?? 'ok'
  const noteText = copy.exportCard.formatNotes[noteCode]
  const progressPercent =
    progress && progress.total > 0 ? Math.round((progress.done / progress.total) * 100) : 0

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mx-auto max-w-6xl space-y-10">
        {/* Hero */}
        <div className="space-y-3 text-center">
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{copy.hero.title}</h1>
          <p className="mx-auto max-w-3xl text-muted-foreground">{copy.hero.description}</p>
          <p className="text-xs font-medium text-muted-foreground">{copy.hero.privacyBadge}</p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* 左列：输入与参数 */}
          <div className="space-y-6 lg:col-span-5">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center justify-between text-base">
                  <span>{copy.sentence.cardTitle}</span>
                  <span className="text-xs font-normal text-muted-foreground">
                    {copy.sentence.charCount(sentence.length, MAX_SENTENCE_LENGTH)}
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Textarea
                  value={sentence}
                  onChange={(event) => handleSentenceChange(event.target.value)}
                  placeholder={copy.sentence.placeholder}
                  aria-label={copy.sentence.ariaLabel}
                  maxLength={MAX_SENTENCE_LENGTH}
                  rows={2}
                  className="resize-none"
                />
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => applySample('en')}
                  >
                    {copy.sentence.sampleButtons.en}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => applySample('zh')}
                  >
                    {copy.sentence.sampleButtons.zh}
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">{copy.anchor.cardTitle}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-xs text-muted-foreground">{copy.anchor.hint}</p>
                {hasCjk && (
                  <div className="flex flex-wrap items-center gap-2">
                    <Label className="text-xs text-muted-foreground">
                      {copy.anchor.modeLabel}
                    </Label>
                    <Button
                      type="button"
                      size="sm"
                      variant={tokenMode === 'word' ? 'default' : 'outline'}
                      aria-pressed={tokenMode === 'word'}
                      onClick={() => setTokenMode('word')}
                    >
                      {copy.anchor.modeWord}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={tokenMode === 'char' ? 'default' : 'outline'}
                      aria-pressed={tokenMode === 'char'}
                      onClick={() => setTokenMode('char')}
                    >
                      {copy.anchor.modeChar}
                    </Button>
                  </div>
                )}
                <div
                  role="group"
                  aria-label={copy.anchor.ariaLabel}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerCancel}
                  className="flex flex-wrap items-center gap-y-1 rounded-md border bg-muted/30 p-3 text-lg leading-8 select-none touch-none"
                >
                  {tokens.map((token) => renderToken(token))}
                </div>
                <p className="text-sm" aria-live="polite">
                  <span className="text-muted-foreground">{copy.anchor.selectedLabel}: </span>
                  {anchorText ? (
                    <span className="rounded bg-yellow-200 px-1.5 py-0.5 font-semibold text-neutral-900">
                      {anchorText}
                    </span>
                  ) : (
                    <span className="text-muted-foreground">{copy.anchor.none}</span>
                  )}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">{copy.settings.cardTitle}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="space-y-2">
                  <Label className="text-sm font-medium">{copy.settings.themeLabel}</Label>
                  <div className="grid grid-cols-2 gap-2">
                    {THEME_SETTINGS.map((theme) => (
                      <Button
                        key={theme}
                        type="button"
                        size="sm"
                        variant={settings.theme === theme ? 'default' : 'outline'}
                        aria-pressed={settings.theme === theme}
                        onClick={() => setSettings((value) => ({ ...value, theme }))}
                        className="h-auto min-h-[38px] whitespace-normal text-xs"
                      >
                        {copy.settings.themes[theme]}
                      </Button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="text-sm font-medium">{copy.settings.aspectLabel}</Label>
                  <div className="grid grid-cols-2 gap-2">
                    {ASPECT_RATIOS.map((aspect: AspectRatioId) => (
                      <Button
                        key={aspect}
                        type="button"
                        size="sm"
                        variant={settings.aspect === aspect ? 'default' : 'outline'}
                        aria-pressed={settings.aspect === aspect}
                        onClick={() => setSettings((value) => ({ ...value, aspect }))}
                        className="min-h-[38px] text-xs"
                      >
                        {copy.settings.aspects[aspect]}
                      </Button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm font-medium">{copy.settings.cutMsLabel}</Label>
                    <span className="text-xs font-semibold tabular-nums">
                      {copy.settings.cutMsValue(settings.cutMs)}
                    </span>
                  </div>
                  <Slider
                    aria-label={copy.settings.cutMsLabel}
                    min={CUT_MS_MIN}
                    max={CUT_MS_MAX}
                    step={CUT_MS_STEP}
                    value={[settings.cutMs]}
                    onValueChange={([value]) => {
                      if (typeof value === 'number') {
                        setSettings((current) => ({ ...current, cutMs: clampCutMs(value) }))
                      }
                    }}
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm font-medium">{copy.settings.cutCountLabel}</Label>
                    <span className="text-xs font-semibold tabular-nums">
                      {copy.settings.cutCountValue(
                        settings.cutCount,
                        settings.cutMs * settings.cutCount,
                      )}
                    </span>
                  </div>
                  <Slider
                    aria-label={copy.settings.cutCountLabel}
                    min={CUT_COUNT_MIN}
                    max={CUT_COUNT_MAX}
                    step={1}
                    value={[settings.cutCount]}
                    onValueChange={([value]) => {
                      if (typeof value === 'number') {
                        setSettings((current) => ({
                          ...current,
                          cutCount: clampCutCount(value),
                        }))
                      }
                    }}
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm font-medium">{copy.settings.blurLabel}</Label>
                    <span className="text-xs font-semibold tabular-nums">
                      {copy.settings.blurValue(settings.blur)}
                    </span>
                  </div>
                  <Slider
                    aria-label={copy.settings.blurLabel}
                    min={0}
                    max={100}
                    step={1}
                    value={[settings.blur]}
                    onValueChange={([value]) => {
                      if (typeof value === 'number') {
                        setSettings((current) => ({ ...current, blur: clampPercent(value) }))
                      }
                    }}
                  />
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant={settings.highlight ? 'default' : 'outline'}
                    aria-pressed={settings.highlight}
                    onClick={() =>
                      setSettings((value) => ({ ...value, highlight: !value.highlight }))
                    }
                    className="min-h-[38px] text-xs"
                  >
                    {copy.settings.highlightLabel}:{' '}
                    {settings.highlight ? copy.settings.on : copy.settings.off}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={settings.tilt ? 'default' : 'outline'}
                    aria-pressed={settings.tilt}
                    onClick={() => setSettings((value) => ({ ...value, tilt: !value.tilt }))}
                    className="min-h-[38px] text-xs"
                  >
                    {copy.settings.tiltLabel}:{' '}
                    {settings.tilt ? copy.settings.on : copy.settings.off}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={settings.grain ? 'default' : 'outline'}
                    aria-pressed={settings.grain}
                    onClick={() => setSettings((value) => ({ ...value, grain: !value.grain }))}
                    className="min-h-[38px] text-xs"
                  >
                    {copy.settings.grainLabel}:{' '}
                    {settings.grain ? copy.settings.on : copy.settings.off}
                  </Button>
                </div>

                <div className="space-y-2">
                  <Label className="text-sm font-medium">{copy.settings.fillerLangLabel}</Label>
                  <div className="flex flex-wrap gap-2">
                    {FILLER_SETTINGS.map((lang) => (
                      <Button
                        key={lang}
                        type="button"
                        size="sm"
                        variant={settings.fillerLang === lang ? 'default' : 'outline'}
                        aria-pressed={settings.fillerLang === lang}
                        onClick={() => setSettings((value) => ({ ...value, fillerLang: lang }))}
                        className="min-h-[38px] text-xs"
                      >
                        {copy.settings.fillerLangs[lang]}
                      </Button>
                    ))}
                  </div>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setSettings((value) => ({
                      ...value,
                      seed: (value.seed * 1664525 + 1013904223) >>> 0,
                    }))
                  }
                  className="w-full gap-2"
                >
                  <Shuffle className="h-4 w-4" />
                  {copy.settings.reshuffle}
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">{copy.sound.cardTitle}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button
                  type="button"
                  size="sm"
                  variant={settings.sound ? 'default' : 'outline'}
                  aria-pressed={settings.sound}
                  onClick={() => setSettings((value) => ({ ...value, sound: !value.sound }))}
                  className="w-full gap-2"
                >
                  {settings.sound ? (
                    <Volume2 className="h-4 w-4" />
                  ) : (
                    <VolumeX className="h-4 w-4" />
                  )}
                  {copy.sound.enableLabel}: {settings.sound ? copy.settings.on : copy.settings.off}
                </Button>

                <div className="space-y-2">
                  <Label className="text-sm font-medium">{copy.sound.kindLabel}</Label>
                  <div className="grid grid-cols-3 gap-2">
                    {SOUND_KINDS.map((kind) => (
                      <Button
                        key={kind}
                        type="button"
                        size="sm"
                        variant={settings.soundKind === kind ? 'default' : 'outline'}
                        aria-pressed={settings.soundKind === kind}
                        onClick={() => setSettings((value) => ({ ...value, soundKind: kind }))}
                        className="min-h-[38px] text-xs"
                      >
                        {copy.sound.kinds[kind]}
                      </Button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm font-medium">{copy.sound.volumeLabel}</Label>
                    <span className="text-xs font-semibold tabular-nums">
                      {copy.sound.volumeValue(settings.volume)}
                    </span>
                  </div>
                  <Slider
                    aria-label={copy.sound.volumeLabel}
                    min={0}
                    max={100}
                    step={1}
                    disabled={!settings.sound}
                    value={[settings.volume]}
                    onValueChange={([value]) => {
                      if (typeof value === 'number') {
                        setSettings((current) => ({ ...current, volume: clampPercent(value) }))
                      }
                    }}
                  />
                </div>

                <p className="text-xs text-muted-foreground">{copy.sound.hint}</p>
              </CardContent>
            </Card>
          </div>

          {/* 右列：预览与导出 */}
          <div className="space-y-6 lg:col-span-7">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex flex-wrap items-center justify-between gap-2 text-base">
                  <span>{copy.preview.cardTitle}</span>
                  <span className="text-xs font-normal text-muted-foreground">
                    {copy.preview.cutIndicator(safeCutIndex, params.cutCount)}
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="relative flex min-h-[240px] items-center justify-center rounded-md border bg-muted/20 p-2">
                  <canvas
                    ref={canvasRef}
                    width={previewDims.width}
                    height={previewDims.height}
                    className="h-auto max-h-[70vh] w-full rounded object-contain"
                    aria-label={copy.preview.cardTitle}
                  />
                  {!fontsReady && (
                    <span className="absolute text-xs text-muted-foreground">
                      {copy.preview.waitingFonts}
                    </span>
                  )}
                  {fontsReady && !anchorText && (
                    <span className="absolute px-4 text-center text-xs text-muted-foreground">
                      {copy.preview.emptyAnchor}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setIsPlaying((value) => !value)}
                    className="gap-2"
                  >
                    {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                    {isPlaying ? copy.preview.pause : copy.preview.play}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      cutRef.current = 0
                      setCutIndex(0)
                      setIsPlaying(true)
                    }}
                    className="gap-2"
                  >
                    <RotateCcw className="h-4 w-4" />
                    {copy.preview.restart}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={showGuide ? 'default' : 'outline'}
                    aria-pressed={showGuide}
                    onClick={() => setShowGuide((value) => !value)}
                    className="gap-2"
                  >
                    <Crosshair className="h-4 w-4" />
                    {copy.preview.guideLabel}
                  </Button>
                </div>

                <p className="text-xs text-muted-foreground">
                  {copy.preview.meta(previewDims.width, previewDims.height, durationMs)}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex flex-wrap items-center justify-between gap-2 text-base">
                  <span>{copy.exportCard.cardTitle}</span>
                  <span className="rounded bg-muted px-2 py-0.5 text-xs font-medium">
                    {format === 'mp4' ? copy.exportCard.formatMp4 : copy.exportCard.formatWebm}
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {noteText && (
                  <p className="rounded-md border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200">
                    {noteText}
                  </p>
                )}

                {!exporting ? (
                  <Button
                    type="button"
                    onClick={startExport}
                    disabled={!anchorText || support?.reasonCode === 'no-recorder'}
                    className="w-full gap-2"
                  >
                    <Download className="h-4 w-4" />
                    {copy.exportCard.button(format)}
                  </Button>
                ) : (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span>{progress ? copy.exportCard.progress[progress.phase] : ''}</span>
                      <span className="tabular-nums">{progressPercent}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                      <div
                        className="h-full bg-primary transition-all"
                        style={{ width: progressPercent + '%' }}
                      />
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={cancelExport}
                      className="w-full"
                    >
                      {copy.exportCard.cancel}
                    </Button>
                  </div>
                )}

                {exportError && (
                  <div className="space-y-2 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-xs">
                    <p className="font-medium">
                      {copy.exportCard.failed}: {exportError}
                    </p>
                    <Button type="button" size="sm" variant="outline" onClick={startExport}>
                      {copy.exportCard.retry}
                    </Button>
                  </div>
                )}

                {result && (
                  <div className="space-y-3">
                    <p className="text-sm font-medium">{copy.exportCard.resultTitle}</p>
                    <video
                      src={result.url}
                      controls
                      playsInline
                      loop
                      className="max-h-[60vh] w-full rounded-md border bg-black"
                    />
                    <p className="text-xs text-muted-foreground">
                      {copy.exportCard.fileInfo(
                        formatBytes(result.blob.size),
                        (result.durationMs / 1000).toFixed(2) + ' s',
                        result.width + '×' + result.height,
                        result.hasAudio
                          ? copy.exportCard.audioIncluded
                          : copy.exportCard.audioMissing,
                      )}
                    </p>
                    <Button asChild className="w-full gap-2">
                      <a
                        href={result.url}
                        download={'text-match-cut-' + Date.now() + '.' + result.extension}
                      >
                        <Download className="h-4 w-4" />
                        {copy.exportCard.download}
                      </a>
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* SEO 内容区 */}
        <div className="space-y-12">
          <section>
            <h2 className="mb-6 text-center text-2xl font-bold">{copy.sections.features}</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {copy.features.map((feature, index) => {
                const Icon = FEATURE_ICONS[index] ?? ShieldCheck
                return (
                  <Card key={feature.title}>
                    <CardContent className="p-5">
                      <Icon className="mb-3 h-7 w-7 text-primary" />
                      <h3 className="mb-1.5 font-semibold">{feature.title}</h3>
                      <p className="text-sm leading-6 text-muted-foreground">
                        {feature.description}
                      </p>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          </section>

          <section>
            <h2 className="mb-6 text-center text-2xl font-bold">{copy.sections.steps}</h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
              {copy.steps.map((item) => (
                <Card key={item.step}>
                  <CardContent className="p-5">
                    <span className="mb-2 inline-block rounded-md bg-primary/10 px-2.5 py-0.5 text-xs font-bold text-primary">
                      {item.step}
                    </span>
                    <h3 className="mb-1.5 font-semibold">{item.title}</h3>
                    <p className="text-sm leading-6 text-muted-foreground">{item.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>

          <section>
            <h2 className="mb-6 text-center text-2xl font-bold">{copy.sections.faqs}</h2>
            <div className="mx-auto max-w-3xl space-y-4">
              {copy.faqs.map((item) => (
                <Card key={item.question}>
                  <CardContent className="p-5">
                    <h3 className="mb-2 font-semibold">{item.question}</h3>
                    <p className="text-sm leading-6 text-muted-foreground">{item.answer}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>

          <p className="text-center text-xs text-muted-foreground">{copy.footerNote}</p>
        </div>
      </div>
    </div>
  )
}
