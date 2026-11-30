import type { PcmAudio } from './audio-engine'

export type Mp3Bitrate = 128 | 192 | 320

function floatToInt16(src: Float32Array, start: number, end: number): Int16Array {
  const len = end - start
  const out = new Int16Array(len)
  for (let i = 0; i < len; i++) {
    const s = src[start + i]
    const clamped = s < -1 ? -1 : s > 1 ? 1 : s
    out[i] = clamped < 0 ? Math.round(clamped * 0x8000) : Math.round(clamped * 0x7fff)
  }
  return out
}

/**
 * Lazy-loaded MP3 encoder backed by @breezystack/lamejs.
 * The encoder module is dynamically imported ONLY when this function is called,
 * keeping it completely out of the initial page bundle.
 */
export async function encodeMp3(
  pcm: PcmAudio,
  bitrate: Mp3Bitrate = 192,
  onProgress?: (ratio: number) => void,
): Promise<Uint8Array> {
  const { Mp3Encoder } = await import('@breezystack/lamejs')

  // MP3 supports mono (1) or stereo (2); multi-channel inputs fall back to first 2 channels
  const channels = pcm.numberOfChannels >= 2 ? 2 : 1
  const encoder = new Mp3Encoder(channels, pcm.sampleRate, bitrate)

  const leftSrc = pcm.channels[0]
  const rightSrc = channels === 2 ? pcm.channels[1] : undefined
  const blockSize = 1152
  const chunks: Uint8Array[] = []
  let totalBytes = 0

  let blockIndex = 0
  for (let offset = 0; offset < pcm.length; offset += blockSize) {
    const end = Math.min(pcm.length, offset + blockSize)
    const leftBlock = floatToInt16(leftSrc, offset, end)
    const encoded =
      channels === 2 && rightSrc
        ? encoder.encodeBuffer(leftBlock, floatToInt16(rightSrc, offset, end))
        : encoder.encodeBuffer(leftBlock)

    if (encoded.length > 0) {
      chunks.push(new Uint8Array(encoded))
      totalBytes += encoded.length
    }

    blockIndex++
    if (blockIndex % 40 === 0) {
      onProgress?.(Math.min(0.95, end / pcm.length))
      // Yield to event loop so the browser UI stays responsive on long files
      await new Promise((resolve) => setTimeout(resolve, 0))
    }
  }

  const tail = encoder.flush()
  if (tail.length > 0) {
    chunks.push(new Uint8Array(tail))
    totalBytes += tail.length
  }

  onProgress?.(1)

  const merged = new Uint8Array(totalBytes)
  let pos = 0
  for (const chunk of chunks) {
    merged.set(chunk, pos)
    pos += chunk.length
  }
  return merged
}
