import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { db, seedDefaultCategories } from '../data/db'
import { setSegmenterForTests } from '../segment/client'
import { band, fakeSegmenter, testPhoto } from '../test/fakeSegmenter'
import { categoryId, resetDb } from '../test/fixtures'
import { AddPage } from './AddPage'

vi.mock('../lib/image', async (orig) => ({
  ...(await orig<typeof import('../lib/image')>()),
  loadImage: async () => testPhoto(),
  resizeImage: (img: ImageData) => img,
  toPngBlob: async () => new Blob(['png'], { type: 'image/png' }),
}))

const file = () => new File(['x'], 'ayna.jpg', { type: 'image/jpeg' })

beforeEach(async () => {
  await resetDb()
  await seedDefaultCategories()
})
afterEach(() => setSegmenterForTests(null))

async function start(mode: 'Ayna fotoğrafı' | 'Ürün fotoğrafı') {
  render(<MemoryRouter><AddPage /></MemoryRouter>)
  await userEvent.click(screen.getByRole('button', { name: mode }))
  await userEvent.upload(screen.getByLabelText('Fotoğraf seç'), file())
}

const mirrorPair = () =>
  fakeSegmenter([
    { label: 'Upper-clothes', mainCategory: 'Üst', mask: band(2, 8) },
    { label: 'Pants', mainCategory: 'Alt', mask: band(10, 18) },
  ])

test('mirror mode shows a card per detection with main category preselected', async () => {
  setSegmenterForTests(mirrorPair())
  await start('Ayna fotoğrafı')
  const cards = await screen.findAllByRole('group', { name: /^Parça/ })
  expect(cards).toHaveLength(2)
  const ust = await categoryId('Üst')
  expect((within(cards[0]).getByLabelText('Ana kategori') as HTMLSelectElement).value).toBe(ust)
  expect((await within(cards[0]).findByLabelText('Alt başlık') as HTMLSelectElement).value).toBe('')
})

test('saves only checked cards', async () => {
  setSegmenterForTests(mirrorPair())
  await start('Ayna fotoğrafı')
  const [top, bottom] = await screen.findAllByRole('group', { name: /^Parça/ })
  await userEvent.click(within(bottom).getByLabelText('Sakla'))
  const uzun = await categoryId('Uzun kollu tişört')
  await userEvent.selectOptions(await within(top).findByLabelText('Alt başlık'), uzun)
  await userEvent.click(screen.getByRole('button', { name: 'Kaydet' }))
  expect(await screen.findByText('1 parça dolabına eklendi')).toBeInTheDocument()
  const items = await db.items.toArray()
  expect(items).toHaveLength(1)
  expect(items[0]).toMatchObject({ categoryId: uzun, archived: false })
  expect(items[0].color).toMatch(/^#[0-9a-f]{6}$/)
})

test('nothing detected offers manual selection', async () => {
  setSegmenterForTests(fakeSegmenter([]))
  await start('Ayna fotoğrafı')
  expect(await screen.findByText('Parça bulunamadı')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Elle seç' }))
  expect(screen.getByRole('dialog', { name: 'Elle seç' })).toBeInTheDocument()
})

test('model failure shows an error and still offers manual selection', async () => {
  const seg = fakeSegmenter([])
  seg.segmentClothes.mockRejectedValueOnce(new Error('network'))
  setSegmenterForTests(seg)
  await start('Ayna fotoğrafı')
  expect(await screen.findByText(/Model yüklenemedi/)).toBeInTheDocument()
  expect(screen.getByText('Ayrıntı: network')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Elle seç' })).toBeInTheDocument()
})

test('product mode calls removeBackground once and shows one card', async () => {
  const seg = fakeSegmenter([])
  setSegmenterForTests(seg)
  await start('Ürün fotoğrafı')
  expect(await screen.findAllByRole('group', { name: /^Parça/ })).toHaveLength(1)
  expect(seg.removeBackground).toHaveBeenCalledTimes(1)
  expect(seg.segmentClothes).not.toHaveBeenCalled()
})

test('Kaydet disabled until every checked card has a category', async () => {
  setSegmenterForTests(fakeSegmenter([]))
  await start('Ürün fotoğrafı')
  const [card] = await screen.findAllByRole('group', { name: /^Parça/ })
  const save = screen.getByRole('button', { name: 'Kaydet' })
  expect(save).toBeDisabled()
  await userEvent.selectOptions(within(card).getByLabelText('Ana kategori'), await categoryId('Çanta'))
  expect(save).toBeEnabled()
})

test('does not store the full original photo with each piece', async () => {
  setSegmenterForTests(mirrorPair())
  await start('Ayna fotoğrafı')
  const [top, bottom] = await screen.findAllByRole('group', { name: /^Parça/ })
  await userEvent.selectOptions(await within(bottom).findByLabelText('Alt başlık'), await categoryId('Jean'))
  await userEvent.selectOptions(await within(top).findByLabelText('Alt başlık'), await categoryId('Gömlek'))
  await userEvent.click(screen.getByRole('button', { name: 'Kaydet' }))
  await screen.findByText('2 parça dolabına eklendi')
  expect((await db.items.toArray()).map((i) => i.original)).toEqual([null, null])
})

test('a storage error while saving is reported, not swallowed', async () => {
  setSegmenterForTests(mirrorPair())
  vi.spyOn(db.items, 'add').mockRejectedValueOnce(new Error('QuotaExceededError'))
  await start('Ayna fotoğrafı')
  await screen.findAllByRole('group', { name: /^Parça/ })
  await userEvent.click(screen.getByRole('button', { name: 'Kaydet' }))
  expect(await screen.findByText(/Kaydedilemedi/)).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Kaydet' })).toBeInTheDocument()
})
