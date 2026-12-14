import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, expect, test } from 'vitest'
import { seedDefaultCategories } from '../data/db'
import { addTestItem, categoryId, resetDb } from '../test/fixtures'
import { WardrobePage } from './WardrobePage'

beforeEach(async () => {
  await resetDb()
  await seedDefaultCategories()
})

test('WardrobePage shows main tabs and sub-sections with only active items', async () => {
  const uzun = await categoryId('Uzun kollu tişört')
  await addTestItem(uzun)
  await addTestItem(uzun, { archived: true })
  render(<MemoryRouter><WardrobePage /></MemoryRouter>)

  await userEvent.click(await screen.findByRole('button', { name: 'Üst' }))
  const section = await screen.findByRole('region', { name: 'Uzun kollu tişört' })
  expect(within(section).getAllByRole('img')).toHaveLength(1)
  expect(screen.queryByRole('region', { name: 'Gömlek' })).toBeNull()
})

test('failed delete shows item count message', async () => {
  await addTestItem(await categoryId('Bot'))
  render(<MemoryRouter><WardrobePage /></MemoryRouter>)
  await userEvent.click(await screen.findByRole('button', { name: 'Başlıkları düzenle' }))
  await userEvent.click(await screen.findByRole('button', { name: 'Bot sil' }))
  expect(await screen.findByText('Bu başlıkta 1 parça var, önce taşı veya sil.')).toBeInTheDocument()
})
