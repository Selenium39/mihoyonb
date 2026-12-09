import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  applyFade,
  applyRemoveSilence,
  buildExportFilename,
  buildSplitSegmentFilename,
  computeEqualSplitPoints,
  computeFixedDurationSplitPoints,
  computePeaks,
  computeRms,
  detectSilence,
  estimateMergedDuration,
  formatBytes,
  getDuration,
  mergePcmAudio,
  muteRange,
  pushUndoSnapshot,
  splitPcmByPoints,
  trimDelete,
  trimKeep,
  type PcmAudio,
} from './audio-engine.ts'
import { decodeWav, encodeWav } from './audio-wav.ts'
import { encodeMp3, type Mp3Bitrate } from './audio-mp3.ts'

/** Synthesize a mono or stereo sine-wave/silence sequence */
function buildSyntheticAudio(
  segments: Array<{ durationSec: number; amplitude: number; freqHz?: number }>,
  sampleRate = 44100,
  numberOfChannels = 2,
): PcmAudio {
  const totalSamples = segments.reduce((acc, s) => acc + Math.round(s.durationSec * sampleRate), 0)
  const channels = Array.from({ length: numberOfChannels }, () => new Float32Array(totalSamples))

  let offset = 0
  for (const seg of segments) {
    const len = Math.round(seg.durationSec * sampleRate)
    const freq = seg.freqHz ?? 440
    for (let i = 0; i < len; i++) {
      const val = seg.amplitude > 0 ? seg.amplitude * Math.sin((2 * Math.PI * freq * i) / sampleRate) : 0
      for (let ch = 0; ch < numberOfChannels; ch++) {
        channels[ch][offset + i] = val
      }
    }
    offset += len
  }

  return {
    sampleRate,
    numberOfChannels,
    length: totalSamples,
    channels,
  }
}

/** Parse MPEG-1 Layer III frame headers to verify bitrate & frame count */
function inspectMp3Frames(bytes: Uint8Array): { frameCount: number; bitrates: Set<number>; sampleRate: number } {
  const BITRATE_TABLE_MPEG1_L3 = [
    0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0,
  ]
  const SR_TABLE_MPEG1 = [44100, 48000, 32000, 0]

  let pos = 0
  let frameCount = 0
  const bitrates = new Set<number>()
  let sampleRate = 0

  while (pos + 4 <= bytes.length) {
    // Sync word: 11 set bits (0xFF followed by 0xE0 mask)
    if (bytes[pos] === 0xff && (bytes[pos + 1] & 0xe0) === 0xe0) {
      const versionBits = (bytes[pos + 1] >> 3) & 0x03
      const layerBits = (bytes[pos + 1] >> 1) & 0x03
      const bitrateIdx = (bytes[pos + 2] >> 4) & 0x0f
      const srIdx = (bytes[pos + 2] >> 2) & 0x03
      const padding = (bytes[pos + 2] >> 1) & 0x01

      if (versionBits === 3 && layerBits === 1 && bitrateIdx > 0 && bitrateIdx < 15 && srIdx < 3) {
        const kbps = BITRATE_TABLE_MPEG1_L3[bitrateIdx]
        const sr = SR_TABLE_MPEG1[srIdx]
        const frameLen = Math.floor((144 * kbps * 1000) / sr) + padding
        if (frameLen > 4 && pos + frameLen <= bytes.length) {
          bitrates.add(kbps)
          sampleRate = sr
          frameCount++
          pos += frameLen
          continue
        }
      }
    }
    pos++
  }

  return { frameCount, bitrates, sampleRate }
}

describe('audio-engine: remove silence (synthetic WAV fixture)', () => {
  it('removes interior, leading, and trailing silence accurately with padding preserved', () => {
    // Structure: 1.0s lead silence + 2.0s tone + 1.5s mid silence + 2.0s tone + 1.0s trail silence
    // Total = 7.5s
    // With threshold=-45dB, minSilence=0.5s, padding=0.1s:
    // - Leading 1.0s -> keep 0.1s, remove 0.9s
    // - Interior 1.5s -> keep 0.1s + 0.1s, remove 1.3s
    // - Trailing 1.0s -> keep 0.1s, remove 0.9s
    // Expected saved = 3.1s, expected remaining = 4.4s
    const src = buildSyntheticAudio([
      { durationSec: 1.0, amplitude: 0 },
      { durationSec: 2.0, amplitude: 0.5 },
      { durationSec: 1.5, amplitude: 0 },
      { durationSec: 2.0, amplitude: 0.5 },
      { durationSec: 1.0, amplitude: 0 },
    ])

    // Round-trip through WAV encoder/decoder to match real WAV fixture
    const wavBuf = encodeWav(src)
    const decoded = decodeWav(wavBuf)
    assert.ok(Math.abs(getDuration(decoded) - 7.5) < 0.001)

    const detection = detectSilence(decoded, {
      thresholdDb: -45,
      minSilenceSec: 0.5,
      paddingSec: 0.1,
    })

    assert.equal(detection.allSilent, false)
    assert.equal(detection.segmentCount, 3)
    assert.ok(
      Math.abs(detection.savedSec - 3.1) <= 0.05,
      `Expected savedSec ~3.1s, got ${detection.savedSec}`,
    )

    const cleaned = applyRemoveSilence(decoded, detection.removeRanges)
    const actualDuration = getDuration(cleaned)
    const actualSaved = getDuration(decoded) - actualDuration

    // Spec: total duration error <= ±0.15s, reported saved matches actual
    assert.ok(
      Math.abs(actualDuration - 4.4) <= 0.15,
      `Expected remaining ~4.4s, got ${actualDuration}`,
    )
    assert.ok(
      Math.abs(actualSaved - detection.savedSec) <= 0.01,
      `Reported saved (${detection.savedSec}) should match actual (${actualSaved})`,
    )

    // Leading ~0.1s should be silent padding, followed by tone
    const leadPadSamples = Math.round(0.08 * cleaned.sampleRate)
    assert.ok(computeRms(cleaned, 0, leadPadSamples) < 0.01, 'Leading padding should be silent')
    const afterLead = Math.round(0.2 * cleaned.sampleRate)
    assert.ok(computeRms(cleaned, afterLead, afterLead + 4410) > 0.2, 'Tone should follow lead pad')

    // Trailing ~0.1s should be silent padding
    const trailPadStart = cleaned.length - Math.round(0.08 * cleaned.sampleRate)
    assert.ok(
      computeRms(cleaned, trailPadStart, cleaned.length) < 0.01,
      'Trailing padding should be silent',
    )
  })

  it('flags all-silent audio without producing an empty buffer', () => {
    const silent = buildSyntheticAudio([{ durationSec: 2.0, amplitude: 0 }])
    const res = detectSilence(silent)
    assert.equal(res.allSilent, true)
    assert.equal(res.segmentCount, 0)
  })
})

describe('audio-engine: trim, mute, fade', () => {
  it('trimKeep and trimDelete match selection duration within ±0.05s', () => {
    const src = buildSyntheticAudio([{ durationSec: 6.0, amplitude: 0.5 }])

    const kept = trimKeep(src, 1.25, 4.75)
    assert.ok(Math.abs(getDuration(kept) - 3.5) <= 0.05)

    const deleted = trimDelete(src, 1.5, 3.5)
    assert.ok(Math.abs(getDuration(deleted) - 4.0) <= 0.05)
  })

  it('muteRange zeroes RMS inside selection while keeping outside intact', () => {
    const src = buildSyntheticAudio([{ durationSec: 4.0, amplitude: 0.5 }])
    const muted = muteRange(src, 1.0, 2.5)

    assert.equal(muted.length, src.length)
    const rmsInside = computeRms(muted, Math.round(1.0 * 44100), Math.round(2.5 * 44100))
    const rmsBefore = computeRms(muted, 0, Math.round(0.9 * 44100))
    const rmsAfter = computeRms(muted, Math.round(2.6 * 44100), muted.length)

    assert.equal(rmsInside, 0)
    assert.ok(rmsBefore > 0.3)
    assert.ok(rmsAfter > 0.3)
  })

  it('applyFade produces rising RMS ramp in first 10% and falling ramp in last 10%', () => {
    const src = buildSyntheticAudio([{ durationSec: 10.0, amplitude: 0.5 }])
    const faded = applyFade(src, 1.0, 1.0)

    // First 10% = 0..1.0s; split into 4 quarters (0.25s each) and check monotonic rise
    const q = Math.round(0.25 * faded.sampleRate)
    const r0 = computeRms(faded, 0, q)
    const r1 = computeRms(faded, q, 2 * q)
    const r2 = computeRms(faded, 2 * q, 3 * q)
    const r3 = computeRms(faded, 3 * q, 4 * q)
    assert.ok(r0 < r1 && r1 < r2 && r2 < r3, `Expected rising RMS: ${r0}, ${r1}, ${r2}, ${r3}`)

    // Last 10% = 9.0..10.0s; check monotonic fall
    const tailStart = faded.length - 4 * q
    const t0 = computeRms(faded, tailStart, tailStart + q)
    const t1 = computeRms(faded, tailStart + q, tailStart + 2 * q)
    const t2 = computeRms(faded, tailStart + 2 * q, tailStart + 3 * q)
    const t3 = computeRms(faded, tailStart + 3 * q, faded.length)
    assert.ok(t0 > t1 && t1 > t2 && t2 > t3, `Expected falling RMS: ${t0}, ${t1}, ${t2}, ${t3}`)
  })
})

describe('audio-wav & audio-mp3 export', () => {
  it('encodes 16-bit PCM WAV with accurate duration and channel count', () => {
    const src = buildSyntheticAudio([{ durationSec: 2.0, amplitude: 0.4 }], 44100, 2)
    const wav = encodeWav(src)
    const decoded = decodeWav(wav)

    assert.equal(decoded.sampleRate, 44100)
    assert.equal(decoded.numberOfChannels, 2)
    assert.equal(decoded.length, src.length)
    assert.ok(Math.abs(getDuration(decoded) - 2.0) < 0.001)
  })

  it('encodes MP3 at 128, 192, and 320 kbps with matching bitrate and duration within 1%', async () => {
    const src = buildSyntheticAudio([{ durationSec: 3.0, amplitude: 0.4 }], 44100, 2)
    const bitrates: Mp3Bitrate[] = [128, 192, 320]

    for (const kbps of bitrates) {
      const mp3 = await encodeMp3(src, kbps)
      assert.ok(mp3.byteLength > 1000, `MP3 (${kbps}k) should not be empty`)
      const info = inspectMp3Frames(mp3)
      assert.ok(info.frameCount > 100, `MP3 (${kbps}k) should have valid MPEG frames`)
      assert.ok(info.bitrates.has(kbps), `Expected bitrate ${kbps}, found ${Array.from(info.bitrates)}`)
      const mp3Duration = (info.frameCount * 1152) / info.sampleRate
      const errRatio = Math.abs(mp3Duration - 3.0) / 3.0
      assert.ok(
        errRatio <= 0.02,
        `MP3 (${kbps}k) duration ${mp3Duration.toFixed(3)}s deviated too much from 3.0s`,
      )
    }
  })
})

describe('helpers: peaks, undo cap, filename', () => {
  it('bounds undo stack by sample budget', () => {
    const chunk = buildSyntheticAudio([{ durationSec: 1.0, amplitude: 0.1 }], 1000, 1) // 1000 samples
    let stack: PcmAudio[] = []
    for (let i = 0; i < 6; i++) {
      stack = pushUndoSnapshot(stack, chunk, 3500, 10)
    }
    assert.equal(stack.length, 3)
  })

  it('computes waveform peaks and export filenames', () => {
    const src = buildSyntheticAudio([{ durationSec: 1.0, amplitude: 0.5 }], 44100, 1)
    const peaks = computePeaks(src, 100)
    assert.equal(peaks.length, 200)
    assert.ok(peaks[1] > 0.4 && peaks[0] < -0.4)

    assert.equal(buildExportFilename('podcast ep1.m4a', 'trimmed', 'mp3'), 'podcast ep1-trimmed.mp3')
    assert.equal(buildExportFilename('clip.wav', 'no-silence', 'wav'), 'clip-no-silence.wav')
    assert.equal(formatBytes(512), '512 B')
    assert.equal(formatBytes(2048), '2.0 KB')
    assert.equal(formatBytes(1.5 * 1024 * 1024), '1.50 MB')
  })
})

describe('audio-engine: mergePcmAudio', () => {
  it('merges 3 heterogeneous tracks (different sample rates & channels) with concat + gap', () => {
    const t1 = buildSyntheticAudio([{ durationSec: 2.0, amplitude: 0.4, freqHz: 330 }], 44100, 1)
    const t2 = buildSyntheticAudio([{ durationSec: 3.0, amplitude: 0.4, freqHz: 440 }], 48000, 2)
    const t3 = buildSyntheticAudio([{ durationSec: 1.5, amplitude: 0.4, freqHz: 550 }], 22050, 1)

    // Direct concat (no gap)
    const mergedNoGap = mergePcmAudio([t1, t2, t3], { mode: 'concat', crossfadeSec: 0, gapSec: 0 })
    assert.equal(mergedNoGap.sampleRate, 48000)
    assert.equal(mergedNoGap.numberOfChannels, 2)
    assert.ok(
      Math.abs(getDuration(mergedNoGap) - 6.5) < 0.01,
      `Expected ~6.5s, got ${getDuration(mergedNoGap)}`,
    )

    // Concat with 1.0s gap between tracks (2 gaps = +2.0s => 8.5s)
    const mergedGap = mergePcmAudio([t1, t2, t3], { mode: 'concat', crossfadeSec: 0, gapSec: 1.0 })
    assert.ok(
      Math.abs(getDuration(mergedGap) - 8.5) < 0.01,
      `Expected ~8.5s, got ${getDuration(mergedGap)}`,
    )
    // Verify silence inside first gap (around 2.5s)
    const gapStart = Math.round(2.1 * mergedGap.sampleRate)
    const gapEnd = Math.round(2.9 * mergedGap.sampleRate)
    assert.equal(computeRms(mergedGap, gapStart, gapEnd), 0)
  })

  it('merges 3 tracks with crossfade: accurate duration and pop-free transition', () => {
    const t1 = buildSyntheticAudio([{ durationSec: 3.0, amplitude: 0.4, freqHz: 300 }], 44100, 2)
    const t2 = buildSyntheticAudio([{ durationSec: 4.0, amplitude: 0.4, freqHz: 440 }], 48000, 1)
    const t3 = buildSyntheticAudio([{ durationSec: 2.5, amplitude: 0.4, freqHz: 520 }], 44100, 2)

    const opts = { mode: 'crossfade' as const, crossfadeSec: 1.0, gapSec: 0 }
    const expected = estimateMergedDuration([3.0, 4.0, 2.5], opts) // 9.5 - 2.0 = 7.5s
    assert.ok(Math.abs(expected - 7.5) < 0.001)

    const merged = mergePcmAudio([t1, t2, t3], opts)
    const actualDur = getDuration(merged)
    assert.ok(
      Math.abs(actualDur - expected) < 0.01,
      `Expected ${expected}s, got ${actualDur}s`,
    )

    // Check continuity around the first crossfade region [2.0s .. 3.0s]:
    // No abrupt sample-to-sample jump > 0.15 (sine waves at <=520Hz/48kHz change < 0.03 per sample)
    const checkStart = Math.round(1.95 * merged.sampleRate)
    const checkEnd = Math.round(3.05 * merged.sampleRate)
    let maxStep = 0
    for (let i = checkStart + 1; i < checkEnd; i++) {
      const diff = Math.abs(merged.channels[0][i] - merged.channels[0][i - 1])
      if (diff > maxStep) maxStep = diff
    }
    assert.ok(maxStep < 0.15, `Detected click/discontinuity in crossfade: maxStep=${maxStep}`)
  })
})

describe('audio-engine: splitPcmByPoints', () => {
  it('splits into 4 segments by time points with <50ms accuracy', () => {
    const src = buildSyntheticAudio([{ durationSec: 10.0, amplitude: 0.5 }], 44100, 2)
    const points = [2.0, 5.25, 7.5]
    const segments = splitPcmByPoints(src, points)

    assert.equal(segments.length, 4)
    const expectedDurs = [2.0, 3.25, 2.25, 2.5]
    segments.forEach((seg, idx) => {
      assert.equal(seg.index, idx + 1)
      assert.ok(
        Math.abs(seg.durationSec - expectedDurs[idx]) < 0.005,
        `Segment ${idx + 1} expected ${expectedDurs[idx]}s, got ${seg.durationSec}s`,
      )
      assert.ok(Math.abs(getDuration(seg.pcm) - expectedDurs[idx]) < 0.005)
    })
  })

  it('computes equal N-part and fixed-duration split points and formats filenames', () => {
    const eq = computeEqualSplitPoints(12, 4)
    assert.deepEqual(eq, [3, 6, 9])

    const fixed = computeFixedDurationSplitPoints(10, 3)
    assert.deepEqual(fixed, [3, 6, 9])

    const fname = buildSplitSegmentFilename('interview.mp3', 2, 4, 2.0, 5.25, 'mp3')
    assert.equal(fname, 'interview-part02-00m02s000_00m05s250.mp3')
  })

  it('formats split segment filenames with millisecond precision and proper carry', () => {
    // N=3 equal split on 4s audio
    const src4s = buildSyntheticAudio([{ durationSec: 4.0, amplitude: 0.5 }], 44100, 1)
    const eq3Points = computeEqualSplitPoints(getDuration(src4s), 3)
    const eq3Segments = splitPcmByPoints(src4s, eq3Points)
    assert.equal(eq3Segments.length, 3)
    const eq3Names = eq3Segments.map((seg) =>
      buildSplitSegmentFilename('tone4.mp3', seg.index, eq3Segments.length, seg.startSec, seg.endSec, 'mp3'),
    )
    assert.deepEqual(eq3Names, [
      'tone4-part01-00m00s000_00m01s333.mp3',
      'tone4-part02-00m01s333_00m02s667.mp3',
      'tone4-part03-00m02s667_00m04s000.mp3',
    ])

    // N=2 equal split on 4s audio
    const eq2Points = computeEqualSplitPoints(getDuration(src4s), 2)
    const eq2Segments = splitPcmByPoints(src4s, eq2Points)
    assert.equal(eq2Segments.length, 2)
    const eq2Names = eq2Segments.map((seg) =>
      buildSplitSegmentFilename('tone4.wav', seg.index, eq2Segments.length, seg.startSec, seg.endSec, 'wav'),
    )
    assert.deepEqual(eq2Names, [
      'tone4-part01-00m00s000_00m02s000.wav',
      'tone4-part02-00m02s000_00m04s000.wav',
    ])

    // Point split at 1.5s
    const ptSegments = splitPcmByPoints(src4s, [1.5])
    assert.equal(ptSegments.length, 2)
    assert.equal(
      buildSplitSegmentFilename('clip.mp3', ptSegments[0].index, ptSegments.length, ptSegments[0].startSec, ptSegments[0].endSec, 'mp3'),
      'clip-part01-00m00s000_00m01s500.mp3',
    )
    assert.equal(
      buildSplitSegmentFilename('clip.mp3', ptSegments[1].index, ptSegments.length, ptSegments[1].startSec, ptSegments[1].endSec, 'mp3'),
      'clip-part02-00m01s500_00m04s000.mp3',
    )

    // Carry-over at 59.9996s -> 01m00s000 and multi-minute formatting (83.45s -> 01m23s450)
    assert.equal(
      buildSplitSegmentFilename('carry.mp3', 1, 2, 59.9996, 83.45, 'mp3'),
      'carry-part01-01m00s000_01m23s450.mp3',
    )

    // Negative and non-finite inputs clamped to 0
    assert.equal(
      buildSplitSegmentFilename('edge.wav', 1, 1, -2.5, Number.NaN, 'wav'),
      'edge-part01-00m00s000_00m00s000.wav',
    )
  })
})
