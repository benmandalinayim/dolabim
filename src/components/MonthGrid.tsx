import type { WearEntry } from '../data/types'
import { dayLabel, isPlanned, monthGrid } from '../lib/dates'
import { EntryThumb } from './EntryThumb'

const WEEKDAYS = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz']

type Props = { year: number; month: number; today: string; entries: WearEntry[]; onPick: (date: string) => void }

export function MonthGrid({ year, month, today, entries, onPick }: Props) {
  return (
    <div className="month">
      {WEEKDAYS.map((w) => (
        <div key={w} className="month-wd">{w}</div>
      ))}
      {monthGrid(year, month).map((key, i) => {
        if (!key) return <div key={`b${i}`} />
        const day = entries.filter((e) => e.date === key)
        const status = day.length === 0 ? 'empty' : isPlanned(key, today) ? 'planned' : 'worn'
        return (
          <button
            key={key}
            className={`month-cell${key === today ? ' today' : ''}`}
            data-status={status}
            aria-label={`${dayLabel(key)}${day.length ? `, ${day.length} kayıt${status === 'planned' ? ', planlandı' : ''}` : ''}`}
            onClick={() => onPick(key)}
          >
            <span className="month-num">{Number(key.slice(8))}</span>
            {day[0] && <EntryThumb entry={day[0]} />}
            {day.length > 1 && <span className="badge" style={{ left: 'auto', right: 3, top: 3 }}>+{day.length - 1}</span>}
          </button>
        )
      })}
    </div>
  )
}
