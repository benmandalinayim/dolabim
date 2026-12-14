import { useState } from 'react'
import { SettingsSheet } from './SettingsSheet'

export function WardrobeExtras() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button className="icon-btn" aria-label="Yedekleme" onClick={() => setOpen(true)}>⚙</button>
      {open && <SettingsSheet onClose={() => setOpen(false)} />}
    </>
  )
}
