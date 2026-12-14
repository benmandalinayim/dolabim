import { useState } from 'react'

const KEY = 'installGuideDismissed'

function needsGuide(): boolean {
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent)
  const standalone =
    window.matchMedia?.('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
  return ios && !standalone && localStorage.getItem(KEY) !== '1'
}

export function InstallGuide() {
  const [show, setShow] = useState(needsGuide)
  if (!show) return null
  return (
    <div className="sheet-backdrop">
      <div className="sheet" role="dialog" aria-label="Ana ekrana ekle">
        <h2 style={{ fontSize: '1.3rem', color: 'var(--ink)', marginTop: 0 }}>Önce ana ekrana ekle</h2>
        <p>Dolabın telefonunda saklanıyor. iPhone, ana ekrana eklenmemiş sitelerin verilerini bir süre sonra silebiliyor.</p>
        <ol style={{ lineHeight: 1.8, paddingLeft: 20 }}>
          <li>Safari'nin altındaki <strong>Paylaş</strong> simgesine dokun <span aria-hidden>(□↑)</span></li>
          <li><strong>Ana Ekrana Ekle</strong>'yi seç</li>
          <li>Uygulamayı ana ekrandaki <strong>Dolabım</strong> simgesinden aç</li>
        </ol>
        <button
          className="btn"
          style={{ width: '100%' }}
          onClick={() => {
            localStorage.setItem(KEY, '1')
            setShow(false)
          }}
        >
          Anladım
        </button>
      </div>
    </div>
  )
}
