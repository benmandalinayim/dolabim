import { expect, test } from 'vitest'
import { emptyMask, maskArea, maskBounds } from '../lib/image'
import { fillPolygon } from './MaskEditor'

test('fillPolygon fills the inside of a lasso', () => {
  const m = emptyMask(10, 10)
  fillPolygon(m, [[2, 2], [8, 2], [8, 8], [2, 8]], 1)
  expect(maskBounds(m, 0)).toEqual({ x: 2, y: 2, width: 6, height: 6 })
  expect(maskArea(m)).toBe(36)
  fillPolygon(m, [[0, 0], [1, 0]], 1) // fewer than 3 points: no-op
  expect(maskArea(m)).toBe(36)
})

test('overlayPixels writes the tint where the mask is set and clears elsewhere, in place', async () => {
  const { overlayPixels } = await import('./MaskEditor')
  const m = emptyMask(3, 1)
  m.data[1] = 1
  const out = new Uint8ClampedArray(12).fill(7)
  overlayPixels(m, out, [181, 101, 74, 140])
  expect(Array.from(out)).toEqual([0, 0, 0, 0, 181, 101, 74, 140, 0, 0, 0, 0])
})
