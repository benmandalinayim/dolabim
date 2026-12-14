import { useEffect, useState } from 'react'
import { useBlobUrl } from '../hooks/useBlobUrl'
import { crop, cutout, maskBounds, toPngBlob, type Mask } from '../lib/image'
import { CategoryPicker } from './CategoryPicker'

export type Candidate = {
  key: number
  mask: Mask
  checked: boolean
  mainId: string | null
  subId: string | null
  keepOriginal: boolean
}

/** The image a candidate will be saved as. */
export function candidateImage(photo: ImageData, c: Candidate): ImageData {
  if (!c.keepOriginal) return cutout(photo, c.mask)
  return crop(photo, maskBounds(c.mask, 8) ?? { x: 0, y: 0, width: photo.width, height: photo.height })
}

type Props = {
  index: number
  photo: ImageData
  candidate: Candidate
  onChange: (c: Candidate) => void
  onEdit: () => void
}

export function DetectionCard({ index, photo, candidate: c, onChange, onEdit }: Props) {
  const [preview, setPreview] = useState<Blob | null>(null)
  const url = useBlobUrl(preview)
  useEffect(() => {
    let live = true
    void toPngBlob(candidateImage(photo, c)).then((b) => live && setPreview(b))
    return () => {
      live = false
    }
  }, [photo, c.mask, c.keepOriginal]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="card" role="group" aria-label={`Parça ${index + 1}`} style={{ opacity: c.checked ? 1 : 0.55 }}>
      <div className="row" style={{ alignItems: 'flex-start', flexWrap: 'nowrap' }}>
        <div className="tile checker" style={{ width: 96, flex: 'none' }}>
          {url && <img src={url} alt={`Parça ${index + 1} önizleme`} />}
        </div>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <label className="row" style={{ gap: 6 }}>
            <input type="checkbox" checked={c.checked} onChange={(e) => onChange({ ...c, checked: e.target.checked })} />
            Sakla
          </label>
          <CategoryPicker mainId={c.mainId} subId={c.subId} onChange={(mainId, subId) => onChange({ ...c, mainId, subId })} />
          <div className="row">
            <button className="btn small ghost" onClick={onEdit}>Düzelt</button>
            <label className="row muted" style={{ gap: 6, fontSize: '0.85rem' }}>
              <input
                type="checkbox"
                checked={c.keepOriginal}
                onChange={(e) => onChange({ ...c, keepOriginal: e.target.checked })}
              />
              Orijinal kırpıyla kaydet
            </label>
          </div>
        </div>
      </div>
    </div>
  )
}
