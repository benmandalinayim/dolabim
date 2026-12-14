import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { archiveItem, getTree, moveItem } from '../data/categories'
import { db } from '../data/db'
import { CategoryPicker, splitCategory } from './CategoryPicker'
import { ItemImage } from './ItemImage'
import { Sheet } from './Sheet'
import { WearStatsLine } from './WearStatsLine'

export function ItemDetail({ itemId, onClose }: { itemId: string; onClose: () => void }) {
  const item = useLiveQuery(() => db.items.get(itemId), [itemId])
  const tree = useLiveQuery(getTree)
  const [confirm, setConfirm] = useState(false)
  if (!item || !tree) return null
  const [mainId, subId] = splitCategory(tree, item.categoryId)

  return (
    <Sheet title="Parça" onClose={onClose}>
      <div className="tile checker" style={{ aspectRatio: '1', maxHeight: 320, margin: '0 auto 12px' }}>
        <ItemImage blob={item.image} />
      </div>
      <WearStatsLine itemId={item.id} />
      <CategoryPicker
        mainId={mainId}
        subId={subId}
        onChange={(m, s) => {
          const target = s ?? m
          if (target) void moveItem(item.id, target)
        }}
      />
      <div className="row" style={{ marginTop: 16 }}>
        {confirm ? (
          <>
            <span>Dolaptan çıkarılsın mı? Geçmiş kayıtlarda kalır.</span>
            <button className="btn" onClick={() => archiveItem(item.id).then(onClose)}>Evet, çıkar</button>
            <button className="btn ghost" onClick={() => setConfirm(false)}>Vazgeç</button>
          </>
        ) : (
          <button className="btn ghost" onClick={() => setConfirm(true)}>Dolaptan çıkar</button>
        )}
      </div>
    </Sheet>
  )
}
