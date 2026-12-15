/**
 * 时间线与画幅：纯函数。
 *
 * 导出恒定 30fps，每一帧按时间戳反查它属于哪一切，
 * 所以切点落在时间上（不是帧上），音效用同一组切点时间调度，音画同步。
 */

import type { AspectRatioId } from './types'

export const EXPORT_FPS = 30

export const ASPECT_RATIOS: readonly AspectRatioId[] = ['16:9', '9:16', '1:1', '4:5']

/** 导出分辨率：长边 1920 的 1080p 档，四个比例宽高都是偶数（H.264 要求） */
export const EXPORT_DIMENSIONS: Readonly<Record<AspectRatioId, { width: number; height: number }>> = {
  '16:9': { width: 1920, height: 1080 },
  '9:16': { width: 1080, height: 1920 },
  '1:1': { width: 1080, height: 1080 },
  '4:5': { width: 1080, height: 1350 },
}

export const CUT_MS_MIN = 60
export const CUT_MS_MAX = 300
export const CUT_MS_STEP = 10
export const CUT_COUNT_MIN = 8
export const CUT_COUNT_MAX = 30

export function clampCutMs(value: number): number {
  if (!Number.isFinite(value)) return CUT_MS_MIN
  return Math.min(CUT_MS_MAX, Math.max(CUT_MS_MIN, Math.round(value)))
}

export function clampCutCount(value: number): number {
  if (!Number.isFinite(value)) return CUT_COUNT_MIN
  return Math.min(CUT_COUNT_MAX, Math.max(CUT_COUNT_MIN, Math.round(value)))
}

export function clampPercent(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.min(100, Math.max(0, Math.round(value)))
}

/** 全部切完的总时长（毫秒） */
export function totalDurationMs(cutMs: number, cutCount: number): number {
  return cutMs * cutCount
}

/** 30fps 下的总帧数（至少 1 帧） */
export function totalFrames(cutMs: number, cutCount: number): number {
  return Math.max(1, Math.round((cutMs * cutCount * EXPORT_FPS) / 1000))
}

/** 视频实际时长（毫秒）：以帧数为准，音轨长度与它对齐 */
export function videoDurationMs(frames: number): number {
  return (frames * 1000) / EXPORT_FPS
}

/** 第 frame 帧属于第几切（整数运算，避免浮点边界抖动） */
export function cutIndexAtFrame(frame: number, cutMs: number, cutCount: number): number {
  if (cutMs <= 0 || cutCount <= 0) return 0
  const index = Math.floor((frame * 1000) / (cutMs * EXPORT_FPS))
  return Math.max(0, Math.min(cutCount - 1, index))
}

/** 时间 timeMs 属于第几切（预览 rAF 用） */
export function cutIndexAtTime(timeMs: number, cutMs: number, cutCount: number): number {
  if (cutMs <= 0 || cutCount <= 0) return 0
  const index = Math.floor(timeMs / cutMs)
  return Math.max(0, Math.min(cutCount - 1, index))
}

/** 第 index 切的起始时间（毫秒） */
export function cutStartMs(index: number, cutMs: number): number {
  return Math.max(0, index) * cutMs
}

/** 预览画布尺寸：按比例缩到长边 maxLongSide，宽高取偶数 */
export function previewDimensions(
  aspect: AspectRatioId,
  maxLongSide = 960,
): { width: number; height: number } {
  const base = EXPORT_DIMENSIONS[aspect]
  const scale = maxLongSide / Math.max(base.width, base.height)
  const even = (n: number) => Math.max(2, Math.round(n / 2) * 2)
  return { width: even(base.width * scale), height: even(base.height * scale) }
}
