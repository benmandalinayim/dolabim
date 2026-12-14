import 'fake-indexeddb/auto'
import '@testing-library/jest-dom/vitest'
import { afterEach } from 'vitest'
import { cleanup } from '@testing-library/react'

afterEach(() => cleanup())

// Blobs round-tripped through fake-indexeddb are plain objects; Node's
// createObjectURL rejects them, so tests use a stub.
let blobUrlCount = 0
URL.createObjectURL = () => `blob:test/${blobUrlCount++}`
URL.revokeObjectURL = () => {}
