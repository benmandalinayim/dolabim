export type Category = { id: string; name: string; parentId: string | null; order: number }
export type Item = {
  id: string
  categoryId: string
  image: Blob
  original: Blob | null
  color: string
  createdAt: number
  archived: boolean
}
export type OutfitPiece = { itemId: string; x: number; y: number; scale: number; rotation: number; z: number }
export type Outfit = { id: string; name: string; pieces: OutfitPiece[]; thumbnail: Blob; createdAt: number }
export type WearEntry = {
  id: string
  date: string
  outfitId: string | null
  itemIds: string[]
  thumbnail: Blob | null
  createdAt: number
}
