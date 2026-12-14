function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace('#', ''), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

export function colorDistance(a: string, b: string): number {
  const [r1, g1, b1] = rgb(a)
  const [r2, g2, b2] = rgb(b)
  return Math.hypot(r1 - r2, g1 - g2, b1 - b2)
}

/** Binary mask, 1 = keep. Same pixel grid as the image it belongs to. */
export type Mask = { width: number; height: number; data: Uint8Array }
export type Rect = { x: number; y: number; width: number; height: number }

export const MODEL_MAX_SIDE = 1024
export const STORE_MAX_SIDE = 800

export function fitSize(w: number, h: number, maxSide: number): { width: number; height: number } {
  const k = Math.min(1, maxSide / Math.max(w, h))
  return { width: Math.round(w * k), height: Math.round(h * k) }
}

export function emptyMask(width: number, height: number): Mask {
  return { width, height, data: new Uint8Array(width * height) }
}

export function maskArea(m: Mask): number {
  let n = 0
  for (let i = 0; i < m.data.length; i++) n += m.data[i]
  return n
}

export function maskBounds(mask: Mask, pad: number): Rect | null {
  const { width: w, height: h, data } = mask
  let x0 = w, y0 = h, x1 = -1, y1 = -1
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (data[y * w + x]) {
        if (x < x0) x0 = x
        if (x > x1) x1 = x
        if (y < y0) y0 = y
        if (y > y1) y1 = y
      }
  if (x1 < 0) return null
  x0 = Math.max(0, x0 - pad)
  y0 = Math.max(0, y0 - pad)
  x1 = Math.min(w - 1, x1 + pad)
  y1 = Math.min(h - 1, y1 + pad)
  return { x: x0, y: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 }
}

export function crop(image: ImageData, r: Rect): ImageData {
  const out = new ImageData(r.width, r.height)
  for (let y = 0; y < r.height; y++) {
    const from = ((r.y + y) * image.width + r.x) * 4
    out.data.set(image.data.subarray(from, from + r.width * 4), y * r.width * 4)
  }
  return out
}

export function cutout(image: ImageData, mask: Mask): ImageData {
  const r = maskBounds(mask, 8) ?? { x: 0, y: 0, width: image.width, height: image.height }
  const out = crop(image, r)
  for (let y = 0; y < r.height; y++)
    for (let x = 0; x < r.width; x++)
      if (!mask.data[(r.y + y) * mask.width + r.x + x]) out.data[(y * r.width + x) * 4 + 3] = 0
  return out
}

export function mergeMasks(a: Mask, b: Mask): Mask {
  const data = new Uint8Array(a.data.length)
  for (let i = 0; i < data.length; i++) data[i] = a.data[i] | b.data[i]
  return { width: a.width, height: a.height, data }
}

export function subtractMask(a: Mask, b: Mask): Mask {
  const data = new Uint8Array(a.data.length)
  for (let i = 0; i < data.length; i++) data[i] = a.data[i] & (b.data[i] ^ 1)
  return { width: a.width, height: a.height, data }
}

const hex2 = (n: number) => Math.round(n).toString(16).padStart(2, '0')

export function dominantColor(image: ImageData): string {
  const d = image.data
  const count = new Uint32Array(4096)
  const sums = new Float64Array(4096 * 3)
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 128) continue
    const bin = ((d[i] >> 4) << 8) | ((d[i + 1] >> 4) << 4) | (d[i + 2] >> 4)
    count[bin]++
    sums[bin * 3] += d[i]
    sums[bin * 3 + 1] += d[i + 1]
    sums[bin * 3 + 2] += d[i + 2]
  }
  let best = -1
  for (let b = 0; b < 4096; b++) if (count[b] > 0 && (best < 0 || count[b] > count[best])) best = b
  if (best < 0) return '#808080'
  const n = count[best]
  return `#${hex2(sums[best * 3] / n)}${hex2(sums[best * 3 + 1] / n)}${hex2(sums[best * 3 + 2] / n)}`
}

/* ---- Browser-only helpers (checked manually; jsdom has no canvas) ---- */

function canvas(w: number, h: number): HTMLCanvasElement | OffscreenCanvas {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h)
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c
}

function ctx2d(c: HTMLCanvasElement | OffscreenCanvas) {
  return c.getContext('2d') as CanvasRenderingContext2D
}

export async function loadImage(file: Blob, maxSide: number): Promise<ImageData> {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const { width, height } = fitSize(bmp.width, bmp.height, maxSide)
  const c = canvas(width, height)
  const g = ctx2d(c)
  g.drawImage(bmp, 0, 0, width, height)
  bmp.close()
  return g.getImageData(0, 0, width, height)
}

export function resizeImage(image: ImageData, maxSide: number): ImageData {
  const { width, height } = fitSize(image.width, image.height, maxSide)
  if (width === image.width && height === image.height) return image
  const src = canvas(image.width, image.height)
  ctx2d(src).putImageData(image, 0, 0)
  const dst = canvas(width, height)
  const g = ctx2d(dst)
  g.imageSmoothingQuality = 'high'
  g.drawImage(src as CanvasImageSource, 0, 0, width, height)
  return g.getImageData(0, 0, width, height)
}

export async function toPngBlob(image: ImageData): Promise<Blob> {
  const c = canvas(image.width, image.height)
  ctx2d(c).putImageData(image, 0, 0)
  if ('convertToBlob' in c) return c.convertToBlob({ type: 'image/png' })
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('PNG oluşturulamadı'))), 'image/png'))
}
