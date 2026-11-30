import type { Locale } from '@/lib/i18n'

export type AudioToolMode = 'remove_silence' | 'audio_trimmer'

export interface AudioToolCopy {
  badge: string
  h1: string
  intro: string
  limitBadges: readonly string[]
  dropzone: {
    title: string
    subtitle: string
    button: string
    formatsNote: string
    limitsNote: string
    decoding: string
  }
  errors: {
    fileTooLarge: (sizeMb: string) => string
    durationTooLong: (mins: string) => string
    decodeFailed: string
    emptySelection: string
    cannotDeleteAll: string
    allSilent: string
    exportFailed: string
  }
  fileBar: {
    mono: string
    stereo: string
    channels: (n: number) => string
    undo: (count: number) => string
    reset: string
    changeFile: string
  }
  player: {
    play: string
    pause: string
    stop: string
    playSelection: string
    selectionLabel: string
    noSelection: string
    clearSelection: string
    waveformHint: string
  }
  silence: {
    title: string
    description: string
    thresholdLabel: string
    thresholdHint: string
    minDurationLabel: string
    minDurationHint: string
    paddingLabel: string
    paddingHint: string
    highlightToggle: string
    previewTitle: string
    segmentsCount: (n: number) => string
    timeSaved: (sec: string) => string
    newDuration: (formatted: string) => string
    noneDetected: string
    allSilentWarning: string
    applyButton: string
    appliedMessage: (count: number, savedSec: string) => string
  }
  trim: {
    title: string
    description: string
    startLabel: string
    endLabel: string
    selectAll: string
    keepButton: string
    deleteButton: string
    muteButton: string
    trimmedMessage: (duration: string) => string
    mutedMessage: string
  }
  fade: {
    title: string
    fadeInLabel: string
    fadeOutLabel: string
    applyButton: string
    appliedMessage: (inSec: number, outSec: number) => string
  }
  exportSection: {
    title: string
    wavButton: string
    wavHint: string
    mp3Button: string
    mp3BitrateLabel: string
    mp3Encoding: (pct: number) => string
    mp3Hint: string
    exportedMessage: (filename: string) => string
  }
  seo: {
    stepsTitle: string
    steps: readonly { title: string; description: string }[]
    paramsTitle: string
    paramsIntro: string
    params: readonly { name: string; defaultVal?: string; description: string }[]
    privacyTitle: string
    privacyBody: string
    limitsTitle: string
    limitsBody: string
    faqTitle: string
    faqs: readonly { question: string; answer: string }[]
    relatedTitle: string
    relatedLinks: readonly {
      href: string
      title: string
      description: string
      cta: string
    }[]
  }
}

export type LocalizedAudioCopy = Record<Locale, AudioToolCopy>
