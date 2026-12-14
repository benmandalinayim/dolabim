import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { db, seedDefaultCategories } from '../data/db'
import { resetDb } from '../test/fixtures'
import { SettingsSheet } from './SettingsSheet'
import JSZip from 'jszip'

beforeEach(async () => {
  await resetDb()
  await seedDefaultCategories()
})
afterEach(() => vi.restoreAllMocks())

test('share is called directly from the tap on the ready backup, not after the export await', async () => {
  const share = vi.fn(async () => {})
  Object.assign(navigator, { canShare: () => true, share })
  render(<SettingsSheet onClose={() => {}} />)
  await userEvent.click(screen.getByRole('button', { name: 'Yedeğini al' }))
  const save = await screen.findByRole('button', { name: 'Yedeği kaydet' })
  expect(share).not.toHaveBeenCalled()
  await userEvent.click(save)
  expect(share).toHaveBeenCalledTimes(1)
})

test('a backup whose rows are broken shows an error and unlocks the buttons', async () => {
  const z = new JSZip()
  z.file('data.json', JSON.stringify({ version: 1, categories: [{ name: 'x' }, { name: 'y' }], items: [], outfits: [], wearEntries: [] }))
  const file = new File([await z.generateAsync({ type: 'arraybuffer' })], 'b.zip')
  const before = await db.categories.count()
  render(<SettingsSheet onClose={() => {}} />)
  await userEvent.upload(screen.getByLabelText('Yedek dosyası seç'), file)
  await userEvent.click(screen.getByRole('button', { name: 'Evet, geri yükle' }))
  expect(await screen.findByText('Yedek dosyası eksik ya da bozuk.')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Yedeğini al' })).toBeEnabled()
  expect(await db.categories.count()).toBe(before)
})
