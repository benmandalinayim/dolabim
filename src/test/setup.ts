import 'fake-indexeddb/auto'
import { Blob as NodeBlob, File as NodeFile } from 'node:buffer'

// jsdom's Blob cannot be structured-cloned into fake-indexeddb (it comes back
// as a plain object). Node's Blob can, and has arrayBuffer(), like browsers.
globalThis.Blob = NodeBlob as unknown as typeof Blob
globalThis.File = NodeFile as unknown as typeof File
import '@testing-library/jest-dom/vitest'
import { afterEach } from 'vitest'
import { cleanup } from '@testing-library/react'

afterEach(() => cleanup())

// Blobs round-tripped through fake-indexeddb are plain objects; Node's
// createObjectURL rejects them, so tests use a stub.
let blobUrlCount = 0
URL.createObjectURL = () => `blob:test/${blobUrlCount++}`
URL.revokeObjectURL = () => {}

if (typeof globalThis.ImageData === 'undefined') {
  class ImageDataPolyfill {
    data: Uint8ClampedArray
    width: number
    height: number
    colorSpace = 'srgb' as const
    constructor(a: Uint8ClampedArray | number, b: number, c?: number) {
      if (typeof a === 'number') {
        this.width = a
        this.height = b
        this.data = new Uint8ClampedArray(a * b * 4)
      } else {
        this.data = a
        this.width = b
        this.height = c ?? a.length / 4 / b
      }
    }
  }
  globalThis.ImageData = ImageDataPolyfill as unknown as typeof ImageData
}

// jsdom has no canvas; components guard against a null context.
HTMLCanvasElement.prototype.getContext = (() => null) as unknown as HTMLCanvasElement['getContext']
