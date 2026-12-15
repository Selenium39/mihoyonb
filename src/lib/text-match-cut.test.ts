import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  clampAnchorRange,
  computeAnchorBox,
  coverScale,
  detectAnchorLang,
  fitAnchorFontSize,
  inkRectOf,
  tokenizeSentence,
  type AnchorInk,
} from './text-match-cut/anchor'
import { DEFAULT_PARAMS, resolveFillerLang, resolveThemeForCut, THEME_IDS } from './text-match-cut/params'
import { createScratch, renderCut } from './text-match-cut/render'
import {
  ASPECT_RATIOS,
  cutIndexAtFrame,
  EXPORT_DIMENSIONS,
  EXPORT_FPS,
  previewDimensions,
  totalFrames,
  videoDurationMs,
} from './text-match-cut/timeline'
import type { MatchCutParams, ThemeSetting } from './text-match-cut/types'

/* ------------------------------------------------------------------ 锚点几何 */

describe('anchor lock geometry', () => {
  const inks: AnchorInk[] = [
    { inkLeft: 0, inkRight: 412.5, inkAscent: 96.2, inkDescent: 21.4, advance: 420 },
    { inkLeft: -3.25, inkRight: 380.75, inkAscent: 88, inkDescent: 24, advance: 384 },
    { inkLeft: 12.5, inkRight: 512.5, inkAscent: 101.5, inkDescent: 0.5, advance: 500 },
    { inkLeft: 0.5, inkRight: 0.5, inkAscent: 1.5, inkDescent: 0.5, advance: 1 },
  ]
  const frames = [
    { width: 1920, height: 1080 },
    { width: 1080, height: 1920 },
    { width: 1080, height: 1080 },
    { width: 1080, height: 1350 },
    { width: 960, height: 540 },
    { width: 333, height: 777 },
  ]

  it('centers the measured ink box on the frame center for every frame/ink combination', () => {
    for (const frame of frames) {
      for (const ink of inks) {
        const box = computeAnchorBox({
          frameWidth: frame.width,
          frameHeight: frame.height,
          ink,
          padX: 20,
          padY: 12,
        })
        assert.ok(Math.abs(box.centerX - frame.width / 2) <= 1e-9)
        assert.ok(Math.abs(box.centerY - frame.height / 2) <= 1e-9)

        const rect = inkRectOf(box, ink)
        const inkCenterX = rect.left + rect.width / 2
        const inkCenterY = rect.top + rect.height / 2
        assert.ok(
          Math.abs(inkCenterX - frame.width / 2) <= 1e-9,
          'ink center x must equal frame center',
        )
        assert.ok(
          Math.abs(inkCenterY - frame.height / 2) <= 1e-9,
          'ink center y must equal frame center',
        )
        // 高亮框（墨迹框 + 内边距）同样居中
        assert.ok(Math.abs(box.left + box.width / 2 - frame.width / 2) <= 1e-9)
        assert.ok(Math.abs(box.top + box.height / 2 - frame.height / 2) <= 1e-9)
      }
    }
  })

  it('keeps the anchor centered when the page is tilted (rotation/scale pivot is the center)', () => {
    for (const angleDeg of [-5.2, -2.2, 2.2, 5.2]) {
      const angle = (angleDeg * Math.PI) / 180
      const scale = coverScale(1920, 1080, angle)
      assert.ok(scale >= 1, 'cover scale must never shrink the page')
      const box = computeAnchorBox({
        frameWidth: 1920,
        frameHeight: 1080,
        ink: inks[0],
        padX: 0,
        padY: 0,
      })
      // 围绕画面中心做旋转 + 缩放：中心点是不动点
      const dx = box.centerX - 960
      const dy = box.centerY - 540
      const cos = Math.cos(angle)
      const sin = Math.sin(angle)
      const transformedX = 960 + (dx * cos - dy * sin) * scale
      const transformedY = 540 + (dx * sin + dy * cos) * scale
      assert.ok(Math.abs(transformedX - 960) <= 1e-9)
      assert.ok(Math.abs(transformedY - 540) <= 1e-9)
    }
  })

  it('shrinks the anchor font until it fits the allowed width', () => {
    const measure = (size: number) => size * 4
    assert.equal(fitAnchorFontSize(measure, 100, 1000, 20), 100)
    assert.equal(fitAnchorFontSize(measure, 100, 200, 20), 50)
    assert.equal(fitAnchorFontSize(measure, 100, 10, 20), 20)
  })
})

/* ------------------------------------------------------------------ 选区与语言 */

describe('anchor selection & language', () => {
  it('detects the anchor language from its script', () => {
    assert.equal(detectAnchorLang('anchor'), 'en')
    assert.equal(detectAnchorLang('锚点词'), 'zh')
    // 纯汉字锚点单看无法区分中日，按汉字判 zh；整句含假名时 resolveFillerLang 判 ja
    assert.equal(detectAnchorLang('時計'), 'zh')
    assert.equal(detectAnchorLang('しおり'), 'ja')
    assert.equal(detectAnchorLang('시계'), 'ko')
    assert.equal(resolveFillerLang('auto', '锚点'), 'zh')
    assert.equal(resolveFillerLang('auto', '時計', '港の時計が一度多く鳴った。'), 'ja')
    assert.equal(resolveFillerLang('ko', 'anchor'), 'ko')
  })

  it('tokenizes a sentence into contiguous ranges that cover the text', () => {
    const samples = [
      'Every page changes, but the anchor word stays in the center.',
      '每一页都在变，只有锚点词稳稳停在画面中央。',
      '港の時計が一度多く鳴った。',
      '항구의 시계가 한 번 더 울렸다',
    ]
    for (const sample of samples) {
      for (const mode of ['word', 'char'] as const) {
        const tokens = tokenizeSentence(sample, mode)
        assert.ok(tokens.length > 0)
        let cursor = 0
        for (const token of tokens) {
          assert.equal(token.start, cursor, 'tokens must be contiguous')
          assert.equal(token.text, sample.slice(token.start, token.end))
          cursor = token.end
        }
        assert.equal(cursor, sample.length, 'tokens must cover the whole sentence')
      }
    }
  })

  it('splits CJK per character in char mode', () => {
    const tokens = tokenizeSentence('锚点词不动', 'char')
    assert.equal(tokens.length, 5)
    assert.deepEqual(
      tokens.map((token) => token.text),
      ['锚', '点', '词', '不', '动'],
    )
  })

  it('clamps and trims anchor ranges', () => {
    const text = '  hello world  '
    assert.deepEqual(clampAnchorRange(text, 2, 7), { start: 2, end: 7 })
    assert.deepEqual(clampAnchorRange(text, -5, 4), { start: 2, end: 4 })
    assert.deepEqual(clampAnchorRange(text, 0, 100), { start: 2, end: 13 })
    assert.deepEqual(clampAnchorRange(text, 5, 5), { start: 5, end: 5 })
  })
})

/* ------------------------------------------------------------------ 时间线 */

describe('timeline', () => {
  it('maps frames to cuts monotonically and never leaves the cut range', () => {
    for (const cutMs of [60, 90, 140, 200, 300]) {
      for (const cutCount of [8, 14, 30]) {
        const frames = totalFrames(cutMs, cutCount)
        assert.ok(frames >= 1)
        let previous = 0
        for (let frame = 0; frame < frames; frame++) {
          const cut = cutIndexAtFrame(frame, cutMs, cutCount)
          assert.ok(cut >= previous, 'cut index must not go backwards')
          assert.ok(cut >= 0 && cut < cutCount)
          previous = cut
        }
        assert.equal(previous, cutCount - 1, 'the last frame must land in the last cut')
        assert.equal(videoDurationMs(frames), (frames * 1000) / EXPORT_FPS)
      }
    }
  })

  it('exports 1080p with even dimensions for every aspect ratio', () => {
    for (const aspect of ASPECT_RATIOS) {
      const dims = EXPORT_DIMENSIONS[aspect]
      // 1080p 口径：短边 1080（16:9/9:16 长边 1920，1:1=1080²，4:5=1080×1350）
      assert.equal(Math.min(dims.width, dims.height), 1080)
      if (aspect === '16:9' || aspect === '9:16') {
        assert.equal(Math.max(dims.width, dims.height), 1920)
      }
      assert.equal(dims.width % 2, 0)
      assert.equal(dims.height % 2, 0)
      const preview = previewDimensions(aspect, 960)
      assert.equal(preview.width % 2, 0)
      assert.equal(preview.height % 2, 0)
    }
  })

  it('cycles through every theme in mix mode', () => {
    const seen = new Set<string>()
    for (let cut = 0; cut < THEME_IDS.length; cut++) {
      seen.add(resolveThemeForCut('mix', cut, 42))
    }
    assert.equal(seen.size, THEME_IDS.length)
    assert.equal(resolveThemeForCut('book', 3, 42), 'book')
  })
})

/* ------------------------------------------------------------------ 版式冒烟（stub 画布） */

function createStubContext(): CanvasRenderingContext2D {
  let font = '16px serif'
  const sizeOf = () => {
    const match = /(\d+(?:\.\d+)?)px/.exec(font)
    return match ? Number(match[1]) : 16
  }
  const gradient = { addColorStop: () => {} }
  const ctx = {
    get font() {
      return font
    },
    set font(value: string) {
      font = value
    },
    fillStyle: '#000000',
    strokeStyle: '#000000',
    lineWidth: 1,
    lineJoin: 'round',
    globalAlpha: 1,
    globalCompositeOperation: 'source-over',
    filter: 'none',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    imageSmoothingEnabled: true,
    imageSmoothingQuality: 'high',
    lang: 'en',
    save: () => {},
    restore: () => {},
    setTransform: () => {},
    resetTransform: () => {},
    translate: () => {},
    rotate: () => {},
    scale: () => {},
    fillRect: () => {},
    strokeRect: () => {},
    clearRect: () => {},
    beginPath: () => {},
    closePath: () => {},
    moveTo: () => {},
    lineTo: () => {},
    arc: () => {},
    rect: () => {},
    clip: () => {},
    fill: () => {},
    stroke: () => {},
    fillText: () => {},
    strokeText: () => {},
    measureText: (text: string) => {
      const size = sizeOf()
      let width = 0
      for (const ch of Array.from(text)) {
        width += ch.charCodeAt(0) > 0x2e80 ? size : size * 0.5
      }
      return {
        width,
        actualBoundingBoxLeft: 0,
        actualBoundingBoxRight: width,
        actualBoundingBoxAscent: size * 0.72,
        actualBoundingBoxDescent: size * 0.22,
        fontBoundingBoxAscent: size * 0.8,
        fontBoundingBoxDescent: size * 0.2,
        emHeightAscent: size * 0.8,
        emHeightDescent: size * 0.2,
        alphabeticBaseline: 0,
        ideographicBaseline: 0,
        hangingBaseline: 0,
      }
    },
    drawImage: () => {},
    createLinearGradient: () => gradient,
    createRadialGradient: () => gradient,
    createImageData: (width: number, height: number) => ({
      width,
      height,
      data: new Uint8ClampedArray(width * height * 4),
    }),
    putImageData: () => {},
    getImageData: (x: number, y: number, width: number, height: number) => ({
      width,
      height,
      data: new Uint8ClampedArray(width * height * 4),
    }),
  }
  return ctx as unknown as CanvasRenderingContext2D
}

function stubFactory(width: number, height: number): HTMLCanvasElement {
  const ctx = createStubContext()
  return {
    width,
    height,
    getContext: () => ctx,
  } as unknown as HTMLCanvasElement
}

describe('renderCut (stub canvas smoke test)', () => {
  const date = new Date('2026-12-15T00:00:00Z')
  const sentence = 'Every page changes, but the anchor word stays in the center.'
  const anchor = 'anchor word'
  const start = sentence.indexOf(anchor)

  const baseParams: MatchCutParams = {
    ...DEFAULT_PARAMS,
    sentence,
    anchorStart: start,
    anchorEnd: start + anchor.length,
  }

  it('renders every theme at every aspect without throwing and keeps the anchor centered', () => {
    const themes: ThemeSetting[] = ['mix', ...THEME_IDS]
    for (const aspect of ASPECT_RATIOS) {
      const dims = previewDimensions(aspect, 480)
      const ctx = stubFactory(dims.width, dims.height).getContext('2d')
      if (!ctx) throw new Error('stub context missing')
      const scratch = createScratch(stubFactory)
      for (const theme of themes) {
        for (const tilt of [false, true]) {
          const params: MatchCutParams = { ...baseParams, theme, aspect, tilt, seed: 7 }
          for (let cut = 0; cut < 3; cut++) {
            const result = renderCut(
              ctx,
              { params, cutIndex: cut, width: dims.width, height: dims.height, date },
              scratch,
            )
            const box = result.box
            const ink = result.ink
            assert.ok(box && ink, 'anchor must be laid out')
            if (!box || !ink) continue
            assert.ok(Math.abs(box.centerX - result.frameCenterX) <= 1e-6)
            assert.ok(Math.abs(box.centerY - result.frameCenterY) <= 1e-6)
            const rect = inkRectOf(box, ink)
            assert.ok(Math.abs(rect.left + rect.width / 2 - result.frameCenterX) <= 1e-6)
            assert.ok(Math.abs(rect.top + rect.height / 2 - result.frameCenterY) <= 1e-6)
            assert.equal(result.frameCenterX, dims.width / 2)
            assert.equal(result.frameCenterY, dims.height / 2)
          }
        }
      }
    }
  })

  it('matches the filler language to the anchor language', () => {
    const dims = previewDimensions('16:9', 320)
    const ctx = stubFactory(dims.width, dims.height).getContext('2d')
    if (!ctx) throw new Error('stub context missing')
    const scratch = createScratch(stubFactory)

    const cases: Array<{ sentence: string; anchor: string; lang: string }> = [
      { sentence: '每一页都在变，只有锚点词稳稳停在画面中央。', anchor: '锚点词', lang: 'zh' },
      { sentence: '港の時計が一度多く鳴った。', anchor: '時計', lang: 'ja' },
      { sentence: '항구의 시계가 한 번 더 울렸다', anchor: '시계', lang: 'ko' },
      { sentence, anchor, lang: 'en' },
    ]
    for (const item of cases) {
      const index = item.sentence.indexOf(item.anchor)
      const result = renderCut(
        ctx,
        {
          params: {
            ...baseParams,
            sentence: item.sentence,
            anchorStart: index,
            anchorEnd: index + item.anchor.length,
            theme: 'newspaper-en',
          },
          cutIndex: 0,
          width: dims.width,
          height: dims.height,
          date,
        },
        scratch,
      )
      assert.equal(result.lang, item.lang)
      assert.equal(result.anchorText, item.anchor)
    }
  })

  it('renders without an anchor and reports a null box', () => {
    const dims = previewDimensions('1:1', 240)
    const ctx = stubFactory(dims.width, dims.height).getContext('2d')
    if (!ctx) throw new Error('stub context missing')
    const scratch = createScratch(stubFactory)
    const result = renderCut(
      ctx,
      {
        params: { ...baseParams, sentence: '', anchorStart: 0, anchorEnd: 0 },
        cutIndex: 0,
        width: dims.width,
        height: dims.height,
        date,
      },
      scratch,
    )
    assert.equal(result.box, null)
    assert.equal(result.anchorText, '')
  })
})
