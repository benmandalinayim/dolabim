/// <reference lib="webworker" />
import { pipeline, RawImage } from '@huggingface/transformers'
import type { Mask } from '../lib/image'

const CLOTHES_MODEL = 'Xenova/segformer_b2_clothes'
const BACKGROUND_MODEL = 'briaai/RMBG-1.4'

type Req = { id: number; kind: 'clothes' | 'background'; image: ImageData }

const post = (msg: unknown, transfer: Transferable[] = []) => (self as DedicatedWorkerGlobalScope).postMessage(msg, transfer)

function onProgress(p: { status: string; progress?: number }) {
  if (p.status === 'progress_total' || p.status === 'progress') post({ type: 'progress', status: 'download', progress: p.progress ?? 0 })
  if (p.status === 'ready') post({ type: 'progress', status: 'ready', progress: 100 })
}

// Each pipeline is created once; WebGPU first when available, WASM otherwise.
async function load<T>(task: 'image-segmentation' | 'background-removal', model: string): Promise<T> {
  const opts = { dtype: 'q8' as const, progress_callback: onProgress }
  if ('gpu' in navigator) {
    try {
      return (await pipeline(task, model, { ...opts, device: 'webgpu' })) as T
    } catch {
      /* fall back to wasm */
    }
  }
  return (await pipeline(task, model, { ...opts, device: 'wasm' })) as T
}

type SegPipe = (img: RawImage) => Promise<Array<{ label: string | null; mask: RawImage }>>
type BgPipe = (img: RawImage) => Promise<RawImage | RawImage[]>
let clothes: Promise<SegPipe> | null = null
let background: Promise<BgPipe> | null = null

/** Read one channel of a RawImage into a binary mask at the given size (nearest neighbour). */
function toMask(img: RawImage, channel: number, width: number, height: number): Mask {
  const data = new Uint8Array(width * height)
  const sx = img.width / width
  const sy = img.height / height
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const i = (Math.floor(y * sy) * img.width + Math.floor(x * sx)) * img.channels + channel
      data[y * width + x] = img.data[i] >= 128 ? 1 : 0
    }
  return { width, height, data }
}

self.onmessage = async (e: MessageEvent<Req>) => {
  const { id, kind, image } = e.data
  try {
    const raw = new RawImage(image.data, image.width, image.height, 4)
    if (kind === 'clothes') {
      clothes ??= load<SegPipe>('image-segmentation', CLOTHES_MODEL)
      const segs = await (await clothes)(raw)
      const out = segs.map((s) => ({ label: s.label ?? '', mask: toMask(s.mask, 0, image.width, image.height) }))
      post({ id, ok: true, result: out }, out.map((o) => o.mask.data.buffer))
    } else {
      background ??= load<BgPipe>('background-removal', BACKGROUND_MODEL)
      const res = await (await background)(raw)
      const img = Array.isArray(res) ? res[0] : res
      const mask = toMask(img, img.channels - 1, image.width, image.height)
      post({ id, ok: true, result: mask }, [mask.data.buffer])
    }
  } catch (err) {
    if (kind === 'clothes') clothes = null
    else background = null
    post({ id, ok: false, error: err instanceof Error ? err.message : String(err) })
  }
}
