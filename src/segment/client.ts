import type { Mask } from '../lib/image'
import { toDetections } from './labels'
import type { Detection, Progress, Segmenter } from './types'

/** Ignore specks smaller than this share of the image. */
const MIN_SHARE = 0.004

class WorkerSegmenter implements Segmenter {
  private worker: Worker | null = null
  private next = 1
  private pending = new Map<number, { resolve: (v: unknown) => void; reject: (e: Error) => void }>()
  private listeners = new Set<(p: Progress) => void>()

  private get w(): Worker {
    if (!this.worker) {
      this.worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
      this.worker.onmessage = (e) => {
        const m = e.data
        if (m.type === 'progress') return this.listeners.forEach((l) => l(m))
        const p = this.pending.get(m.id)
        if (!p) return
        this.pending.delete(m.id)
        if (m.ok) p.resolve(m.result)
        else p.reject(new Error(m.error))
      }
      this.worker.onerror = (e) => {
        const err = new Error(e.message || 'Model çalıştırılamadı')
        this.pending.forEach((p) => p.reject(err))
        this.pending.clear()
        this.worker?.terminate()
        this.worker = null
      }
    }
    return this.worker
  }

  private call<T>(kind: 'clothes' | 'background', img: ImageData): Promise<T> {
    const id = this.next++
    const copy = new ImageData(new Uint8ClampedArray(img.data), img.width, img.height)
    return new Promise<T>((resolve, reject) => {
      this.pending.set(id, { resolve: resolve as (v: unknown) => void, reject })
      this.w.postMessage({ id, kind, image: copy }, [copy.data.buffer])
    })
  }

  async segmentClothes(img: ImageData): Promise<Detection[]> {
    const raw = await this.call<Array<{ label: string; mask: Mask }>>('clothes', img)
    return toDetections(raw, Math.round(img.width * img.height * MIN_SHARE))
  }

  removeBackground(img: ImageData): Promise<Mask> {
    return this.call<Mask>('background', img)
  }

  onProgress(cb: (p: Progress) => void) {
    this.listeners.add(cb)
    return () => void this.listeners.delete(cb)
  }
}

let instance: Segmenter | null = null

export function getSegmenter(): Segmenter {
  instance ??= new WorkerSegmenter()
  return instance
}

export function setSegmenterForTests(s: Segmenter | null) {
  instance = s
}
