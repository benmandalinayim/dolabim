import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, expect, test, vi } from 'vitest'
import { saveOutfit } from '../data/outfits'
import { resetDb } from '../test/fixtures'
import { OutfitsPage } from './OutfitsPage'

vi.mock('../components/OutfitCanvas', () => ({
  OutfitCanvas: ({ outfitId }: { outfitId: string | null }) => <div role="dialog" aria-label="Kombin düzenle">{outfitId ?? 'yeni'}</div>,
}))

beforeEach(resetDb)

test('lists saved outfits and opens the editor', async () => {
  await saveOutfit({ name: 'Hafta sonu', pieces: [], thumbnail: new Blob(['t']) })
  render(<MemoryRouter><OutfitsPage /></MemoryRouter>)
  expect(await screen.findByText('Hafta sonu')).toBeInTheDocument()

  await userEvent.click(screen.getByRole('button', { name: 'Yeni kombin' }))
  expect(screen.getByRole('dialog', { name: 'Kombin düzenle' })).toHaveTextContent('yeni')
})

test('tapping a saved outfit opens it for editing', async () => {
  const o = await saveOutfit({ name: 'Ofis', pieces: [], thumbnail: new Blob(['t']) })
  render(<MemoryRouter><OutfitsPage /></MemoryRouter>)
  await userEvent.click(await screen.findByRole('button', { name: 'Ofis' }))
  expect(screen.getByRole('dialog', { name: 'Kombin düzenle' })).toHaveTextContent(o.id)
})
