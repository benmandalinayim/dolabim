import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { addCategory, deleteCategory, getTree, renameCategory } from '../data/categories'
import type { Category } from '../data/types'
import { Sheet } from './Sheet'

export function CategoryEditor({ onClose }: { onClose: () => void }) {
  const tree = useLiveQuery(getTree) ?? []
  const [message, setMessage] = useState<string | null>(null)

  async function remove(c: Category) {
    const r = await deleteCategory(c.id)
    setMessage(r.ok ? null : `Bu başlıkta ${r.itemCount} parça var, önce taşı veya sil.`)
  }
  async function add(parentId: string | null) {
    const name = window.prompt(parentId ? 'Yeni alt başlık adı' : 'Yeni ana kategori adı')
    if (name?.trim()) await addCategory(name, parentId)
  }

  return (
    <Sheet title="Başlıkları düzenle" onClose={onClose}>
      {message && <p className="error" role="alert">{message}</p>}
      <div className="list">
        {tree.map((root) => (
          <div className="card" key={root.id}>
            <Row cat={root} onDelete={remove} strong />
            {root.children.map((c) => (
              <Row key={c.id} cat={c} onDelete={remove} />
            ))}
            <button className="btn small secondary" style={{ marginTop: 8 }} onClick={() => add(root.id)}>
              + Alt başlık
            </button>
          </div>
        ))}
        <button className="btn ghost" onClick={() => add(null)}>+ Ana kategori</button>
      </div>
    </Sheet>
  )
}

function Row({ cat, onDelete, strong }: { cat: Category; onDelete: (c: Category) => void; strong?: boolean }) {
  const [name, setName] = useState(cat.name)
  const [error, setError] = useState(false)
  return (
    <div className="row" style={{ padding: '4px 0', paddingLeft: strong ? 0 : 14 }}>
      <input
        aria-label={`${cat.name} adı`}
        value={name}
        onChange={(e) => setName(e.target.value)}
        onBlur={() =>
          name !== cat.name &&
          renameCategory(cat.id, name).then(
            () => setError(false),
            () => {
              setError(true)
              setName(cat.name)
            },
          )
        }
        style={{ flex: 1, border: 'none', background: 'transparent', fontWeight: strong ? 700 : 400, padding: 6, outline: error ? '1px solid #b3261e' : undefined }}
      />
      <button className="icon-btn" aria-label={`${cat.name} sil`} onClick={() => onDelete(cat)}>🗑</button>
    </div>
  )
}
