import { expect, test } from 'vitest'
import { colorDistance } from './image'

test('colorDistance is Euclidean RGB distance', () => {
  expect(colorDistance('#000000', '#000000')).toBe(0)
  expect(colorDistance('#000000', '#030400')).toBe(5)
  expect(Math.round(colorDistance('#ffffff', '#000000'))).toBe(442)
})
