import { beforeEach, expect, test } from 'vitest'
import { db } from './db'
import { bringToFront, deleteOutfit, saveOutfit, sendToBack } from './outfits'
import type { OutfitPiece } from './types'
import { resetDb } from '../test/fixtures'

const piece = (itemId: string, z: number): OutfitPiece => ({ itemId, x: 0, y: 0, scale: 1, rotation: 0, z })
const thumb = new Blob(['t'])

beforeEach(resetDb)

test('bringToFront and sendToBack move only the chosen piece', () => {
  const ps = [piece('a', 0), piece('b', 1), piece('c', 2)]
  expect(bringToFront(ps, 'a').map((p) => p.z)).toEqual([3, 1, 2])
  expect(sendToBack(ps, 'c').map((p) => p.z)).toEqual([0, 1, -1])
  expect(ps.map((p) => p.z)).toEqual([0, 1, 2])
})

test('saveOutfit creates, then updates in place when given an id', async () => {
  const o = await saveOutfit({ name: 'Ofis', pieces: [piece('a', 0)], thumbnail: thumb })
  const o2 = await saveOutfit({ id: o.id, name: 'Ofis 2', pieces: [piece('a', 0), piece('b', 1)], thumbnail: thumb })
  expect(o2.id).toBe(o.id)
  expect(o2.createdAt).toBe(o.createdAt)
  expect(await db.outfits.count()).toBe(1)
  expect((await db.outfits.get(o.id))!.name).toBe('Ofis 2')
})

test('saveOutfit trims the name and falls back to a default', async () => {
  const o = await saveOutfit({ name: '   ', pieces: [], thumbnail: thumb })
  expect(o.name).toBe('Kombin')
})

test('deleteOutfit does not touch wear entries', async () => {
  const o = await saveOutfit({ name: 'X', pieces: [piece('a', 0)], thumbnail: thumb })
  await db.wearEntries.add({ id: 'w', date: '2026-12-10', outfitId: o.id, itemIds: ['a'], thumbnail: null, createdAt: 1 })
  await deleteOutfit(o.id)
  expect(await db.outfits.count()).toBe(0)
  expect((await db.wearEntries.get('w'))!.itemIds).toEqual(['a'])
})
