import { expect, test } from 'vitest'
import { isPlanned, localDateKey } from './dates'

test('localDateKey uses local time', () => {
  expect(process.env.TZ).toBe('Europe/Istanbul')
  expect(localDateKey(new Date('2026-12-14T22:30:00Z'))).toBe('2026-12-15')
  expect(localDateKey(new Date('2026-01-05T08:00:00Z'))).toBe('2026-01-05')
})

test('isPlanned is true only for days after today', () => {
  expect(isPlanned('2026-12-15', '2026-12-14')).toBe(true)
  expect(isPlanned('2026-12-14', '2026-12-14')).toBe(false)
  expect(isPlanned('2026-12-13', '2026-12-14')).toBe(false)
})
