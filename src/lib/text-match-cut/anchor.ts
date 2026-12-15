/**
 * 锚点词几何：纯函数，不碰 DOM。
 *
 * 「锚点词锁死画面中心」的做法：
 * 1. 每一帧用当帧真实字体 measureText 取出锚点的墨迹范围（actualBoundingBox*）；
 * 2. computeAnchorBox 反推文字原点与基线，让墨迹框中心恒等于画面中心；
 * 3. 倾斜围绕画面中心旋转、缩放也围绕画面中心，中心点是不动点，所以倾斜不影响锁定。
 *
 * 单测见 src/lib/text-match-cut.test.ts。
 */

import type { AnchorBox, AnchorInk, FillerLang } from './types'

export interface AnchorRange {
  start: number
  end: number
}

/** word = CJK 按词组（Intl.Segmenter）、拉丁按词；char = CJK 逐字 */
export type TokenMode = 'word' | 'char'

export type TokenKind = 'word' | 'space'

export interface SentenceToken {
  text: string
  start: number
  end: number
  kind: TokenKind
}

const CJK_IDEOGRAPH = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/
const KANA = /[\u3040-\u309f\u30a0-\u30ff\u31f0-\u31ff]/
const HANGUL = /[\u1100-\u11ff\u3130-\u318f\uac00-\ud7a3]/
const WHITESPACE = /\s/

export function isCjkChar(ch: string): boolean {
  return CJK_IDEOGRAPH.test(ch) || KANA.test(ch) || HANGUL.test(ch)
}

export function containsCjk(text: string): boolean {
  for (const ch of text) {
    if (isCjkChar(ch)) return true
  }
  return false
}

/** 锚点词语言识别：假文语言跟随锚点语言（Hangul > 假名 > 汉字 > 拉丁） */
export function detectAnchorLang(anchor: string): FillerLang {
  if (HANGUL.test(anchor)) return 'ko'
  if (KANA.test(anchor)) return 'ja'
  if (CJK_IDEOGRAPH.test(anchor)) return 'zh'
  return 'en'
}

interface WordSegmentLike {
  segment: string
  index: number
}

interface SegmenterLike {
  segment(input: string): Iterable<WordSegmentLike>
}

type SegmenterCtor = new (
  locales?: string | string[],
  options?: { granularity?: 'grapheme' | 'word' | 'sentence' },
) => SegmenterLike

function getWordSegmenter(locale: FillerLang): SegmenterLike | null {
  const ctor = (Intl as unknown as { Segmenter?: SegmenterCtor }).Segmenter
  if (!ctor) return null
  try {
    return new ctor(locale, { granularity: 'word' })
  } catch {
    return null
  }
}

function tokenizeFallback(text: string): SentenceToken[] {
  const tokens: SentenceToken[] = []
  let i = 0
  while (i < text.length) {
    if (WHITESPACE.test(text[i])) {
      let j = i
      while (j < text.length && WHITESPACE.test(text[j])) j++
      tokens.push({ text: text.slice(i, j), start: i, end: j, kind: 'space' })
      i = j
      continue
    }
    if (isCjkChar(text[i])) {
      // 没有 Intl.Segmenter 时 CJK 逐字，词组交给拖选
      tokens.push({ text: text[i], start: i, end: i + 1, kind: 'word' })
      i++
      continue
    }
    let j = i
    while (j < text.length && !WHITESPACE.test(text[j]) && !isCjkChar(text[j])) j++
    tokens.push({ text: text.slice(i, j), start: i, end: j, kind: 'word' })
    i = j
  }
  return tokens
}

/**
 * 把一句话切成可选中的 token。
 * - word 模式：优先用 Intl.Segmenter（Chrome 87+ / Safari 14.1+ / Firefox 125+），
 *   CJK 得到词组、拉丁得到单词；不可用时回退到「CJK 逐字 + 拉丁按词」。
 * - char 模式：CJK 逐字，拉丁仍按词（英文单词不拆字母，任意子串靠拖选）。
 * token 的 [start, end) 区间首尾相接、完整覆盖原文。
 */
export function tokenizeSentence(text: string, mode: TokenMode): SentenceToken[] {
  if (mode === 'word') {
    const segmenter = getWordSegmenter(detectAnchorLang(text))
    if (segmenter) {
      const tokens: SentenceToken[] = []
      for (const seg of Array.from(segmenter.segment(text))) {
        const start = seg.index
        const end = start + seg.segment.length
        if (end <= start) continue
        const kind: TokenKind = WHITESPACE.test(seg.segment) ? 'space' : 'word'
        tokens.push({ text: seg.segment, start, end, kind })
      }
      return tokens
    }
  }
  return tokenizeFallback(text)
}

/** 找到包含字符下标 index 的 token（越界时返回 null） */
export function tokenAt(tokens: readonly SentenceToken[], index: number): SentenceToken | null {
  for (const token of tokens) {
    if (index >= token.start && index < token.end) return token
  }
  return null
}

/** 规整锚点区间：夹到原文范围内、去掉首尾空白、保证 start < end */
export function clampAnchorRange(text: string, start: number, end: number): AnchorRange {
  const length = text.length
  let s = Math.max(0, Math.min(length, Math.floor(Math.min(start, end))))
  let e = Math.max(0, Math.min(length, Math.ceil(Math.max(start, end))))
  while (s < e && WHITESPACE.test(text[s])) s++
  while (e > s && WHITESPACE.test(text[e - 1])) e--
  return { start: s, end: e }
}

export function anchorTextOf(text: string, range: AnchorRange): string {
  return text.slice(range.start, range.end)
}

export interface AnchorBoxInput {
  frameWidth: number
  frameHeight: number
  ink: AnchorInk
  /** 高亮框在墨迹框外扩的内边距 */
  padX: number
  padY: number
}

/**
 * 由墨迹范围反推锚点位置，使墨迹框中心恒等于画面中心。
 *
 * 水平：textX = cx - (inkRight - inkLeft) / 2
 * 垂直：baselineY = cy + (inkAscent - inkDescent) / 2
 *
 * 全程浮点、不取整，偏差只来自浮点误差（1e-12 量级），远小于 1px。
 */
export function computeAnchorBox(input: AnchorBoxInput): AnchorBox {
  const { frameWidth, frameHeight, ink, padX, padY } = input
  const centerX = frameWidth / 2
  const centerY = frameHeight / 2
  const inkWidth = ink.inkLeft + ink.inkRight
  const inkHeight = ink.inkAscent + ink.inkDescent
  const textX = centerX - (ink.inkRight - ink.inkLeft) / 2
  const baselineY = centerY + (ink.inkAscent - ink.inkDescent) / 2
  const width = inkWidth + padX * 2
  const height = inkHeight + padY * 2
  return {
    left: centerX - width / 2,
    top: centerY - height / 2,
    width,
    height,
    centerX,
    centerY,
    textX,
    baselineY,
  }
}

/** 墨迹框（不含高亮内边距）在画面坐标中的矩形 */
export function inkRectOf(box: AnchorBox, ink: AnchorInk) {
  return {
    left: box.textX - ink.inkLeft,
    top: box.baselineY - ink.inkAscent,
    width: ink.inkLeft + ink.inkRight,
    height: ink.inkAscent + ink.inkDescent,
  }
}

/**
 * 锚点字号自适应：按当帧字体量宽，超出最大宽度就等比缩小。
 * measure 传入「给定字号 → 量得宽度」，渲染层用 ctx.measureText 实现。
 */
export function fitAnchorFontSize(
  measure: (size: number) => number,
  baseSize: number,
  maxWidth: number,
  minSize: number,
): number {
  const width = measure(baseSize)
  if (!(width > 0) || width <= maxWidth) return baseSize
  const scaled = Math.floor((baseSize * maxWidth) / width)
  return Math.max(Math.min(minSize, baseSize), Math.min(baseSize, scaled))
}

/**
 * 倾斜时把版面放大到刚好盖满画面所需的最小倍率（围绕画面中心缩放）。
 * 放大围绕中心进行，锚点中心是不动点。
 */
export function coverScale(width: number, height: number, angleRad: number): number {
  const c = Math.abs(Math.cos(angleRad))
  const s = Math.abs(Math.sin(angleRad))
  return Math.max((width * c + height * s) / width, (width * s + height * c) / height)
}
