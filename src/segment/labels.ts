import { maskArea, mergeMasks, type Mask } from '../lib/image'
import type { Detection } from './types'

const MAIN: Record<string, string> = {
  'Upper-clothes': 'Üst',
  Pants: 'Alt',
  Skirt: 'Alt',
  Dress: 'Elbise / Tulum',
  'Left-shoe': 'Ayakkabı',
  'Right-shoe': 'Ayakkabı',
  Bag: 'Çanta',
  Hat: 'Aksesuar',
  Sunglasses: 'Aksesuar',
  Belt: 'Aksesuar',
  Scarf: 'Aksesuar',
}

/** Turn raw per-label masks from the clothes model into wardrobe detections. */
export function toDetections(raw: Array<{ label: string; mask: Mask }>, minPixels: number): Detection[] {
  const out: Detection[] = []
  let shoes: Detection | null = null
  for (const r of raw) {
    const mainCategory = MAIN[r.label]
    if (!mainCategory) continue
    if (mainCategory === 'Ayakkabı') {
      if (shoes) shoes.mask = mergeMasks(shoes.mask, r.mask)
      else out.push((shoes = { label: 'Shoes', mainCategory, mask: r.mask }))
      continue
    }
    out.push({ label: r.label, mainCategory, mask: r.mask })
  }
  return out.filter((d) => maskArea(d.mask) >= minPixels)
}
