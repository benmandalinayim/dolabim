import { expect, test } from 'vitest'
import { toDetections } from './labels'
import type { Mask } from '../lib/image'

const m = (bits: number[]): Mask => ({ width: bits.length, height: 1, data: Uint8Array.from(bits) })

test('maps clothing labels to main categories', () => {
  const out = toDetections(
    [
      { label: 'Upper-clothes', mask: m([1, 1, 0, 0]) },
      { label: 'Pants', mask: m([0, 0, 1, 1]) },
      { label: 'Skirt', mask: m([1, 1, 0, 0]) },
      { label: 'Dress', mask: m([1, 1, 0, 0]) },
      { label: 'Bag', mask: m([1, 1, 0, 0]) },
      { label: 'Hat', mask: m([1, 1, 0, 0]) },
      { label: 'Sunglasses', mask: m([1, 1, 0, 0]) },
      { label: 'Belt', mask: m([1, 1, 0, 0]) },
      { label: 'Scarf', mask: m([1, 1, 0, 0]) },
    ],
    1,
  )
  expect(out.map((d) => [d.label, d.mainCategory])).toEqual([
    ['Upper-clothes', 'Üst'],
    ['Pants', 'Alt'],
    ['Skirt', 'Alt'],
    ['Dress', 'Elbise / Tulum'],
    ['Bag', 'Çanta'],
    ['Hat', 'Aksesuar'],
    ['Sunglasses', 'Aksesuar'],
    ['Belt', 'Aksesuar'],
    ['Scarf', 'Aksesuar'],
  ])
})

test('left and right shoe merge into one Ayakkabı detection', () => {
  const out = toDetections(
    [
      { label: 'Left-shoe', mask: m([1, 0, 0, 0]) },
      { label: 'Right-shoe', mask: m([0, 0, 0, 1]) },
    ],
    1,
  )
  expect(out).toHaveLength(1)
  expect(out[0].mainCategory).toBe('Ayakkabı')
  expect(Array.from(out[0].mask.data)).toEqual([1, 0, 0, 1])
})

test('body labels and tiny detections are dropped', () => {
  const body = ['Background', 'Hair', 'Face', 'Left-arm', 'Right-arm', 'Left-leg', 'Right-leg']
  const out = toDetections(
    [...body.map((label) => ({ label, mask: m([1, 1, 1, 1]) })), { label: 'Bag', mask: m([1, 0, 0, 0]) }],
    2,
  )
  expect(out).toEqual([])
  expect(toDetections([], 1)).toEqual([])
})
