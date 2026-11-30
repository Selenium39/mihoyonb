import type { PcmAudio } from './audio-engine'

/**
 * Hand-written 16-bit PCM RIFF/WAVE encoder (zero dependencies).
 */
export function encodeWav(pcm: PcmAudio): ArrayBuffer {
  const numChannels = pcm.numberOfChannels
  const sampleRate = pcm.sampleRate
  const numFrames = pcm.length
  const bytesPerSample = 2
  const blockAlign = numChannels * bytesPerSample
  const byteRate = sampleRate * blockAlign
  const dataSize = numFrames * blockAlign
  const buffer = new ArrayBuffer(44 + dataSize)
  const view = new DataView(buffer)

  writeAscii(view, 0, 'RIFF')
  view.setUint32(4, 36 + dataSize, true)
  writeAscii(view, 8, 'WAVE')

  writeAscii(view, 12, 'fmt ')
  view.setUint32(16, 16, true) // PCM fmt chunk size
  view.setUint16(20, 1, true) // AudioFormat = 1 (PCM)
  view.setUint16(22, numChannels, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, byteRate, true)
  view.setUint16(32, blockAlign, true)
  view.setUint16(34, 16, true) // BitsPerSample

  writeAscii(view, 36, 'data')
  view.setUint32(40, dataSize, true)

  let offset = 44
  for (let i = 0; i < numFrames; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = pcm.channels[ch][i]
      const clamped = sample < -1 ? -1 : sample > 1 ? 1 : sample
      const int16 = clamped < 0 ? Math.round(clamped * 0x8000) : Math.round(clamped * 0x7fff)
      view.setInt16(offset, Math.max(-32768, Math.min(32767, int16)), true)
      offset += 2
    }
  }

  return buffer
}

/**
 * Minimal 16-bit PCM WAV decoder (used for verification & synthetic fixture tests).
 */
export function decodeWav(buffer: ArrayBuffer): PcmAudio {
  const view = new DataView(buffer)
  if (buffer.byteLength < 44) throw new Error('WAV too short')
  if (readAscii(view, 0, 4) !== 'RIFF' || readAscii(view, 8, 4) !== 'WAVE') {
    throw new Error('Not a RIFF/WAVE file')
  }

  let offset = 12
  let audioFormat = 0
  let numberOfChannels = 0
  let sampleRate = 0
  let bitsPerSample = 0
  let dataOffset = -1
  let dataSize = 0

  while (offset + 8 <= buffer.byteLength) {
    const id = readAscii(view, offset, 4)
    const size = view.getUint32(offset + 4, true)
    offset += 8
    if (id === 'fmt ') {
      audioFormat = view.getUint16(offset, true)
      numberOfChannels = view.getUint16(offset + 2, true)
      sampleRate = view.getUint32(offset + 4, true)
      bitsPerSample = view.getUint16(offset + 14, true)
    } else if (id === 'data') {
      dataOffset = offset
      dataSize = size
      break
    }
    offset += size + (size % 2)
  }

  if (audioFormat !== 1 || bitsPerSample !== 16 || dataOffset < 0 || numberOfChannels <= 0) {
    throw new Error('Only 16-bit PCM WAV is supported by decodeWav')
  }

  const numFrames = Math.floor(dataSize / (numberOfChannels * 2))
  const channels: Float32Array[] = Array.from(
    { length: numberOfChannels },
    () => new Float32Array(numFrames),
  )

  let pos = dataOffset
  for (let i = 0; i < numFrames; i++) {
    for (let ch = 0; ch < numberOfChannels; ch++) {
      const int16 = view.getInt16(pos, true)
      channels[ch][i] = int16 < 0 ? int16 / 0x8000 : int16 / 0x7fff
      pos += 2
    }
  }

  return {
    sampleRate,
    numberOfChannels,
    length: numFrames,
    channels,
  }
}

function writeAscii(view: DataView, offset: number, text: string) {
  for (let i = 0; i < text.length; i++) {
    view.setUint8(offset + i, text.charCodeAt(i))
  }
}

function readAscii(view: DataView, offset: number, length: number): string {
  let out = ''
  for (let i = 0; i < length; i++) {
    out += String.fromCharCode(view.getUint8(offset + i))
  }
  return out
}
