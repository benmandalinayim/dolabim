import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { ItemImage } from '../components/ItemImage'
import { OutfitCanvas } from '../components/OutfitCanvas'
import { db } from '../data/db'

export function OutfitsPage() {
  const outfits = useLiveQuery(() => db.outfits.orderBy('createdAt').reverse().toArray()) ?? []
  const [open, setOpen] = useState<{ id: string | null } | null>(null)

  return (
    <section className="page">
      <div className="page-head">
        <h1>Kombin</h1>
        <button className="btn" onClick={() => setOpen({ id: null })}>Yeni kombin</button>
      </div>
      {outfits.length === 0 && <p className="muted">Henüz kayıtlı kombin yok. Parçalarını bir araya getirip ilk kombinini oluştur.</p>}
      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))' }}>
        {outfits.map((o) => (
          <button key={o.id} className="card" style={{ padding: 8, textAlign: 'left' }} aria-label={o.name} onClick={() => setOpen({ id: o.id })}>
            <div className="tile" style={{ border: 'none' }}>
              <ItemImage blob={o.thumbnail} alt="" />
            </div>
            <div style={{ fontWeight: 600, marginTop: 6 }}>{o.name}</div>
          </button>
        ))}
      </div>
      {open && <OutfitCanvas outfitId={open.id} onClose={() => setOpen(null)} />}
    </section>
  )
}
