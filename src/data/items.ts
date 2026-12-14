import { dominantColor, resizeImage, STORE_MAX_SIDE, toPngBlob } from '../lib/image'
import { db, newId } from './db'
import type { Item } from './types'

export async function saveItem(input: { image: ImageData; original: Blob | null; categoryId: string }): Promise<Item> {
  const small = resizeImage(input.image, STORE_MAX_SIDE)
  const item: Item = {
    id: newId(),
    categoryId: input.categoryId,
    image: await toPngBlob(small),
    original: input.original,
    color: dominantColor(small),
    createdAt: Date.now(),
    archived: false,
  }
  await db.items.add(item)
  return item
}
