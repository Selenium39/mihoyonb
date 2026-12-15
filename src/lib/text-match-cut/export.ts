/**
 * 导出管线：
 * - 首选 WebCodecs VideoEncoder(H.264) + mp4 muxer（mediabunny），1080p / 30fps；
 * - 不支持 WebCodecs 或 H.264 时回退 MediaRecorder（WebM），UI 明示格式；
 * - 音轨用 OfflineAudioContext 离线合成后编码进 MP4；音频编码不可用时仍能出纯视频。
 *
 * mediabunny 通过动态 import 按需加载（只在点导出时才下载该 chunk），
 * 并包了一层最小接口：任何一步失败都会回退到 WebM，不会让用户卡在导出上。
 */

import { renderSoundtrack, scheduleCutSound } from './audio'
import { createScratch, renderCut } from './render'
import {
  cutIndexAtFrame,
  cutIndexAtTime,
  cutStartMs,
  EXPORT_DIMENSIONS,
  EXPORT_FPS,
  totalFrames,
  videoDurationMs,
} from './timeline'
import type { ExportFallbackReason, MatchCutParams } from './types'

const VIDEO_BITRATE = 8_000_000
const AUDIO_BITRATE = 128_000

/** H.264 候选：High@4.0 / Main@4.0 / Constrained Baseline@4.0 / Baseline@3.1 */
const H264_CANDIDATES = ['avc1.640028', 'avc1.4d0028', 'avc1.42e028', 'avc1.42001f']


export interface ExportSupport {
  webcodecs: boolean
  h264: boolean
  aac: boolean
  mediaRecorder: boolean
  webm: boolean
  /** 当前浏览器能给出的最佳格式 */
  format: 'mp4' | 'webm'
  reasonCode: ExportFallbackReason
}

export interface ExportProgress {
  phase: 'render' | 'audio' | 'mux' | 'record'
  done: number
  total: number
}

export interface ExportOptions {
  onProgress?: (progress: ExportProgress) => void
  signal?: AbortSignal
  date?: Date
  /** 强制走 MediaRecorder（调试用） */
  forceWebm?: boolean
}

export interface ExportResult {
  blob: Blob
  format: 'mp4' | 'webm'
  mimeType: string
  extension: string
  engine: 'webcodecs' | 'mediarecorder'
  width: number
  height: number
  fps: number
  frames: number
  durationMs: number
  hasAudio: boolean
  /** 降级说明代码，UI 负责本地化 */
  note?: ExportFallbackReason
}

/* --------------------------------------------------------- mediabunny 最小接口 */

interface MediabunnyVideoSource {
  add(timestamp: number, duration: number): Promise<void>
}

interface MediabunnyAudioSource {
  add(buffer: AudioBuffer): Promise<void>
}

interface MediabunnyOutput {
  addVideoTrack(source: MediabunnyVideoSource, meta?: { frameRate?: number }): void | Promise<void>
  addAudioTrack(source: MediabunnyAudioSource): void | Promise<void>
  start(): Promise<void>
  finalize(): Promise<void>
  cancel?(): Promise<void>
}

interface MediabunnyModule {
  Output: new (options: { format: unknown; target: unknown }) => MediabunnyOutput
  Mp4OutputFormat: new (options?: { fastStart?: 'in-memory' | 'fragmented' | false }) => unknown
  BufferTarget: new () => { buffer: ArrayBuffer | null }
  CanvasSource: new (
    canvas: HTMLCanvasElement,
    options: { codec: string; bitrate: number },
  ) => MediabunnyVideoSource
  AudioBufferSource: new (options: { codec: string; bitrate: number }) => MediabunnyAudioSource
}

/* --------------------------------------------------------- 能力探测 */

function webmMimeType(): string | null {
  if (typeof MediaRecorder === 'undefined') return null
  const candidates = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']
  for (const mime of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(mime)) return mime
    } catch {
      // 试下一个
    }
  }
  return null
}

export async function detectExportSupport(): Promise<ExportSupport> {
  const scope = typeof window === 'undefined' ? null : (window as unknown as Record<string, unknown>)
  const webcodecs = !!scope && 'VideoEncoder' in scope && 'VideoFrame' in scope

  let h264 = false
  if (webcodecs) {
    for (const codec of H264_CANDIDATES) {
      try {
        const result = await VideoEncoder.isConfigSupported({
          codec,
          width: 1920,
          height: 1080,
          bitrate: VIDEO_BITRATE,
          framerate: EXPORT_FPS,
          avc: { format: 'avc' },
        })
        if (result.supported) {
          h264 = true
          break
        }
      } catch {
        // 试下一个
      }
    }
  }

  let aac = false
  if (scope && 'AudioEncoder' in scope && 'AudioData' in scope) {
    try {
      const result = await AudioEncoder.isConfigSupported({
        codec: 'mp4a.40.2',
        sampleRate: 48000,
        numberOfChannels: 2,
        bitrate: AUDIO_BITRATE,
      })
      aac = result.supported === true
    } catch {
      aac = false
    }
  }

  const mediaRecorder = !!scope && 'MediaRecorder' in scope
  const webm = webmMimeType() !== null

  let reasonCode: ExportFallbackReason = 'ok'
  if (!h264) reasonCode = webcodecs ? 'no-h264' : 'no-webcodecs'
  if (!h264 && !webm) reasonCode = 'no-recorder'

  return {
    webcodecs,
    h264,
    aac,
    mediaRecorder,
    webm,
    format: h264 ? 'mp4' : 'webm',
    reasonCode,
  }
}

/* --------------------------------------------------------- 导出 */

async function waitForFonts(): Promise<void> {
  try {
    if (typeof document !== 'undefined' && document.fonts && document.fonts.ready) {
      await document.fonts.ready
    }
  } catch {
    // 字体就绪失败不阻塞导出
  }
}

function cutTimes(params: MatchCutParams): number[] {
  const times: number[] = []
  for (let i = 0; i < params.cutCount; i++) times.push(cutStartMs(i, params.cutMs))
  return times
}

function createExportCanvas(width: number, height: number): {
  canvas: HTMLCanvasElement
  ctx: CanvasRenderingContext2D
} {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { alpha: false })
  if (!ctx) throw new Error('无法创建 2D 画布')
  return { canvas, ctx }
}

async function exportWithWebCodecs(
  params: MatchCutParams,
  dims: { width: number; height: number },
  frames: number,
  durationMs: number,
  date: Date,
  support: ExportSupport,
  options: ExportOptions,
): Promise<ExportResult> {
  const { width, height } = dims
  await waitForFonts()
  const { canvas, ctx } = createExportCanvas(width, height)
  const scratch = createScratch()

  const mod = (await import('mediabunny')) as unknown as MediabunnyModule
  const target = new mod.BufferTarget()
  const output = new mod.Output({
    format: new mod.Mp4OutputFormat({ fastStart: 'in-memory' }),
    target,
  })
  const videoSource = new mod.CanvasSource(canvas, { codec: 'avc', bitrate: VIDEO_BITRATE })
  await output.addVideoTrack(videoSource, { frameRate: EXPORT_FPS })

  let audioSource: MediabunnyAudioSource | null = null
  let audioBuffer: AudioBuffer | null = null
  let note: ExportFallbackReason | undefined
  if (params.sound) {
    if (support.aac) {
      try {
        audioBuffer = await renderSoundtrack({
          kind: params.soundKind,
          volume: params.volume,
          cutTimesMs: cutTimes(params),
          durationMs,
          sampleRate: 48000,
        })
        audioSource = new mod.AudioBufferSource({ codec: 'aac', bitrate: AUDIO_BITRATE })
        await output.addAudioTrack(audioSource)
      } catch {
        audioSource = null
        audioBuffer = null
        note = 'no-audio'
      }
    } else {
      note = 'no-audio'
    }
  }

  await output.start()
  for (let frame = 0; frame < frames; frame++) {
    if (options.signal?.aborted) {
      if (output.cancel) await output.cancel()
      throw new DOMException('导出已取消', 'AbortError')
    }
    const cutIndex = cutIndexAtFrame(frame, params.cutMs, params.cutCount)
    renderCut(ctx, { params, cutIndex, width, height, date }, scratch)
    await videoSource.add(frame / EXPORT_FPS, 1 / EXPORT_FPS)
    options.onProgress?.({ phase: 'render', done: frame + 1, total: frames })
  }

  let hasAudio = false
  if (audioSource && audioBuffer) {
    options.onProgress?.({ phase: 'audio', done: 0, total: 1 })
    try {
      await audioSource.add(audioBuffer)
      hasAudio = true
    } catch {
      note = 'no-audio'
    }
  }

  options.onProgress?.({ phase: 'mux', done: 0, total: 1 })
  await output.finalize()
  const buffer = target.buffer
  if (!buffer) throw new Error('MP4 封装失败')

  return {
    blob: new Blob([buffer], { type: 'video/mp4' }),
    format: 'mp4',
    mimeType: 'video/mp4',
    extension: 'mp4',
    engine: 'webcodecs',
    width,
    height,
    fps: EXPORT_FPS,
    frames,
    durationMs,
    hasAudio,
    note,
  }
}

async function exportWithMediaRecorder(
  params: MatchCutParams,
  dims: { width: number; height: number },
  frames: number,
  durationMs: number,
  date: Date,
  options: ExportOptions,
): Promise<ExportResult> {
  const { width, height } = dims
  await waitForFonts()
  const { canvas, ctx } = createExportCanvas(width, height)
  const scratch = createScratch()
  const mimeType = webmMimeType()
  if (!mimeType) throw new Error('当前浏览器不支持 MediaRecorder WebM')

  renderCut(ctx, { params, cutIndex: 0, width, height, date }, scratch)

  const stream = canvas.captureStream(EXPORT_FPS)
  const tracks: MediaStreamTrack[] = stream.getVideoTracks()

  let audioCtx: AudioContext | null = null
  let hasAudio = false
  if (params.sound) {
    try {
      const scope = window as unknown as {
        AudioContext?: typeof AudioContext
        webkitAudioContext?: typeof AudioContext
      }
      const Ctor = scope.AudioContext ?? scope.webkitAudioContext
      if (Ctor) {
        audioCtx = new Ctor()
        const dest = audioCtx.createMediaStreamDestination()
        const master = audioCtx.createGain()
        master.connect(dest)
        const startAt = audioCtx.currentTime + 0.06
        for (let i = 0; i < params.cutCount; i++) {
          scheduleCutSound(
            audioCtx,
            master,
            startAt + cutStartMs(i, params.cutMs) / 1000,
            params.soundKind,
            params.volume,
          )
        }
        const audioTracks = dest.stream.getAudioTracks()
        for (const track of audioTracks) tracks.push(track)
        hasAudio = audioTracks.length > 0
      }
    } catch {
      hasAudio = false
    }
  }

  const recorder = new MediaRecorder(new MediaStream(tracks), {
    mimeType,
    videoBitsPerSecond: VIDEO_BITRATE,
  })
  const chunks: BlobPart[] = []
  recorder.ondataavailable = (event) => {
    if (event.data && event.data.size > 0) chunks.push(event.data)
  }
  const stopped = new Promise<void>((resolve, reject) => {
    recorder.onstop = () => resolve()
    recorder.onerror = () => reject(new Error('MediaRecorder 录制失败'))
  })

  recorder.start()
  const startedAt = performance.now()
  await new Promise<void>((resolve) => {
    const tick = () => {
      const elapsed = performance.now() - startedAt
      const cutIndex = cutIndexAtTime(elapsed, params.cutMs, params.cutCount)
      renderCut(ctx, { params, cutIndex, width, height, date }, scratch)
      options.onProgress?.({
        phase: 'record',
        done: Math.min(frames, Math.round((elapsed / durationMs) * frames)),
        total: frames,
      })
      if (elapsed >= durationMs) {
        resolve()
        return
      }
      requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  })
  recorder.stop()
  await stopped

  if (audioCtx && audioCtx.state !== 'closed') {
    try {
      await audioCtx.close()
    } catch {
      // 关闭失败不影响结果
    }
  }

  return {
    blob: new Blob(chunks, { type: mimeType.split(';')[0] }),
    format: 'webm',
    mimeType,
    extension: 'webm',
    engine: 'mediarecorder',
    width,
    height,
    fps: EXPORT_FPS,
    frames,
    durationMs,
    hasAudio,
  }
}

/** 导出整段视频：优先 MP4（H.264），失败或不支持时回退 WebM */
export async function exportMatchCut(
  params: MatchCutParams,
  options: ExportOptions = {},
): Promise<ExportResult> {
  const dims = EXPORT_DIMENSIONS[params.aspect]
  const frames = totalFrames(params.cutMs, params.cutCount)
  const durationMs = videoDurationMs(frames)
  const date = options.date ?? new Date()
  const support = await detectExportSupport()

  if (support.h264 && !options.forceWebm) {
    try {
      return await exportWithWebCodecs(params, dims, frames, durationMs, date, support, options)
    } catch (error) {
      if (options.signal?.aborted) throw error
      if (!support.webm) throw error
      const fallback = await exportWithMediaRecorder(
        params,
        dims,
        frames,
        durationMs,
        date,
        options,
      )
      return { ...fallback, note: 'mp4-failed' }
    }
  }

  if (!support.webm) {
    throw new Error('当前浏览器既不支持 WebCodecs H.264，也不支持 MediaRecorder WebM')
  }
  const result = await exportWithMediaRecorder(params, dims, frames, durationMs, date, options)
  return { ...result, note: support.reasonCode === 'ok' ? undefined : support.reasonCode }
}
