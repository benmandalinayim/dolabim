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
