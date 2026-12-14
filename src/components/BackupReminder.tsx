import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { exportAll, getLastBackupAt, shouldRemindBackup } from '../data/backup'
import { db } from '../data/db'
import { saveBackupFile } from '../lib/share'

export function BackupReminder() {
  const count = useLiveQuery(() => db.items.count()) ?? 0
  const [, refresh] = useState(0)
  const [hidden, setHidden] = useState(false)
  if (hidden || !shouldRemindBackup(getLastBackupAt(), count, Date.now())) return null
  return (
    <div className="banner" role="status">
      <span>Dolabının yedeğini al, telefon değişirse kaybolmasın.</span>
      <div className="row" style={{ flexWrap: 'nowrap' }}>
        <button className="btn small" onClick={async () => (await saveBackupFile(await exportAll()), refresh((n) => n + 1))}>Yedekle</button>
        <button className="icon-btn" aria-label="Sonra" onClick={() => setHidden(true)}>✕</button>
      </div>
    </div>
  )
}
