import { expect, test } from 'vitest'
import { colorDistance, cutout, dominantColor, fitSize, maskBounds, mergeMasks, subtractMask, type Mask } from './image'

function mask(w: number, h: number, on: (x: number, y: number) => boolean): Mask {
  const data = new Uint8Array(w * h)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) data[y * w + x] = on(x, y) ? 1 : 0
  return { width: w, height: h, data }
}

function image(w: number, h: number, px: (x: number, y: number) => [number, number, number, number]): ImageData {
  const data = new Uint8ClampedArray(w * h * 4)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) data.set(px(x, y), (y * w + x) * 4)
  return new ImageData(data, w, h)
}

test('fitSize downsizes the long side and never upsizes', () => {
  expect(fitSize(8064, 6048, 1024)).toEqual({ width: 1024, height: 768 })
  expect(fitSize(6048, 8064, 1024)).toEqual({ width: 768, height: 1024 })
  expect(fitSize(500, 300, 1024)).toEqual({ width: 500, height: 300 })
})

test('maskBounds pads and clamps; empty mask gives null', () => {
  const m = mask(10, 10, (x, y) => y >= 2 && y <= 4 && x >= 3 && x <= 6)
  expect(maskBounds(m, 1)).toEqual({ x: 2, y: 1, width: 6, height: 5 })
  expect(maskBounds(mask(10, 10, (x, y) => x === 0 && y === 9), 3)).toEqual({ x: 0, y: 6, width: 4, height: 4 })
  expect(maskBounds(mask(4, 4, () => false), 1)).toBeNull()
})

test('cutout crops to padded bounds and clears alpha outside the mask', () => {
  const img = image(20, 20, () => [10, 20, 30, 255])
  const m = mask(20, 20, (x, y) => x >= 8 && x <= 11 && y >= 8 && y <= 11)
  const out = cutout(img, m)
  expect(out.width).toBe(4 + 16)
  expect(out.height).toBe(4 + 16)
  const at = (x: number, y: number) => Array.from(out.data.slice((y * out.width + x) * 4, (y * out.width + x) * 4 + 4))
  expect(at(0, 0)[3]).toBe(0)
  expect(at(8, 8)).toEqual([10, 20, 30, 255])
})

test('mergeMasks is OR and subtractMask is AND-NOT', () => {
  const a = mask(3, 1, (x) => x <= 1)
  const b = mask(3, 1, (x) => x >= 1)
  expect(Array.from(mergeMasks(a, b).data)).toEqual([1, 1, 1])
  expect(Array.from(subtractMask(a, b).data)).toEqual([1, 0, 0])
})

test('dominantColor finds the main color and ignores transparent pixels', () => {
  const img = image(10, 10, (x, y) => {
    if (y === 0) return [255, 0, 0, 0] // transparent red: ignored
    return x < 7 ? [0x1a, 0x2b, 0x8c, 255] : [255, 255, 255, 255]
  })
  expect(colorDistance(dominantColor(img), '#1a2b8c')).toBeLessThan(20)
})

test('dominantColor of a fully transparent image is neutral grey', () => {
  expect(dominantColor(image(2, 2, () => [0, 0, 0, 0]))).toBe('#808080')
})
