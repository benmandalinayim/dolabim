import { useLiveQuery } from 'dexie-react-hooks'
import { getTree } from '../data/categories'

type Props = {
  mainId: string | null
  subId: string | null
  onChange: (mainId: string | null, subId: string | null) => void
}

/** Main + sub category selects. The chosen item category is subId ?? mainId. */
export function CategoryPicker({ mainId, subId, onChange }: Props) {
  const tree = useLiveQuery(getTree) ?? []
  const main = tree.find((t) => t.id === mainId)
  return (
    <div className="row" style={{ alignItems: 'stretch' }}>
      <label className="field" style={{ flex: 1 }}>
        Ana kategori
        <select value={mainId ?? ''} onChange={(e) => onChange(e.target.value || null, null)}>
          <option value="">Seç…</option>
          {tree.map((t) => (
            <option key={t.id} value={t.id}>{t.name}</option>
          ))}
        </select>
      </label>
      {main && main.children.length > 0 && (
        <label className="field" style={{ flex: 1 }}>
          Alt başlık
          <select value={subId ?? ''} onChange={(e) => onChange(mainId, e.target.value || null)}>
            <option value="">Seç…</option>
            {main.children.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </label>
      )}
    </div>
  )
}

/** Resolve an item's categoryId into [mainId, subId]. */
export function splitCategory(
  tree: Array<{ id: string; children: Array<{ id: string }> }>,
  categoryId: string,
): [string | null, string | null] {
  for (const t of tree) {
    if (t.id === categoryId) return [t.id, null]
    if (t.children.some((c) => c.id === categoryId)) return [t.id, categoryId]
  }
  return [null, null]
}
