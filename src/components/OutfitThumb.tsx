import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../data/db'
import { ItemImage } from './ItemImage'

export function OutfitThumb({ outfitId }: { outfitId: string }) {
  const o = useLiveQuery(() => db.outfits.get(outfitId), [outfitId])
  return o ? <ItemImage blob={o.thumbnail} alt={o.name} /> : null
}
