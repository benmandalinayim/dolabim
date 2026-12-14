import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../data/db'
import type { WearEntry } from '../data/types'
import { ItemImage } from './ItemImage'

export function EntryThumb({ entry }: { entry: WearEntry }) {
  const first = useLiveQuery(() => (entry.thumbnail ? undefined : db.items.get(entry.itemIds[0] ?? '')), [entry])
  return <ItemImage blob={entry.thumbnail ?? first?.image} alt="" />
}
