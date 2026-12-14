import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { DaySheet } from '../components/DaySheet'
import { MonthGrid } from '../components/MonthGrid'
import { entriesForMonth } from '../data/wear'
import { monthName, todayKey } from '../lib/dates'

export function CalendarPage() {
  const today = todayKey()
  const [ym, setYm] = useState(() => ({ y: Number(today.slice(0, 4)), m: Number(today.slice(5, 7)) }))
  const [open, setOpen] = useState<string | null>(null)
  const entries = useLiveQuery(() => entriesForMonth(ym.y, ym.m), [ym.y, ym.m]) ?? []
  const shift = (d: number) => setYm(({ y, m }) => ({ y: m + d > 12 ? y + 1 : m + d < 1 ? y - 1 : y, m: ((m + d + 11) % 12) + 1 }))
  const title = `${monthName(ym.m)} ${ym.y}`

  return (
    <section className="page">
      <div className="page-head">
        <button className="icon-btn" aria-label="Önceki ay" onClick={() => shift(-1)}>‹</button>
        <h1 style={{ margin: 0 }}>{title}</h1>
        <button className="icon-btn" aria-label="Sonraki ay" onClick={() => shift(1)}>›</button>
      </div>
      <div className="row" style={{ justifyContent: 'center', margin: '8px 0 12px', fontSize: '0.8rem' }}>
        <span className="muted">Dolu kutu: giyildi · Kesik çizgili: planlandı</span>
      </div>
      <MonthGrid year={ym.y} month={ym.m} today={today} entries={entries} onPick={setOpen} />
      {open && <DaySheet date={open} today={today} onClose={() => setOpen(null)} />}
    </section>
  )
}
