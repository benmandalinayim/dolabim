import type { Item } from '../data/types'
import { ItemImage } from './ItemImage'

type Props = {
  items: Item[]
  onSelect: (item: Item) => void
  selectedIds?: string[]
}

export function ItemGrid({ items, onSelect, selectedIds = [] }: Props) {
  return (
    <div className="grid">
      {items.map((it) => (
        <button
          key={it.id}
          className={`tile checker${selectedIds.includes(it.id) ? ' selected' : ''}`}
          onClick={() => onSelect(it)}
          aria-pressed={selectedIds.includes(it.id)}
        >
          <ItemImage blob={it.image} />
        </button>
      ))}
    </div>
  )
}
