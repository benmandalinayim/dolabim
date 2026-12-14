import { db, newId } from '../data/db'
import type { Item } from '../data/types'

export async function resetDb() {
  await db.delete()
  await db.open()
}

export async function categoryId(name: string): Promise<string> {
  const c = await db.categories.filter((x) => x.name === name).first()
  if (!c) throw new Error(`no category ${name}`)
  return c.id
}

export async function addTestItem(categoryId: string, extra: Partial<Item> = {}): Promise<Item> {
  const item: Item = {
    id: newId(),
    categoryId,
    image: new Blob(['x'], { type: 'image/png' }),
    original: null,
    color: '#1a2b8c',
    createdAt: Date.now(),
    archived: false,
    ...extra,
  }
  await db.items.add(item)
  return item
}
