import { beforeEach, expect, test } from 'vitest'
import { db } from './db'
import { saveOutfit } from './outfits'
import { addWearFromItems, addWearFromOutfit, entriesForMonth, removeWear, wearStats } from './wear'
import type { WearEntry } from './types'
import { resetDb } from '../test/fixtures'

beforeEach(resetDb)

const entry = (date: string, itemIds: string[]): WearEntry => ({ id: date + itemIds.join(), date, outfitId: null, itemIds, thumbnail: null, createdAt: 0 })

test('wearStats counts only today and past days', () => {
  const es = [entry('2026-12-10', ['a']), entry('2026-12-14', ['a', 'b']), entry('2026-12-20', ['a'])]
  expect(wearStats(es, 'a', '2026-12-14')).toEqual({ count: 2, lastWorn: '2026-12-14' })
  expect(wearStats(es, 'z', '2026-12-14')).toEqual({ count: 0, lastWorn: null })
})

test('wearStats counts two entries on the same day twice', () => {
  const es = [entry('2026-12-10', ['a']), { ...entry('2026-12-10', ['a']), id: 'other' }]
  expect(wearStats(es, 'a', '2026-12-14')).toEqual({ count: 2, lastWorn: '2026-12-10' })
})

test('addWearFromOutfit snapshots the outfit items', async () => {
  const pieces = ['a', 'b'].map((itemId, z) => ({ itemId, x: 0, y: 0, scale: 1, rotation: 0, z }))
  const o = await saveOutfit({ name: 'X', pieces, thumbnail: new Blob(['t']) })
  const e = await addWearFromOutfit('2026-12-14', o.id)
  await saveOutfit({ id: o.id, name: 'X', pieces: pieces.slice(0, 1), thumbnail: new Blob(['t']) })
  expect((await db.wearEntries.get(e.id))!.itemIds).toEqual(['a', 'b'])
  expect(e.outfitId).toBe(o.id)
})

test('a day can hold several entries; month query and remove work', async () => {
  await addWearFromItems('2026-12-14', ['a'])
  const e2 = await addWearFromItems('2026-12-14', ['b'])
  await addWearFromItems('2027-01-01', ['c'])
  expect(await entriesForMonth(2026, 12)).toHaveLength(2)
  await removeWear(e2.id)
  expect(await entriesForMonth(2026, 12)).toHaveLength(1)
})
