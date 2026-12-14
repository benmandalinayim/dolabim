import { db, newId } from './db'
import type { Outfit, OutfitPiece } from './types'

export async function saveOutfit(o: { id?: string; name: string; pieces: OutfitPiece[]; thumbnail: Blob }): Promise<Outfit> {
  const existing = o.id ? await db.outfits.get(o.id) : undefined
  const outfit: Outfit = {
    id: existing?.id ?? newId(),
    name: o.name.trim() || 'Kombin',
    pieces: o.pieces,
    thumbnail: o.thumbnail,
    createdAt: existing?.createdAt ?? Date.now(),
  }
  await db.outfits.put(outfit)
  return outfit
}

export async function deleteOutfit(id: string): Promise<void> {
  await db.outfits.delete(id)
}

export function bringToFront(pieces: OutfitPiece[], itemId: string): OutfitPiece[] {
  const top = Math.max(...pieces.map((p) => p.z))
  return pieces.map((p) => (p.itemId === itemId ? { ...p, z: top + 1 } : p))
}

export function sendToBack(pieces: OutfitPiece[], itemId: string): OutfitPiece[] {
  const bottom = Math.min(...pieces.map((p) => p.z))
  return pieces.map((p) => (p.itemId === itemId ? { ...p, z: bottom - 1 } : p))
}
