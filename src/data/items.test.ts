import { beforeEach, expect, test, vi } from 'vitest'
import { db, seedDefaultCategories } from './db'
import { saveItem } from './items'
import { categoryId, resetDb } from '../test/fixtures'

vi.mock('../lib/image', async (orig) => ({
  ...(await orig<typeof import('../lib/image')>()),
  resizeImage: (img: ImageData) => img,
  toPngBlob: async () => new Blob(['png'], { type: 'image/png' }),
}))

beforeEach(async () => {
  await resetDb()
  await seedDefaultCategories()
})

test('saveItem stores an active item with its dominant color', async () => {
  const cat = await categoryId('Gömlek')
  const img = new ImageData(new Uint8ClampedArray(4 * 4 * 4).fill(255), 4, 4)
  const item = await saveItem({ image: img, original: null, categoryId: cat })
  const stored = await db.items.get(item.id)
  expect(stored).toMatchObject({ categoryId: cat, archived: false, color: '#ffffff', original: null })
})
