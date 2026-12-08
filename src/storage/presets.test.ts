import { describe, expect, it } from 'vitest'

import { STORAGE_KEYS } from './localStorage'
import { readStoredPresets, writeStoredPresets } from './presets'

const KNOWN = new Set(['PL', 'DE'])

function store(value: unknown) {
  localStorage.setItem(STORAGE_KEYS.presets, JSON.stringify(value))
}

describe('stored presets', () => {
  it('returns an empty list when nothing valid is stored', () => {
    expect(readStoredPresets(KNOWN)).toEqual([])

    store({ not: 'a list' })
    expect(readStoredPresets(KNOWN)).toEqual([])
  })

  it('round-trips presets, including the review origin', () => {
    const presets = [
      {
        id: 'a',
        name: 'A',
        countries: ['PL'],
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-02T00:00:00.000Z',
        review: { source: 'Europa' },
      },
    ]

    writeStoredPresets(presets)

    expect(readStoredPresets(KNOWN)).toEqual(presets)
  })

  it('drops malformed entries and unknown country codes', () => {
    store([
      { id: 'ok', name: 'Ok', countries: ['PL', 'XX', 'DE'] },
      { id: 1, name: 'bad id', countries: [] },
      { id: 'x', name: 'bad countries', countries: 'PL' },
      { id: 'y', name: 'bad code', countries: ['PL', 3] },
      null,
      'text',
    ])

    const presets = readStoredPresets(KNOWN)

    expect(presets.map((preset) => preset.id)).toEqual(['ok'])
    expect(presets[0].countries).toEqual(['PL', 'DE'])
  })

  it('fills in missing timestamps', () => {
    store([{ id: 'a', name: 'A', countries: [], createdAt: '2026-03-03T00:00:00.000Z' }])

    const [preset] = readStoredPresets(KNOWN)

    expect(preset.updatedAt).toBe('2026-03-03T00:00:00.000Z')

    store([{ id: 'b', name: 'B', countries: [] }])

    const [fresh] = readStoredPresets(KNOWN)

    expect(Date.parse(fresh.createdAt)).not.toBeNaN()
    expect(Date.parse(fresh.updatedAt)).not.toBeNaN()
  })

  it('keeps a review origin only when it is well formed', () => {
    store([
      { id: 'a', name: 'A', countries: [], review: { source: 'Europa' } },
      { id: 'b', name: 'B', countries: [], review: { source: 5 } },
      { id: 'c', name: 'C', countries: [], review: 'Europa' },
    ])

    expect(readStoredPresets(KNOWN).map((preset) => preset.review)).toEqual([
      { source: 'Europa' },
      undefined,
      undefined,
    ])
  })
})
