import { useLiveQuery } from 'dexie-react-hooks'
import Konva from 'konva'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Image as KImage, Layer, Rect, Stage, Transformer } from 'react-konva'
import { db } from '../data/db'
import { bringToFront, deleteOutfit, saveOutfit, sendToBack } from '../data/outfits'
import type { Item, OutfitPiece } from '../data/types'
import { useHtmlImage } from '../hooks/useHtmlImage'
import { ItemDrawer } from './ItemDrawer'

Konva.hitOnDragEnabled = true

/**
 * Piece geometry is stored relative to the stage width so outfits look the
 * same on any screen: x/y are the piece centre as a fraction of width,
 * scale 1 means the piece is BASE of the stage width wide.
 */
const BASE = 0.45
const THUMB_MAX = 600

type Props = { outfitId: string | null; onClose: () => void }

export function OutfitCanvas({ outfitId, onClose }: Props) {
  const existing = useLiveQuery(() => (outfitId ? db.outfits.get(outfitId) : undefined), [outfitId])
  const [pieces, setPieces] = useState<OutfitPiece[]>([])
  const [name, setName] = useState('')
  const [selected, setSelected] = useState<string | null>(null)
  const [loaded, setLoaded] = useState(!outfitId)
  const [width, setWidth] = useState(320)
  const [saving, setSaving] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const stage = useRef<Konva.Stage>(null)

  useEffect(() => {
    if (existing && !loaded) {
      setPieces(existing.pieces)
      setName(existing.name)
      setLoaded(true)
    }
  }, [existing, loaded])

  useLayoutEffect(() => {
    const measure = () => box.current && setWidth(Math.min(box.current.clientWidth, (window.innerHeight * 0.5 * 3) / 4))
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [])

  const height = (width * 4) / 3
  const update = (itemId: string, patch: Partial<OutfitPiece>) =>
    setPieces((ps) => ps.map((p) => (p.itemId === itemId ? { ...p, ...patch } : p)))

  function add(item: Item) {
    if (pieces.some((p) => p.itemId === item.id)) return setSelected(item.id)
    const z = pieces.length ? Math.max(...pieces.map((p) => p.z)) + 1 : 0
    setPieces([...pieces, { itemId: item.id, x: 0.5, y: 0.5 * (4 / 3), scale: 1, rotation: 0, z }])
    setSelected(item.id)
  }

  async function save() {
    if (!stage.current) return
    setSaving(true)
    setSelected(null)
    await new Promise((r) => requestAnimationFrame(() => r(null)))
    const thumbnail = (await stage.current.toBlob({ pixelRatio: Math.min(2, THUMB_MAX / width) })) as Blob
    await saveOutfit({ id: outfitId ?? undefined, name, pieces, thumbnail })
    onClose()
  }

  // Two-finger pinch scales the selected piece.
  const pinch = useRef<{ dist: number; scale: number } | null>(null)
  function onTouchMove(e: Konva.KonvaEventObject<TouchEvent>) {
    const t = e.evt.touches
    const sel = pieces.find((p) => p.itemId === selected)
    if (t.length !== 2 || !sel) return
    e.evt.preventDefault()
    const dist = Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY)
    if (!pinch.current) pinch.current = { dist, scale: sel.scale }
    else update(sel.itemId, { scale: Math.max(0.15, Math.min(4, (pinch.current.scale * dist) / pinch.current.dist)) })
  }

  const sorted = [...pieces].sort((a, b) => a.z - b.z)

  return (
    <div className="sheet-backdrop" style={{ alignItems: 'stretch' }}>
      <div className="sheet" role="dialog" aria-label="Kombin düzenle" style={{ borderRadius: 0, maxHeight: '100dvh', height: '100dvh', maxWidth: 'none' }}>
        <div className="sheet-head">
          <button className="btn small ghost" onClick={onClose}>Vazgeç</button>
          <input
            aria-label="Kombin adı"
            placeholder="Kombin adı"
            value={name}
            onChange={(e) => setName(e.target.value)}
            style={{ flex: 1, margin: '0 8px', padding: '8px 10px', borderRadius: 10, border: '1px solid var(--line)', minWidth: 0 }}
          />
          <button className="btn small" disabled={pieces.length === 0 || saving} onClick={save}>Kaydet</button>
        </div>

        <div ref={box} style={{ display: 'flex', justifyContent: 'center' }}>
          <div style={{ borderRadius: 'var(--radius)', overflow: 'hidden', border: '1px solid var(--line)', touchAction: 'none' }}>
            <Stage
              ref={stage}
              width={width}
              height={height}
              onMouseDown={(e) => e.target === e.target.getStage() && setSelected(null)}
              onTouchStart={(e) => e.target === e.target.getStage() && setSelected(null)}
              onTouchMove={onTouchMove}
              onTouchEnd={() => (pinch.current = null)}
            >
              <Layer>
                <Rect width={width} height={height} fill="#ffffff" listening={false} />
                {sorted.map((p) => (
                  <Piece
                    key={p.itemId}
                    piece={p}
                    stageWidth={width}
                    selected={selected === p.itemId}
                    onSelect={() => setSelected(p.itemId)}
                    onChange={(patch) => update(p.itemId, patch)}
                  />
                ))}
              </Layer>
            </Stage>
          </div>
        </div>

        <div className="row" style={{ justifyContent: 'center', margin: '10px 0' }}>
          <button className="btn small ghost" disabled={!selected} onClick={() => setPieces(bringToFront(pieces, selected!))}>Öne al</button>
          <button className="btn small ghost" disabled={!selected} onClick={() => setPieces(sendToBack(pieces, selected!))}>Arkaya al</button>
          <button
            className="btn small ghost"
            disabled={!selected}
            onClick={() => (setPieces(pieces.filter((p) => p.itemId !== selected)), setSelected(null))}
          >
            Kaldır
          </button>
          {outfitId && (
            <button className="btn small ghost" onClick={() => deleteOutfit(outfitId).then(onClose)}>Kombini sil</button>
          )}
        </div>

        <ItemDrawer onPick={add} selectedIds={pieces.map((p) => p.itemId)} compact />
      </div>
    </div>
  )
}

type PieceProps = {
  piece: OutfitPiece
  stageWidth: number
  selected: boolean
  onSelect: () => void
  onChange: (patch: Partial<OutfitPiece>) => void
}

function Piece({ piece, stageWidth: W, selected, onSelect, onChange }: PieceProps) {
  const item = useLiveQuery(() => db.items.get(piece.itemId), [piece.itemId])
  const img = useHtmlImage(item?.image)
  const node = useRef<Konva.Image>(null)
  const tr = useRef<Konva.Transformer>(null)

  useEffect(() => {
    if (selected && tr.current && node.current) {
      tr.current.nodes([node.current])
      tr.current.getLayer()?.batchDraw()
    }
  }, [selected, img])

  if (!img) return null
  const w = W * BASE
  const h = (w * img.height) / img.width
  return (
    <>
      <KImage
        ref={node}
        image={img}
        x={piece.x * W}
        y={piece.y * W}
        width={w}
        height={h}
        offsetX={w / 2}
        offsetY={h / 2}
        scaleX={piece.scale}
        scaleY={piece.scale}
        rotation={piece.rotation}
        draggable
        onMouseDown={onSelect}
        onTap={onSelect}
        onDragStart={onSelect}
        onDragEnd={(e) => onChange({ x: e.target.x() / W, y: e.target.y() / W })}
        onTransformEnd={() => {
          const n = node.current!
          onChange({ x: n.x() / W, y: n.y() / W, scale: n.scaleX(), rotation: n.rotation() })
        }}
      />
      {selected && (
        <Transformer
          ref={tr}
          keepRatio
          enabledAnchors={['top-left', 'top-right', 'bottom-left', 'bottom-right']}
          rotateAnchorOffset={24}
          anchorSize={14}
          borderStroke="#b5654a"
          anchorStroke="#b5654a"
          boundBoxFunc={(oldB, newB) => (newB.width < 20 ? oldB : newB)}
        />
      )}
    </>
  )
}
