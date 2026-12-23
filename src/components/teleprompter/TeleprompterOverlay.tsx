'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ChevronDown,
  ChevronUp,
  FlipHorizontal,
  Minus,
  Moon,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sun,
  X,
} from 'lucide-react'
import { Slider } from '@/components/ui/slider'
import type { TeleprompterCopy } from '@/app/(en)/teleprompter/copy'
import {
  COUNTDOWN_SECONDS,
  FONT_SIZE_MAX,
  FONT_SIZE_MIN,
  FONT_SIZE_STEP,
  SPEED_MAX,
  SPEED_MIN,
  clampFontSize,
  clampSpeedLevel,
  exitDocumentFullscreen,
  getFullscreenElement,
  getSpeedPxPerSecond,
  requestElementFullscreen,
  type TeleprompterSettings,
} from '@/lib/teleprompter'

export interface TeleprompterOverlayProps {
  script: string
  settings: TeleprompterSettings
  copy: TeleprompterCopy
  onUpdateSettings: (patch: Partial<TeleprompterSettings>) => void
  onExit: () => void
}

export function TeleprompterOverlay({
  script,
  settings,
  copy,
  onUpdateSettings,
  onExit,
}: TeleprompterOverlayProps) {
  const overlayRef = useRef<HTMLDivElement | null>(null)
  const scrollContainerRef = useRef<HTMLDivElement | null>(null)
  const progressBarRef = useRef<HTMLDivElement | null>(null)

  const scrollPosRef = useRef<number>(0)
  const lastFrameTimeRef = useRef<number | null>(null)
  const rafIdRef = useRef<number | null>(null)
  const speedLevelRef = useRef<number>(settings.speedLevel)
  const isPlayingRef = useRef<boolean>(false)
  const enteredNativeFullscreenRef = useRef<boolean>(false)
  const exitingRef = useRef<boolean>(false)
  const pointerDownRef = useRef<{ x: number; y: number } | null>(null)

  const [countdown, setCountdown] = useState<number>(COUNTDOWN_SECONDS)
  const [isPlaying, setIsPlaying] = useState<boolean>(false)
  const [reachedEnd, setReachedEnd] = useState<boolean>(false)
  const [isNativeFullscreen, setIsNativeFullscreen] = useState<boolean>(false)
  const [controlsCollapsed, setControlsCollapsed] = useState<boolean>(false)

  useEffect(() => {
    speedLevelRef.current = settings.speedLevel
  }, [settings.speedLevel])

  useEffect(() => {
    isPlayingRef.current = isPlaying
  }, [isPlaying])

  const updateProgressBar = useCallback((pos: number, maxScroll: number) => {
    const bar = progressBarRef.current
    if (!bar) return
    const ratio = maxScroll > 0 ? Math.max(0, Math.min(1, pos / maxScroll)) : 0
    bar.style.transform = `scaleX(${ratio})`
  }, [])

  const handleExit = useCallback(() => {
    if (exitingRef.current) return
    exitingRef.current = true
    isPlayingRef.current = false
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current)
      rafIdRef.current = null
    }
    void exitDocumentFullscreen().finally(() => {
      onExit()
    })
  }, [onExit])

  // Lock body scroll & enter Fullscreen API (with automatic full-viewport fallback)
  useEffect(() => {
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const overlayEl = overlayRef.current
    if (overlayEl) {
      void requestElementFullscreen(overlayEl).then((ok) => {
        if (ok) {
          enteredNativeFullscreenRef.current = true
          setIsNativeFullscreen(true)
        }
      })
    }

    const onFullscreenChange = () => {
      const fsEl = getFullscreenElement()
      if (fsEl && fsEl === overlayRef.current) {
        enteredNativeFullscreenRef.current = true
        setIsNativeFullscreen(true)
      } else if (!fsEl && enteredNativeFullscreenRef.current) {
        setIsNativeFullscreen(false)
        handleExit()
      }
    }

    document.addEventListener('fullscreenchange', onFullscreenChange)
    document.addEventListener('webkitfullscreenchange', onFullscreenChange)

    return () => {
      document.body.style.overflow = prevOverflow
      document.removeEventListener('fullscreenchange', onFullscreenChange)
      document.removeEventListener('webkitfullscreenchange', onFullscreenChange)
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current)
        rafIdRef.current = null
      }
    }
  }, [handleExit])

  // 3-second countdown before starting auto-scroll
  useEffect(() => {
    if (countdown <= 0) return
    const timer = window.setTimeout(() => {
      setCountdown((prev) => {
        const next = prev - 1
        if (next <= 0) {
          setIsPlaying(true)
          return 0
        }
        return next
      })
    }, 1000)
    return () => window.clearTimeout(timer)
  }, [countdown])

  // Frame-rate-independent smooth scroll loop (requestAnimationFrame + deltaTime + float accumulator)
  useEffect(() => {
    if (!isPlaying) {
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current)
        rafIdRef.current = null
      }
      lastFrameTimeRef.current = null
      return
    }

    lastFrameTimeRef.current = null

    const step = (now: number) => {
      if (!isPlayingRef.current) return
      const el = scrollContainerRef.current
      if (!el) return

      if (lastFrameTimeRef.current === null) {
        lastFrameTimeRef.current = now
        rafIdRef.current = requestAnimationFrame(step)
        return
      }

      // Clamp dt to 100ms so tab switches or GC pauses never cause position jumps
      const dt = Math.min((now - lastFrameTimeRef.current) / 1000, 0.1)
      lastFrameTimeRef.current = now

      const maxScroll = Math.max(0, el.scrollHeight - el.clientHeight)
      if (maxScroll <= 0) {
        updateProgressBar(1, 1)
        setReachedEnd(true)
        setIsPlaying(false)
        return
      }

      const speedPxPerSec = getSpeedPxPerSecond(speedLevelRef.current)
      const nextPos = Math.min(maxScroll, scrollPosRef.current + speedPxPerSec * dt)
      scrollPosRef.current = nextPos
      el.scrollTop = nextPos
      updateProgressBar(nextPos, maxScroll)

      if (nextPos >= maxScroll) {
        setReachedEnd(true)
        setIsPlaying(false)
        return
      }

      rafIdRef.current = requestAnimationFrame(step)
    }

    rafIdRef.current = requestAnimationFrame(step)

    return () => {
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current)
        rafIdRef.current = null
      }
      lastFrameTimeRef.current = null
    }
  }, [isPlaying, updateProgressBar])

  // Keep scrollPosRef clamped if fontSize or lineHeight changes scrollHeight
  useEffect(() => {
    const el = scrollContainerRef.current
    if (!el) return
    const maxScroll = Math.max(0, el.scrollHeight - el.clientHeight)
    if (scrollPosRef.current > maxScroll) {
      scrollPosRef.current = maxScroll
      el.scrollTop = maxScroll
    }
    updateProgressBar(scrollPosRef.current, maxScroll)
  }, [settings.fontSize, settings.lineHeight, updateProgressBar])

  const handleRestart = useCallback(() => {
    const el = scrollContainerRef.current
    scrollPosRef.current = 0
    lastFrameTimeRef.current = null
    if (el) {
      el.scrollTop = 0
    }
    updateProgressBar(0, 1)
    setReachedEnd(false)
    setIsPlaying(false)
    setCountdown(COUNTDOWN_SECONDS)
  }, [updateProgressBar])

  const handleTogglePlay = useCallback(() => {
    if (countdown > 0) {
      setCountdown(0)
      setIsPlaying(true)
      return
    }
    if (reachedEnd) {
      handleRestart()
      return
    }
    setIsPlaying((prev) => !prev)
  }, [countdown, reachedEnd, handleRestart])

  const handleSkipCountdown = useCallback(() => {
    setCountdown(0)
    setIsPlaying(true)
  }, [])

  // Sync manual scrolling (wheel, touch drag, scrollbar) without introducing subpixel drift during rAF
  const handleScroll = useCallback(() => {
    const el = scrollContainerRef.current
    if (!el) return
    const maxScroll = Math.max(0, el.scrollHeight - el.clientHeight)
    if (!isPlayingRef.current || Math.abs(el.scrollTop - scrollPosRef.current) > 2.5) {
      scrollPosRef.current = el.scrollTop
      updateProgressBar(el.scrollTop, maxScroll)
      if (el.scrollTop < maxScroll - 2) {
        setReachedEnd(false)
      }
    }
  }, [updateProgressBar])

  // Keyboard shortcuts: Space (play/pause), Arrows/+/- (speed), M (mirror), R (restart), Esc (exit)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        handleExit()
        return
      }
      if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault()
        handleTogglePlay()
        return
      }
      if (e.key === 'ArrowUp' || e.key === 'ArrowRight' || e.key === '+' || e.key === '=') {
        e.preventDefault()
        onUpdateSettings({ speedLevel: clampSpeedLevel(speedLevelRef.current + 1) })
        return
      }
      if (e.key === 'ArrowDown' || e.key === 'ArrowLeft' || e.key === '-') {
        e.preventDefault()
        onUpdateSettings({ speedLevel: clampSpeedLevel(speedLevelRef.current - 1) })
        return
      }
      if (e.key === 'm' || e.key === 'M') {
        e.preventDefault()
        onUpdateSettings({ mirrored: !settings.mirrored })
        return
      }
      if (e.key === 'r' || e.key === 'R') {
        e.preventDefault()
        handleRestart()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleExit, handleRestart, handleTogglePlay, onUpdateSettings, settings.mirrored])

  const isDark = settings.theme === 'dark'
  const speedDescriptor =
    copy.settings.speedDescriptors[settings.speedLevel - 1] ?? ''

  const surfaceClasses = isDark
    ? 'bg-black text-white'
    : 'bg-white text-neutral-950'

  const hudSurfaceClasses = isDark
    ? 'bg-neutral-950/92 border-white/15 text-white'
    : 'bg-neutral-100/95 border-neutral-300 text-neutral-900'

  const hudButtonClasses = isDark
    ? 'bg-white/10 hover:bg-white/20 active:bg-white/25 text-white border-white/15'
    : 'bg-black/5 hover:bg-black/10 active:bg-black/15 text-neutral-900 border-neutral-300'

  const hudActiveButtonClasses = isDark
    ? 'bg-blue-600 hover:bg-blue-500 text-white border-blue-500'
    : 'bg-blue-600 hover:bg-blue-700 text-white border-blue-600'

  return (
    <div
      ref={overlayRef}
      role="dialog"
      aria-modal="true"
      aria-label={copy.hero.title}
      data-testid="teleprompter-overlay"
      data-theme={settings.theme}
      className={`fixed inset-0 z-[100] flex flex-col overflow-hidden select-none ${surfaceClasses}`}
    >
      {/* Slim top progress bar */}
      <div
        className={`relative h-1.5 w-full shrink-0 ${
          isDark ? 'bg-white/15' : 'bg-black/10'
        }`}
        aria-hidden="true"
      >
        <div
          ref={progressBarRef}
          data-testid="teleprompter-progress-bar"
          className="h-full w-full origin-left bg-blue-500 will-change-transform"
          style={{ transform: 'scaleX(0)' }}
        />
      </div>

      {/* Subtle eye-line reading guide markers on left & right edges */}
      <div
        className="pointer-events-none fixed inset-x-0 top-[30%] z-10 flex items-center justify-between px-2 sm:px-4"
        aria-hidden="true"
      >
        <div
          className={`h-0 w-0 border-y-[8px] border-l-[12px] border-y-transparent ${
            isDark ? 'border-l-blue-400/75' : 'border-l-blue-600/75'
          }`}
        />
        <div
          className={`h-0 w-0 border-y-[8px] border-r-[12px] border-y-transparent ${
            isDark ? 'border-r-blue-400/75' : 'border-r-blue-600/75'
          }`}
        />
      </div>

      {/* Scrollable teleprompter viewport (tap to play/pause, drag/wheel to scrub) */}
      <div
        ref={scrollContainerRef}
        data-testid="teleprompter-scroll-container"
        onScroll={handleScroll}
        onPointerDown={(e) => {
          pointerDownRef.current = { x: e.clientX, y: e.clientY }
        }}
        onPointerUp={(e) => {
          const start = pointerDownRef.current
          pointerDownRef.current = null
          if (!start) return
          const dx = Math.abs(e.clientX - start.x)
          const dy = Math.abs(e.clientY - start.y)
          if (dx < 10 && dy < 10) {
            handleTogglePlay()
          }
        }}
        className="relative flex-1 overflow-y-auto overscroll-contain px-5 sm:px-10 md:px-16"
        style={{ WebkitOverflowScrolling: 'touch' }}
      >
        <div
          data-testid="teleprompter-script-content"
          data-mirrored={settings.mirrored ? 'true' : 'false'}
          className="mx-auto max-w-4xl pt-[28vh] pb-[72vh] whitespace-pre-wrap break-words font-medium tracking-normal"
          style={{
            fontSize: `${settings.fontSize}px`,
            lineHeight: settings.lineHeight,
            transform: settings.mirrored ? 'scaleX(-1)' : undefined,
          }}
        >
          {script}
        </div>
      </div>

      {/* 3-Second Countdown Overlay */}
      {countdown > 0 && (
        <div
          data-testid="teleprompter-countdown"
          className={`fixed inset-0 z-30 flex flex-col items-center justify-center gap-5 px-4 ${
            isDark ? 'bg-black/80 text-white' : 'bg-white/85 text-neutral-950'
          }`}
        >
          <div className="text-8xl sm:text-9xl font-bold tabular-nums leading-none">
            {countdown}
          </div>
          <p className="text-base sm:text-lg opacity-80 text-center">
            {copy.prompter.countdownHint}
          </p>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleSkipCountdown}
              className="min-h-[44px] rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 active:bg-blue-700"
            >
              {copy.prompter.skipCountdown}
            </button>
            <button
              type="button"
              onClick={handleExit}
              className={`min-h-[44px] rounded-lg border px-4 py-2.5 text-sm font-medium ${hudButtonClasses}`}
            >
              {copy.prompter.exit}
            </button>
          </div>
        </div>
      )}

      {/* End of script banner */}
      {reachedEnd && countdown === 0 && (
        <div className="pointer-events-none fixed inset-x-0 top-14 z-20 flex justify-center px-4">
          <div
            className={`pointer-events-auto flex items-center gap-3 rounded-full border px-4 py-2 text-sm shadow-lg ${hudSurfaceClasses}`}
          >
            <span>{copy.prompter.endOfScript}</span>
            <button
              type="button"
              onClick={handleRestart}
              className="rounded-full bg-blue-600 px-3 py-1 text-xs font-semibold text-white hover:bg-blue-500"
            >
              {copy.prompter.restart}
            </button>
          </div>
        </div>
      )}

      {/* Bottom Control Bar HUD (never mirrored, touch-friendly sizing) */}
      <div
        className={`relative z-20 shrink-0 border-t backdrop-blur-md transition-all ${hudSurfaceClasses}`}
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        {controlsCollapsed ? (
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-3 py-2">
            <button
              type="button"
              onClick={handleTogglePlay}
              className={`inline-flex min-h-[44px] items-center gap-2 rounded-lg border px-4 text-sm font-semibold ${hudActiveButtonClasses}`}
            >
              {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {isPlaying ? copy.prompter.pause : copy.prompter.play}
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setControlsCollapsed(false)}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3 text-sm ${hudButtonClasses}`}
              >
                <ChevronUp className="h-4 w-4" />
                {copy.prompter.showControls}
              </button>
              <button
                type="button"
                onClick={handleExit}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3 text-sm ${hudButtonClasses}`}
              >
                <X className="h-4 w-4" />
                {copy.prompter.exit}
              </button>
            </div>
          </div>
        ) : (
          <div className="mx-auto max-w-6xl space-y-2.5 px-3 py-2.5 sm:px-5 sm:py-3">
            {/* Row 1: Primary Playback + Speed Slider */}
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              {/* Play / Pause */}
              <button
                type="button"
                onClick={handleTogglePlay}
                data-testid="prompter-play-pause"
                className={`inline-flex min-h-[44px] min-w-[96px] items-center justify-center gap-2 rounded-lg border px-4 text-sm font-semibold ${hudActiveButtonClasses}`}
              >
                {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                {isPlaying ? copy.prompter.pause : copy.prompter.play}
              </button>

              {/* Restart */}
              <button
                type="button"
                onClick={handleRestart}
                title={copy.prompter.restart}
                aria-label={copy.prompter.restart}
                className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-lg border px-3 text-sm ${hudButtonClasses}`}
              >
                <RotateCcw className="h-4 w-4" />
                <span className="hidden md:inline">{copy.prompter.restart}</span>
              </button>

              {/* Speed Control Group (mobile-friendly touch slider + -/+ buttons) */}
              <div className="flex min-w-[200px] flex-1 items-center gap-2 rounded-lg border border-current/10 px-2.5 py-1">
                <span className="shrink-0 text-xs font-medium opacity-80">
                  {copy.prompter.speedShort}
                </span>
                <button
                  type="button"
                  aria-label={copy.prompter.slowerAria}
                  onClick={() =>
                    onUpdateSettings({
                      speedLevel: clampSpeedLevel(settings.speedLevel - 1),
                    })
                  }
                  disabled={settings.speedLevel <= SPEED_MIN}
                  className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border disabled:opacity-40 ${hudButtonClasses}`}
                >
                  <Minus className="h-4 w-4" />
                </button>
                <div className="flex-1 px-1 py-2">
                  <Slider
                    aria-label={copy.settings.speedLabel}
                    min={SPEED_MIN}
                    max={SPEED_MAX}
                    step={1}
                    value={[settings.speedLevel]}
                    onValueChange={([val]) => {
                      if (typeof val === 'number') {
                        onUpdateSettings({ speedLevel: clampSpeedLevel(val) })
                      }
                    }}
                  />
                </div>
                <button
                  type="button"
                  aria-label={copy.prompter.fasterAria}
                  onClick={() =>
                    onUpdateSettings({
                      speedLevel: clampSpeedLevel(settings.speedLevel + 1),
                    })
                  }
                  disabled={settings.speedLevel >= SPEED_MAX}
                  className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border disabled:opacity-40 ${hudButtonClasses}`}
                >
                  <Plus className="h-4 w-4" />
                </button>
                <span className="w-16 shrink-0 text-right text-xs font-semibold tabular-nums">
                  {settings.speedLevel}/{SPEED_MAX}
                  <span className="hidden sm:inline opacity-75"> · {speedDescriptor}</span>
                </span>
              </div>

              {/* Exit */}
              <button
                type="button"
                onClick={handleExit}
                data-testid="prompter-exit"
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3.5 text-sm font-medium ${hudButtonClasses}`}
              >
                <X className="h-4 w-4" />
                <span>{copy.prompter.exit}</span>
              </button>
            </div>

            {/* Row 2: Font Size, Mirror Mode, Theme Toggle, Collapse + Shortcuts Hint */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {/* Font Size - / + */}
                <div className="inline-flex items-center gap-1 rounded-lg border border-current/15 p-0.5">
                  <button
                    type="button"
                    aria-label={copy.prompter.smallerFontAria}
                    onClick={() =>
                      onUpdateSettings({
                        fontSize: clampFontSize(settings.fontSize - FONT_SIZE_STEP * 2),
                      })
                    }
                    disabled={settings.fontSize <= FONT_SIZE_MIN}
                    className={`inline-flex h-9 w-9 items-center justify-center rounded-md disabled:opacity-40 ${hudButtonClasses} border-0`}
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="px-2 text-xs font-medium tabular-nums">
                    {copy.prompter.fontShort} {settings.fontSize}px
                  </span>
                  <button
                    type="button"
                    aria-label={copy.prompter.largerFontAria}
                    onClick={() =>
                      onUpdateSettings({
                        fontSize: clampFontSize(settings.fontSize + FONT_SIZE_STEP * 2),
                      })
                    }
                    disabled={settings.fontSize >= FONT_SIZE_MAX}
                    className={`inline-flex h-9 w-9 items-center justify-center rounded-md disabled:opacity-40 ${hudButtonClasses} border-0`}
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Mirror Mode Toggle */}
                <button
                  type="button"
                  data-testid="prompter-mirror-toggle"
                  aria-pressed={settings.mirrored}
                  onClick={() => onUpdateSettings({ mirrored: !settings.mirrored })}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 text-xs sm:text-sm font-medium ${
                    settings.mirrored ? hudActiveButtonClasses : hudButtonClasses
                  }`}
                >
                  <FlipHorizontal className="h-4 w-4" />
                  <span>{copy.prompter.mirror}</span>
                </button>

                {/* Theme Toggle */}
                <button
                  type="button"
                  data-testid="prompter-theme-toggle"
                  onClick={() =>
                    onUpdateSettings({ theme: isDark ? 'light' : 'dark' })
                  }
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 text-xs sm:text-sm font-medium ${hudButtonClasses}`}
                >
                  {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                  <span>{isDark ? copy.prompter.themeLight : copy.prompter.themeDark}</span>
                </button>

                {/* Collapse HUD button (helpful on mobile) */}
                <button
                  type="button"
                  onClick={() => setControlsCollapsed(true)}
                  className={`inline-flex min-h-[40px] items-center gap-1 rounded-lg border px-2.5 text-xs ${hudButtonClasses}`}
                >
                  <ChevronDown className="h-4 w-4" />
                  <span className="hidden sm:inline">{copy.prompter.hideControls}</span>
                </button>
              </div>

              {/* Right status / keyboard hints */}
              <div className="hidden lg:flex items-center gap-3 text-xs opacity-65">
                {!isNativeFullscreen && (
                  <span className="rounded border border-current/20 px-2 py-0.5">
                    {copy.prompter.fullscreenFallbackNote}
                  </span>
                )}
                <span>{copy.prompter.shortcutsHint}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
