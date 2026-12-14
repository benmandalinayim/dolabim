import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { watchdog } from './watchdog'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

test('fires after the given quiet time', () => {
  const fire = vi.fn()
  watchdog(1000, fire).kick()
  vi.advanceTimersByTime(999)
  expect(fire).not.toHaveBeenCalled()
  vi.advanceTimersByTime(1)
  expect(fire).toHaveBeenCalledTimes(1)
})

test('activity pushes the deadline back and stop cancels it', () => {
  const fire = vi.fn()
  const w = watchdog(1000, fire)
  w.kick()
  vi.advanceTimersByTime(800)
  w.kick()
  vi.advanceTimersByTime(800)
  expect(fire).not.toHaveBeenCalled()
  w.stop()
  vi.advanceTimersByTime(5000)
  expect(fire).not.toHaveBeenCalled()
})
