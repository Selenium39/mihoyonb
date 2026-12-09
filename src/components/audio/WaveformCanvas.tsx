'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  computePeaks,
  formatTime,
  getDuration,
  type PcmAudio,
  type SilenceRange,
} from '@/lib/audio-engine'

interface WaveformCanvasProps {
  pcm: PcmAudio
  currentTime: number
  selection?: { start: number; end: number } | null
  silenceRanges?: SilenceRange[]
  showSilenceOverlay?: boolean
  splitPoints?: number[]
  interactionMode?: 'select' | 'split' | 'seek'
  height?: number
  onSeek: (timeSec: number) => void
  onSelectionChange?: (sel: { start: number; end: number } | null) => void
  onAddSplitPoint?: (timeSec: number) => void
  ariaLabel?: string
}

type DragMode = 'none' | 'create' | 'resize-start' | 'resize-end'

const HANDLE_HIT_PX = 10

export function WaveformCanvas({
  pcm,
  currentTime,
  selection = null,
  silenceRanges = [],
  showSilenceOverlay = false,
  splitPoints = [],
  interactionMode = 'select',
  height = 148,
  onSeek,
  onSelectionChange,
  onAddSplitPoint,
  ariaLabel = 'Audio waveform',
}: WaveformCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [width, setWidth] = useState(800)

  const dragRef = useRef<{
    mode: DragMode
    anchorSec: number
    startX: number
    moved: boolean
  }>({ mode: 'none', anchorSec: 0, startX: 0, moved: false })

  const duration = getDuration(pcm)

  // Observe container width for crisp devicePixelRatio rendering
  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const update = () => {
      const rect = el.getBoundingClientRect()
      if (rect.width > 0) setWidth(Math.round(rect.width))
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  // Precompute waveform peaks only when buffer or width changes
  const peaks = useMemo(() => {
    const buckets = Math.max(200, Math.min(1600, Math.round(width)))
    return computePeaks(pcm, buckets)
  }, [pcm, width])

  // Draw waveform, silence overlays, selection region, and playhead
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || width <= 0) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    // Background
    ctx.fillStyle = '#0f172a' // slate-900 for crisp audio contrast
    ctx.fillRect(0, 0, width, height)

    // Center axis line
    const midY = height / 2
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(0, midY)
    ctx.lineTo(width, midY)
    ctx.stroke()

    // Silence ranges overlay (behind waveform bars so audio stays visible)
    if (showSilenceOverlay && duration > 0 && silenceRanges.length > 0) {
      ctx.fillStyle = 'rgba(244, 63, 94, 0.28)' // rose-500 tint
      for (const r of silenceRanges) {
        const x1 = (r.startSec / duration) * width
        const x2 = (r.endSec / duration) * width
        const w = Math.max(1.5, x2 - x1)
        ctx.fillRect(x1, 0, w, height)
      }
    }

    // Selection overlay
    if (selection && duration > 0 && selection.end > selection.start) {
      const sx1 = (selection.start / duration) * width
      const sx2 = (selection.end / duration) * width
      ctx.fillStyle = 'rgba(56, 189, 248, 0.22)' // sky-400 tint
      ctx.fillRect(sx1, 0, Math.max(1, sx2 - sx1), height)
    }

    // Split segment alternating background tint (subtle)
    if (duration > 0 && splitPoints.length > 0) {
      const sorted = [...splitPoints].filter((p) => p > 0 && p < duration).sort((a, b) => a - b)
      const bounds = [0, ...sorted, duration]
      for (let i = 0; i < bounds.length - 1; i++) {
        if (i % 2 === 1) {
          const x1 = (bounds[i] / duration) * width
          const x2 = (bounds[i + 1] / duration) * width
          ctx.fillStyle = 'rgba(251, 191, 36, 0.08)' // subtle amber tint for alternating segments
          ctx.fillRect(x1, 0, Math.max(1, x2 - x1), height)
        }
      }
    }

    // Waveform peaks
    const bucketCount = peaks.length / 2
    const stepX = width / bucketCount
    const ampScale = (height / 2) * 0.88

    ctx.fillStyle = '#38bdf8' // sky-400
    for (let i = 0; i < bucketCount; i++) {
      const min = peaks[i * 2]
      const max = peaks[i * 2 + 1]
      const yTop = midY - max * ampScale
      const yBot = midY - min * ampScale
      const barH = Math.max(1.5, yBot - yTop)
      ctx.fillRect(i * stepX, yTop, Math.max(1, stepX - 0.3), barH)
    }

    // Split point vertical markers (drawn on top of waveform)
    if (duration > 0 && splitPoints.length > 0) {
      ctx.strokeStyle = '#f59e0b' // amber-500
      ctx.fillStyle = '#f59e0b'
      ctx.lineWidth = 2
      for (const pt of splitPoints) {
        if (pt <= 0 || pt >= duration) continue
        const mx = (pt / duration) * width
        ctx.beginPath()
        ctx.moveTo(mx, 0)
        ctx.lineTo(mx, height)
        ctx.stroke()

        // Small top diamond/tab marker
        ctx.fillRect(mx - 4, 0, 8, 10)
      }
    }

    // Selection handles (drawn on top of waveform)
    if (selection && duration > 0 && selection.end > selection.start) {
      const sx1 = (selection.start / duration) * width
      const sx2 = (selection.end / duration) * width
      ctx.strokeStyle = '#38bdf8'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(sx1, 0)
      ctx.lineTo(sx1, height)
      ctx.moveTo(sx2, 0)
      ctx.lineTo(sx2, height)
      ctx.stroke()

      // Small grip tabs at top
      ctx.fillStyle = '#38bdf8'
      ctx.fillRect(sx1 - 4, 0, 8, 12)
      ctx.fillRect(sx2 - 4, 0, 8, 12)
    }

    // Playhead
    if (duration > 0) {
      const px = Math.max(0, Math.min(width, (currentTime / duration) * width))
      ctx.strokeStyle = '#f8fafc'
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.moveTo(px, 0)
      ctx.lineTo(px, height)
      ctx.stroke()
    }
  }, [peaks, width, height, currentTime, duration, selection, silenceRanges, showSilenceOverlay, splitPoints])

  const clientXToTime = (clientX: number): number => {
    const canvas = canvasRef.current
    if (!canvas || duration <= 0) return 0
    const rect = canvas.getBoundingClientRect()
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
    return ratio * duration
  }

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (duration <= 0) return
    const canvas = canvasRef.current
    if (!canvas) return

    if (interactionMode === 'seek') {
      onSeek(clientXToTime(e.clientX))
      return
    }

    if (interactionMode === 'split') {
      const t = clientXToTime(e.clientX)
      if (onAddSplitPoint) {
        onAddSplitPoint(t)
      } else {
        onSeek(t)
      }
      return
    }

    canvas.setPointerCapture(e.pointerId)

    const rect = canvas.getBoundingClientRect()
    const x = e.clientX - rect.left
    const t = clientXToTime(e.clientX)

    if (selection && selection.end > selection.start && onSelectionChange) {
      const sx1 = (selection.start / duration) * rect.width
      const sx2 = (selection.end / duration) * rect.width
      if (Math.abs(x - sx1) <= HANDLE_HIT_PX) {
        dragRef.current = { mode: 'resize-start', anchorSec: selection.end, startX: e.clientX, moved: true }
        return
      }
      if (Math.abs(x - sx2) <= HANDLE_HIT_PX) {
        dragRef.current = { mode: 'resize-end', anchorSec: selection.start, startX: e.clientX, moved: true }
        return
      }
    }

    dragRef.current = { mode: 'create', anchorSec: t, startX: e.clientX, moved: false }
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current
    if (drag.mode === 'none' || duration <= 0 || !onSelectionChange) return

    if (!drag.moved && Math.abs(e.clientX - drag.startX) < 4) return
    drag.moved = true

    const t = clientXToTime(e.clientX)
    const a = drag.anchorSec
    const start = Math.min(a, t)
    const end = Math.max(a, t)
    if (end - start >= 0.01) {
      onSelectionChange({ start, end })
    }
  }

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current
    if (drag.mode === 'none') return

    if (!drag.moved) {
      // Plain click -> seek playhead
      onSeek(clientXToTime(e.clientX))
    }
    dragRef.current = { mode: 'none', anchorSec: 0, startX: 0, moved: false }
  }

  return (
    <div className="space-y-1.5">
      <div
        ref={containerRef}
        className="w-full overflow-hidden rounded-lg border border-slate-700/70 select-none touch-none"
      >
        <canvas
          ref={canvasRef}
          aria-label={ariaLabel}
          role="img"
          style={{ width: '100%', height: `${height}px`, display: 'block', cursor: 'crosshair' }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        />
      </div>
      <div className="flex justify-between text-[11px] font-mono text-muted-foreground px-0.5">
        <span>00:00.00</span>
        <span>{formatTime(duration / 2)}</span>
        <span>{formatTime(duration)}</span>
      </div>
    </div>
  )
}
