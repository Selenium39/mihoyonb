/**
 * 音效：WebAudio 实时合成，零音频文件。
 *
 * - 翻页（page）：带通噪声扫频 + 落纸低频
 * - 快门（shutter）：两声高频咔嗒 + 机械低鸣
 * - 打字机（typewriter）：敲击瞬态 + 金属余振 + 低频撞击
 *
 * 同一套调度函数既用于实时预览（AudioContext），也用于导出（OfflineAudioContext），
 * 导出时按切点时间逐个调度，音画同步到采样。
 */

import { mulberry32 } from './rng'
import type { SoundKind } from './types'

const noiseCache = new WeakMap<BaseAudioContext, AudioBuffer>()

/** 每个上下文缓存一段确定性白噪声 */
function getNoise(ctx: BaseAudioContext): AudioBuffer {
  const cached = noiseCache.get(ctx)
  if (cached) return cached
  const length = Math.max(1, Math.floor(ctx.sampleRate * 0.4))
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  const rng = mulberry32(0x1234abcd)
  for (let i = 0; i < length; i++) data[i] = rng() * 2 - 1
  noiseCache.set(ctx, buffer)
  return buffer
}

function click(
  ctx: BaseAudioContext,
  dest: AudioNode,
  when: number,
  highpassHz: number,
  duration: number,
  level: number,
): void {
  const noise = ctx.createBufferSource()
  noise.buffer = getNoise(ctx)
  const filter = ctx.createBiquadFilter()
  filter.type = 'highpass'
  filter.frequency.value = highpassHz
  const env = ctx.createGain()
  env.gain.setValueAtTime(Math.max(0.0001, level), when)
  env.gain.exponentialRampToValueAtTime(0.0001, when + duration)
  noise.connect(filter)
  filter.connect(env)
  env.connect(dest)
  noise.start(when)
  noise.stop(when + duration + 0.01)
}

function schedulePage(ctx: BaseAudioContext, dest: AudioNode, when: number): void {
  const noise = ctx.createBufferSource()
  noise.buffer = getNoise(ctx)
  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.Q.value = 0.8
  filter.frequency.setValueAtTime(700, when)
  filter.frequency.exponentialRampToValueAtTime(3200, when + 0.11)
  const env = ctx.createGain()
  env.gain.setValueAtTime(0.0001, when)
  env.gain.exponentialRampToValueAtTime(0.9, when + 0.03)
  env.gain.exponentialRampToValueAtTime(0.0001, when + 0.16)
  noise.connect(filter)
  filter.connect(env)
  env.connect(dest)
  noise.start(when)
  noise.stop(when + 0.2)

  // 落纸的轻响
  const thump = ctx.createOscillator()
  thump.type = 'sine'
  thump.frequency.setValueAtTime(120, when + 0.1)
  thump.frequency.exponentialRampToValueAtTime(60, when + 0.17)
  const thumpEnv = ctx.createGain()
  thumpEnv.gain.setValueAtTime(0.0001, when + 0.1)
  thumpEnv.gain.exponentialRampToValueAtTime(0.35, when + 0.115)
  thumpEnv.gain.exponentialRampToValueAtTime(0.0001, when + 0.19)
  thump.connect(thumpEnv)
  thumpEnv.connect(dest)
  thump.start(when + 0.1)
  thump.stop(when + 0.2)
}

function scheduleShutter(ctx: BaseAudioContext, dest: AudioNode, when: number): void {
  click(ctx, dest, when, 2600, 0.014, 0.9)
  click(ctx, dest, when + 0.075, 1900, 0.018, 0.7)

  const motor = ctx.createOscillator()
  motor.type = 'square'
  motor.frequency.setValueAtTime(180, when)
  motor.frequency.exponentialRampToValueAtTime(90, when + 0.07)
  const env = ctx.createGain()
  env.gain.setValueAtTime(0.0001, when)
  env.gain.exponentialRampToValueAtTime(0.08, when + 0.01)
  env.gain.exponentialRampToValueAtTime(0.0001, when + 0.07)
  motor.connect(env)
  env.connect(dest)
  motor.start(when)
  motor.stop(when + 0.08)
}

function scheduleTypewriter(ctx: BaseAudioContext, dest: AudioNode, when: number): void {
  click(ctx, dest, when, 3200, 0.012, 0.8)

  const ring = ctx.createOscillator()
  ring.type = 'triangle'
  ring.frequency.setValueAtTime(2100, when)
  ring.frequency.exponentialRampToValueAtTime(1700, when + 0.05)
  const ringEnv = ctx.createGain()
  ringEnv.gain.setValueAtTime(0.25, when)
  ringEnv.gain.exponentialRampToValueAtTime(0.0001, when + 0.06)
  ring.connect(ringEnv)
  ringEnv.connect(dest)
  ring.start(when)
  ring.stop(when + 0.07)

  const thud = ctx.createOscillator()
  thud.type = 'sine'
  thud.frequency.setValueAtTime(150, when)
  thud.frequency.exponentialRampToValueAtTime(70, when + 0.04)
  const thudEnv = ctx.createGain()
  thudEnv.gain.setValueAtTime(0.4, when)
  thudEnv.gain.exponentialRampToValueAtTime(0.0001, when + 0.05)
  thud.connect(thudEnv)
  thudEnv.connect(dest)
  thud.start(when)
  thud.stop(when + 0.06)
}

/** 在 when（秒）调度一声切点音效；volume 为 0–100 */
export function scheduleCutSound(
  ctx: BaseAudioContext,
  dest: AudioNode,
  when: number,
  kind: SoundKind,
  volume: number,
): void {
  const level = Math.max(0, Math.min(1, volume / 100))
  if (level <= 0) return
  const master = ctx.createGain()
  master.gain.value = level * 0.9
  master.connect(dest)
  const at = Math.max(0, when)
  if (kind === 'page') schedulePage(ctx, master, at)
  else if (kind === 'shutter') scheduleShutter(ctx, master, at)
  else scheduleTypewriter(ctx, master, at)
}

export interface SoundtrackOptions {
  kind: SoundKind
  volume: number
  /** 每个切点的起始时间（毫秒） */
  cutTimesMs: readonly number[]
  /** 音轨总时长（毫秒），与视频帧数对齐 */
  durationMs: number
  sampleRate?: number
}

type OfflineCtor = new (
  channels: number,
  length: number,
  sampleRate: number,
) => OfflineAudioContext

/** 离线渲染整条音轨（导出用） */
export async function renderSoundtrack(options: SoundtrackOptions): Promise<AudioBuffer> {
  const sampleRate = options.sampleRate ?? 48000
  const Offline = (window as unknown as { OfflineAudioContext?: OfflineCtor })
    .OfflineAudioContext
  if (!Offline) throw new Error('当前浏览器不支持 OfflineAudioContext')
  const length = Math.max(1, Math.ceil((options.durationMs / 1000) * sampleRate))
  const ctx = new Offline(2, length, sampleRate)
  const master = ctx.createGain()
  master.gain.value = 1
  master.connect(ctx.destination)
  for (const ms of options.cutTimesMs) {
    scheduleCutSound(ctx, master, ms / 1000, options.kind, options.volume)
  }
  return ctx.startRendering()
}

/** 实时预览用的 AudioContext（需在用户手势里创建） */
export function createLiveAudioContext(): AudioContext | null {
  const scope = window as unknown as {
    AudioContext?: typeof AudioContext
    webkitAudioContext?: typeof AudioContext
  }
  const Ctor = scope.AudioContext ?? scope.webkitAudioContext
  return Ctor ? new Ctor() : null
}

/** 立即播放一声（预览） */
export function playCutSound(ctx: AudioContext, kind: SoundKind, volume: number): void {
  scheduleCutSound(ctx, ctx.destination, ctx.currentTime + 0.005, kind, volume)
}
