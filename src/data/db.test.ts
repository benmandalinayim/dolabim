import { beforeEach, expect, test } from 'vitest'
import { db, seedDefaultCategories } from './db'

beforeEach(async () => {
  await db.delete()
  await db.open()
})

test('seedDefaultCategories creates spec taxonomy once', async () => {
  await seedDefaultCategories()
  const count = await db.categories.count()
  await seedDefaultCategories()
  expect(await db.categories.count()).toBe(count)

  const roots = (await db.categories.filter((c) => c.parentId === null).sortBy('order')).map((c) => c.name)
  expect(roots).toEqual(['Üst', 'Alt', 'Elbise / Tulum', 'Dış giyim', 'Ayakkabı', 'Çanta', 'Aksesuar'])

  const ust = await db.categories.filter((c) => c.name === 'Üst' && c.parentId === null).first()
  const kids = (await db.categories.filter((c) => c.parentId === ust!.id).sortBy('order')).map((c) => c.name)
  expect(kids).toEqual(['Tişört', 'Uzun kollu tişört', 'Gömlek', 'Bluz', 'Kazak', 'Sweatshirt', 'Hırka'])
})
