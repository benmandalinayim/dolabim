import { useState } from 'react'
import { Sheet } from '../components/Sheet'
import { exportAll, importAll } from '../data/backup'
import { saveBackupFile } from '../lib/share'

export function SettingsSheet({ onClose }: { onClose: () => void }) {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null)
  const [pending, setPending] = useState<File | null>(null)
  const [ready, setReady] = useState<Blob | null>(null)

  async function prepare() {
    setBusy(true)
    setMessage(null)
    try {
      setReady(await exportAll())
    } catch {
      setMessage({ text: 'Yedek hazırlanamadı.', error: true })
    }
    setBusy(false)
  }

  function save() {
    if (!ready) return
    saveBackupFile(ready).then(
      () => (setReady(null), setMessage({ text: 'Yedek kaydedildi.' })),
      () => setMessage({ text: 'Yedek kaydedilemedi.', error: true }),
    )
  }

  async function doImport() {
    if (!pending) return
    setBusy(true)
    try {
      const r = await importAll(pending)
      setMessage(r.ok ? { text: 'Yedek geri yüklendi.' } : { text: r.error, error: true })
    } catch {
      setMessage({ text: 'Yedek geri yüklenemedi.', error: true })
    }
    setPending(null)
    setBusy(false)
  }

  return (
    <Sheet title="Yedekleme" onClose={onClose}>
      <p className="muted" style={{ marginTop: 0 }}>
        Dolabın sadece bu telefonda duruyor. Telefon değiştirirsen ya da veriler silinirse yedekten geri yükleyebilirsin.
      </p>
      {message && <p className={message.error ? 'error' : undefined} role="status">{message.text}</p>}
      <div className="list">
        {ready ? (
          <button className="btn" onClick={save}>Yedeği kaydet</button>
        ) : (
          <button className="btn" disabled={busy} onClick={prepare}>{busy ? 'Hazırlanıyor…' : 'Yedeğini al'}</button>
        )}
        <label className="btn ghost" style={{ textAlign: 'center' }}>
          Yedekten geri yükle
          <input
            aria-label="Yedek dosyası seç"
            type="file"
            accept=".zip,application/zip"
            hidden
            onChange={(e) => {
              setPending(e.target.files?.[0] ?? null)
              e.target.value = ''
            }}
          />
        </label>
        {pending && (
          <div className="card">
            <p style={{ marginTop: 0 }}>Mevcut dolabın silinip yedekle değiştirilecek. Emin misin?</p>
            <div className="row">
              <button className="btn" disabled={busy} onClick={doImport}>Evet, geri yükle</button>
              <button className="btn ghost" onClick={() => setPending(null)}>Vazgeç</button>
            </div>
          </div>
        )}
      </div>
    </Sheet>
  )
}
