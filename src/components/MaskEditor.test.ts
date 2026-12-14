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
