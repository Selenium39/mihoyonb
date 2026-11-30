'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import {
  AlertCircle,
  ArrowRight,
  AudioWaveform,
  CheckCircle2,
  Download,
  FileAudio,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Scissors,
  ShieldCheck,
  Square,
  Trash2,
  Undo2,
  Upload,
  VolumeX,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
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
  DEFAULT_SILENCE_OPTIONS,
  applyFade,
  applyRemoveSilence,
  audioBufferToPcm,
  buildExportFilename,
  detectSilence,
  formatTime,
  getDuration,
  muteRange,
  pcmToAudioBuffer,
  pushUndoSnapshot,
  trimDelete,
  trimKeep,
  type PcmAudio,
} from '@/lib/audio-engine'
import { encodeWav } from '@/lib/audio-wav'
import type { Mp3Bitrate } from '@/lib/audio-mp3'
import { trackToolExport, trackToolUse, type ToolId } from '@/lib/analytics'
import type { Locale } from '@/lib/i18n'
import { WaveformCanvas } from './WaveformCanvas'
import type { AudioToolMode } from './types'
import { REMOVE_SILENCE_COPY } from '@/app/zh/remove-silence/copy'
import { AUDIO_TRIMMER_COPY } from '@/app/zh/audio-trimmer/copy'

interface AudioEditorToolProps {
  mode: AudioToolMode
  locale: Locale
}

export function AudioEditorTool({ mode, locale }: AudioEditorToolProps) {
  const copy = mode === 'remove_silence' ? REMOVE_SILENCE_COPY[locale] : AUDIO_TRIMMER_COPY[locale]
  const toolId: ToolId = mode
  const isSilencePrimary = mode === 'remove_silence'

  // File & buffer state (working-buffer chain)
  const [fileName, setFileName] = useState<string>('')
  const [originalPcm, setOriginalPcm] = useState<PcmAudio | null>(null)
  const [workingPcm, setWorkingPcm] = useState<PcmAudio | null>(null)
  const [undoStack, setUndoStack] = useState<PcmAudio[]>([])
  const [isDecoding, setIsDecoding] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [statusMsg, setStatusMsg] = useState<string | null>(null)

  // Selection & playback state
  const [selection, setSelection] = useState<{ start: number; end: number } | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)

  // Remove silence parameters
  const [thresholdDb, setThresholdDb] = useState<number>(DEFAULT_SILENCE_OPTIONS.thresholdDb)
  const [minSilenceSec, setMinSilenceSec] = useState<number>(DEFAULT_SILENCE_OPTIONS.minSilenceSec)
  const [paddingSec, setPaddingSec] = useState<number>(DEFAULT_SILENCE_OPTIONS.paddingSec)
  const [showSilenceOverlay, setShowSilenceOverlay] = useState<boolean>(isSilencePrimary)

  // Fade parameters
  const [fadeInSec, setFadeInSec] = useState<number>(1)
  const [fadeOutSec, setFadeOutSec] = useState<number>(1)

  // Export state
  const [mp3Bitrate, setMp3Bitrate] = useState<Mp3Bitrate>(192)
  const [isExportingMp3, setIsExportingMp3] = useState(false)
  const [mp3Progress, setMp3Progress] = useState(0)

  // Web Audio playback refs (lazily created on first file load / playback)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null)
  const playStartCtxTimeRef = useRef<number>(0)
  const playOffsetRef = useRef<number>(0)
  const playEndLimitRef = useRef<number | null>(null)
  const rafRef = useRef<number | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const duration = workingPcm ? getDuration(workingPcm) : 0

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

  // Cleanup AudioContext on unmount
  useEffect(() => {
    return () => {
      stopPlayback(false)
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close().catch(() => {})
      }
    }
  }, [stopPlayback])

  // Live silence detection preview
  const silencePreview = useMemo(() => {
    if (!workingPcm) return null
    return detectSilence(workingPcm, {
      thresholdDb,
      minSilenceSec,
      paddingSec,
    })
  }, [workingPcm, thresholdDb, minSilenceSec, paddingSec])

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
        // Copy buffer before decodeAudioData (Safari detaches the ArrayBuffer)
        const decoded = await ctx.decodeAudioData(arrayBuffer.slice(0))

        if (decoded.duration > MAX_AUDIO_DURATION_SEC) {
          const mins = (decoded.duration / 60).toFixed(1)
          setErrorMsg(copy.errors.durationTooLong(mins))
          return
        }

        const pcm = audioBufferToPcm(decoded)
        setFileName(file.name)
        setOriginalPcm(pcm)
        setWorkingPcm(pcm)
        setUndoStack([])
        setSelection(null)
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
    if (file) {
      void loadAudioFile(file)
    }
    e.target.value = ''
  }

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file) {
      void loadAudioFile(file)
    }
  }

  const startPlayback = useCallback(
    async (fromSec: number, toSec?: number) => {
      if (!workingPcm) return
      stopPlayback(false)

      const ctx = getAudioContext()
      if (ctx.state === 'suspended') {
        await ctx.resume()
      }

      const audioBuffer = pcmToAudioBuffer(ctx, workingPcm)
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
      playEndLimitRef.current = safeEnd
      sourceNodeRef.current = source

      source.onended = () => {
        if (sourceNodeRef.current === source) {
          stopPlayback(false)
          setCurrentTime(safeEnd >= totalDur - 0.02 ? 0 : safeEnd)
        }
      }

      source.start(0, safeStart, playDuration)
      setIsPlaying(true)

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
    [getAudioContext, stopPlayback, workingPcm],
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

  /** Commit a new working buffer onto the working-buffer chain */
  const commitBuffer = (next: PcmAudio, message: string) => {
    if (!workingPcm) return
    stopPlayback(true)
    setUndoStack((prev) => pushUndoSnapshot(prev, workingPcm))
    setWorkingPcm(next)
    setSelection(null)
    setErrorMsg(null)
    setStatusMsg(message)
  }

  const handleUndo = () => {
    if (undoStack.length === 0) return
    stopPlayback(true)
    const previous = undoStack[undoStack.length - 1]
    setUndoStack((prev) => prev.slice(0, -1))
    setWorkingPcm(previous)
    setSelection(null)
    setErrorMsg(null)
    setStatusMsg(null)
  }

  const handleReset = () => {
    if (!originalPcm || workingPcm === originalPcm) return
    stopPlayback(true)
    setWorkingPcm(originalPcm)
    setUndoStack([])
    setSelection(null)
    setErrorMsg(null)
    setStatusMsg(null)
  }

  const handleApplyRemoveSilence = () => {
    if (!workingPcm || !silencePreview) return
    if (silencePreview.allSilent) {
      setErrorMsg(copy.errors.allSilent)
      return
    }
    if (silencePreview.segmentCount === 0) return

    const next = applyRemoveSilence(workingPcm, silencePreview.removeRanges)
    const savedStr = silencePreview.savedSec.toFixed(2)
    commitBuffer(next, copy.silence.appliedMessage(silencePreview.segmentCount, savedStr))
    trackToolUse(toolId, 'remove_silence', {
      segments: silencePreview.segmentCount,
      saved_sec: Number(savedStr),
    })
  }

  const handleTrimKeep = () => {
    if (!workingPcm || !selection || selection.end - selection.start < 0.01) {
      setErrorMsg(copy.errors.emptySelection)
      return
    }
    try {
      const next = trimKeep(workingPcm, selection.start, selection.end)
      commitBuffer(next, copy.trim.trimmedMessage(formatTime(getDuration(next))))
      trackToolUse(toolId, 'trim', { op: 'keep' })
    } catch {
      setErrorMsg(copy.errors.emptySelection)
    }
  }

  const handleTrimDelete = () => {
    if (!workingPcm || !selection || selection.end - selection.start < 0.01) {
      setErrorMsg(copy.errors.emptySelection)
      return
    }
    try {
      const next = trimDelete(workingPcm, selection.start, selection.end)
      commitBuffer(next, copy.trim.trimmedMessage(formatTime(getDuration(next))))
      trackToolUse(toolId, 'trim', { op: 'delete' })
    } catch {
      setErrorMsg(copy.errors.cannotDeleteAll)
    }
  }

  const handleMuteSelection = () => {
    if (!workingPcm || !selection || selection.end - selection.start < 0.01) {
      setErrorMsg(copy.errors.emptySelection)
      return
    }
    try {
      const next = muteRange(workingPcm, selection.start, selection.end)
      commitBuffer(next, copy.trim.mutedMessage)
      trackToolUse(toolId, 'mute')
    } catch {
      setErrorMsg(copy.errors.emptySelection)
    }
  }

  const handleApplyFade = () => {
    if (!workingPcm) return
    const inSec = Math.max(0, Number.isFinite(fadeInSec) ? fadeInSec : 0)
    const outSec = Math.max(0, Number.isFinite(fadeOutSec) ? fadeOutSec : 0)
    if (inSec === 0 && outSec === 0) return

    const next = applyFade(workingPcm, inSec, outSec)
    commitBuffer(next, copy.fade.appliedMessage(inSec, outSec))
    trackToolUse(toolId, 'fade')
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

  const exportSuffix = isSilencePrimary ? 'no-silence' : 'trimmed'

  const handleExportWav = () => {
    if (!workingPcm) return
    try {
      const wavBuf = encodeWav(workingPcm)
      const blob = new Blob([wavBuf], { type: 'audio/wav' })
      const outName = buildExportFilename(fileName || 'audio', exportSuffix, 'wav')
      triggerDownload(blob, outName)
      setStatusMsg(copy.exportSection.exportedMessage(outName))
      trackToolExport(toolId, 'wav')
    } catch {
      setErrorMsg(copy.errors.exportFailed)
    }
  }

  const handleExportMp3 = async () => {
    if (!workingPcm || isExportingMp3) return
    setIsExportingMp3(true)
    setMp3Progress(0)
    setErrorMsg(null)
    try {
      // Dynamic import: MP3 encoder is lazy-loaded ONLY when user clicks MP3 export
      const { encodeMp3 } = await import('@/lib/audio-mp3')
      const mp3Bytes = await encodeMp3(workingPcm, mp3Bitrate, (ratio) => {
        setMp3Progress(Math.round(ratio * 100))
      })
      const blob = new Blob([mp3Bytes.buffer as ArrayBuffer], { type: 'audio/mpeg' })
      const outName = buildExportFilename(fileName || 'audio', exportSuffix, 'mp3')
      triggerDownload(blob, outName)
      setStatusMsg(copy.exportSection.exportedMessage(outName))
      trackToolExport(toolId, 'mp3', { bitrate: mp3Bitrate })
    } catch {
      setErrorMsg(copy.errors.exportFailed)
    } finally {
      setIsExportingMp3(false)
      setMp3Progress(0)
    }
  }

  const channelLabel = workingPcm
    ? workingPcm.numberOfChannels === 1
      ? copy.fileBar.mono
      : workingPcm.numberOfChannels === 2
        ? copy.fileBar.stereo
        : copy.fileBar.channels(workingPcm.numberOfChannels)
    : ''

  const hasSelection = Boolean(selection && selection.end - selection.start >= 0.01)

  // Reusable Remove Silence panel
  const renderSilencePanel = (prominent: boolean) => (
    <Card className={prominent ? 'border-primary/40 shadow-sm' : ''}>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="text-lg flex items-center gap-2">
            <AudioWaveform className="w-5 h-5 text-primary" />
            {copy.silence.title}
          </CardTitle>
          <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer select-none">
            <input
              type="checkbox"
              checked={showSilenceOverlay}
              onChange={(e) => setShowSilenceOverlay(e.target.checked)}
              className="rounded border-input"
            />
            {copy.silence.highlightToggle}
          </label>
        </div>
        <p className="text-sm text-muted-foreground">{copy.silence.description}</p>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Threshold dB */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="silence-threshold" className="text-sm font-medium">
                {copy.silence.thresholdLabel}
              </Label>
              <span className="text-sm font-mono font-semibold text-primary">
                {thresholdDb} dB
              </span>
            </div>
            <Slider
              id="silence-threshold"
              min={-60}
              max={-20}
              step={1}
              value={[thresholdDb]}
              onValueChange={([v]) => setThresholdDb(v)}
            />
            <p className="text-xs text-muted-foreground">{copy.silence.thresholdHint}</p>
          </div>

          {/* Min silence duration */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="silence-min-dur" className="text-sm font-medium">
                {copy.silence.minDurationLabel}
              </Label>
              <span className="text-sm font-mono font-semibold">{minSilenceSec.toFixed(2)}s</span>
            </div>
            <Slider
              id="silence-min-dur"
              min={0.1}
              max={3.0}
              step={0.05}
              value={[minSilenceSec]}
              onValueChange={([v]) => setMinSilenceSec(Number(v.toFixed(2)))}
            />
            <p className="text-xs text-muted-foreground">{copy.silence.minDurationHint}</p>
          </div>

          {/* Keep padding */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="silence-padding" className="text-sm font-medium">
                {copy.silence.paddingLabel}
              </Label>
              <span className="text-sm font-mono font-semibold">{paddingSec.toFixed(2)}s</span>
            </div>
            <Slider
              id="silence-padding"
              min={0}
              max={0.5}
              step={0.05}
              value={[paddingSec]}
              onValueChange={([v]) => setPaddingSec(Number(v.toFixed(2)))}
            />
            <p className="text-xs text-muted-foreground">{copy.silence.paddingHint}</p>
          </div>
        </div>

        {/* Preview summary + Apply */}
        {silencePreview && (
          <div className="rounded-lg border bg-muted/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {copy.silence.previewTitle}
              </div>
              {silencePreview.allSilent ? (
                <p className="text-sm text-amber-600 dark:text-amber-400 font-medium">
                  {copy.silence.allSilentWarning}
                </p>
              ) : silencePreview.segmentCount === 0 ? (
                <p className="text-sm text-muted-foreground">{copy.silence.noneDetected}</p>
              ) : (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                  <span className="font-semibold text-foreground">
                    {copy.silence.segmentsCount(silencePreview.segmentCount)}
                  </span>
                  <span className="font-semibold text-primary">
                    {copy.silence.timeSaved(silencePreview.savedSec.toFixed(2))}
                  </span>
                  <span className="text-muted-foreground">
                    {copy.silence.newDuration(formatTime(silencePreview.remainingSec))}
                  </span>
                </div>
              )}
            </div>
            <Button
              onClick={handleApplyRemoveSilence}
              disabled={silencePreview.segmentCount === 0 || silencePreview.allSilent}
              size={prominent ? 'default' : 'sm'}
              className="shrink-0"
            >
              <AudioWaveform className="w-4 h-4 mr-1.5" />
              {copy.silence.applyButton}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )

  // Reusable Trim / Mute / Fade panel
  const renderTrimPanel = (prominent: boolean) => (
    <Card className={prominent ? 'border-primary/40 shadow-sm' : ''}>
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center gap-2">
          <Scissors className="w-5 h-5 text-primary" />
          {copy.trim.title}
        </CardTitle>
        <p className="text-sm text-muted-foreground">{copy.trim.description}</p>
      </CardHeader>
      <CardContent className="space-y-5">
        {/* Manual selection time inputs */}
        <div className="flex flex-wrap items-end gap-3">
          <div className="w-32 space-y-1">
            <Label htmlFor="sel-start" className="text-xs">
              {copy.trim.startLabel}
            </Label>
            <Input
              id="sel-start"
              type="number"
              min={0}
              max={duration}
              step={0.05}
              value={selection ? Number(selection.start.toFixed(2)) : 0}
              onChange={(e) => {
                const v = Math.max(0, Math.min(duration, parseFloat(e.target.value) || 0))
                const end = selection ? Math.max(v, selection.end) : duration
                setSelection({ start: v, end })
              }}
              className="h-9 font-mono text-sm"
            />
          </div>
          <div className="w-32 space-y-1">
            <Label htmlFor="sel-end" className="text-xs">
              {copy.trim.endLabel}
            </Label>
            <Input
              id="sel-end"
              type="number"
              min={0}
              max={duration}
              step={0.05}
              value={selection ? Number(selection.end.toFixed(2)) : Number(duration.toFixed(2))}
              onChange={(e) => {
                const v = Math.max(0, Math.min(duration, parseFloat(e.target.value) || 0))
                const start = selection ? Math.min(selection.start, v) : 0
                setSelection({ start, end: v })
              }}
              className="h-9 font-mono text-sm"
            />
          </div>
          <Button
            variant="outline"
            size="sm"
            className="h-9"
            onClick={() => setSelection({ start: 0, end: duration })}
          >
            {copy.trim.selectAll}
          </Button>
          {hasSelection && (
            <Button
              variant="ghost"
              size="sm"
              className="h-9"
              onClick={() => setSelection(null)}
            >
              {copy.player.clearSelection}
            </Button>
          )}
        </div>

        {/* Trim / Mute buttons */}
        <div className="flex flex-wrap gap-2.5">
          <Button
            onClick={handleTrimKeep}
            disabled={!hasSelection}
            variant={prominent ? 'default' : 'secondary'}
          >
            <Scissors className="w-4 h-4 mr-1.5" />
            {copy.trim.keepButton}
          </Button>
          <Button onClick={handleTrimDelete} disabled={!hasSelection} variant="outline">
            <Trash2 className="w-4 h-4 mr-1.5" />
            {copy.trim.deleteButton}
          </Button>
          <Button onClick={handleMuteSelection} disabled={!hasSelection} variant="outline">
            <VolumeX className="w-4 h-4 mr-1.5" />
            {copy.trim.muteButton}
          </Button>
        </div>

        {/* Fade In / Fade Out */}
        <div className="border-t pt-4">
          <div className="text-sm font-medium mb-2.5">{copy.fade.title}</div>
          <div className="flex flex-wrap items-end gap-3">
            <div className="w-32 space-y-1">
              <Label htmlFor="fade-in" className="text-xs">
                {copy.fade.fadeInLabel}
              </Label>
              <Input
                id="fade-in"
                type="number"
                min={0}
                max={30}
                step={0.1}
                value={fadeInSec}
                onChange={(e) => setFadeInSec(Math.max(0, parseFloat(e.target.value) || 0))}
                className="h-9 font-mono text-sm"
              />
            </div>
            <div className="w-32 space-y-1">
              <Label htmlFor="fade-out" className="text-xs">
                {copy.fade.fadeOutLabel}
              </Label>
              <Input
                id="fade-out"
                type="number"
                min={0}
                max={30}
                step={0.1}
                value={fadeOutSec}
                onChange={(e) => setFadeOutSec(Math.max(0, parseFloat(e.target.value) || 0))}
                className="h-9 font-mono text-sm"
              />
            </div>
            <Button
              variant="outline"
              size="sm"
              className="h-9"
              onClick={handleApplyFade}
              disabled={fadeInSec <= 0 && fadeOutSec <= 0}
            >
              {copy.fade.applyButton}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )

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

        {/* Dropzone when no file loaded */}
        {!workingPcm ? (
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
            {/* File & History Bar + Waveform */}
            <Card>
              <CardContent className="p-5 space-y-4">
                {/* File info & history controls */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FileAudio className="w-5 h-5 text-primary shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">{fileName}</p>
                      <p className="text-xs text-muted-foreground font-mono">
                        {formatTime(duration)} · {(workingPcm.sampleRate / 1000).toFixed(1)} kHz ·{' '}
                        {channelLabel}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleUndo}
                      disabled={undoStack.length === 0}
                    >
                      <Undo2 className="w-4 h-4 mr-1.5" />
                      {copy.fileBar.undo(undoStack.length)}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleReset}
                      disabled={workingPcm === originalPcm}
                    >
                      <RotateCcw className="w-4 h-4 mr-1.5" />
                      {copy.fileBar.reset}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Upload className="w-4 h-4 mr-1.5" />
                      {copy.fileBar.changeFile}
                    </Button>
                  </div>
                </div>

                {/* Interactive Waveform */}
                <WaveformCanvas
                  pcm={workingPcm}
                  currentTime={currentTime}
                  selection={selection}
                  silenceRanges={silencePreview?.removeRanges ?? []}
                  showSilenceOverlay={showSilenceOverlay}
                  onSeek={handleSeek}
                  onSelectionChange={setSelection}
                />

                {/* Transport & Selection Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex flex-wrap items-center gap-2">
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
                    {hasSelection && selection && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => void startPlayback(selection.start, selection.end)}
                      >
                        <Play className="w-3.5 h-3.5 mr-1.5" />
                        {copy.player.playSelection}
                      </Button>
                    )}
                    <span className="text-xs font-mono text-muted-foreground ml-1">
                      {formatTime(currentTime)} / {formatTime(duration)}
                    </span>
                  </div>

                  <div className="text-xs text-muted-foreground">
                    {hasSelection && selection ? (
                      <span className="font-mono text-foreground">
                        {copy.player.selectionLabel}: {formatTime(selection.start)} –{' '}
                        {formatTime(selection.end)} ({(selection.end - selection.start).toFixed(2)}s)
                      </span>
                    ) : (
                      <span>{copy.player.waveformHint}</span>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Primary & Secondary Action Panels — ordered by landing page mode */}
            {isSilencePrimary ? (
              <>
                {renderSilencePanel(true)}
                {renderTrimPanel(false)}
              </>
            ) : (
              <>
                {renderTrimPanel(true)}
                {renderSilencePanel(false)}
              </>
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
                    <Button variant="outline" onClick={handleExportWav} className="w-full">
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
                      disabled={isExportingMp3}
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

        {/* ==================== SEO Content (Always SSR-rendered) ==================== */}

        {/* Numbered How-to Steps */}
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

        {/* Parameter / Feature Guide */}
        <section className="mt-12">
          <h2 className="text-2xl font-bold text-center mb-2">{copy.seo.paramsTitle}</h2>
          <p className="text-sm text-muted-foreground text-center max-w-2xl mx-auto mb-6">
            {copy.seo.paramsIntro}
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {copy.seo.params.map((item) => (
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

        {/* Privacy & Limits */}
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

        {/* FAQ */}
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

        {/* Related Tools (Internal Cross-Linking) */}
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
