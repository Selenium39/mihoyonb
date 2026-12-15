/**
 * 参数默认值与解析：纯函数。
 */

import { detectAnchorLang } from './anchor'
import { mulberry32, shuffled } from './rng'
import type { FillerLang, FillerLangSetting, MatchCutParams, ThemeId, ThemeSetting } from './types'

/** 7 套主题的固定顺序（mix 模式下按种子洗牌后轮换） */
export const THEME_IDS: readonly ThemeId[] = [
  'newspaper-en',
  'magazine',
  'book',
  'terminal',
  'newspaper-zh',
  'newspaper-ja',
  'newspaper-ko',
]

export const FILLER_LANGS: readonly FillerLang[] = ['en', 'zh', 'ja', 'ko']

export const DEFAULT_PARAMS: MatchCutParams = {
  sentence: '',
  anchorStart: 0,
  anchorEnd: 0,
  theme: 'mix',
  aspect: '16:9',
  cutMs: 140,
  cutCount: 14,
  highlight: true,
  tilt: true,
  grain: true,
  blur: 55,
  sound: true,
  volume: 70,
  soundKind: 'shutter',
  fillerLang: 'auto',
  seed: 20261215,
}

/** mix 模式下第 cutIndex 切用哪套主题：同一个 seed 的洗牌结果固定 */
export function resolveThemeForCut(theme: ThemeSetting, cutIndex: number, seed: number): ThemeId {
  if (theme !== 'mix') return theme
  const order = shuffled(mulberry32(seed ^ 0x5bd1e995), THEME_IDS)
  const size = order.length
  return order[((cutIndex % size) + size) % size]
}

/**
 * 假文语言：auto 时跟随文字系统。优先看整句（纯汉字锚点如「時計」单看无法
 * 区分中日，句中有假名即判日文），无整句时退回只看锚点。
 */
export function resolveFillerLang(
  setting: FillerLangSetting,
  anchor: string,
  sentence?: string,
): FillerLang {
  if (setting !== 'auto') return setting
  return detectAnchorLang(sentence && sentence.length > 0 ? sentence : anchor)
}
