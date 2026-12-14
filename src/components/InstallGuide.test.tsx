import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { InstallGuide } from './InstallGuide'

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
const ANDROID = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Mobile Safari/537.36'

function env(ua: string, standalone: boolean) {
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(ua)
  window.matchMedia = vi.fn().mockReturnValue({ matches: standalone }) as unknown as typeof window.matchMedia
}

beforeEach(() => localStorage.clear())
afterEach(() => vi.restoreAllMocks())

test('shows on iPhone Safari when not installed, and can be dismissed for good', async () => {
  env(IPHONE, false)
  const { unmount } = render(<InstallGuide />)
  expect(screen.getByRole('dialog', { name: 'Ana ekrana ekle' })).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Anladım' }))
  expect(screen.queryByRole('dialog')).toBeNull()
  unmount()
  render(<InstallGuide />)
  expect(screen.queryByRole('dialog')).toBeNull()
})

test('hidden when already installed or not on iOS', () => {
  env(IPHONE, true)
  const { unmount } = render(<InstallGuide />)
  expect(screen.queryByRole('dialog')).toBeNull()
  unmount()
  env(ANDROID, false)
  render(<InstallGuide />)
  expect(screen.queryByRole('dialog')).toBeNull()
})
