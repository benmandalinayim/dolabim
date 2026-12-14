import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { expect, test } from 'vitest'
import { AppRoutes } from './App'

test('renders four nav links in order', async () => {
  render(<MemoryRouter initialEntries={['/']}><AppRoutes /></MemoryRouter>)
  const nav = screen.getByRole('navigation')
  const links = within(nav).getAllByRole('link').map((l) => l.textContent)
  expect(links).toEqual(['Dolabım', '+ Ekle', 'Kombin', 'Takvim'])
  expect(await screen.findByRole('heading', { level: 1, name: 'Dolabım' })).toBeInTheDocument()
})
