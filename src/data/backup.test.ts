import { beforeEach, expect, test } from 'vitest'
import JSZip from 'jszip'
import { db, seedDefaultCategories } from './db'
import { exportAll, importAll, shouldRemindBackup } from './backup'
import { saveOutfit } from './outfits'
import { addWearFromItems } from './wear'
import { addTestItem, categoryId, resetDb } from '../test/fixtures'

beforeEach(async () => {
  await resetDb()
  await seedDefaultCategories()
})

async function counts() {
  return Promise.all([db.categories.count(), db.items.count(), db.outfits.count(), db.wearEntries.count()])
}

test('export then import round-trips all data and image bytes', async () => {
  const it = await addTestItem(await categoryId('Bot'), { image: new Blob([new Uint8Array([1, 2, 3, 250])], { type: 'image/png' }) })
  await saveOutfit({ name: 'X', pieces: [{ itemId: it.id, x: 0.5, y: 0.5, scale: 1, rotation: 0, z: 0 }], thumbnail: new Blob(['thumb']) })
  await addWearFromItems('2026-12-14', [it.id])
  const before = await counts()

  const zip = await exportAll()
  await resetDb()
  expect(await importAll(zip)).toEqual({ ok: true })

  expect(await counts()).toEqual(before)
  const back = await db.items.get(it.id)
  expect(Array.from(new Uint8Array(await back!.image.arrayBuffer()))).toEqual([1, 2, 3, 250])
  expect(back!.original).toBeNull()
  expect(await (await db.outfits.toArray())[0].thumbnail.text()).toBe('thumb')
  expect((await db.wearEntries.toArray())[0].thumbnail).toBeNull()
})

test('import rejects bad input and leaves data untouched', async () => {
  await addTestItem(await categoryId('Bot'))
  const before = await counts()

  const noData = new JSZip()
  noData.file('hello.txt', 'hi')
  const future = new JSZip()
  future.file('data.json', JSON.stringify({ version: 2, categories: [], items: [], outfits: [], wearEntries: [] }))
  const missingImage = new JSZip()
  missingImage.file(
    'data.json',
    JSON.stringify({ version: 1, categories: [], items: [{ id: 'i', categoryId: 'c', image: 'images/i.png', original: null, color: '#000000', createdAt: 0, archived: false }], outfits: [], wearEntries: [] }),
  )

  for (const bad of [
    new Blob([new Uint8Array([9, 9, 9, 9])]),
    new Blob([await noData.generateAsync({ type: 'arraybuffer' })]),
    new Blob([await future.generateAsync({ type: 'arraybuffer' })]),
    new Blob([await missingImage.generateAsync({ type: 'arraybuffer' })]),
  ]) {
    const r = await importAll(bad)
    expect(r.ok).toBe(false)
    expect(await counts()).toEqual(before)
  }
})

test('shouldRemindBackup', () => {
  const day = 864e5
  const now = 100 * day
  expect(shouldRemindBackup(null, 5, now)).toBe(true)
  expect(shouldRemindBackup(null, 4, now)).toBe(false)
  expect(shouldRemindBackup(now - 15 * day, 1, now)).toBe(true)
  expect(shouldRemindBackup(now - 13 * day, 50, now)).toBe(false)
  expect(shouldRemindBackup(now - 15 * day, 0, now)).toBe(false)
})
