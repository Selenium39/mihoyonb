/**
 * Pure TypeScript Web Audio editing engine (zero DOM / server / ffmpeg dependencies).
 *
 * Working-buffer model:
 * - Original PcmAudio is immutable.
 * - Every edit (trim keep/delete, mute, fade, remove silence) renders a brand-new PcmAudio.
 * - Undo history is bounded by total sample count to prevent memory blowup on long files.
 */

export const MAX_AUDIO_FILE_BYTES = 100 * 1024 * 1024 // 100 MB
export const MAX_AUDIO_DURATION_SEC = 30 * 60 // 30 minutes

/** ~86M float32 samples (~345 MB) max across undo stack, plus step cap */
export const MAX_UNDO_SAMPLES = 48_000 * 2 * 60 * 15
export const MAX_UNDO_STEPS = 15

/** 10 ms RMS window for silence detection */
export const SILENCE_WINDOW_SEC = 0.01

export interface PcmAudio {
  sampleRate: number
  numberOfChannels: number
  length: number
  channels: Float32Array[]
}

export interface SilenceOptions {
  /** dBFS threshold, e.g. -60 to -20 (default -45) */
  thresholdDb: number
  /** Minimum continuous silence duration in seconds (default 0.5) */
  minSilenceSec: number
  /** Padding kept on each side of a silence segment in seconds (default 0.1) */
  paddingSec: number
}

export interface SilenceRange {
  startSample: number
  endSample: number
  startSec: number
  endSec: number
  durationSec: number
}

export interface SilenceDetectionResult {
  removeRanges: SilenceRange[]
  segmentCount: number
  removedSamples: number
  savedSec: number
  remainingSec: number
  allSilent: boolean
}

export const DEFAULT_SILENCE_OPTIONS: SilenceOptions = {
  thresholdDb: -45,
  minSilenceSec: 0.5,
  paddingSec: 0.1,
}

export function getDuration(pcm: PcmAudio): number {
  if (pcm.sampleRate <= 0) return 0
  return pcm.length / pcm.sampleRate
}

export function getTotalSamples(pcm: PcmAudio): number {
  return pcm.length * pcm.numberOfChannels
}

/** Copy a browser AudioBuffer into an immutable PcmAudio snapshot */
export function audioBufferToPcm(buffer: AudioBuffer): PcmAudio {
  const channels: Float32Array[] = []
  for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
    channels.push(new Float32Array(buffer.getChannelData(ch)))
  }
  return {
    sampleRate: buffer.sampleRate,
    numberOfChannels: buffer.numberOfChannels,
    length: buffer.length,
    channels,
  }
}

/** Materialize a PcmAudio into a Web Audio AudioBuffer for playback */
export function pcmToAudioBuffer(ctx: BaseAudioContext, pcm: PcmAudio): AudioBuffer {
  const safeLength = Math.max(1, pcm.length)
  const buffer = ctx.createBuffer(pcm.numberOfChannels, safeLength, pcm.sampleRate)
  for (let ch = 0; ch < pcm.numberOfChannels; ch++) {
    const channelData = buffer.getChannelData(ch)
    if (pcm.length > 0) {
      channelData.set(pcm.channels[ch])
    }
  }
  return buffer
}

/**
 * Compute interleaved [min0, max0, min1, max1, ...] waveform peaks across all channels.
 */
export function computePeaks(pcm: PcmAudio, bucketCount: number): Float32Array {
  const count = Math.max(1, Math.floor(bucketCount))
  const peaks = new Float32Array(count * 2)
  if (pcm.length === 0 || pcm.numberOfChannels === 0) return peaks

  const samplesPerBucket = pcm.length / count
  const numCh = pcm.numberOfChannels

  for (let b = 0; b < count; b++) {
    const start = Math.floor(b * samplesPerBucket)
    const end = Math.min(pcm.length, Math.max(start + 1, Math.floor((b + 1) * samplesPerBucket)))
    // Stride if a bucket spans thousands of samples to keep waveform rendering snappy
    const span = end - start
    const step = span > 256 ? Math.floor(span / 256) : 1

    let min = 1
    let max = -1
    for (let i = start; i < end; i += step) {
      let sum = 0
      for (let ch = 0; ch < numCh; ch++) {
        sum += pcm.channels[ch][i]
      }
      const val = sum / numCh
      if (val < min) min = val
      if (val > max) max = val
    }
    peaks[b * 2] = min
    peaks[b * 2 + 1] = max
  }

  return peaks
}

function clampSample(sample: number, length: number): number {
  return Math.max(0, Math.min(length, Math.round(sample)))
}

/** Keep only [startSec, endSec] */
export function trimKeep(pcm: PcmAudio, startSec: number, endSec: number): PcmAudio {
  const start = clampSample(startSec * pcm.sampleRate, pcm.length)
  const end = clampSample(endSec * pcm.sampleRate, pcm.length)
  const newLength = end - start
  if (newLength <= 0) {
    throw new Error('Selection is empty')
  }

  const channels = pcm.channels.map((ch) => ch.slice(start, end))
  return {
    sampleRate: pcm.sampleRate,
    numberOfChannels: pcm.numberOfChannels,
    length: newLength,
    channels,
  }
}

/** Delete [startSec, endSec], concatenating before and after */
export function trimDelete(pcm: PcmAudio, startSec: number, endSec: number): PcmAudio {
  const start = clampSample(startSec * pcm.sampleRate, pcm.length)
  const end = clampSample(endSec * pcm.sampleRate, pcm.length)
  if (end <= start) {
    throw new Error('Selection is empty')
  }

  const newLength = pcm.length - (end - start)
  if (newLength <= 0) {
    throw new Error('Cannot delete the entire audio')
  }

  const channels = pcm.channels.map((ch) => {
    const out = new Float32Array(newLength)
    if (start > 0) {
      out.set(ch.subarray(0, start), 0)
    }
    if (end < pcm.length) {
      out.set(ch.subarray(end), start)
    }
    return out
  })

  return {
    sampleRate: pcm.sampleRate,
    numberOfChannels: pcm.numberOfChannels,
    length: newLength,
    channels,
  }
}

/** Zero out [startSec, endSec] across all channels */
export function muteRange(pcm: PcmAudio, startSec: number, endSec: number): PcmAudio {
  const start = clampSample(startSec * pcm.sampleRate, pcm.length)
  const end = clampSample(endSec * pcm.sampleRate, pcm.length)
  if (end <= start) {
    throw new Error('Selection is empty')
  }

  const channels = pcm.channels.map((ch) => {
    const out = new Float32Array(ch)
    out.fill(0, start, end)
    return out
  })

  return {
    sampleRate: pcm.sampleRate,
    numberOfChannels: pcm.numberOfChannels,
    length: pcm.length,
    channels,
  }
}

/** Apply linear fade-in at the start and/or fade-out at the end */
export function applyFade(pcm: PcmAudio, fadeInSec: number, fadeOutSec: number): PcmAudio {
  const inSec = Math.max(0, fadeInSec)
  const outSec = Math.max(0, fadeOutSec)
  const fadeInSamples = Math.min(pcm.length, Math.round(inSec * pcm.sampleRate))
  const fadeOutSamples = Math.min(pcm.length, Math.round(outSec * pcm.sampleRate))

  const channels = pcm.channels.map((ch) => {
    const out = new Float32Array(ch)
    if (fadeInSamples > 0) {
      for (let i = 0; i < fadeInSamples; i++) {
        const gain = i / fadeInSamples
        out[i] *= gain
      }
    }
    if (fadeOutSamples > 0) {
      const startOut = pcm.length - fadeOutSamples
      for (let k = 0; k < fadeOutSamples; k++) {
        const gain = (fadeOutSamples - 1 - k) / fadeOutSamples
        out[startOut + k] *= gain
      }
    }
    return out
  })

  return {
    sampleRate: pcm.sampleRate,
    numberOfChannels: pcm.numberOfChannels,
    length: pcm.length,
    channels,
  }
}

/**
 * Compute RMS amplitude of a slice across all channels (used in detection & tests).
 */
export function computeRms(pcm: PcmAudio, startSample: number, endSample: number): number {
  const s = Math.max(0, startSample)
  const e = Math.min(pcm.length, endSample)
  const count = e - s
  if (count <= 0 || pcm.numberOfChannels === 0) return 0

  let sumSq = 0
  for (let ch = 0; ch < pcm.numberOfChannels; ch++) {
    const data = pcm.channels[ch]
    for (let i = s; i < e; i++) {
      const v = data[i]
      sumSq += v * v
    }
  }
  return Math.sqrt(sumSq / (count * pcm.numberOfChannels))
}

/**
 * Detect removable silence ranges using a 10ms RMS window.
 *
 * - Consecutive silent windows totaling >= minSilenceSec qualify as a silence segment.
 * - Interior silence keeps `paddingSec` on BOTH sides.
 * - Leading silence keeps `paddingSec` immediately before the first non-silent sound.
 * - Trailing silence keeps `paddingSec` immediately after the last non-silent sound.
 */
export function detectSilence(
  pcm: PcmAudio,
  options: SilenceOptions = DEFAULT_SILENCE_OPTIONS,
): SilenceDetectionResult {
  const duration = getDuration(pcm)
  if (pcm.length === 0 || pcm.sampleRate <= 0) {
    return {
      removeRanges: [],
      segmentCount: 0,
      removedSamples: 0,
      savedSec: 0,
      remainingSec: 0,
      allSilent: true,
    }
  }

  const thresholdDb = options.thresholdDb
  const minSilenceSec = Math.max(0.01, options.minSilenceSec)
  const paddingSec = Math.max(0, options.paddingSec)

  const winSamples = Math.max(1, Math.round(pcm.sampleRate * SILENCE_WINDOW_SEC))
  const padSamples = Math.round(paddingSec * pcm.sampleRate)
  // Convert dB threshold to linear RMS threshold to avoid Math.log10 per window
  const thresholdLinear = Math.pow(10, thresholdDb / 20)

  const rawRuns: Array<[number, number]> = []
  let runStart: number | null = null

  for (let pos = 0; pos < pcm.length; pos += winSamples) {
    const end = Math.min(pcm.length, pos + winSamples)
    const rms = computeRms(pcm, pos, end)
    const isSilent = rms < thresholdLinear

    if (isSilent) {
      if (runStart === null) runStart = pos
    } else if (runStart !== null) {
      rawRuns.push([runStart, pos])
      runStart = null
    }
  }
  if (runStart !== null) {
    rawRuns.push([runStart, pcm.length])
  }

  // Check if entire audio is silent
  if (rawRuns.length === 1 && rawRuns[0][0] === 0 && rawRuns[0][1] === pcm.length) {
    return {
      removeRanges: [],
      segmentCount: 0,
      removedSamples: 0,
      savedSec: 0,
      remainingSec: duration,
      allSilent: true,
    }
  }

  const removeRanges: SilenceRange[] = []
  let removedSamples = 0

  for (const [s, e] of rawRuns) {
    const runSec = (e - s) / pcm.sampleRate
    if (runSec < minSilenceSec) continue

    const isLeading = s === 0
    const isTrailing = e === pcm.length

    let remStart: number
    let remEnd: number

    if (isLeading) {
      remStart = 0
      remEnd = Math.max(0, e - padSamples)
    } else if (isTrailing) {
      remStart = Math.min(pcm.length, s + padSamples)
      remEnd = pcm.length
    } else {
      remStart = s + padSamples
      remEnd = e - padSamples
    }

    if (remEnd > remStart) {
      removedSamples += remEnd - remStart
      removeRanges.push({
        startSample: remStart,
        endSample: remEnd,
        startSec: remStart / pcm.sampleRate,
        endSec: remEnd / pcm.sampleRate,
        durationSec: (remEnd - remStart) / pcm.sampleRate,
      })
    }
  }

  const savedSec = removedSamples / pcm.sampleRate
  return {
    removeRanges,
    segmentCount: removeRanges.length,
    removedSamples,
    savedSec,
    remainingSec: Math.max(0, (pcm.length - removedSamples) / pcm.sampleRate),
    allSilent: false,
  }
}

/**
 * Remove the given sorted, non-overlapping silence ranges from pcm.
 * Applies a tiny 1ms micro-fade at splice boundaries to prevent audible clicks
 * without altering output duration.
 */
export function applyRemoveSilence(pcm: PcmAudio, removeRanges: SilenceRange[]): PcmAudio {
  if (removeRanges.length === 0) {
    return {
      sampleRate: pcm.sampleRate,
      numberOfChannels: pcm.numberOfChannels,
      length: pcm.length,
      channels: pcm.channels.map((ch) => new Float32Array(ch)),
    }
  }

  const keepSlices: Array<[number, number]> = []
  let cursor = 0
  for (const r of removeRanges) {
    const s = Math.max(cursor, Math.min(pcm.length, r.startSample))
    const e = Math.max(s, Math.min(pcm.length, r.endSample))
    if (s > cursor) {
      keepSlices.push([cursor, s])
    }
    cursor = e
  }
  if (cursor < pcm.length) {
    keepSlices.push([cursor, pcm.length])
  }

  const newLength = keepSlices.reduce((acc, [s, e]) => acc + (e - s), 0)
  if (newLength <= 0) {
    throw new Error('Removing silence would leave no audio')
  }

  const microFade = Math.min(Math.round(pcm.sampleRate * 0.001), 64)

  const channels = pcm.channels.map((ch) => {
    const out = new Float32Array(newLength)
    let offset = 0
    for (let idx = 0; idx < keepSlices.length; idx++) {
      const [s, e] = keepSlices[idx]
      const len = e - s
      out.set(ch.subarray(s, e), offset)

      // Smooth cut boundaries (not original file start/end if untouched)
      const fadeLen = Math.min(microFade, Math.floor(len / 2))
      if (fadeLen > 1) {
        if (s > 0) {
          for (let i = 0; i < fadeLen; i++) {
            out[offset + i] *= i / fadeLen
          }
        }
        if (e < pcm.length) {
          for (let i = 0; i < fadeLen; i++) {
            out[offset + len - 1 - i] *= i / fadeLen
          }
        }
      }
      offset += len
    }
    return out
  })

  return {
    sampleRate: pcm.sampleRate,
    numberOfChannels: pcm.numberOfChannels,
    length: newLength,
    channels,
  }
}

/**
 * Push a snapshot onto the undo stack, evicting the oldest entries when
 * exceeding step cap or total sample budget.
 */
export function pushUndoSnapshot(
  stack: PcmAudio[],
  snapshot: PcmAudio,
  maxSamples: number = MAX_UNDO_SAMPLES,
  maxSteps: number = MAX_UNDO_STEPS,
): PcmAudio[] {
  const next = [...stack, snapshot]
  while (next.length > maxSteps) {
    next.shift()
  }
  let total = next.reduce((acc, item) => acc + getTotalSamples(item), 0)
  while (next.length > 1 && total > maxSamples) {
    const dropped = next.shift()
    if (dropped) total -= getTotalSamples(dropped)
  }
  return next
}

/** Format seconds as MM:SS.dd */
export function formatTime(seconds: number): string {
  const clamped = Math.max(0, Number.isFinite(seconds) ? seconds : 0)
  const mins = Math.floor(clamped / 60)
  const secs = Math.floor(clamped % 60)
  const hundredths = Math.floor((clamped - Math.floor(clamped)) * 100)
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(hundredths).padStart(2, '0')}`
}

/** Build export filename: <base>-<suffix>.<ext> */
export function buildExportFilename(
  originalName: string,
  suffix: string,
  ext: 'wav' | 'mp3',
): string {
  const withoutExt = originalName.replace(/\.[^.]+$/, '').trim() || 'audio'
  const safeBase = withoutExt.replace(/[\\/:*?"<>|]+/g, '_')
  return `${safeBase}-${suffix}.${ext}`
}
