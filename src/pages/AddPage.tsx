import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useRef, useState } from 'react'
import { candidateImage, DetectionCard, type Candidate } from '../components/DetectionCard'
import { MaskEditor } from '../components/MaskEditor'
import { getTree } from '../data/categories'
import { saveItem } from '../data/items'
import { emptyMask, loadImage, maskArea, MODEL_MAX_SIDE } from '../lib/image'
import { getSegmenter } from '../segment/client'

type Mode = 'mirror' | 'product'
type Phase = { kind: 'idle' } | { kind: 'working'; text: string } | { kind: 'review' } | { kind: 'error'; text: string; detail?: string }

export function AddPage() {
  const tree = useLiveQuery(getTree) ?? []
  const [mode, setMode] = useState<Mode | null>(null)
  const [mannequin, setMannequin] = useState(false)
  const [phase, setPhase] = useState<Phase>({ kind: 'idle' })
  const [photo, setPhoto] = useState<ImageData | null>(null)
  const [cards, setCards] = useState<Candidate[]>([])
  const [editing, setEditing] = useState<number | 'new' | null>(null)
  const [saved, setSaved] = useState<string | null>(null)
  const nextKey = useRef(1)

  useEffect(
    () =>
      getSegmenter().onProgress((p) => {
        if (p.status === 'download') setPhase({ kind: 'working', text: `Model indiriliyor %${Math.round(p.progress)} — bir kez olur` })
        if (p.status === 'ready') setPhase((ph) => (ph.kind === 'working' ? { kind: 'working', text: 'Parçalar aranıyor…' } : ph))
      }),
    [],
  )

  const mainIdByName = (name: string) => tree.find((t) => t.name === name)?.id ?? null

  async function onFile(file: File) {
    setSaved(null)
    setCards([])
    setPhase({ kind: 'working', text: 'Fotoğraf hazırlanıyor…' })
    let img: ImageData
    try {
      img = await loadImage(file, MODEL_MAX_SIDE)
    } catch {
      return setPhase({ kind: 'error', text: 'Bu fotoğraf açılamadı. Başka bir fotoğraf dene.' })
    }
    setPhoto(img)
    setPhase({ kind: 'working', text: 'Parçalar aranıyor…' })
    try {
      const seg = getSegmenter()
      if (mode === 'product' && !mannequin) {
        const mask = await seg.removeBackground(img)
        const full = maskArea(mask) > 0 ? mask : { ...emptyMask(img.width, img.height), data: new Uint8Array(img.width * img.height).fill(1) }
        setCards([{ key: nextKey.current++, mask: full, checked: true, mainId: null, subId: null, keepOriginal: false }])
      } else {
        const found = await seg.segmentClothes(img)
        setCards(
          found.map((d) => ({ key: nextKey.current++, mask: d.mask, checked: true, mainId: mainIdByName(d.mainCategory), subId: null, keepOriginal: false })),
        )
      }
      setPhase({ kind: 'review' })
    } catch (err) {
      setPhase({
        kind: 'error',
        text: 'Model yüklenemedi. İnternet bağlantını kontrol edip tekrar dene, ya da parçayı elle seç.',
        detail: err instanceof Error ? err.message : String(err),
      })
    }
  }

  async function save() {
    if (!photo) return
    const keep = cards.filter((c) => c.checked)
    let done = 0
    try {
      for (const c of keep) {
        await saveItem({ image: candidateImage(photo, c), original: null, categoryId: (c.subId ?? c.mainId)! })
        done++
      }
    } catch {
      const savedKeys = new Set(keep.slice(0, done).map((c) => c.key))
      setCards((cs) => cs.filter((c) => !savedKeys.has(c.key)))
      setSaved(null)
      setPhase({ kind: 'error', text: `Kaydedilemedi. Telefonda yer kalmamış olabilir.${done ? ` ${done} parça kaydedildi.` : ''}` })
      return
    }
    setSaved(`${keep.length} parça dolabına eklendi`)
    setCards([])
    setPhoto(null)
    setPhase({ kind: 'idle' })
  }

  const checked = cards.filter((c) => c.checked)
  const canSave = checked.length > 0 && checked.every((c) => c.mainId)
  const update = (c: Candidate) => setCards((cs) => cs.map((x) => (x.key === c.key ? c : x)))
  const editingCard = typeof editing === 'number' ? cards.find((c) => c.key === editing) : null

  return (
    <section className="page">
      <h1>Parça ekle</h1>
      {saved && <p className="banner" role="status">{saved}</p>}

      <div className="tabs">
        <button aria-pressed={mode === 'mirror'} onClick={() => setMode('mirror')}>Ayna fotoğrafı</button>
        <button aria-pressed={mode === 'product'} onClick={() => setMode('product')}>Ürün fotoğrafı</button>
      </div>

      {mode && (
        <div className="card" style={{ marginTop: 8 }}>
          <p className="muted" style={{ marginTop: 0 }}>
            {mode === 'mirror'
              ? 'Aynada çektiğin bir fotoğraf seç. Üzerindeki parçaları ayırıp sana göstereceğim.'
              : 'Alışveriş sitesinden kaydettiğin ürün fotoğrafını seç.'}
          </p>
          {mode === 'product' && (
            <label className="row" style={{ gap: 6, marginBottom: 10 }}>
              <input type="checkbox" checked={mannequin} onChange={(e) => setMannequin(e.target.checked)} />
              Mankenli ürün (ürün birinin üzerinde)
            </label>
          )}
          <label className="btn" style={{ display: 'inline-block' }}>
            Fotoğraf seç
            <input
              aria-label="Fotoğraf seç"
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0]
                e.target.value = ''
                if (f) void onFile(f)
              }}
            />
          </label>
        </div>
      )}

      {phase.kind === 'working' && <p className="muted" role="status">{phase.text}</p>}
      {phase.kind === 'error' && (
        <div role="alert">
          <p className="error" style={{ marginBottom: 4 }}>{phase.text}</p>
          {phase.detail && <p className="muted" style={{ marginTop: 0, fontSize: '0.75rem', wordBreak: 'break-word' }}>Ayrıntı: {phase.detail}</p>}
        </div>
      )}
      {phase.kind === 'review' && cards.length === 0 && <p><strong>Parça bulunamadı</strong></p>}

      {photo && (phase.kind === 'review' || phase.kind === 'error') && (
        <>
          <div className="list" style={{ marginTop: 12 }}>
            {cards.map((c, i) => (
              <DetectionCard key={c.key} index={i} photo={photo} candidate={c} onChange={update} onEdit={() => setEditing(c.key)} />
            ))}
          </div>
          <div className="row" style={{ marginTop: 12, justifyContent: 'space-between' }}>
            <button className="btn secondary" onClick={() => setEditing('new')}>
              {cards.length === 0 ? 'Elle seç' : '+ Elle parça ekle'}
            </button>
            {cards.length > 0 && (
              <button className="btn" disabled={!canSave} onClick={save}>Kaydet</button>
            )}
          </div>
        </>
      )}

      {photo && editing !== null && (
        <MaskEditor
          title={editing === 'new' ? 'Elle seç' : 'Düzelt'}
          photo={photo}
          initial={editingCard?.mask ?? emptyMask(photo.width, photo.height)}
          onCancel={() => setEditing(null)}
          onDone={(mask) => {
            if (maskArea(mask) > 0) {
              if (editingCard) update({ ...editingCard, mask })
              else {
                setCards((cs) => [...cs, { key: nextKey.current++, mask, checked: true, mainId: null, subId: null, keepOriginal: false }])
                setPhase({ kind: 'review' })
              }
            }
            setEditing(null)
          }}
        />
      )}
    </section>
  )
}
