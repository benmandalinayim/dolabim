import { db, newId } from './db'
import type { WearEntry } from './types'

export async function addWearFromOutfit(date: string, outfitId: string): Promise<WearEntry> {
  const o = await db.outfits.get(outfitId)
  if (!o) throw new Error('Kombin bulunamadı')
  const pieces = [...o.pieces].sort((a, b) => a.z - b.z)
  return add({ date, outfitId, itemIds: pieces.map((p) => p.itemId), thumbnail: o.thumbnail })
}

export async function addWearFromItems(date: string, itemIds: string[], thumbnail: Blob | null = null): Promise<WearEntry> {
  return add({ date, outfitId: null, itemIds: [...itemIds], thumbnail })
}

async function add(e: Omit<WearEntry, 'id' | 'createdAt'>): Promise<WearEntry> {
  const entry: WearEntry = { ...e, id: newId(), createdAt: Date.now() }
  await db.wearEntries.add(entry)
  return entry
}

export async function removeWear(id: string): Promise<void> {
  await db.wearEntries.delete(id)
}

export async function entriesForMonth(year: number, month: number): Promise<WearEntry[]> {
  const prefix = `${year}-${String(month).padStart(2, '0')}-`
  return db.wearEntries.where('date').startsWith(prefix).sortBy('createdAt')
}

export function wearStats(entries: WearEntry[], itemId: string, today: string): { count: number; lastWorn: string | null } {
  let count = 0
  let lastWorn: string | null = null
  for (const e of entries) {
    if (e.date > today || !e.itemIds.includes(itemId)) continue
    count++
    if (!lastWorn || e.date > lastWorn) lastWorn = e.date
  }
  return { count, lastWorn }
}
