import { useEffect, useRef, useState } from 'react'
import { type Mask } from '../lib/image'

type Tool = 'paint' | 'erase' | 'lasso'
type Props = { title: string; photo: ImageData; initial: Mask; onDone: (m: Mask) => void; onCancel: () => void }

const TINT: [number, number, number, number] = [181, 101, 74, 140]

/** Fill an RGBA buffer with the tint where the mask is set (transparent elsewhere). */
export function overlayPixels(mask: Mask, out: Uint8ClampedArray, tint: readonly [number, number, number, number]) {
  const px = new Uint32Array(out.buffer, out.byteOffset, out.length / 4)
  const probe = new Uint8ClampedArray(4)
  probe.set(tint)
  const on = new Uint32Array(probe.buffer)[0]
  const d = mask.data
  for (let i = 0; i < d.length; i++) px[i] = d[i] ? on : 0
}

/** Fill a closed polygon (image coordinates) into the mask with value v. */
export function fillPolygon(mask: Mask, pts: Array<[number, number]>, v: 0 | 1) {
  if (pts.length < 3) return
  const ys = pts.map((p) => p[1])
  const y0 = Math.max(0, Math.floor(Math.min(...ys)))
  const y1 = Math.min(mask.height - 1, Math.ceil(Math.max(...ys)))
  for (let y = y0; y <= y1; y++) {
    const cy = y + 0.5
    const xs: number[] = []
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i]
      const [xj, yj] = pts[j]
      if (yi > cy !== yj > cy) xs.push(xi + ((cy - yi) * (xj - xi)) / (yj - yi))
    }
    xs.sort((a, b) => a - b)
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const a = Math.max(0, Math.ceil(xs[k] - 0.5))
      const b = Math.min(mask.width - 1, Math.floor(xs[k + 1] - 0.5))
      for (let x = a; x <= b; x++) mask.data[y * mask.width + x] = v
    }
  }
}

function stamp(mask: Mask, cx: number, cy: number, r: number, v: 0 | 1) {
  const r2 = r * r
  for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(mask.height - 1, Math.ceil(cy + r)); y++)
    for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(mask.width - 1, Math.ceil(cx + r)); x++)
      if ((x - cx) ** 2 + (y - cy) ** 2 <= r2) mask.data[y * mask.width + x] = v
}

export function MaskEditor({ title, photo, initial, onDone, onCancel }: Props) {
  const base = useRef<HTMLCanvasElement>(null)
  const overlay = useRef<HTMLCanvasElement>(null)
  const mask = useRef<Mask>({ ...initial, data: new Uint8Array(initial.data) })
  const history = useRef<Uint8Array[]>([])
  const lasso = useRef<Array<[number, number]>>([])
  const last = useRef<[number, number] | null>(null)
  const [tool, setTool] = useState<Tool>('lasso')
  const [size, setSize] = useState(24)
  const [, force] = useState(0)

  useEffect(() => {
    base.current?.getContext('2d')?.putImageData(photo, 0, 0)
    draw()
  }, [photo]) // eslint-disable-line react-hooks/exhaustive-deps

  const frame = useRef(0)
  const buffer = useRef<ImageData | null>(null)

  // Redraw at most once per animation frame; pointer events can fire far more often.
  function draw() {
    if (frame.current) return
    frame.current = requestAnimationFrame(() => {
      frame.current = 0
      paint()
    })
  }

  function paint() {
    const g = overlay.current?.getContext('2d')
    if (!g) return
    const { width, height } = mask.current
    if (!buffer.current) buffer.current = g.createImageData(width, height)
    overlayPixels(mask.current, buffer.current.data, TINT)
    g.putImageData(buffer.current, 0, 0)
    const pts = lasso.current
    if (pts.length > 1) {
      g.strokeStyle = '#fff'
      g.lineWidth = Math.max(2, photo.width / 300)
      g.setLineDash([8, 6])
      g.beginPath()
      g.moveTo(...pts[0])
      pts.forEach((p) => g.lineTo(...p))
      g.stroke()
    }
  }

  function point(e: React.PointerEvent): [number, number] {
    const r = overlay.current!.getBoundingClientRect()
    return [((e.clientX - r.left) / r.width) * photo.width, ((e.clientY - r.top) / r.height) * photo.height]
  }
  const brush = () => (size / 300) * Math.max(photo.width, photo.height) * 0.25

  function down(e: React.PointerEvent) {
    e.currentTarget.setPointerCapture(e.pointerId)
    history.current.push(new Uint8Array(mask.current.data))
    const p = point(e)
    if (tool === 'lasso') lasso.current = [p]
    else stamp(mask.current, p[0], p[1], brush(), tool === 'paint' ? 1 : 0)
    last.current = p
    draw()
  }
  function move(e: React.PointerEvent) {
    if (!last.current) return
    const p = point(e)
    if (tool === 'lasso') lasso.current.push(p)
    else {
      const [lx, ly] = last.current
      const steps = Math.ceil(Math.hypot(p[0] - lx, p[1] - ly) / Math.max(1, brush() / 2))
      for (let s = 1; s <= steps; s++)
        stamp(mask.current, lx + ((p[0] - lx) * s) / steps, ly + ((p[1] - ly) * s) / steps, brush(), tool === 'paint' ? 1 : 0)
    }
    last.current = p
    draw()
  }
  function up() {
    if (tool === 'lasso') fillPolygon(mask.current, lasso.current, 1)
    lasso.current = []
    last.current = null
    draw()
    force((n) => n + 1)
  }
  function undo() {
    const prev = history.current.pop()
    if (prev) mask.current.data = prev
    draw()
    force((n) => n + 1)
  }

  const canvasStyle: React.CSSProperties = { position: 'absolute', inset: 0, width: '100%', height: '100%' }
  return (
    <div className="sheet-backdrop" style={{ alignItems: 'stretch' }}>
      <div className="sheet" role="dialog" aria-label={title} style={{ borderRadius: 0, maxHeight: '100dvh', height: '100dvh', maxWidth: 'none', display: 'flex', flexDirection: 'column' }}>
        <div className="sheet-head">
          <button className="btn small ghost" onClick={onCancel}>Vazgeç</button>
          <h2>{title}</h2>
          <button className="btn small" onClick={() => onDone(mask.current)}>Bitti</button>
        </div>
        <p className="muted" style={{ margin: '0 0 8px', fontSize: '0.85rem' }}>
          {tool === 'lasso' ? 'Parçanın etrafını parmağınla çiz.' : tool === 'paint' ? 'Eklemek istediğin yeri boya.' : 'Çıkarmak istediğin yeri sil.'}
        </p>
        <div style={{ flex: 1, minHeight: 0, display: 'grid', placeItems: 'center' }}>
          <div style={{ position: 'relative', aspectRatio: `${photo.width} / ${photo.height}`, maxWidth: '100%', maxHeight: '100%', height: '100%' }}>
            <canvas ref={base} width={photo.width} height={photo.height} style={canvasStyle} />
            <canvas
              ref={overlay}
              width={photo.width}
              height={photo.height}
              style={{ ...canvasStyle, touchAction: 'none' }}
              onPointerDown={down}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={up}
            />
          </div>
        </div>
        <div className="tabs" style={{ marginTop: 10, justifyContent: 'center' }}>
          <button aria-pressed={tool === 'lasso'} onClick={() => setTool('lasso')}>Çevir</button>
          <button aria-pressed={tool === 'paint'} onClick={() => setTool('paint')}>Boya</button>
          <button aria-pressed={tool === 'erase'} onClick={() => setTool('erase')}>Sil</button>
          <button onClick={undo} disabled={history.current.length === 0}>Geri al</button>
        </div>
        {tool !== 'lasso' && (
          <label className="field" style={{ marginTop: 6 }}>
            Fırça boyutu
            <input type="range" min={6} max={80} value={size} onChange={(e) => setSize(Number(e.target.value))} />
          </label>
        )}
      </div>
    </div>
  )
}
