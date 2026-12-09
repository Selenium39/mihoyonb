'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import {
  AlertCircle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  Download,
  FileAudio,
  GripVertical,
  Layers,
  Loader2,
  Pause,
  Play,
  Plus,
  ShieldCheck,
  Square,
  Trash2,
  Upload,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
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
  estimateMergedDuration,
  formatBytes,
  formatTime,
  getDuration,
  mergePcmAudio,
  pcmToAudioBuffer,
  type MergeTransitionMode,
  type PcmAudio,
} from '@/lib/audio-engine'
import { encodeWav } from '@/lib/audio-wav'
import type { Mp3Bitrate } from '@/lib/audio-mp3'
import { trackToolExport, trackToolUse } from '@/lib/analytics'
import type { Locale } from '@/lib/i18n'
import { WaveformCanvas } from './WaveformCanvas'
import { AUDIO_MERGE_COPY } from '@/app/zh/audio-merge/copy'

interface TrackItem {
  id: string
  name: string
  size: number
  pcm: PcmAudio
  duration: number
}

interface AudioMergeToolProps {
  locale: Locale
}

export function AudioMergeTool({ locale }: AudioMergeToolProps) {
  const copy = AUDIO_MERGE_COPY[locale]

  const [tracks, setTracks] = useState<TrackItem[]>([])
  const [isDecoding, setIsDecoding] = useState(false)
  const [isDraggingFiles, setIsDraggingFiles] = useState(false)
  const [draggedIdx, setDraggedIdx] = useState<number | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [statusMsg, setStatusMsg] = useState<string | null>(null)

  // Merge settings
  const [mode, setMode] = useState<MergeTransitionMode>('concat')
  const [crossfadeSec, setCrossfadeSec] = useState<number>(1.0)
  const [gapSec, setGapSec] = useState<number>(0)

  // Playback state
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)

  // Export state
  const [mp3Bitrate, setMp3Bitrate] = useState<Mp3Bitrate>(192)
  const [isExportingMp3, setIsExportingMp3] = useState(false)
  const [mp3Progress, setMp3Progress] = useState(0)

  // Web Audio refs
  const audioCtxRef = useRef<AudioContext | null>(null)
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null)
  const playStartCtxTimeRef = useRef<number>(0)
  const playOffsetRef = useRef<number>(0)
  const rafRef = useRef<number | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const nextIdRef = useRef<number>(1)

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
        // Ignore if already stopped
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

  const mergeOptions = useMemo(
    () => ({ mode, crossfadeSec, gapSec }),
    [mode, crossfadeSec, gapSec],
  )

  const estimatedTotalSec = useMemo(
    () => estimateMergedDuration(tracks.map((t) => t.duration), mergeOptions),
    [tracks, mergeOptions],
  )

  const mergedResult = useMemo<{ pcm: PcmAudio | null; tooLong: boolean }>(() => {
    if (tracks.length === 0) return { pcm: null, tooLong: false }
    if (estimatedTotalSec > MAX_AUDIO_DURATION_SEC) {
      return { pcm: null, tooLong: true }
    }
    try {
      const pcm = mergePcmAudio(
        tracks.map((t) => t.pcm),
        mergeOptions,
      )
      return { pcm, tooLong: false }
    } catch {
      return { pcm: null, tooLong: true }
    }
  }, [tracks, mergeOptions, estimatedTotalSec])

  const mergedPcm = mergedResult.pcm
  const mergedDuration = mergedPcm ? getDuration(mergedPcm) : estimatedTotalSec

  // Reset playback whenever merged buffer changes
  useEffect(() => {
    stopPlayback(true)
  }, [mergedPcm, stopPlayback])

  const loadAudioFiles = useCallback(
    async (fileList: FileList | File[]) => {
      const files = Array.from(fileList)
      if (files.length === 0) return

      stopPlayback(true)
      setErrorMsg(null)
      setStatusMsg(null)
      setIsDecoding(true)

      const added: TrackItem[] = []
      const errors: string[] = []
      const ctx = getAudioContext()

      for (const file of files) {
        if (file.size > MAX_AUDIO_FILE_BYTES) {
          const mb = (file.size / (1024 * 1024)).toFixed(1)
          errors.push(copy.errors.fileTooLarge(file.name, mb))
          continue
        }
        try {
          const arrayBuffer = await file.arrayBuffer()
          const decoded = await ctx.decodeAudioData(arrayBuffer.slice(0))
          if (decoded.duration > MAX_AUDIO_DURATION_SEC) {
            const mins = (decoded.duration / 60).toFixed(1)
            errors.push(copy.errors.durationTooLong(file.name, mins))
            continue
          }
          const pcm = audioBufferToPcm(decoded)
          added.push({
            id: `track-${nextIdRef.current++}`,
            name: file.name,
            size: file.size,
            pcm,
            duration: getDuration(pcm),
          })
        } catch {
          errors.push(copy.errors.decodeFailed(file.name))
        }
      }

      if (added.length > 0) {
        setTracks((prev) => [...prev, ...added])
      }
      if (errors.length > 0) {
        setErrorMsg(errors[0])
      }
      setIsDecoding(false)
    },
    [copy.errors, getAudioContext, stopPlayback],
  )

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      void loadAudioFiles(e.target.files)
    }
    e.target.value = ''
  }

  const handleDropFiles = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsDraggingFiles(false)
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      void loadAudioFiles(e.dataTransfer.files)
    }
  }

  const moveTrack = (index: number, delta: -1 | 1) => {
    const target = index + delta
    if (target < 0 || target >= tracks.length) return
    setTracks((prev) => {
      const next = [...prev]
      const [item] = next.splice(index, 1)
      next.splice(target, 0, item)
      return next
    })
  }

  const removeTrack = (id: string) => {
    setTracks((prev) => prev.filter((t) => t.id !== id))
    setErrorMsg(null)
    setStatusMsg(null)
  }

  const clearAllTracks = () => {
    stopPlayback(true)
    setTracks([])
    setErrorMsg(null)
    setStatusMsg(null)
  }

  const startPlayback = useCallback(
    async (fromSec: number) => {
      if (!mergedPcm) return
      stopPlayback(false)

      const ctx = getAudioContext()
      if (ctx.state === 'suspended') {
        await ctx.resume()
      }

      const audioBuffer = pcmToAudioBuffer(ctx, mergedPcm)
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
    [getAudioContext, mergedPcm, stopPlayback],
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

  const handleExportWav = () => {
    if (!mergedPcm) return
    setErrorMsg(null)
    try {
      const wavBuf = encodeWav(mergedPcm)
      const blob = new Blob([wavBuf], { type: 'audio/wav' })
      const outName = 'audio-merged.wav'
      triggerDownload(blob, outName)
      setStatusMsg(copy.exportSection.exportedMessage(outName))
      trackToolUse('audio_merge', mode, { tracks: tracks.length })
      trackToolExport('audio_merge', 'wav', { tracks: tracks.length })
    } catch {
      setErrorMsg(copy.errors.exportFailed)
    }
  }

  const handleExportMp3 = async () => {
    if (!mergedPcm || isExportingMp3) return
    setIsExportingMp3(true)
    setMp3Progress(0)
    setErrorMsg(null)
    try {
      const { encodeMp3 } = await import('@/lib/audio-mp3')
      const mp3Bytes = await encodeMp3(mergedPcm, mp3Bitrate, (ratio) => {
        setMp3Progress(Math.round(ratio * 100))
      })
      const blob = new Blob([mp3Bytes.buffer as ArrayBuffer], { type: 'audio/mpeg' })
      const outName = 'audio-merged.mp3'
      triggerDownload(blob, outName)
      setStatusMsg(copy.exportSection.exportedMessage(outName))
      trackToolUse('audio_merge', mode, { tracks: tracks.length })
      trackToolExport('audio_merge', 'mp3', { bitrate: mp3Bitrate, tracks: tracks.length })
    } catch {
      setErrorMsg(copy.errors.exportFailed)
    } finally {
      setIsExportingMp3(false)
      setMp3Progress(0)
    }
  }

  const channelLabel = (ch: number) =>
    ch === 1
      ? copy.trackList.mono
      : ch === 2
        ? copy.trackList.stereo
        : copy.trackList.channels(ch)

  const activeError = errorMsg || (mergedResult.tooLong ? copy.errors.mergedTooLong : null)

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

        {/* Hidden multi-file input */}
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="audio/*,.mp3,.wav,.m4a,.ogg,.aac,.flac,.webm"
          className="hidden"
          onChange={handleFileChange}
        />

        {/* Error banner */}
        {activeError && (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{activeError}</span>
          </div>
        )}

        {/* Status banner */}
        {statusMsg && !activeError && (
          <div
            role="status"
            className="mb-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-700 dark:text-emerald-300 flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{statusMsg}</span>
          </div>
        )}

        {/* Dropzone (full when empty, compact add bar when tracks exist) */}
        {tracks.length === 0 ? (
          <Card
            className={`border-2 border-dashed transition-colors ${
              isDraggingFiles ? 'border-primary bg-primary/5' : 'border-muted-foreground/25'
            }`}
          >
            <CardContent
              className="p-8 md:p-12 text-center cursor-pointer"
              onClick={() => !isDecoding && fileInputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault()
                setIsDraggingFiles(true)
              }}
              onDragLeave={() => setIsDraggingFiles(false)}
              onDrop={handleDropFiles}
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
          <div
            className="space-y-5"
            onDragOver={(e) => {
              e.preventDefault()
              if (draggedIdx === null) setIsDraggingFiles(true)
            }}
            onDragLeave={() => setIsDraggingFiles(false)}
            onDrop={(e) => {
              if (draggedIdx === null) handleDropFiles(e)
            }}
          >
            {/* Track List Card */}
            <Card className={isDraggingFiles ? 'border-primary ring-2 ring-primary/20' : ''}>
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Layers className="w-5 h-5 text-primary" />
                      {copy.trackList.title(tracks.length)}
                    </CardTitle>
                    <p className="text-xs text-muted-foreground mt-1">
                      {copy.trackList.reorderHint}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isDecoding}
                    >
                      {isDecoding ? (
                        <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                      ) : (
                        <Plus className="w-4 h-4 mr-1.5" />
                      )}
                      {copy.dropzone.addMoreButton}
                    </Button>
                    <Button size="sm" variant="ghost" onClick={clearAllTracks}>
                      <Trash2 className="w-4 h-4 mr-1.5" />
                      {copy.trackList.clearAll}
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                {tracks.map((track, idx) => (
                  <div
                    key={track.id}
                    draggable
                    onDragStart={() => setDraggedIdx(idx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault()
                      if (draggedIdx !== null && draggedIdx !== idx) {
                        setTracks((prev) => {
                          const next = [...prev]
                          const [moved] = next.splice(draggedIdx, 1)
                          next.splice(idx, 0, moved)
                          return next
                        })
                      }
                      setDraggedIdx(null)
                    }}
                    onDragEnd={() => setDraggedIdx(null)}
                    className={`flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5 bg-card transition-colors ${
                      draggedIdx === idx ? 'opacity-50 border-primary' : 'hover:bg-muted/30'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <GripVertical className="w-4 h-4 text-muted-foreground shrink-0 cursor-grab" />
                      <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-primary/10 text-primary text-xs font-semibold shrink-0">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{track.name}</p>
                        <p className="text-xs text-muted-foreground font-mono">
                          {formatTime(track.duration)} · {(track.pcm.sampleRate / 1000).toFixed(1)}{' '}
                          kHz · {channelLabel(track.pcm.numberOfChannels)} ·{' '}
                          {formatBytes(track.size)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8"
                        aria-label={copy.trackList.moveUp}
                        disabled={idx === 0}
                        onClick={() => moveTrack(idx, -1)}
                      >
                        <ArrowUp className="w-4 h-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8"
                        aria-label={copy.trackList.moveDown}
                        disabled={idx === tracks.length - 1}
                        onClick={() => moveTrack(idx, 1)}
                      >
                        <ArrowDown className="w-4 h-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 text-muted-foreground hover:text-destructive"
                        aria-label={copy.trackList.remove}
                        onClick={() => removeTrack(track.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Transition & Spacing Settings Card */}
            <Card className="border-primary/40 shadow-sm">
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="text-lg">{copy.settings.title}</CardTitle>
                  <div className="flex items-center gap-2 text-sm">
                    <span className="text-muted-foreground">{copy.settings.totalDurationLabel}:</span>
                    <span className="font-mono font-semibold text-primary">
                      {formatTime(mergedDuration)}
                    </span>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-5">
                {/* Mode selector */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setMode('concat')}
                    className={`rounded-lg border p-3.5 text-left transition-colors ${
                      mode === 'concat'
                        ? 'border-primary bg-primary/5 ring-1 ring-primary'
                        : 'border-border hover:bg-muted/40'
                    }`}
                  >
                    <div className="font-semibold text-sm">{copy.settings.concatLabel}</div>
                    <p className="text-xs text-muted-foreground mt-1">{copy.settings.concatDesc}</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('crossfade')}
                    className={`rounded-lg border p-3.5 text-left transition-colors ${
                      mode === 'crossfade'
                        ? 'border-primary bg-primary/5 ring-1 ring-primary'
                        : 'border-border hover:bg-muted/40'
                    }`}
                  >
                    <div className="font-semibold text-sm">{copy.settings.crossfadeLabel}</div>
                    <p className="text-xs text-muted-foreground mt-1">
                      {copy.settings.crossfadeDesc}
                    </p>
                  </button>
                </div>

                {/* Parameter slider for active mode */}
                {mode === 'concat' ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="merge-gap" className="text-sm font-medium">
                        {copy.settings.gapDurationLabel}
                      </Label>
                      <span className="text-sm font-mono font-semibold text-primary">
                        {gapSec.toFixed(1)} s
                      </span>
                    </div>
                    <Slider
                      id="merge-gap"
                      min={0}
                      max={3}
                      step={0.1}
                      value={[gapSec]}
                      onValueChange={([v]) => setGapSec(Number(v.toFixed(1)))}
                    />
                    <p className="text-xs text-muted-foreground">{copy.settings.gapHint}</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="merge-crossfade" className="text-sm font-medium">
                        {copy.settings.crossfadeDurationLabel}
                      </Label>
                      <span className="text-sm font-mono font-semibold text-primary">
                        {crossfadeSec.toFixed(1)} s
                      </span>
                    </div>
                    <Slider
                      id="merge-crossfade"
                      min={0}
                      max={5}
                      step={0.1}
                      value={[crossfadeSec]}
                      onValueChange={([v]) => setCrossfadeSec(Number(v.toFixed(1)))}
                    />
                    <p className="text-xs text-muted-foreground">{copy.settings.crossfadeHint}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Merged Preview Waveform & Transport */}
            {mergedPcm && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg">{copy.preview.title}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <WaveformCanvas
                    pcm={mergedPcm}
                    currentTime={currentTime}
                    interactionMode="seek"
                    onSeek={handleSeek}
                  />
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <Button size="sm" onClick={togglePlay}>
                        {isPlaying ? (
                          <>
                            <Pause className="w-4 h-4 mr-1.5" />
                            {copy.preview.pause}
                          </>
                        ) : (
                          <>
                            <Play className="w-4 h-4 mr-1.5" />
                            {copy.preview.play}
                          </>
                        )}
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => stopPlayback(true)}>
                        <Square className="w-3.5 h-3.5 mr-1.5" />
                        {copy.preview.stop}
                      </Button>
                      <span className="text-xs font-mono text-muted-foreground ml-1">
                        {formatTime(currentTime)} / {formatTime(mergedDuration)}
                      </span>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {copy.preview.waveformHint}
                    </span>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Export Card */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Download className="w-5 h-5 text-primary" />
                  {copy.exportSection.title}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* WAV Export */}
                  <div className="rounded-lg border p-4 flex flex-col justify-between gap-3">
                    <div>
                      <div className="font-semibold text-sm">WAV (16-bit PCM)</div>
                      <p className="text-xs text-muted-foreground mt-1">
                        {copy.exportSection.wavHint}
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      onClick={handleExportWav}
                      disabled={!mergedPcm}
                      className="w-full"
                    >
                      <Download className="w-4 h-4 mr-1.5" />
                      {copy.exportSection.wavButton}
                    </Button>
                  </div>

                  {/* MP3 Export */}
                  <div className="rounded-lg border p-4 flex flex-col justify-between gap-3">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-sm">MP3</span>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-muted-foreground">
                            {copy.exportSection.mp3BitrateLabel}
                          </span>
                          <Select
                            value={String(mp3Bitrate)}
                            onValueChange={(v) => setMp3Bitrate(Number(v) as Mp3Bitrate)}
                          >
                            <SelectTrigger className="w-28 h-8 text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="128">128 kbps</SelectItem>
                              <SelectItem value="192">192 kbps</SelectItem>
                              <SelectItem value="320">320 kbps</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground">{copy.exportSection.mp3Hint}</p>
                    </div>
                    <Button
                      onClick={() => void handleExportMp3()}
                      disabled={!mergedPcm || isExportingMp3}
                      className="w-full"
                    >
                      {isExportingMp3 ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                          {copy.exportSection.mp3Encoding(mp3Progress)}
                        </>
                      ) : (
                        <>
                          <Download className="w-4 h-4 mr-1.5" />
                          {copy.exportSection.mp3Button} ({mp3Bitrate} kbps)
                        </>
                      )}
                    </Button>
                  </div>
                </div>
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
