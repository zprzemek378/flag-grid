import { describe, expect, it } from 'vitest'

import type { CountryPreset } from '@/constants/presets'
import { Language } from '@/i18n/language'

import {
  buildReviewPresetName,
  collectReviewCountries,
  describeRunSource,
  splitPresets,
  uniquePresetName,
} from './reviewPreset'

function preset(overrides: Partial<CountryPreset>): CountryPreset {
  return {
    id: overrides.name ?? 'id',
    name: 'Preset',
    countries: ['PL'],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

describe('buildReviewPresetName', () => {
  const date = new Date(2026, 0, 5, 7, 3)

  it('puts the local date and time year-first, then the source', () => {
    expect(buildReviewPresetName(date, Language.Pl, 'Skandynawia')).toBe(
      'Do powtórki 2026-01-05 07:03 · Skandynawia',
    )
    expect(buildReviewPresetName(date, Language.En, '[current selection]')).toBe(
      'To review 2026-01-05 07:03 · [current selection]',
    )
  })

  it('sorts chronologically by name', () => {
    const earlier = buildReviewPresetName(new Date(2026, 8, 30, 23, 59), Language.Pl, 'x')
    const later = buildReviewPresetName(new Date(2026, 9, 1, 0, 0), Language.Pl, 'x')

    expect([later, earlier].sort()).toEqual([earlier, later])
  })
})

describe('describeRunSource', () => {
  it('tags the Flags tab selection in brackets, per language', () => {
    expect(describeRunSource(null, Language.Pl)).toBe('[bieżący wybór]')
    expect(describeRunSource(null, Language.En)).toBe('[current selection]')
  })

  it('names an ordinary preset', () => {
    expect(describeRunSource(preset({ name: 'Bałkany' }), Language.Pl)).toBe('Bałkany')
  })

  it('names the original source of a review preset, so names never nest', () => {
    const review = preset({
      name: 'Do powtórki 2026-01-05 07:03 · Bałkany',
      review: { source: 'Bałkany' },
    })

    expect(describeRunSource(review, Language.Pl)).toBe('Bałkany')
  })
})

describe('uniquePresetName', () => {
  it('keeps a free name', () => {
    expect(uniquePresetName('A', ['B'])).toBe('A')
  })

  it('adds the first free numeric suffix', () => {
    expect(uniquePresetName('A', ['A'])).toBe('A (2)')
    expect(uniquePresetName('A', ['A', 'A (2)', 'A (3)'])).toBe('A (4)')
    expect(uniquePresetName('A', ['A', 'A (3)'])).toBe('A (2)')
  })

  it('compares without case and surrounding space', () => {
    expect(uniquePresetName('Mine', ['  mine '])).toBe('Mine (2)')
  })
})

describe('collectReviewCountries', () => {
  it('de-duplicates and sorts', () => {
    expect(collectReviewCountries(['SE', 'PL', 'SE', 'DE'])).toEqual(['DE', 'PL', 'SE'])
    expect(collectReviewCountries([])).toEqual([])
  })
})

describe('splitPresets', () => {
  it('keeps own presets in stored order and puts reviews newest first', () => {
    const own1 = preset({ name: 'own1' })
    const own2 = preset({ name: 'own2' })
    const oldReview = preset({
      name: 'old',
      createdAt: '2026-01-01T00:00:00.000Z',
      review: { source: 'x' },
    })
    const newReview = preset({
      name: 'new',
      createdAt: '2026-02-01T00:00:00.000Z',
      review: { source: 'x' },
    })

    expect(splitPresets([oldReview, own1, newReview, own2])).toEqual({
      own: [own1, own2],
      review: [newReview, oldReview],
    })
  })

  it('does not reorder the input', () => {
    const list = [
      preset({ name: 'a', createdAt: '2026-01-01', review: { source: 'x' } }),
      preset({ name: 'b', createdAt: '2026-02-01', review: { source: 'x' } }),
    ]

    splitPresets(list)

    expect(list.map((item) => item.name)).toEqual(['a', 'b'])
  })
})
