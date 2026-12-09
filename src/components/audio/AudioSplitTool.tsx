'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import {
  AlertCircle,
  Archive,
  ArrowRight,
  CheckCircle2,
  Download,
  FileAudio,
  Loader2,
  Pause,
  Play,
  Plus,
  Scissors,
  ShieldCheck,
  Square,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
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
  buildSplitSegmentFilename,
  computeEqualSplitPoints,
  computeFixedDurationSplitPoints,
  formatTime,
  getDuration,
  pcmToAudioBuffer,
  splitPcmByPoints,
  type PcmAudio,
  type SplitSegment,
} from '@/lib/audio-engine'
import { encodeWav } from '@/lib/audio-wav'
import type { Mp3Bitrate } from '@/lib/audio-mp3'
import { trackToolExport, trackToolUse } from '@/lib/analytics'
import type { Locale } from '@/lib/i18n'
import { WaveformCanvas } from './WaveformCanvas'
import { AUDIO_SPLIT_COPY } from '@/app/zh/audio-split/copy'

type SplitMode = 'points' | 'equal'
type EqualSubMode = 'count' | 'duration'
type ExportFormat = 'wav' | 'mp3'

interface AudioSplitToolProps {
  locale: Locale
}

export function AudioSplitTool({ locale }: AudioSplitToolProps) {
  const copy = AUDIO_SPLIT_COPY[locale]

  const [fileName, setFileName] = useState('')
  const [pcm, setPcm] = useState<PcmAudio | null>(null)
  const [isDecoding, setIsDecoding] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [statusMsg, setStatusMsg] = useState<string | null>(null)

  // Split mode & settings
  const [splitMode, setSplitMode] = useState<SplitMode>('points')
  const [customPoints, setCustomPoints] = useState<number[]>([])
  const [manualPointInput, setManualPointInput] = useState<string>('')
  const [equalSubMode, setEqualSubMode] = useState<EqualSubMode>('count')
  const [equalParts, setEqualParts] = useState<number>(3)
  const [chunkSec, setChunkSec] = useState<number>(30)

  // Playback state
  const [isPlaying, setIsPlaying] = useState(false)
  const [playingSegmentIdx, setPlayingSegmentIdx] = useState<number | null>(null)
  const [currentTime, setCurrentTime] = useState(0)

  // Export state
  const [exportFormat, setExportFormat] = useState<ExportFormat>('mp3')
  const [mp3Bitrate, setMp3Bitrate] = useState<Mp3Bitrate>(192)
  const [exportingSegIdx, setExportingSegIdx] = useState<number | null>(null)
  const [isExportingZip, setIsExportingZip] = useState(false)
  const [zipProgress, setZipProgress] = useState<{ done: number; total: number }>({
    done: 0,
    total: 0,
  })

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
    setPlayingSegmentIdx(null)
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

  const activeSplitPoints = useMemo(() => {
    if (!pcm || duration <= 0) return []
    if (splitMode === 'points') {
      return [...customPoints].sort((a, b) => a - b)
    }
    if (equalSubMode === 'count') {
      return computeEqualSplitPoints(duration, equalParts)
    }
    return computeFixedDurationSplitPoints(duration, chunkSec)
  }, [pcm, duration, splitMode, customPoints, equalSubMode, equalParts, chunkSec])

  const segments = useMemo<SplitSegment[]>(() => {
    if (!pcm) return []
    return splitPcmByPoints(pcm, activeSplitPoints)
  }, [pcm, activeSplitPoints])

  const loadAudioFile = useCallback(
    async (file: File) => {
      stopPlayback(true)
      setErrorMsg(null)
      setStatusMsg(null)

      if (file.size > MAX_AUDIO_FILE_BYTES) {
        const mb = (file.size / (1024 * 1024)).toFixed(1)
        setErrorMsg(copy.errors.fileTooLarge(mb))
        return
      }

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
        setPcm(loadedPcm)
        setCustomPoints([])
        setManualPointInput('')
        setCurrentTime(0)
      } catch {
        setErrorMsg(copy.errors.decodeFailed)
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

  const addSplitPoint = useCallback(
    (timeSec: number) => {
      if (!Number.isFinite(timeSec) || timeSec <= 0.02 || timeSec >= duration - 0.02) {
        setErrorMsg(copy.errors.invalidSplitPoint)
        return
      }
      setErrorMsg(null)
      const rounded = Number(timeSec.toFixed(2))
      setCustomPoints((prev) => {
        if (prev.some((p) => Math.abs(p - rounded) < 0.05)) return prev
        return [...prev, rounded].sort((a, b) => a - b)
      })
    },
    [copy.errors.invalidSplitPoint, duration],
  )

  const removeSplitPoint = (pt: number) => {
    setCustomPoints((prev) => prev.filter((p) => p !== pt))
  }

  const handleManualAddPoint = () => {
    const val = parseFloat(manualPointInput)
    if (!Number.isFinite(val)) {
      setErrorMsg(copy.errors.invalidSplitPoint)
      return
    }
    addSplitPoint(val)
    setManualPointInput('')
  }

  const startPlayback = useCallback(
    async (fromSec: number, toSec?: number, segIndex: number | null = null) => {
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
      const safeEnd = toSec !== undefined ? Math.min(totalDur, Math.max(safeStart, toSec)) : totalDur
      const playDuration = safeEnd - safeStart
      if (playDuration <= 0.005) return

      playStartCtxTimeRef.current = ctx.currentTime
      playOffsetRef.current = safeStart
      sourceNodeRef.current = source

      source.onended = () => {
        if (sourceNodeRef.current === source) {
          stopPlayback(false)
          if (segIndex === null) {
            setCurrentTime(safeEnd >= totalDur - 0.02 ? 0 : safeEnd)
          }
        }
      }

      source.start(0, safeStart, playDuration)
      setIsPlaying(true)
      setPlayingSegmentIdx(segIndex)

      const tick = () => {
        if (!audioCtxRef.current || sourceNodeRef.current !== source) return
        const elapsed = audioCtxRef.current.currentTime - playStartCtxTimeRef.current
        const pos = Math.min(safeEnd, playOffsetRef.current + elapsed)
        setCurrentTime(pos)
        if (pos < safeEnd) {
          rafRef.current = requestAnimationFrame(tick)
        }
      }
      rafRef.current = requestAnimationFrame(tick)
    },
    [getAudioContext, pcm, stopPlayback],
  )

  const toggleMainPlay = () => {
    if (isPlaying && playingSegmentIdx === null) {
      stopPlayback(false)
    } else {
      void startPlayback(currentTime, undefined, null)
    }
  }

  const toggleSegmentPlay = (seg: SplitSegment) => {
    if (isPlaying && playingSegmentIdx === seg.index) {
      stopPlayback(false)
    } else {
      void startPlayback(seg.startSec, seg.endSec, seg.index)
    }
  }

  const handleSeek = (timeSec: number) => {
    setCurrentTime(timeSec)
    if (isPlaying && playingSegmentIdx === null) {
      void startPlayback(timeSec, undefined, null)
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

  const encodeSegmentBlob = async (seg: SplitSegment): Promise<Blob> => {
    if (exportFormat === 'wav') {
      const wavBuf = encodeWav(seg.pcm)
      return new Blob([wavBuf], { type: 'audio/wav' })
    }
    const { encodeMp3 } = await import('@/lib/audio-mp3')
    const mp3Bytes = await encodeMp3(seg.pcm, mp3Bitrate)
    return new Blob([mp3Bytes.buffer as ArrayBuffer], { type: 'audio/mpeg' })
  }

  const handleDownloadSegment = async (seg: SplitSegment) => {
    if (exportingSegIdx !== null || isExportingZip) return
    setExportingSegIdx(seg.index)
    setErrorMsg(null)
    try {
      const blob = await encodeSegmentBlob(seg)
      const outName = buildSplitSegmentFilename(
        fileName || 'audio',
        seg.index,
        segments.length,
        seg.startSec,
        seg.endSec,
        exportFormat,
      )
      triggerDownload(blob, outName)
      setStatusMsg(copy.segments.exportedSegmentMessage(outName))
      trackToolUse('audio_split', splitMode, { segments: segments.length })
      trackToolExport('audio_split', exportFormat, { single: true })
    } catch {
      setErrorMsg(copy.errors.exportFailed)
    } finally {
      setExportingSegIdx(null)
    }
  }

  const handleDownloadAllZip = async () => {
    if (segments.length === 0 || isExportingZip || exportingSegIdx !== null) return
    setIsExportingZip(true)
    setZipProgress({ done: 0, total: segments.length })
    setErrorMsg(null)
    try {
      const JSZip = (await import('jszip')).default
      const zip = new JSZip()

      for (let i = 0; i < segments.length; i++) {
        const seg = segments[i]
        const blob = await encodeSegmentBlob(seg)
        const name = buildSplitSegmentFilename(
          fileName || 'audio',
          seg.index,
          segments.length,
          seg.startSec,
          seg.endSec,
          exportFormat,
        )
        zip.file(name, blob)
        setZipProgress({ done: i + 1, total: segments.length })
      }

      const zipBlob = await zip.generateAsync({ type: 'blob' })
      const base = (fileName || 'audio').replace(/\.[^.]+$/, '').replace(/[\\/:*?"<>|]+/g, '_') || 'audio'
      const zipName = `${base}-split-${segments.length}parts.zip`
      triggerDownload(zipBlob, zipName)
      setStatusMsg(copy.segments.exportedZipMessage(zipName, segments.length))
      trackToolUse('audio_split', splitMode, { segments: segments.length })
      trackToolExport('audio_split', 'zip', { format: exportFormat, segments: segments.length })
    } catch {
      setErrorMsg(copy.errors.exportFailed)
    } finally {
      setIsExportingZip(false)
      setZipProgress({ done: 0, total: 0 })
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
          accept="audio/*,.mp3,.wav,.m4a,.ogg,.aac,.flac,.webm"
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
            {/* File Info & Interactive Waveform */}
            <Card>
              <CardContent className="p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FileAudio className="w-5 h-5 text-primary shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">{fileName}</p>
                      <p className="text-xs text-muted-foreground font-mono">
                        {formatTime(duration)} · {(pcm.sampleRate / 1000).toFixed(1)} kHz ·{' '}
                        {channelLabel}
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
                  splitPoints={activeSplitPoints}
                  interactionMode={splitMode === 'points' ? 'split' : 'seek'}
                  onSeek={handleSeek}
                  onAddSplitPoint={addSplitPoint}
                />

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Button size="sm" onClick={toggleMainPlay}>
                      {isPlaying && playingSegmentIdx === null ? (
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
                    {splitMode === 'points' && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => addSplitPoint(currentTime)}
                      >
                        <Scissors className="w-3.5 h-3.5 mr-1.5" />
                        {copy.modeSection.addAtPlayheadButton}
                      </Button>
                    )}
                    <span className="text-xs font-mono text-muted-foreground ml-1">
                      {formatTime(currentTime)} / {formatTime(duration)}
                    </span>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {splitMode === 'points'
                      ? copy.player.waveformHintPoints
                      : copy.player.waveformHintAuto}
                  </span>
                </div>
              </CardContent>
            </Card>

            {/* Split Mode Controls */}
            <Card className="border-primary/40 shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Scissors className="w-5 h-5 text-primary" />
                  {copy.modeSection.title}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setSplitMode('points')}
                    className={`rounded-lg border p-3.5 text-left transition-colors ${
                      splitMode === 'points'
                        ? 'border-primary bg-primary/5 ring-1 ring-primary'
                        : 'border-border hover:bg-muted/40'
                    }`}
                  >
                    <div className="font-semibold text-sm">{copy.modeSection.modePointsLabel}</div>
                    <p className="text-xs text-muted-foreground mt-1">
                      {copy.modeSection.modePointsDesc}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSplitMode('equal')}
                    className={`rounded-lg border p-3.5 text-left transition-colors ${
                      splitMode === 'equal'
                        ? 'border-primary bg-primary/5 ring-1 ring-primary'
                        : 'border-border hover:bg-muted/40'
                    }`}
                  >
                    <div className="font-semibold text-sm">{copy.modeSection.modeEqualLabel}</div>
                    <p className="text-xs text-muted-foreground mt-1">
                      {copy.modeSection.modeEqualDesc}
                    </p>
                  </button>
                </div>

                {splitMode === 'points' ? (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-end gap-3">
                      <div className="w-44 space-y-1">
                        <Label htmlFor="split-point-input" className="text-xs">
                          {copy.modeSection.addPointLabel}
                        </Label>
                        <Input
                          id="split-point-input"
                          type="number"
                          min={0.05}
                          max={Math.max(0.05, Number((duration - 0.05).toFixed(2)))}
                          step={0.1}
                          placeholder={duration > 2 ? (duration / 2).toFixed(2) : '1.00'}
                          value={manualPointInput}
                          onChange={(e) => setManualPointInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleManualAddPoint()
                          }}
                          className="h-9 font-mono text-sm"
                        />
                      </div>
                      <Button size="sm" className="h-9" onClick={handleManualAddPoint}>
                        <Plus className="w-4 h-4 mr-1.5" />
                        {copy.modeSection.addPointButton}
                      </Button>
                      {customPoints.length > 0 && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-9"
                          onClick={() => setCustomPoints([])}
                        >
                          <Trash2 className="w-4 h-4 mr-1.5" />
                          {copy.modeSection.clearPointsButton}
                        </Button>
                      )}
                    </div>

                    <div className="space-y-2">
                      <div className="text-xs font-medium text-muted-foreground">
                        {copy.modeSection.pointsListLabel(customPoints.length)}
                      </div>
                      {customPoints.length === 0 ? (
                        <p className="text-xs text-muted-foreground">
                          {copy.modeSection.noPointsHint}
                        </p>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          {customPoints.map((pt) => (
                            <span
                              key={pt}
                              className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/10 px-2.5 py-1 text-xs font-mono text-foreground"
                            >
                              {formatTime(pt)} ({pt.toFixed(2)}s)
                              <button
                                type="button"
                                onClick={() => removeSplitPoint(pt)}
                                aria-label={`Remove split point ${pt}s`}
                                className="text-muted-foreground hover:text-destructive"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant={equalSubMode === 'count' ? 'default' : 'outline'}
                        onClick={() => setEqualSubMode('count')}
                      >
                        {copy.modeSection.equalByCountLabel}
                      </Button>
                      <Button
                        size="sm"
                        variant={equalSubMode === 'duration' ? 'default' : 'outline'}
                        onClick={() => setEqualSubMode('duration')}
                      >
                        {copy.modeSection.equalByDurationLabel}
                      </Button>
                    </div>

                    {equalSubMode === 'count' ? (
                      <div className="w-48 space-y-1">
                        <Label htmlFor="equal-parts-input" className="text-xs">
                          {copy.modeSection.partCountLabel}
                        </Label>
                        <Input
                          id="equal-parts-input"
                          type="number"
                          min={2}
                          max={100}
                          step={1}
                          value={equalParts}
                          onChange={(e) =>
                            setEqualParts(Math.max(2, Math.min(100, parseInt(e.target.value, 10) || 2)))
                          }
                          className="h-9 font-mono text-sm"
                        />
                      </div>
                    ) : (
                      <div className="w-48 space-y-1">
                        <Label htmlFor="chunk-sec-input" className="text-xs">
                          {copy.modeSection.chunkSecLabel}
                        </Label>
                        <Input
                          id="chunk-sec-input"
                          type="number"
                          min={1}
                          max={Math.max(1, Math.floor(duration))}
                          step={1}
                          value={chunkSec}
                          onChange={(e) =>
                            setChunkSec(Math.max(0.5, parseFloat(e.target.value) || 1))
                          }
                          className="h-9 font-mono text-sm"
                        />
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Segments List & Batch ZIP Export */}
            <Card>
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <CardTitle className="text-lg">
                    {copy.segments.title(segments.length)}
                  </CardTitle>
                  <div className="flex flex-wrap items-center gap-2">
                    <Select
                      value={exportFormat}
                      onValueChange={(v) => setExportFormat(v as ExportFormat)}
                    >
                      <SelectTrigger className="w-28 h-9 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="mp3">MP3</SelectItem>
                        <SelectItem value="wav">WAV</SelectItem>
                      </SelectContent>
                    </Select>

                    {exportFormat === 'mp3' && (
                      <Select
                        value={String(mp3Bitrate)}
                        onValueChange={(v) => setMp3Bitrate(Number(v) as Mp3Bitrate)}
                      >
                        <SelectTrigger className="w-28 h-9 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="128">128 kbps</SelectItem>
                          <SelectItem value="192">192 kbps</SelectItem>
                          <SelectItem value="320">320 kbps</SelectItem>
                        </SelectContent>
                      </Select>
                    )}

                    <Button
                      size="sm"
                      className="h-9"
                      onClick={() => void handleDownloadAllZip()}
                      disabled={segments.length === 0 || isExportingZip || exportingSegIdx !== null}
                    >
                      {isExportingZip ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                          {copy.segments.zippingProgress(zipProgress.done, zipProgress.total)}
                        </>
                      ) : (
                        <>
                          <Archive className="w-4 h-4 mr-1.5" />
                          {copy.segments.downloadAllZip}
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                {segments.map((seg) => {
                  const isThisPlaying = isPlaying && playingSegmentIdx === seg.index
                  const isThisExporting = exportingSegIdx === seg.index
                  const previewName = buildSplitSegmentFilename(
                    fileName || 'audio',
                    seg.index,
                    segments.length,
                    seg.startSec,
                    seg.endSec,
                    exportFormat,
                  )
                  return (
                    <div
                      key={seg.index}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 bg-card"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="inline-flex items-center justify-center px-2 py-0.5 rounded bg-primary/10 text-primary text-xs font-semibold shrink-0">
                          {copy.segments.segmentLabel(seg.index)}
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-mono text-foreground truncate">{previewName}</p>
                          <p className="text-xs text-muted-foreground font-mono">
                            {formatTime(seg.startSec)} – {formatTime(seg.endSec)} ·{' '}
                            {seg.durationSec.toFixed(2)}s
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => toggleSegmentPlay(seg)}
                        >
                          {isThisPlaying ? (
                            <>
                              <Square className="w-3.5 h-3.5 mr-1.5" />
                              {copy.segments.stopSegment}
                            </>
                          ) : (
                            <>
                              <Play className="w-3.5 h-3.5 mr-1.5" />
                              {copy.segments.playSegment}
                            </>
                          )}
                        </Button>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => void handleDownloadSegment(seg)}
                          disabled={exportingSegIdx !== null || isExportingZip}
                        >
                          {isThisExporting ? (
                            <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                          ) : (
                            <Download className="w-3.5 h-3.5 mr-1.5" />
                          )}
                          {copy.segments.downloadSegment}
                        </Button>
                      </div>
                    </div>
                  )
                })}
              </CardContent>
            </Card>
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
