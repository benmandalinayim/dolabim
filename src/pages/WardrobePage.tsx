import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { BackupReminder } from '../components/BackupReminder'
import { CategoryEditor } from '../components/CategoryEditor'
import { ItemDetail } from '../components/ItemDetail'
import { ItemGrid } from '../components/ItemGrid'
import { getTree } from '../data/categories'
import { db } from '../data/db'
import type { Item } from '../data/types'
import { colorDistance } from '../lib/image'
import { WardrobeExtras } from './WardrobeExtras'

const SAME_COLOR = 40

export function WardrobePage() {
  const tree = useLiveQuery(getTree) ?? []
  const items = useLiveQuery(() => db.items.filter((i) => !i.archived).toArray()) ?? []
  const [tab, setTab] = useState<string | null>(null)
  const [color, setColor] = useState<string | null>(null)
  const [openItem, setOpenItem] = useState<string | null>(null)
  const [editing, setEditing] = useState(false)

  const palette = useMemo(() => {
    const out: string[] = []
    for (const it of items) if (!out.some((c) => colorDistance(c, it.color) < SAME_COLOR)) out.push(it.color)
    return out
  }, [items])

  const visible = items.filter((i) => !color || colorDistance(i.color, color) < SAME_COLOR)
  const roots = tab ? tree.filter((t) => t.id === tab) : tree

  return (
    <section className="page">
      <div className="page-head">
        <h1>Dolabım</h1>
        <div className="row">
          <WardrobeExtras />
          <button className="icon-btn" aria-label="Başlıkları düzenle" onClick={() => setEditing(true)}>✎</button>
        </div>
      </div>

      <BackupReminder />

      <div className="tabs">
        <button aria-pressed={tab === null} onClick={() => setTab(null)}>Tümü</button>
        {tree.map((t) => (
          <button key={t.id} aria-pressed={tab === t.id} onClick={() => setTab(t.id)}>{t.name}</button>
        ))}
      </div>

      {palette.length > 1 && (
        <div className="swatches" aria-label="Renge göre filtrele">
          {palette.map((c) => (
            <button
              key={c}
              className="swatch"
              style={{ background: c }}
              aria-label={`Renk ${c}`}
              aria-pressed={color === c}
              onClick={() => setColor(color === c ? null : c)}
            />
          ))}
        </div>
      )}

      {items.length === 0 && (
        <div className="card" style={{ marginTop: 16, textAlign: 'center' }}>
          <p>Dolabın henüz boş.</p>
          <Link className="btn" to="/ekle">+ İlk parçanı ekle</Link>
        </div>
      )}

      {roots.map((root) => {
        const groups: Array<{ id: string; name: string; items: Item[] }> = [
          ...root.children.map((c) => ({ id: c.id, name: c.name, items: visible.filter((i) => i.categoryId === c.id) })),
          { id: root.id, name: root.children.length ? `${root.name} · Diğer` : root.name, items: visible.filter((i) => i.categoryId === root.id) },
        ].filter((g) => g.items.length > 0)
        if (groups.length === 0) return null
        return (
          <div key={root.id}>
            {tab === null && <h2 style={{ color: 'var(--ink)', fontSize: '1.15rem' }}>{root.name}</h2>}
            {groups.map((g) => (
              <section key={g.id} aria-label={g.name}>
                <h2>{g.name}</h2>
                <ItemGrid items={g.items} onSelect={(i) => setOpenItem(i.id)} />
              </section>
            ))}
          </div>
        )
      })}

      {openItem && <ItemDetail itemId={openItem} onClose={() => setOpenItem(null)} />}
      {editing && <CategoryEditor onClose={() => setEditing(false)} />}
    </section>
  )
}
