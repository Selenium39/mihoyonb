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

/** Format byte size for display (e.g. 1.42 MB, 320 KB) */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  if (bytes < 1024) return `${Math.round(bytes)} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

/** Linear-interpolation resampler to align PcmAudio tracks with differing sample rates */
export function resamplePcm(pcm: PcmAudio, targetSampleRate: number): PcmAudio {
  if (targetSampleRate <= 0 || pcm.sampleRate === targetSampleRate || pcm.length === 0) {
    return pcm
  }
  const ratio = pcm.sampleRate / targetSampleRate
  const newLength = Math.max(1, Math.round(pcm.length / ratio))
  const channels = pcm.channels.map((src) => {
    const out = new Float32Array(newLength)
    const lastIdx = src.length - 1
    for (let i = 0; i < newLength; i++) {
      const pos = i * ratio
      const idx = Math.floor(pos)
      const frac = pos - idx
      if (idx >= lastIdx) {
        out[i] = src[lastIdx]
      } else {
        out[i] = src[idx] + (src[idx + 1] - src[idx]) * frac
      }
    }
    return out
  })
  return {
    sampleRate: targetSampleRate,
    numberOfChannels: pcm.numberOfChannels,
    length: newLength,
    channels,
  }
}

/** Normalize channel count (mono->stereo duplicates ch0; multi-channel->target slices) */
export function matchChannels(pcm: PcmAudio, targetChannels: number): PcmAudio {
  const target = Math.max(1, Math.min(2, targetChannels))
  if (pcm.numberOfChannels === target) return pcm

  if (target === 1) {
    // Downmix to mono by averaging channels
    const out = new Float32Array(pcm.length)
    const numCh = pcm.numberOfChannels
    for (let i = 0; i < pcm.length; i++) {
      let sum = 0
      for (let ch = 0; ch < numCh; ch++) {
        sum += pcm.channels[ch][i]
      }
      out[i] = sum / numCh
    }
    return {
      sampleRate: pcm.sampleRate,
      numberOfChannels: 1,
      length: pcm.length,
      channels: [out],
    }
  }

  // target === 2
  if (pcm.numberOfChannels === 1) {
    return {
      sampleRate: pcm.sampleRate,
      numberOfChannels: 2,
      length: pcm.length,
      channels: [new Float32Array(pcm.channels[0]), new Float32Array(pcm.channels[0])],
    }
  }

  return {
    sampleRate: pcm.sampleRate,
    numberOfChannels: 2,
    length: pcm.length,
    channels: [new Float32Array(pcm.channels[0]), new Float32Array(pcm.channels[1])],
  }
}

export type MergeTransitionMode = 'concat' | 'crossfade'

export interface MergeOptions {
  mode: MergeTransitionMode
  /** Crossfade overlap in seconds (0..5), used when mode === 'crossfade' */
  crossfadeSec: number
  /** Silence gap inserted between adjacent tracks in seconds (0..3), used when mode === 'concat' */
  gapSec: number
}

/**
 * Predict total merged duration (in seconds) given track durations and merge options.
 * Matches the exact overlap clamping performed by mergePcmAudio.
 */
export function estimateMergedDuration(durationsSec: number[], options: MergeOptions): number {
  if (durationsSec.length === 0) return 0
  if (durationsSec.length === 1) return Math.max(0, durationsSec[0])

  const gapSec = options.mode === 'concat' ? Math.max(0, Math.min(3, options.gapSec)) : 0
  const cfSec = options.mode === 'crossfade' ? Math.max(0, Math.min(5, options.crossfadeSec)) : 0

  let total = durationsSec[0]
  for (let i = 1; i < durationsSec.length; i++) {
    const prevDur = durationsSec[i - 1]
    const currDur = durationsSec[i]
    if (options.mode === 'crossfade' && cfSec > 0) {
      const overlap = Math.min(cfSec, prevDur / 2, currDur / 2)
      total += currDur - overlap
    } else {
      total += gapSec + currDur
    }
  }
  return Math.max(0, total)
}

/**
 * Merge multiple PcmAudio tracks into a single PcmAudio.
 * - Normalizes sample rate & channel count (mono/stereo) automatically.
 * - Supports direct concatenation (with optional 0-3s silence gap and 1ms anti-click micro-fade)
 *   or equal-power (cosine/sine) crossfade (0-5s) for smooth, pop-free transitions.
 */
export function mergePcmAudio(tracks: PcmAudio[], options: MergeOptions): PcmAudio {
  if (tracks.length === 0) {
    throw new Error('At least one audio track is required')
  }
  if (tracks.length === 1) {
    const single = tracks[0]
    return {
      sampleRate: single.sampleRate,
      numberOfChannels: single.numberOfChannels,
      length: single.length,
      channels: single.channels.map((ch) => new Float32Array(ch)),
    }
  }

  const targetSampleRate = Math.max(...tracks.map((t) => t.sampleRate))
  const targetChannels = Math.min(2, Math.max(...tracks.map((t) => t.numberOfChannels)))

  const normalized = tracks.map((t) =>
    matchChannels(resamplePcm(t, targetSampleRate), targetChannels),
  )

  const gapSamples =
    options.mode === 'concat'
      ? Math.round(Math.max(0, Math.min(3, options.gapSec)) * targetSampleRate)
      : 0
  const reqCrossfadeSamples =
    options.mode === 'crossfade'
      ? Math.round(Math.max(0, Math.min(5, options.crossfadeSec)) * targetSampleRate)
      : 0

  // Compute start offset for each track in the output buffer
  const startOffsets: number[] = [0]
  const overlaps: number[] = [] // overlap[i] is overlap between track i and track i+1
  let cursor = normalized[0].length

  for (let i = 1; i < normalized.length; i++) {
    const prevLen = normalized[i - 1].length
    const currLen = normalized[i].length
    if (options.mode === 'crossfade' && reqCrossfadeSamples > 0) {
      const overlap = Math.min(reqCrossfadeSamples, Math.floor(prevLen / 2), Math.floor(currLen / 2))
      overlaps.push(overlap)
      const start = cursor - overlap
      startOffsets.push(start)
      cursor = start + currLen
    } else {
      overlaps.push(0)
      const start = cursor + gapSamples
      startOffsets.push(start)
      cursor = start + currLen
    }
  }

  const totalLength = cursor
  if (totalLength / targetSampleRate > MAX_AUDIO_DURATION_SEC) {
    throw new Error('Merged audio exceeds maximum duration limit')
  }

  const microFade = Math.min(Math.round(targetSampleRate * 0.001), 48)
  const outChannels = Array.from({ length: targetChannels }, () => new Float32Array(totalLength))

  for (let tIdx = 0; tIdx < normalized.length; tIdx++) {
    const track = normalized[tIdx]
    const offset = startOffsets[tIdx]
    const prevOverlap = tIdx > 0 ? overlaps[tIdx - 1] : 0
    const nextOverlap = tIdx < normalized.length - 1 ? overlaps[tIdx] : 0

    for (let ch = 0; ch < targetChannels; ch++) {
      const src = track.channels[ch]
      const dst = outChannels[ch]

      // 1. Leading crossfade-in region (additive onto previous track's faded tail)
      if (prevOverlap > 0) {
        for (let i = 0; i < prevOverlap; i++) {
          const ratio = prevOverlap > 1 ? i / (prevOverlap - 1) : 1
          const gainIn = Math.sin(ratio * Math.PI * 0.5)
          dst[offset + i] += src[i] * gainIn
        }
      }

      // 2. Middle untouched body
      const bodyStart = prevOverlap
      const bodyEnd = track.length - nextOverlap
      if (bodyEnd > bodyStart) {
        dst.set(src.subarray(bodyStart, bodyEnd), offset + bodyStart)

        // Apply tiny 1ms anti-click micro-fade on direct-concat splice boundaries
        if (options.mode === 'concat' && gapSamples === 0) {
          const bodyLen = bodyEnd - bodyStart
          const fadeLen = Math.min(microFade, Math.floor(bodyLen / 2))
          if (fadeLen > 1) {
            if (tIdx > 0) {
              for (let i = 0; i < fadeLen; i++) {
                dst[offset + bodyStart + i] *= i / fadeLen
              }
            }
            if (tIdx < normalized.length - 1) {
              for (let i = 0; i < fadeLen; i++) {
                dst[offset + bodyEnd - 1 - i] *= i / fadeLen
              }
            }
          }
        }
      }

      // 3. Trailing crossfade-out region (written fresh, next track will add to it)
      if (nextOverlap > 0) {
        const tailStart = track.length - nextOverlap
        for (let i = 0; i < nextOverlap; i++) {
          const ratio = nextOverlap > 1 ? i / (nextOverlap - 1) : 1
          const gainOut = Math.cos(ratio * Math.PI * 0.5)
          dst[offset + tailStart + i] = src[tailStart + i] * gainOut
        }
      }
    }
  }

  // Soft-clamp just in case equal-power sum of loud correlated signals exceeds ±1
  for (let ch = 0; ch < targetChannels; ch++) {
    const dst = outChannels[ch]
    for (let i = 0; i < totalLength; i++) {
      if (dst[i] > 1) dst[i] = 1
      else if (dst[i] < -1) dst[i] = -1
    }
  }

  return {
    sampleRate: targetSampleRate,
    numberOfChannels: targetChannels,
    length: totalLength,
    channels: outChannels,
  }
}

export interface SplitSegment {
  /** 1-based segment index */
  index: number
  startSec: number
  endSec: number
  durationSec: number
  pcm: PcmAudio
}

/** Compute split points to divide duration into `count` equal segments */
export function computeEqualSplitPoints(durationSec: number, count: number): number[] {
  const n = Math.floor(count)
  if (!Number.isFinite(durationSec) || durationSec <= 0 || n < 2) return []
  const points: number[] = []
  for (let i = 1; i < n; i++) {
    points.push((durationSec * i) / n)
  }
  return points
}

/** Compute split points every `chunkSec` seconds */
export function computeFixedDurationSplitPoints(durationSec: number, chunkSec: number): number[] {
  if (!Number.isFinite(durationSec) || durationSec <= 0 || !Number.isFinite(chunkSec) || chunkSec <= 0.05) {
    return []
  }
  const points: number[] = []
  let t = chunkSec
  while (t < durationSec - 0.02) {
    points.push(t)
    t += chunkSec
    // Safety cap to avoid generating thousands of tiny segments
    if (points.length >= 200) break
  }
  return points
}

/**
 * Split PcmAudio at the given split points (in seconds).
 * Points are sorted, deduplicated, and clamped strictly inside (0, duration).
 */
export function splitPcmByPoints(pcm: PcmAudio, splitPointsSec: number[]): SplitSegment[] {
  const duration = getDuration(pcm)
  if (pcm.length === 0 || duration <= 0) return []

  const sampleBoundaries: number[] = [0]
  const sorted = [...splitPointsSec]
    .filter((t) => Number.isFinite(t) && t > 0 && t < duration)
    .sort((a, b) => a - b)

  for (const t of sorted) {
    const sample = clampSample(t * pcm.sampleRate, pcm.length)
    if (sample > sampleBoundaries[sampleBoundaries.length - 1] && sample < pcm.length) {
      sampleBoundaries.push(sample)
    }
  }
  sampleBoundaries.push(pcm.length)

  const segments: SplitSegment[] = []
  for (let i = 0; i < sampleBoundaries.length - 1; i++) {
    const startSample = sampleBoundaries[i]
    const endSample = sampleBoundaries[i + 1]
    const len = endSample - startSample
    if (len <= 0) continue

    const channels = pcm.channels.map((ch) => ch.slice(startSample, endSample))
    const startSec = startSample / pcm.sampleRate
    const endSec = endSample / pcm.sampleRate
    segments.push({
      index: segments.length + 1,
      startSec,
      endSec,
      durationSec: len / pcm.sampleRate,
      pcm: {
        sampleRate: pcm.sampleRate,
        numberOfChannels: pcm.numberOfChannels,
        length: len,
        channels,
      },
    })
  }

  return segments
}

function formatTimeForFilename(seconds: number): string {
  const clamped = Math.max(0, Number.isFinite(seconds) ? seconds : 0)
  const totalMs = Math.round(clamped * 1000)
  const mins = Math.floor(totalMs / 60000)
  const secs = Math.floor((totalMs % 60000) / 1000)
  const ms = totalMs % 1000
  return `${String(mins).padStart(2, '0')}m${String(secs).padStart(2, '0')}s${String(ms).padStart(3, '0')}`
}

/** Build split segment filename with 1-based padded index and time range */
export function buildSplitSegmentFilename(
  originalName: string,
  index: number,
  totalCount: number,
  startSec: number,
  endSec: number,
  ext: 'wav' | 'mp3',
): string {
  const withoutExt = originalName.replace(/\.[^.]+$/, '').trim() || 'audio'
  const safeBase = withoutExt.replace(/[\\/:*?"<>|]+/g, '_')
  const padWidth = Math.max(2, String(totalCount).length)
  const idxStr = String(index).padStart(padWidth, '0')
  return `${safeBase}-part${idxStr}-${formatTimeForFilename(startSec)}_${formatTimeForFilename(endSec)}.${ext}`
}
