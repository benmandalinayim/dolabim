import JSZip from 'jszip'
import { db } from './db'
import type { Category, Item, Outfit, WearEntry } from './types'

const VERSION = 1
const DAY = 864e5

type Stored<T, K extends keyof T> = Omit<T, K> & { [P in K]: T[P] extends Blob ? string : string | null }
type Backup = {
  version: number
  categories: Category[]
  items: Stored<Item, 'image' | 'original'>[]
  outfits: Stored<Outfit, 'thumbnail'>[]
  wearEntries: Stored<WearEntry, 'thumbnail'>[]
}

export async function exportAll(): Promise<Blob> {
  const zip = new JSZip()
  const put = async (path: string, blob: Blob) => {
    zip.file(path, new Uint8Array(await blob.arrayBuffer()))
    return path
  }
  const [categories, items, outfits, wearEntries] = await Promise.all([
    db.categories.toArray(),
    db.items.toArray(),
    db.outfits.toArray(),
    db.wearEntries.toArray(),
  ])
  const data: Backup = {
    version: VERSION,
    categories,
    items: await Promise.all(
      items.map(async (i) => ({
        ...i,
        image: await put(`images/item-${i.id}.png`, i.image),
        original: i.original ? await put(`images/original-${i.id}`, i.original) : null,
      })),
    ),
    outfits: await Promise.all(outfits.map(async (o) => ({ ...o, thumbnail: await put(`images/outfit-${o.id}.png`, o.thumbnail) }))),
    wearEntries: await Promise.all(
      wearEntries.map(async (e) => ({ ...e, thumbnail: e.thumbnail ? await put(`images/wear-${e.id}.png`, e.thumbnail) : null })),
    ),
  }
  zip.file('data.json', JSON.stringify(data))
  return new Blob([await zip.generateAsync({ type: 'arraybuffer' })], { type: 'application/zip' })
}

const NOT_BACKUP = 'Bu dosya bir Dolabım yedeği değil.'

export async function importAll(file: Blob): Promise<{ ok: true } | { ok: false; error: string }> {
  let zip: JSZip
  try {
    zip = await JSZip.loadAsync(new Uint8Array(await file.arrayBuffer()))
  } catch {
    return { ok: false, error: NOT_BACKUP }
  }
  const json = zip.file('data.json')
  if (!json) return { ok: false, error: NOT_BACKUP }
  let data: Backup
  try {
    data = JSON.parse(await json.async('string'))
  } catch {
    return { ok: false, error: NOT_BACKUP }
  }
  if (data.version !== VERSION) return { ok: false, error: 'Bu yedek uygulamanın başka bir sürümüne ait.' }
  const tables = [data.categories, data.items, data.outfits, data.wearEntries]
  if (!tables.every(Array.isArray)) return { ok: false, error: NOT_BACKUP }
  const BROKEN = 'Yedek dosyası eksik ya da bozuk.'
  for (const rows of tables) {
    const ids = rows.map((r) => (r as { id?: unknown })?.id)
    if (!ids.every((id) => typeof id === 'string') || new Set(ids).size !== ids.length) return { ok: false, error: BROKEN }
  }

  // Read every image before touching the database.
  const read = async (path: string, type = 'image/png'): Promise<Blob> => {
    const f = zip.file(path)
    if (!f) throw new Error(path)
    return new Blob([await f.async('arraybuffer')], { type })
  }
  let items: Item[], outfits: Outfit[], wearEntries: WearEntry[]
  try {
    items = await Promise.all(
      data.items.map(async (i) => ({ ...i, image: await read(i.image), original: i.original ? await read(i.original, 'image/jpeg') : null })),
    )
    outfits = await Promise.all(data.outfits.map(async (o) => ({ ...o, thumbnail: await read(o.thumbnail) })))
    wearEntries = await Promise.all(data.wearEntries.map(async (e) => ({ ...e, thumbnail: e.thumbnail ? await read(e.thumbnail) : null })))
  } catch {
    return { ok: false, error: BROKEN }
  }

  try {
    await db.transaction('rw', [db.categories, db.items, db.outfits, db.wearEntries], async () => {
    await Promise.all([db.categories.clear(), db.items.clear(), db.outfits.clear(), db.wearEntries.clear()])
    await db.categories.bulkAdd(data.categories)
    await db.items.bulkAdd(items)
    await db.outfits.bulkAdd(outfits)
    await db.wearEntries.bulkAdd(wearEntries)
    })
  } catch {
    return { ok: false, error: BROKEN }
  }
  return { ok: true }
}

export function shouldRemindBackup(lastBackupAt: number | null, itemCount: number, now: number): boolean {
  if (lastBackupAt === null) return itemCount >= 5
  return itemCount > 0 && now - lastBackupAt > 14 * DAY
}

const LAST_KEY = 'lastBackupAt'
export const getLastBackupAt = () => {
  const v = localStorage.getItem(LAST_KEY)
  return v ? Number(v) : null
}
export const markBackedUp = () => localStorage.setItem(LAST_KEY, String(Date.now()))
