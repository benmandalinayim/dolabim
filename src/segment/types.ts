import type { Mask } from '../lib/image'

export type Detection = { label: string; mainCategory: string; mask: Mask }
export type Progress = { status: string; progress: number }

export interface Segmenter {
  segmentClothes(img: ImageData): Promise<Detection[]>
  removeBackground(img: ImageData): Promise<Mask>
  onProgress(cb: (p: Progress) => void): () => void
}
