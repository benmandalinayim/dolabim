import { db, newId } from './db'
import type { Category } from './types'

export type CategoryNode = Category & { children: Category[] }

export async function getTree(): Promise<CategoryNode[]> {
  const all = await db.categories.toArray()
  const byOrder = (a: Category, b: Category) => a.order - b.order
  return all
    .filter((c) => c.parentId === null)
    .sort(byOrder)
    .map((r) => ({ ...r, children: all.filter((c) => c.parentId === r.id).sort(byOrder) }))
}

export async function addCategory(name: string, parentId: string | null): Promise<Category> {
  const clean = cleanName(name)
  const siblings = await db.categories.filter((c) => c.parentId === parentId).toArray()
  const cat: Category = { id: newId(), name: clean, parentId, order: Math.max(-1, ...siblings.map((s) => s.order)) + 1 }
  await db.categories.add(cat)
  return cat
}

export async function renameCategory(id: string, name: string): Promise<void> {
  await db.categories.update(id, { name: cleanName(name) })
}

export async function deleteCategory(id: string): Promise<{ ok: true } | { ok: false; itemCount: number }> {
  return db.transaction('rw', db.categories, db.items, async () => {
    const cat = await db.categories.get(id)
    if (!cat) return { ok: true as const }
    const childIds = (await db.categories.where('parentId').equals(id).toArray()).map((c) => c.id)
    const ids = [id, ...childIds]
    const items = await db.items.where('categoryId').anyOf(ids).toArray()
    const active = items.filter((i) => !i.archived)
    if (active.length > 0) return { ok: false as const, itemCount: active.length }
    if (cat.parentId) {
      await Promise.all(items.map((i) => db.items.update(i.id, { categoryId: cat.parentId! })))
    }
    await db.categories.bulkDelete(ids)
    return { ok: true as const }
  })
}

export async function archiveItem(id: string): Promise<void> {
  await db.items.update(id, { archived: true })
}

export async function moveItem(id: string, categoryId: string): Promise<void> {
  await db.items.update(id, { categoryId })
}

function cleanName(name: string): string {
  const clean = name.trim()
  if (!clean) throw new Error('Başlık boş olamaz')
  return clean
}
