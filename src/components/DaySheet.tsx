import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { db } from '../data/db'
import type { WearEntry } from '../data/types'
import { addWearFromItems, addWearFromOutfit, removeWear } from '../data/wear'
import { isPlanned, longDayLabel } from '../lib/dates'
import { tileThumbnail } from '../lib/thumb'
import { EntryThumb } from './EntryThumb'
import { ItemDrawer } from './ItemDrawer'
import { ItemImage } from './ItemImage'
import { Sheet } from './Sheet'

type Props = { date: string; today: string; onClose: () => void }

export function DaySheet({ date, today, onClose }: Props) {
  const entries = useLiveQuery(() => db.wearEntries.where('date').equals(date).sortBy('createdAt'), [date]) ?? []
  const outfits = useLiveQuery(() => db.outfits.orderBy('createdAt').reverse().toArray()) ?? []
  const [mode, setMode] = useState<'view' | 'outfit' | 'items'>('view')
  const [picked, setPicked] = useState<string[]>([])
  const planned = isPlanned(date, today)

  async function addItems() {
    const items = await db.items.bulkGet(picked)
    const thumb = await tileThumbnail(items.flatMap((i) => (i ? [i.image] : [])))
    await addWearFromItems(date, picked, thumb)
    setPicked([])
    setMode('view')
  }

  return (
    <Sheet title={longDayLabel(date)} onClose={onClose}>
      {planned && <p className="muted" style={{ marginTop: 0 }}>Planlandı — o gün gelince giyildi sayılır.</p>}

      {mode === 'view' && (
        <>
          {entries.length === 0 && <p className="muted">Bu gün için kayıt yok.</p>}
          <div className="list">
            {entries.map((e) => (
              <EntryCard key={e.id} entry={e} />
            ))}
          </div>
          <div className="row" style={{ marginTop: 14 }}>
            <button className="btn" onClick={() => setMode('outfit')}>Kombin seç</button>
            <button className="btn secondary" onClick={() => setMode('items')}>Parça seç</button>
          </div>
        </>
      )}

      {mode === 'outfit' && (
        <>
          {outfits.length === 0 && <p className="muted">Kayıtlı kombin yok. Kombin sekmesinden oluşturabilir ya da parça seçebilirsin.</p>}
          <div className="grid">
            {outfits.map((o) => (
              <button key={o.id} className="tile" aria-label={o.name} onClick={() => addWearFromOutfit(date, o.id).then(() => setMode('view'))}>
                <ItemImage blob={o.thumbnail} alt="" />
                <span className="badge">{o.name}</span>
              </button>
            ))}
          </div>
          <button className="btn ghost" style={{ marginTop: 12 }} onClick={() => setMode('view')}>Geri</button>
        </>
      )}

      {mode === 'items' && (
        <>
          <ItemDrawer
            selectedIds={picked}
            onPick={(it) => setPicked((p) => (p.includes(it.id) ? p.filter((x) => x !== it.id) : [...p, it.id]))}
          />
          <div className="row" style={{ marginTop: 12, justifyContent: 'space-between' }}>
            <button className="btn ghost" onClick={() => (setPicked([]), setMode('view'))}>Geri</button>
            <button className="btn" disabled={picked.length === 0} onClick={addItems}>Ekle</button>
          </div>
        </>
      )}
    </Sheet>
  )
}

function EntryCard({ entry }: { entry: WearEntry }) {
  const items = useLiveQuery(() => db.items.bulkGet(entry.itemIds), [entry]) ?? []
  const outfit = useLiveQuery(() => (entry.outfitId ? db.outfits.get(entry.outfitId) : undefined), [entry])
  return (
    <div className="card row" style={{ alignItems: 'flex-start', flexWrap: 'nowrap' }}>
      <div className="tile" style={{ width: 90, flex: 'none' }}>
        <EntryThumb entry={entry} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        {outfit && <div style={{ fontWeight: 600, marginBottom: 6 }}>{outfit.name}</div>}
        <div className="row" style={{ gap: 6 }}>
          {items.map((it, i) =>
            it ? (
              <div key={it.id} className="tile checker" style={{ width: 48 }}>
                <ItemImage blob={it.image} />
                {it.archived && <span className="badge" style={{ fontSize: '0.55rem', top: 'auto', bottom: 2, left: 2 }}>Dolapta yok</span>}
              </div>
            ) : (
              <span key={i} className="badge" style={{ position: 'static' }}>Dolapta yok</span>
            ),
          )}
        </div>
        <button className="btn small ghost" style={{ marginTop: 8 }} onClick={() => removeWear(entry.id)}>Kaydı sil</button>
      </div>
    </div>
  )
}
