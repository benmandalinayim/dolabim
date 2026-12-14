const pad = (n: number) => String(n).padStart(2, '0')

export function localDateKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function todayKey(): string {
  return localDateKey(new Date())
}

export function isPlanned(dateKey: string, today: string): boolean {
  return dateKey > today
}

const monthFmt = new Intl.DateTimeFormat('tr-TR', { month: 'long' })
const weekdayFmt = new Intl.DateTimeFormat('tr-TR', { weekday: 'long' })

export function monthName(month: number): string {
  return monthFmt.format(new Date(2000, month - 1, 1))
}

/** "14 Aralık" */
export function dayLabel(dateKey: string): string {
  const [, m, d] = dateKey.split('-').map(Number)
  return `${d} ${monthName(m)}`
}

/** "14 Aralık Pazartesi" */
export function longDayLabel(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number)
  return `${d} ${monthName(m)} ${weekdayFmt.format(new Date(y, m - 1, d))}`
}

/** Date keys for a Monday-first month grid; null for leading blanks. */
export function monthGrid(year: number, month: number): Array<string | null> {
  const first = new Date(year, month - 1, 1)
  const lead = (first.getDay() + 6) % 7
  const days = new Date(year, month, 0).getDate()
  const out: Array<string | null> = Array(lead).fill(null)
  for (let d = 1; d <= days; d++) out.push(localDateKey(new Date(year, month - 1, d)))
  return out
}
