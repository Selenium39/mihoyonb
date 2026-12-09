/**
 * Online Teleprompter core types, speed curve, localStorage persistence,
 * and script statistics helpers. Pure client-side — zero network requests.
 */

export type PrompterTheme = 'dark' | 'light'

export interface TeleprompterSettings {
  /** Speed level from 1 (very slow) to 10 (very fast) */
  speedLevel: number
  /** Font size in px (28 - 96) */
  fontSize: number
  /** Line height multiplier (1.2 - 2.2) */
  lineHeight: number
  /** Horizontal mirror flip (scaleX(-1)) for beam-splitter glass teleprompters */
  mirrored: boolean
  /** Color theme: dark (white on black) or light (black on white) */
  theme: PrompterTheme
}

export const SPEED_MIN = 1
export const SPEED_MAX = 10

export const FONT_SIZE_MIN = 28
export const FONT_SIZE_MAX = 96
export const FONT_SIZE_STEP = 2

export const LINE_HEIGHT_MIN = 1.2
export const LINE_HEIGHT_MAX = 2.2
export const LINE_HEIGHT_STEP = 0.1

export const COUNTDOWN_SECONDS = 3

export const DEFAULT_SETTINGS: TeleprompterSettings = {
  speedLevel: 5,
  fontSize: 48,
  lineHeight: 1.6,
  mirrored: false,
  theme: 'dark',
}

/**
 * 10 distinct perceptual speed levels in pixels per second.
 * Exponential-like progression ensures noticeable difference at every step
 * from careful slow reading to fast energetic delivery.
 */
export const SPEED_PX_PER_SEC: readonly number[] = [
  18,  // Level 1: Very slow
  28,  // Level 2: Slow
  40,  // Level 3: Relaxed
  54,  // Level 4: Steady
  72,  // Level 5: Natural (default)
  94,  // Level 6: Brisk
  120, // Level 7: Fast
  150, // Level 8: Very fast
  186, // Level 9: Rapid
  230, // Level 10: Max
]

export function clampSpeedLevel(level: number): number {
  const rounded = Math.round(level)
  return Math.max(SPEED_MIN, Math.min(SPEED_MAX, rounded))
}

export function clampFontSize(size: number): number {
  const rounded = Math.round(size / FONT_SIZE_STEP) * FONT_SIZE_STEP
  return Math.max(FONT_SIZE_MIN, Math.min(FONT_SIZE_MAX, rounded))
}

export function clampLineHeight(lh: number): number {
  const rounded = Math.round(lh * 10) / 10
  return Math.max(LINE_HEIGHT_MIN, Math.min(LINE_HEIGHT_MAX, rounded))
}

export function getSpeedPxPerSecond(speedLevel: number): number {
  const idx = clampSpeedLevel(speedLevel) - 1
  return SPEED_PX_PER_SEC[idx] ?? SPEED_PX_PER_SEC[4]
}

const STORAGE_SCRIPT_KEY = 'mihoyonb_teleprompter_script_v1'
const STORAGE_SETTINGS_KEY = 'mihoyonb_teleprompter_settings_v1'

export function loadSavedScript(): string {
  if (typeof window === 'undefined') return ''
  try {
    return window.localStorage.getItem(STORAGE_SCRIPT_KEY) ?? ''
  } catch {
    return ''
  }
}

export function saveScriptDraft(script: string): boolean {
  if (typeof window === 'undefined') return false
  try {
    if (script.length === 0) {
      window.localStorage.removeItem(STORAGE_SCRIPT_KEY)
    } else {
      window.localStorage.setItem(STORAGE_SCRIPT_KEY, script)
    }
    return true
  } catch {
    return false
  }
}

export function loadSavedSettings(): TeleprompterSettings {
  if (typeof window === 'undefined') return { ...DEFAULT_SETTINGS }
  try {
    const raw = window.localStorage.getItem(STORAGE_SETTINGS_KEY)
    if (!raw) return { ...DEFAULT_SETTINGS }
    const parsed = JSON.parse(raw) as Partial<TeleprompterSettings>
    return {
      speedLevel:
        typeof parsed.speedLevel === 'number' && Number.isFinite(parsed.speedLevel)
          ? clampSpeedLevel(parsed.speedLevel)
          : DEFAULT_SETTINGS.speedLevel,
      fontSize:
        typeof parsed.fontSize === 'number' && Number.isFinite(parsed.fontSize)
          ? clampFontSize(parsed.fontSize)
          : DEFAULT_SETTINGS.fontSize,
      lineHeight:
        typeof parsed.lineHeight === 'number' && Number.isFinite(parsed.lineHeight)
          ? clampLineHeight(parsed.lineHeight)
          : DEFAULT_SETTINGS.lineHeight,
      mirrored:
        typeof parsed.mirrored === 'boolean' ? parsed.mirrored : DEFAULT_SETTINGS.mirrored,
      theme:
        parsed.theme === 'dark' || parsed.theme === 'light'
          ? parsed.theme
          : DEFAULT_SETTINGS.theme,
    }
  } catch {
    return { ...DEFAULT_SETTINGS }
  }
}

export function saveSettings(settings: TeleprompterSettings): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings))
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export interface ScriptStats {
  chars: number
  words: number
  /** Estimated speaking duration in seconds (~150 wpm EN / ~220 cpm CJK) */
  estimatedSeconds: number
}

/**
 * Counts characters, mixed CJK + Latin words, and estimates reading time.
 */
export function getScriptStats(text: string): ScriptStats {
  const trimmed = text.trim()
  if (!trimmed) {
    return { chars: 0, words: 0, estimatedSeconds: 0 }
  }

  const chars = text.length
  const cjkMatches = trimmed.match(/[\u4e00-\u9fff\u3400-\u4dbf\uf900-\ufaff]/g)
  const cjkCount = cjkMatches ? cjkMatches.length : 0

  const nonCjk = trimmed.replace(/[\u4e00-\u9fff\u3400-\u4dbf\uf900-\ufaff]/g, ' ')
  const latinWords = nonCjk
    .split(/\s+/)
    .filter((token) => /[a-zA-Z0-9]/.test(token)).length

  const words = cjkCount + latinWords
  // Typical camera-speaking pace: ~220 CJK chars/min, ~145 English words/min
  const seconds = Math.max(1, Math.round((cjkCount / 220 + latinWords / 145) * 60))

  return { chars, words, estimatedSeconds: seconds }
}

/**
 * Checks whether native Fullscreen API is available on an element.
 */
export function canRequestFullscreen(el: HTMLElement | null): boolean {
  if (!el || typeof document === 'undefined') return false
  const doc = document as Document & { webkitFullscreenEnabled?: boolean }
  const elem = el as HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void }
  const enabled =
    typeof doc.fullscreenEnabled === 'boolean'
      ? doc.fullscreenEnabled
      : typeof doc.webkitFullscreenEnabled === 'boolean'
        ? doc.webkitFullscreenEnabled
        : true
  return (
    enabled &&
    (typeof elem.requestFullscreen === 'function' ||
      typeof elem.webkitRequestFullscreen === 'function')
  )
}

export async function requestElementFullscreen(el: HTMLElement): Promise<boolean> {
  try {
    const elem = el as HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void }
    if (typeof elem.requestFullscreen === 'function') {
      await elem.requestFullscreen()
      return true
    }
    if (typeof elem.webkitRequestFullscreen === 'function') {
      await elem.webkitRequestFullscreen()
      return true
    }
    return false
  } catch {
    return false
  }
}

export async function exitDocumentFullscreen(): Promise<void> {
  if (typeof document === 'undefined') return
  try {
    const doc = document as Document & {
      webkitFullscreenElement?: Element | null
      webkitExitFullscreen?: () => Promise<void> | void
    }
    if (doc.fullscreenElement && typeof doc.exitFullscreen === 'function') {
      await doc.exitFullscreen()
    } else if (doc.webkitFullscreenElement && typeof doc.webkitExitFullscreen === 'function') {
      await doc.webkitExitFullscreen()
    }
  } catch {
    // Ignore errors when already exited
  }
}

export function getFullscreenElement(): Element | null {
  if (typeof document === 'undefined') return null
  const doc = document as Document & { webkitFullscreenElement?: Element | null }
  return doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null
}
