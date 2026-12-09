'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Download,
  FileAudio,
  Loader2,
  Pause,
  Play,
  RefreshCw,
  ShieldCheck,
  Square,
  Upload,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  MAX_AUDIO_DURATION_SEC,
  MAX_AUDIO_FILE_BYTES,
  audioBufferToPcm,
  formatBytes,
  formatTime,
  getDuration,
  pcmToAudioBuffer,
  type PcmAudio,
} from '@/lib/audio-engine'
import { encodeWav } from '@/lib/audio-wav'
import type { Mp3Bitrate } from '@/lib/audio-mp3'
import { trackToolExport, trackToolUse } from '@/lib/analytics'
import type { Locale } from '@/lib/i18n'
import { WaveformCanvas } from './WaveformCanvas'
import { AUDIO_CONVERT_COPY } from '@/app/zh/audio-convert/copy'

type TargetFormat = 'mp3' | 'wav'

interface ConversionResult {
  formatLabel: string
  fileName: string
  sizeBytes: number
  durationSec: number
  blob: Blob
}

function detectInputFormatLabel(file: File): string {
  const extMatch = file.name.match(/\.([a-zA-Z0-9]+)$/)
  if (extMatch) return extMatch[1].toUpperCase()
  if (file.type) {
    const sub = file.type.split('/')[1]
    if (sub) return sub.replace(/^x-/, '').toUpperCase()
  }
  return 'AUDIO'
}

interface AudioConvertToolProps {
  locale: Locale
}

export function AudioConvertTool({ locale }: AudioConvertToolProps) {
  const copy = AUDIO_CONVERT_COPY[locale]

  const [fileName, setFileName] = useState('')
  const [inputFormat, setInputFormat] = useState('')
  const [inputSize, setInputSize] = useState(0)
  const [pcm, setPcm] = useState<PcmAudio | null>(null)
  const [isDecoding, setIsDecoding] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [statusMsg, setStatusMsg] = useState<string | null>(null)

  // Conversion settings & result
  const [targetFormat, setTargetFormat] = useState<TargetFormat>('mp3')
  const [mp3Bitrate, setMp3Bitrate] = useState<Mp3Bitrate>(192)
  const [isConverting, setIsConverting] = useState(false)
  const [convertProgress, setConvertProgress] = useState(0)
  const [result, setResult] = useState<ConversionResult | null>(null)

  // Playback state
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)

  // Web Audio refs
  const audioCtxRef = useRef<AudioContext | null>(null)
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null)
  const playStartCtxTimeRef = useRef<number>(0)
  const playOffsetRef = useRef<number>(0)
  const rafRef = useRef<number | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const duration = pcm ? getDuration(pcm) : 0

  const getAudioContext = useCallback((): AudioContext => {
    if (!audioCtxRef.current) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      audioCtxRef.current = new AudioCtx()
    }
    return audioCtxRef.current
  }, [])

  const stopPlayback = useCallback((resetPosition = false) => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    if (sourceNodeRef.current) {
      try {
        sourceNodeRef.current.onended = null
        sourceNodeRef.current.stop()
        sourceNodeRef.current.disconnect()
      } catch {
        // Ignore
      }
      sourceNodeRef.current = null
    }
    setIsPlaying(false)
    if (resetPosition) {
      setCurrentTime(0)
      playOffsetRef.current = 0
    }
  }, [])

  useEffect(() => {
    return () => {
      stopPlayback(false)
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close().catch(() => {})
      }
    }
  }, [stopPlayback])

  const loadAudioFile = useCallback(
    async (file: File) => {
      stopPlayback(true)
      setErrorMsg(null)
      setStatusMsg(null)
      setResult(null)

      if (file.size > MAX_AUDIO_FILE_BYTES) {
        const mb = (file.size / (1024 * 1024)).toFixed(1)
        setErrorMsg(copy.errors.fileTooLarge(mb))
        return
      }

      const fmt = detectInputFormatLabel(file)
      setIsDecoding(true)
      try {
        const arrayBuffer = await file.arrayBuffer()
        const ctx = getAudioContext()
        const decoded = await ctx.decodeAudioData(arrayBuffer.slice(0))

        if (decoded.duration > MAX_AUDIO_DURATION_SEC) {
          const mins = (decoded.duration / 60).toFixed(1)
          setErrorMsg(copy.errors.durationTooLong(mins))
          return
        }

        const loadedPcm = audioBufferToPcm(decoded)
        setFileName(file.name)
        setInputFormat(fmt)
        setInputSize(file.size)
        setPcm(loadedPcm)
        setCurrentTime(0)
        // Smart default: if user uploaded MP3, suggest WAV; otherwise suggest MP3
        setTargetFormat(fmt === 'MP3' ? 'wav' : 'mp3')
      } catch {
        setErrorMsg(copy.errors.decodeUnsupported(fmt))
      } finally {
        setIsDecoding(false)
      }
    },
    [copy.errors, getAudioContext, stopPlayback],
  )

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) void loadAudioFile(file)
    e.target.value = ''
  }

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file) void loadAudioFile(file)
  }

  const startPlayback = useCallback(
    async (fromSec: number) => {
      if (!pcm) return
      stopPlayback(false)

      const ctx = getAudioContext()
      if (ctx.state === 'suspended') {
        await ctx.resume()
      }

      const audioBuffer = pcmToAudioBuffer(ctx, pcm)
      const source = ctx.createBufferSource()
      source.buffer = audioBuffer
      source.connect(ctx.destination)

      const totalDur = audioBuffer.duration
      const safeStart = Math.max(0, Math.min(fromSec >= totalDur - 0.02 ? 0 : fromSec, totalDur))
      const playDuration = totalDur - safeStart
      if (playDuration <= 0.005) return

      playStartCtxTimeRef.current = ctx.currentTime
      playOffsetRef.current = safeStart
      sourceNodeRef.current = source

      source.onended = () => {
        if (sourceNodeRef.current === source) {
          stopPlayback(false)
          setCurrentTime(0)
        }
      }

      source.start(0, safeStart, playDuration)
      setIsPlaying(true)

      const tick = () => {
        if (!audioCtxRef.current || sourceNodeRef.current !== source) return
        const elapsed = audioCtxRef.current.currentTime - playStartCtxTimeRef.current
        const pos = Math.min(totalDur, playOffsetRef.current + elapsed)
        setCurrentTime(pos)
        if (pos < totalDur) {
          rafRef.current = requestAnimationFrame(tick)
        }
      }
      rafRef.current = requestAnimationFrame(tick)
    },
    [getAudioContext, pcm, stopPlayback],
  )

  const togglePlay = () => {
    if (isPlaying) {
      stopPlayback(false)
    } else {
      void startPlayback(currentTime)
    }
  }

  const handleSeek = (timeSec: number) => {
    setCurrentTime(timeSec)
    if (isPlaying) {
      void startPlayback(timeSec)
    }
  }

  const triggerDownload = (blob: Blob, name: string) => {
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = name
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const handleConvert = async () => {
    if (!pcm || isConverting) return
    setIsConverting(true)
    setConvertProgress(0)
    setErrorMsg(null)
    setStatusMsg(null)

    const base =
      (fileName || 'audio').replace(/\.[^.]+$/, '').replace(/[\\/:*?"<>|]+/g, '_').trim() || 'audio'

    try {
      let blob: Blob
      let outName: string
      let formatLabel: string

      if (targetFormat === 'wav') {
        const wavBuf = encodeWav(pcm)
        blob = new Blob([wavBuf], { type: 'audio/wav' })
        outName = `${base}.wav`
        formatLabel = 'WAV (16-bit PCM)'
      } else {
        const { encodeMp3 } = await import('@/lib/audio-mp3')
        const mp3Bytes = await encodeMp3(pcm, mp3Bitrate, (ratio) => {
          setConvertProgress(Math.round(ratio * 100))
        })
        blob = new Blob([mp3Bytes.buffer as ArrayBuffer], { type: 'audio/mpeg' })
        outName = `${base}.mp3`
        formatLabel = `MP3 (${mp3Bitrate} kbps)`
      }

      const convResult: ConversionResult = {
        formatLabel,
        fileName: outName,
        sizeBytes: blob.size,
        durationSec: duration,
        blob,
      }
      setResult(convResult)
      triggerDownload(blob, outName)
      setStatusMsg(copy.convertSection.convertedMessage(outName))
      trackToolUse('audio_convert', `${inputFormat.toLowerCase()}_to_${targetFormat}`)
      trackToolExport('audio_convert', targetFormat, {
        from: inputFormat.toLowerCase(),
        ...(targetFormat === 'mp3' ? { bitrate: mp3Bitrate } : {}),
      })
    } catch {
      setErrorMsg(copy.errors.exportFailed)
    } finally {
      setIsConverting(false)
      setConvertProgress(0)
    }
  }

  const channelLabel = pcm
    ? pcm.numberOfChannels === 1
      ? copy.fileBar.mono
      : pcm.numberOfChannels === 2
        ? copy.fileBar.stereo
        : copy.fileBar.channels(pcm.numberOfChannels)
    : ''

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8 max-w-5xl">
        {/* Hero Header */}
        <header className="text-center mb-8">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 text-primary px-3 py-1 text-xs font-medium mb-3">
            <ShieldCheck className="w-3.5 h-3.5" />
            {copy.badge}
          </div>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-foreground mb-3">
            {copy.h1}
          </h1>
          <p className="text-base text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            {copy.intro}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 mt-4">
            {copy.limitBadges.map((b) => (
              <span
                key={b}
                className="text-xs px-2.5 py-1 rounded-md bg-muted text-muted-foreground"
              >
                {b}
              </span>
            ))}
          </div>
        </header>

        {/* Hidden file input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="audio/*,.mp3,.wav,.m4a,.ogg,.aac,.flac,.webm,.wma"
          className="hidden"
          onChange={handleFileChange}
        />

        {/* Error banner */}
        {errorMsg && (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Status banner */}
        {statusMsg && !errorMsg && (
          <div
            role="status"
            className="mb-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-700 dark:text-emerald-300 flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{statusMsg}</span>
          </div>
        )}

        {!pcm ? (
          <Card
            className={`border-2 border-dashed transition-colors ${
              isDragging ? 'border-primary bg-primary/5' : 'border-muted-foreground/25'
            }`}
          >
            <CardContent
              className="p-8 md:p-12 text-center cursor-pointer"
              onClick={() => !isDecoding && fileInputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault()
                setIsDragging(true)
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
            >
              {isDecoding ? (
                <div className="flex flex-col items-center gap-3 py-4">
                  <Loader2 className="w-10 h-10 text-primary animate-spin" />
                  <p className="text-sm font-medium text-foreground">{copy.dropzone.decoding}</p>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-3">
                  <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                    <Upload className="w-7 h-7" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-lg font-semibold text-foreground">{copy.dropzone.title}</p>
                    <p className="text-sm text-muted-foreground">{copy.dropzone.subtitle}</p>
                  </div>
                  <Button type="button" className="mt-2">
                    <FileAudio className="w-4 h-4 mr-1.5" />
                    {copy.dropzone.button}
                  </Button>
                  <div className="mt-3 space-y-1 text-xs text-muted-foreground">
                    <p>{copy.dropzone.formatsNote}</p>
                    <p>{copy.dropzone.limitsNote}</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-5">
            {/* File Info & Waveform Preview */}
            <Card>
              <CardContent className="p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FileAudio className="w-5 h-5 text-primary shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">{fileName}</p>
                      <p className="text-xs text-muted-foreground font-mono">
                        {inputFormat} · {formatBytes(inputSize)} · {formatTime(duration)} ·{' '}
                        {(pcm.sampleRate / 1000).toFixed(1)} kHz · {channelLabel}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload className="w-4 h-4 mr-1.5" />
                    {copy.fileBar.changeFile}
                  </Button>
                </div>

                <WaveformCanvas
                  pcm={pcm}
                  currentTime={currentTime}
                  interactionMode="seek"
                  height={120}
                  onSeek={handleSeek}
                />

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Button size="sm" onClick={togglePlay}>
                      {isPlaying ? (
                        <>
                          <Pause className="w-4 h-4 mr-1.5" />
                          {copy.player.pause}
                        </>
                      ) : (
                        <>
                          <Play className="w-4 h-4 mr-1.5" />
                          {copy.player.play}
                        </>
                      )}
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => stopPlayback(true)}>
                      <Square className="w-3.5 h-3.5 mr-1.5" />
                      {copy.player.stop}
                    </Button>
                    <span className="text-xs font-mono text-muted-foreground ml-1">
                      {formatTime(currentTime)} / {formatTime(duration)}
                    </span>
                  </div>
                  <span className="text-xs text-muted-foreground">{copy.player.waveformHint}</span>
                </div>
              </CardContent>
            </Card>

            {/* Target Format & Convert Card */}
            <Card className="border-primary/40 shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center gap-2">
                  <RefreshCw className="w-5 h-5 text-primary" />
                  {copy.convertSection.title}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setTargetFormat('mp3')}
                    className={`rounded-lg border p-4 text-left transition-colors ${
                      targetFormat === 'mp3'
                        ? 'border-primary bg-primary/5 ring-1 ring-primary'
                        : 'border-border hover:bg-muted/40'
                    }`}
                  >
                    <div className="font-semibold text-sm">{copy.convertSection.mp3OptionTitle}</div>
                    <p className="text-xs text-muted-foreground mt-1">
                      {copy.convertSection.mp3OptionDesc}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTargetFormat('wav')}
                    className={`rounded-lg border p-4 text-left transition-colors ${
                      targetFormat === 'wav'
                        ? 'border-primary bg-primary/5 ring-1 ring-primary'
                        : 'border-border hover:bg-muted/40'
                    }`}
                  >
                    <div className="font-semibold text-sm">{copy.convertSection.wavOptionTitle}</div>
                    <p className="text-xs text-muted-foreground mt-1">
                      {copy.convertSection.wavOptionDesc}
                    </p>
                  </button>
                </div>

                {targetFormat === 'mp3' && (
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-sm font-medium">{copy.convertSection.bitrateLabel}</span>
                    <Select
                      value={String(mp3Bitrate)}
                      onValueChange={(v) => setMp3Bitrate(Number(v) as Mp3Bitrate)}
                    >
                      <SelectTrigger className="w-36 h-9 text-sm">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="128">128 kbps</SelectItem>
                        <SelectItem value="192">192 kbps</SelectItem>
                        <SelectItem value="320">320 kbps</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}

                <Button
                  size="lg"
                  className="w-full sm:w-auto"
                  onClick={() => void handleConvert()}
                  disabled={isConverting}
                >
                  {isConverting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      {targetFormat === 'mp3'
                        ? copy.convertSection.convertingMp3(convertProgress)
                        : copy.convertSection.convertingWav}
                    </>
                  ) : (
                    <>
                      <RefreshCw className="w-4 h-4 mr-2" />
                      {copy.convertSection.convertButton(targetFormat.toUpperCase())}
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>

            {/* Before / After Conversion Summary */}
            {result && (
              <Card className="border-emerald-500/40">
                <CardHeader className="pb-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                      {copy.convertSection.resultTitle}
                    </CardTitle>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => triggerDownload(result.blob, result.fileName)}
                    >
                      <Download className="w-4 h-4 mr-1.5" />
                      {copy.convertSection.downloadAgainButton(result.fileName)}
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="rounded-lg border bg-muted/30 p-4 space-y-2">
                      <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        {copy.convertSection.beforeLabel}
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">{copy.convertSection.formatField}</span>
                        <span className="font-mono font-semibold">{inputFormat}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">{copy.convertSection.sizeField}</span>
                        <span className="font-mono font-semibold">{formatBytes(inputSize)}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">{copy.convertSection.durationField}</span>
                        <span className="font-mono font-semibold">{formatTime(duration)}</span>
                      </div>
                    </div>

                    <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-4 space-y-2">
                      <div className="text-xs font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
                        {copy.convertSection.afterLabel}
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">{copy.convertSection.formatField}</span>
                        <span className="font-mono font-semibold">{result.formatLabel}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">{copy.convertSection.sizeField}</span>
                        <span className="font-mono font-semibold">{formatBytes(result.sizeBytes)}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">{copy.convertSection.durationField}</span>
                        <span className="font-mono font-semibold">{formatTime(result.durationSec)}</span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        )}

        {/* ==================== SEO Content ==================== */}
        <section className="mt-14">
          <h2 className="text-2xl font-bold text-center mb-6">{copy.seo.stepsTitle}</h2>
          <ol className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {copy.seo.steps.map((step, idx) => (
              <li key={step.title}>
                <Card className="h-full">
                  <CardContent className="p-5 space-y-2">
                    <div className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-primary/10 text-primary text-sm font-bold">
                      {idx + 1}
                    </div>
                    <h3 className="font-semibold text-base">{step.title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {step.description}
                    </p>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-12">
          <h2 className="text-2xl font-bold text-center mb-2">{copy.seo.featuresTitle}</h2>
          <p className="text-sm text-muted-foreground text-center max-w-2xl mx-auto mb-6">
            {copy.seo.featuresIntro}
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {copy.seo.features.map((item) => (
              <Card key={item.name} className="h-full">
                <CardContent className="p-5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-semibold text-base">{item.name}</h3>
                    {item.defaultVal && (
                      <span className="text-xs font-mono px-2 py-0.5 rounded bg-muted text-muted-foreground">
                        {item.defaultVal}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {item.description}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        <section className="mt-12">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardContent className="p-5 space-y-2">
                <h2 className="font-semibold text-base flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  {copy.seo.privacyTitle}
                </h2>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {copy.seo.privacyBody}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5 space-y-2">
                <h2 className="font-semibold text-base flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-600" />
                  {copy.seo.limitsTitle}
                </h2>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {copy.seo.limitsBody}
                </p>
              </CardContent>
            </Card>
          </div>
        </section>

        <section className="mt-12">
          <h2 className="text-2xl font-bold text-center mb-6">{copy.seo.faqTitle}</h2>
          <div className="max-w-3xl mx-auto space-y-3">
            {copy.seo.faqs.map((item) => (
              <Card key={item.question}>
                <CardContent className="p-5">
                  <h3 className="font-semibold text-base mb-2">{item.question}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{item.answer}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        <section className="mt-12 mb-4">
          <h2 className="text-xl font-bold text-center mb-5">{copy.seo.relatedTitle}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-3xl mx-auto">
            {copy.seo.relatedLinks.map((rel) => (
              <Link key={rel.href} href={rel.href} className="group block">
                <Card className="h-full transition-colors group-hover:border-primary/50">
                  <CardContent className="p-5 flex flex-col justify-between gap-3 h-full">
                    <div className="space-y-1.5">
                      <h3 className="font-semibold text-base group-hover:text-primary transition-colors">
                        {rel.title}
                      </h3>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {rel.description}
                      </p>
                    </div>
                    <span className="inline-flex items-center text-xs font-medium text-primary">
                      {rel.cta}
                      <ArrowRight className="w-3.5 h-3.5 ml-1 group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
