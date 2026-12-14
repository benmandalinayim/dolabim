import { render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { addWearFromItems } from '../data/wear'
import { resetDb } from '../test/fixtures'
import { WearStatsLine } from './WearStatsLine'

beforeEach(async () => {
  await resetDb()
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-14T10:00:00+03:00'))
})
afterEach(() => vi.useRealTimers())

test('shows count and last worn day, ignoring planned days', async () => {
  await addWearFromItems('2026-12-02', ['a'])
  await addWearFromItems('2026-12-14', ['a'])
  await addWearFromItems('2026-12-20', ['a'])
  render(<WearStatsLine itemId="a" />)
  expect(await screen.findByText('Kaç kez giyildi: 2 · En son: 14 Aralık')).toBeInTheDocument()
})

test('says not worn yet when there is no past entry', async () => {
  await addWearFromItems('2026-12-20', ['a'])
  render(<WearStatsLine itemId="a" />)
  expect(await screen.findByText('Henüz giyilmedi')).toBeInTheDocument()
})
