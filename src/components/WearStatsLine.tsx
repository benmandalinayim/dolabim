import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../data/db'
import { wearStats } from '../data/wear'
import { dayLabel, todayKey } from '../lib/dates'

export function WearStatsLine({ itemId }: { itemId: string }) {
  const entries = useLiveQuery(() => db.wearEntries.toArray())
  if (!entries) return null
  const { count, lastWorn } = wearStats(entries, itemId, todayKey())
  return (
    <p className="muted" style={{ textAlign: 'center', margin: '0 0 12px' }}>
      {lastWorn ? `Kaç kez giyildi: ${count} · En son: ${dayLabel(lastWorn)}` : 'Henüz giyilmedi'}
    </p>
  )
}
