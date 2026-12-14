import Dexie, { type EntityTable } from 'dexie'
import type { Category, Item, Outfit, WearEntry } from './types'
import { DEFAULT_CATEGORIES } from './defaultCategories'

export const db = new Dexie('dolabim') as Dexie & {
  categories: EntityTable<Category, 'id'>
  items: EntityTable<Item, 'id'>
  outfits: EntityTable<Outfit, 'id'>
  wearEntries: EntityTable<WearEntry, 'id'>
}

db.version(1).stores({
  categories: 'id, parentId',
  items: 'id, categoryId, archived',
  outfits: 'id, createdAt',
  wearEntries: 'id, date',
})

export const newId = () => crypto.randomUUID()

export async function seedDefaultCategories(): Promise<void> {
  await db.transaction('rw', db.categories, async () => {
    if ((await db.categories.count()) > 0) return
    const rows: Category[] = []
    DEFAULT_CATEGORIES.forEach((root, i) => {
      const id = newId()
      rows.push({ id, name: root.name, parentId: null, order: i })
      root.children.forEach((name, j) => rows.push({ id: newId(), name, parentId: id, order: j }))
    })
    await db.categories.bulkAdd(rows)
  })
}
