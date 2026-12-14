export type Device = 'webgpu' | 'wasm'

/**
 * Lazily created model pipeline that prefers WebGPU and permanently drops to
 * WASM if WebGPU fails either while loading or while running.
 */
export function devicePipeline<P>(create: (device: Device) => Promise<P>, hasGpu: boolean) {
  let device: Device = hasGpu ? 'webgpu' : 'wasm'
  let pipe: Promise<P> | null = null

  const get = (): Promise<P> => {
    pipe ??= create(device).catch((err) => {
      if (device === 'wasm') throw err
      device = 'wasm'
      return create('wasm')
    })
    return pipe
  }

  return {
    async run<R>(fn: (p: P) => Promise<R>): Promise<R> {
      const before = device
      try {
        return await fn(await get())
      } catch (err) {
        if (before === 'webgpu' && device === 'webgpu') {
          device = 'wasm'
          pipe = null
          return fn(await get())
        }
        if (device === 'wasm') pipe = null
        throw err
      }
    },
  }
}
