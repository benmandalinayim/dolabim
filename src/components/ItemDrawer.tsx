import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { getTree } from '../data/categories'
import { db } from '../data/db'
import type { Item } from '../data/types'
import { ItemGrid } from './ItemGrid'

type Props = { onPick: (item: Item) => void; selectedIds?: string[]; compact?: boolean }

/** Browse active wardrobe items by main category and sub-category. */
export function ItemDrawer({ onPick, selectedIds, compact }: Props) {
  const tree = useLiveQuery(getTree) ?? []
  const items = useLiveQuery(() => db.items.filter((i) => !i.archived).toArray()) ?? []
  const [main, setMain] = useState<string | null>(null)
  const [sub, setSub] = useState<string | null>(null)
  const root = tree.find((t) => t.id === main) ?? tree[0]
  if (!root) return null
  const ids = sub ? [sub] : [root.id, ...root.children.map((c) => c.id)]
  const shown = items.filter((i) => ids.includes(i.categoryId))
  const subsWithItems = root.children.filter((c) => items.some((i) => i.categoryId === c.id))

  return (
    <div>
      <div className="tabs">
        {tree.map((t) => (
          <button key={t.id} aria-pressed={t.id === root.id} onClick={() => (setMain(t.id), setSub(null))}>{t.name}</button>
        ))}
      </div>
      {subsWithItems.length > 1 && (
        <div className="tabs" style={{ fontSize: '0.85rem' }}>
          <button aria-pressed={sub === null} onClick={() => setSub(null)}>Hepsi</button>
          {subsWithItems.map((c) => (
            <button key={c.id} aria-pressed={sub === c.id} onClick={() => setSub(c.id)}>{c.name}</button>
          ))}
        </div>
      )}
      {shown.length === 0 ? (
        <p className="muted">Bu başlıkta parça yok.</p>
      ) : (
        <div style={compact ? { maxHeight: 190, overflowY: 'auto' } : undefined}>
          <ItemGrid items={shown} onSelect={onPick} selectedIds={selectedIds} />
        </div>
      )}
    </div>
  )
}
