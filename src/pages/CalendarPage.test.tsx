import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { seedDefaultCategories } from '../data/db'
import { addWearFromItems } from '../data/wear'
import { addTestItem, categoryId, resetDb } from '../test/fixtures'
import { CalendarPage } from './CalendarPage'

beforeEach(async () => {
  await resetDb()
  await seedDefaultCategories()
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-14T10:00:00+03:00'))
})
afterEach(() => vi.useRealTimers())

test('future entries are marked planned and past ones worn', async () => {
  const it = await addTestItem(await categoryId('Bot'))
  await addWearFromItems('2026-12-10', [it.id])
  await addWearFromItems('2026-12-20', [it.id])
  render(<MemoryRouter><CalendarPage /></MemoryRouter>)
  expect(await screen.findByRole('heading', { name: 'Aralık 2026' })).toBeInTheDocument()
  await waitFor(() => expect(screen.getByRole('button', { name: /^20 Aralık/ })).toHaveAttribute('data-status', 'planned'))
  expect(screen.getByRole('button', { name: /^10 Aralık/ })).toHaveAttribute('data-status', 'worn')
  expect(screen.getByRole('button', { name: /^11 Aralık/ })).toHaveAttribute('data-status', 'empty')
})

test('archived item in a past entry shows "Dolapta yok" badge', async () => {
  const it = await addTestItem(await categoryId('Bot'), { archived: true })
  await addWearFromItems('2026-12-10', [it.id])
  render(<MemoryRouter><CalendarPage /></MemoryRouter>)
  await userEvent.click(await screen.findByRole('button', { name: /^10 Aralık/ }))
  const sheet = screen.getByRole('dialog')
  expect(await within(sheet).findByText('Dolapta yok')).toBeInTheDocument()
})

test('picking items adds an entry to the chosen day', async () => {
  await addTestItem(await categoryId('Bot'))
  render(<MemoryRouter><CalendarPage /></MemoryRouter>)
  await userEvent.click(await screen.findByRole('button', { name: /^15 Aralık/ }))
  await userEvent.click(screen.getByRole('button', { name: 'Parça seç' }))
  await userEvent.click(await screen.findByRole('button', { name: 'Ayakkabı' }))
  await userEvent.click((await screen.findAllByRole('button', { pressed: false })).find((b) => b.classList.contains('tile'))!)
  await userEvent.click(screen.getByRole('button', { name: 'Ekle' }))
  await waitFor(() => expect(screen.getByRole('button', { name: /^15 Aralık/ })).toHaveAttribute('data-status', 'planned'))
})
