import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  clampTransform,
  computeFrameDimensions,
  computeImageDrawRect,
  computeTripleSlices,
  DEFAULT_TRANSFORM,
  detectExportFormat,
  zoomAroundPoint,
} from './triple-cover'

describe('triple-cover geometry & slicing', () => {
  it('splits 1920x1080 with 16:9 preset into three exact 640x1080 panels', () => {
    const frame = computeFrameDimensions(1920, 1080, '16:9')
    assert.deepEqual(frame, { width: 1920, height: 1080 })

    const slices = computeTripleSlices(frame.width, frame.height)
    assert.equal(slices.length, 3)
    assert.deepEqual(
      slices.map((s) => ({ index: s.index, sx: s.sx, sy: s.sy, sw: s.sw, sh: s.sh })),
      [
        { index: 1, sx: 0, sy: 0, sw: 640, sh: 1080 },
        { index: 2, sx: 640, sy: 0, sw: 640, sh: 1080 },
        { index: 3, sx: 1280, sy: 0, sw: 640, sh: 1080 },
      ]
    )

    const drawRect = computeImageDrawRect(1920, 1080, frame.width, frame.height, DEFAULT_TRANSFORM)
    assert.deepEqual(drawRect, { dx: 0, dy: 0, dw: 1920, dh: 1080 })
  })

  it('keeps total width exact with zero overlap/gaps for widths not divisible by 3', () => {
    for (const width of [999, 1000, 1001, 1002, 1366, 750, 3, 4, 5]) {
      const slices = computeTripleSlices(width, 600)
      assert.equal(slices.length, 3)
      assert.equal(slices[0].sx, 0)
      assert.equal(slices[1].sx, slices[0].sx + slices[0].sw)
      assert.equal(slices[2].sx, slices[1].sx + slices[1].sw)
      assert.equal(slices[2].sx + slices[2].sw, width)
      const totalWidth = slices.reduce((sum, s) => sum + s.sw, 0)
      assert.equal(totalWidth, width)
    }

    // Specific check for 1000px: 333 + 334 + 333 = 1000 (remainder +1 in middle panel)
    const s1000 = computeTripleSlices(1000, 563)
    assert.deepEqual(
      s1000.map((s) => s.sw),
      [333, 334, 333]
    )

    // Specific check for 1001px: 334 + 333 + 334 = 1001 (remainders +1 in left & right panels)
    const s1001 = computeTripleSlices(1001, 563)
    assert.deepEqual(
      s1001.map((s) => s.sw),
      [334, 333, 334]
    )
  })

  it('adjusts crop frame cleanly across 16:9, 4:3, and 3:4 presets', () => {
    assert.deepEqual(computeFrameDimensions(1920, 1080, '16:9'), { width: 1920, height: 1080 })
    assert.deepEqual(computeFrameDimensions(1920, 1080, '4:3'), { width: 1440, height: 1080 })
    assert.deepEqual(computeFrameDimensions(1920, 1080, '3:4'), { width: 810, height: 1080 })

    // 1000x1000 square image on 16:9 -> full 1000px width, 563px height
    assert.deepEqual(computeFrameDimensions(1000, 1000, '16:9'), { width: 1000, height: 563 })
  })

  it('clamps pan offsets and zooms around a focal point without exposing empty borders', () => {
    const clamped = clampTransform(1920, 1080, 1440, 1080, {
      zoom: 1,
      offsetX: 9999,
      offsetY: -500,
    })
    assert.deepEqual(clamped, { zoom: 1, offsetX: 240, offsetY: 0 })

    const zoomed = zoomAroundPoint(1920, 1080, 1920, 1080, DEFAULT_TRANSFORM, 2, 100, -50)
    assert.equal(zoomed.zoom, 2)
    assert.equal(zoomed.offsetX, -100)
    assert.equal(zoomed.offsetY, 50)

    const rect = computeImageDrawRect(1920, 1080, 1920, 1080, zoomed)
    assert.ok(rect.dx <= 0 && rect.dx + rect.dw >= 1920)
    assert.ok(rect.dy <= 0 && rect.dy + rect.dh >= 1080)
  })

  it('detects export format from input file type or extension', () => {
    assert.equal(detectExportFormat({ type: 'image/jpeg', name: 'cover.jpg' }), 'jpeg')
    assert.equal(detectExportFormat({ type: '', name: 'cover.JPEG' }), 'jpeg')
    assert.equal(detectExportFormat({ type: 'image/png', name: 'cover.png' }), 'png')
    assert.equal(detectExportFormat({ type: 'image/webp', name: 'cover.webp' }), 'png')
  })
})
