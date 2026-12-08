import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  STORAGE_KEYS,
  readStoredJson,
  readStoredString,
  writeStoredJson,
  writeStoredString,
} from './localStorage'

describe('localStorage accessors', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('round-trips strings and JSON', () => {
    writeStoredString('k', 'v')
    writeStoredJson('j', { a: [1, 2] })

    expect(readStoredString('k')).toBe('v')
    expect(readStoredJson('j')).toEqual({ a: [1, 2] })
  })

  it('returns null for missing keys and invalid JSON', () => {
    localStorage.setItem('broken', '{nope')

    expect(readStoredString('missing')).toBeNull()
    expect(readStoredJson('missing')).toBeNull()
    expect(readStoredJson('broken')).toBeNull()
  })

  it('never throws when storage is denied', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('denied')
    })

    expect(readStoredString('k')).toBeNull()
    expect(readStoredJson('k')).toBeNull()
    expect(() => writeStoredString('k', 'v')).not.toThrow()
    expect(() => writeStoredJson('k', [1])).not.toThrow()
  })

  it('namespaces every key and keeps them unique', () => {
    const keys = Object.values(STORAGE_KEYS)

    expect(new Set(keys).size).toBe(keys.length)

    for (const key of keys) {
      expect(key.startsWith('flag-grid.')).toBe(true)
    }
  })

  it('keeps the theme key in sync with the bootstrap script in index.html', async () => {
    const { readFileSync } = await import('node:fs')

    expect(readFileSync('index.html', 'utf8')).toContain(STORAGE_KEYS.theme)
  })
})
