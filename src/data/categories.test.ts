import { beforeEach, expect, test } from 'vitest'
import { db, seedDefaultCategories } from './db'
import { addCategory, deleteCategory, getTree, renameCategory } from './categories'
import { addTestItem, categoryId, resetDb } from '../test/fixtures'

beforeEach(async () => {
  await resetDb()
  await seedDefaultCategories()
})

test('deleteCategory refuses when items exist in it or its children', async () => {
  const ust = await categoryId('Üst')
  await addTestItem(await categoryId('Gömlek'))
  await addTestItem(ust)
  await addTestItem(ust, { archived: true })
  expect(await deleteCategory(ust)).toEqual({ ok: false, itemCount: 2 })
  expect(await db.categories.get(ust)).toBeDefined()
})

test('deleteCategory removes an empty sub-category', async () => {
  const bot = await categoryId('Bot')
  expect(await deleteCategory(bot)).toEqual({ ok: true })
  expect(await db.categories.get(bot)).toBeUndefined()
})

test('deleteCategory removes an empty root with its children', async () => {
  const alt = await categoryId('Alt')
  expect(await deleteCategory(alt)).toEqual({ ok: true })
  expect(await db.categories.where('parentId').equals(alt).count()).toBe(0)
  expect(await db.categories.get(alt)).toBeUndefined()
})

test('deleteCategory moves archived items to "Dolapta yok" bucket instead of orphaning them', async () => {
  const bot = await categoryId('Bot')
  const it = await addTestItem(bot, { archived: true })
  expect(await deleteCategory(bot)).toEqual({ ok: true })
  const after = await db.items.get(it.id)
  expect(after!.categoryId).toBe(await categoryId('Ayakkabı'))
})

test('renameCategory rejects empty names', async () => {
  const bot = await categoryId('Bot')
  await expect(renameCategory(bot, '   ')).rejects.toThrow()
  expect((await db.categories.get(bot))!.name).toBe('Bot')
  await renameCategory(bot, '  Çizme ')
  expect((await db.categories.get(bot))!.name).toBe('Çizme')
})

test('addCategory appends under a parent and getTree nests it', async () => {
  const ust = await categoryId('Üst')
  await addCategory('Crop top', ust)
  const tree = await getTree()
  const node = tree.find((t) => t.id === ust)!
  expect(node.children.map((c) => c.name).at(-1)).toBe('Crop top')
  expect(tree.map((t) => t.name)[0]).toBe('Üst')
})
