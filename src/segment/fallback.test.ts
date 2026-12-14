import { expect, test, vi } from 'vitest'
import { devicePipeline } from './fallback'

test('inference failing on webgpu rebuilds on wasm, retries once, and stays on wasm', async () => {
  const create = vi.fn(async (device: string) => device)
  const p = devicePipeline(create, true)
  const run = vi.fn(async (d: string) => {
    if (d === 'webgpu') throw new Error('unsupported op')
    return 'ok:' + d
  })
  expect(await p.run(run)).toBe('ok:wasm')
  expect(await p.run(run)).toBe('ok:wasm')
  expect(create.mock.calls.map((c) => c[0])).toEqual(['webgpu', 'wasm'])
})

test('creation failing on webgpu falls back to wasm', async () => {
  const create = vi.fn(async (device: string) => {
    if (device === 'webgpu') throw new Error('no adapter')
    return device
  })
  expect(await devicePipeline(create, true).run(async (d) => d)).toBe('wasm')
})

test('no gpu goes straight to wasm; a wasm failure is thrown and the next call recreates', async () => {
  const create = vi.fn(async (device: string) => device)
  const p = devicePipeline(create, false)
  await expect(p.run(async () => Promise.reject(new Error('boom')))).rejects.toThrow('boom')
  expect(await p.run(async (d) => d)).toBe('wasm')
  expect(create.mock.calls.map((c) => c[0])).toEqual(['wasm', 'wasm'])
})
