import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { getLastBackupAt, shouldRemindBackup } from '../data/backup'
import { db } from '../data/db'
import { SettingsSheet } from '../pages/SettingsSheet'

export function BackupReminder() {
  const count = useLiveQuery(() => db.items.count()) ?? 0
  const [hidden, setHidden] = useState(false)
  const [open, setOpen] = useState(false)
  if (hidden || !shouldRemindBackup(getLastBackupAt(), count, Date.now())) return null
  return (
    <div className="banner" role="status">
      <span>Dolabının yedeğini al, telefon değişirse kaybolmasın.</span>
      <div className="row" style={{ flexWrap: 'nowrap' }}>
        <button className="btn small" onClick={() => setOpen(true)}>Yedekle</button>
        <button className="icon-btn" aria-label="Sonra" onClick={() => setHidden(true)}>✕</button>
      </div>
      {open && <SettingsSheet onClose={() => setOpen(false)} />}
    </div>
  )
}
