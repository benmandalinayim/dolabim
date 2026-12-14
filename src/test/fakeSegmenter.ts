import { vi } from 'vitest'
import type { Mask } from '../lib/image'
import type { Detection, Segmenter } from '../segment/types'

export const W = 20
export const H = 20

export function band(y0: number, y1: number): Mask {
  const data = new Uint8Array(W * H)
  for (let y = y0; y <= y1; y++) for (let x = 0; x < W; x++) data[y * W + x] = 1
  return { width: W, height: H, data }
}

export function fakeSegmenter(detections: Detection[]): Segmenter & {
  segmentClothes: ReturnType<typeof vi.fn>
  removeBackground: ReturnType<typeof vi.fn>
} {
  return {
    segmentClothes: vi.fn(async () => detections),
    removeBackground: vi.fn(async () => band(5, 15)),
    onProgress: () => () => {},
  }
}

export function testPhoto(): ImageData {
  const d = new Uint8ClampedArray(W * H * 4).fill(200)
  return new ImageData(d, W, H)
}
