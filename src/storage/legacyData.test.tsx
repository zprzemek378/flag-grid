// Data saved by the first released version (before map questions and review
// presets) must keep working after an update. The fixtures below are written as
// that version wrote them — literal strings, not today's constants — so a
// rename in the code shows up here as a failing test.

import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { ALL_COUNTRY_CODES } from '@/constants/selectionTree'
import { QUESTION_TYPES } from '@/constants/tests'
import { tr } from '@/test/render'
import { Language } from '@/i18n/language'

import { STORAGE_KEYS } from './localStorage'
import { readStoredPresets } from './presets'

const LEGACY_PRESETS = [
  {
    id: 'p1',
    name: 'Skandynawia',
    countries: ['NO', 'SE', 'DK'],
    createdAt: '2026-05-01T10:00:00.000Z',
    updatedAt: '2026-05-02T10:00:00.000Z',
  },
  // Hand-edited or very early: no dates, and a code the app no longer knows.
  { id: 'p2', name: 'Stary', countries: ['PL', 'XX'] },
]

const LEGACY_QUESTION_TYPES = ['country-from-flag', 'capital-from-country']

function seedLegacyStorage() {
  const set = (key: string, value: unknown) =>
    localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value))

  set(STORAGE_KEYS.language, 'en')
  set(STORAGE_KEYS.theme, 'dark')
  set(STORAGE_KEYS.sidebarCollapsed, 'true')
  set(STORAGE_KEYS.selectedCountries, ['AT', 'PL'])
  set(STORAGE_KEYS.presets, LEGACY_PRESETS)
  set(STORAGE_KEYS.regionPanelCollapsed, 'false')
  set(STORAGE_KEYS.expandedRegionNodes, ['europe'])
  set(STORAGE_KEYS.cardFields, ['en', 'capital'])
  set(STORAGE_KEYS.hoverFields, ['code'])
  set(STORAGE_KEYS.testQuestionTypes, LEGACY_QUESTION_TYPES)
}

/** The router reads the address when its module loads, so load it afresh. */
async function renderAppAt(path: string) {
  window.history.pushState({}, '', path)
  vi.resetModules()

  const { default: App } = await import('@/App')

  render(<App />)
}

describe('data saved by the previous version', () => {
  it('reads old presets as the person’s own, filling in what is missing', () => {
    seedLegacyStorage()

    const presets = readStoredPresets(new Set(ALL_COUNTRY_CODES))

    expect(presets).toHaveLength(2)
    expect(presets[0]).toMatchObject({ ...LEGACY_PRESETS[0], review: undefined })
    expect(presets[1].countries).toEqual(['PL'])
    expect(presets[1].createdAt).toEqual(expect.any(String))
    expect(presets[1].review).toBeUndefined()
  })

  it('keeps the Flags tab settings', async () => {
    seedLegacyStorage()
    await renderAppAt('/flags')

    // Language, theme and the collapsed sidebar.
    expect(screen.getByRole('heading', { level: 1, name: 'Flags' })).toBeInTheDocument()
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(screen.getByRole('button', { name: tr('nav.open', {}, Language.En) })).toBeInTheDocument()

    // The selection and the card fields.
    expect(screen.getAllByRole('img').map((img) => img.getAttribute('alt')).sort()).toEqual([
      'Austria',
      'Poland',
    ])
    expect(screen.getByText('Vienna')).toBeInTheDocument()

    // Old presets sit with the own ones; there is no automatic group yet.
    expect(screen.getByRole('button', { name: /Skandynawia/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Stary/ })).toBeInTheDocument()
    expect(screen.queryByText(tr('presets.reviewGroup', {}, Language.En))).toBeNull()
  })

  it('keeps the chosen question types and leaves the new map ones unticked', async () => {
    seedLegacyStorage()
    await renderAppAt('/tests')

    for (const type of QUESTION_TYPES) {
      const checkbox = screen.getByLabelText(type.name.en)

      if (LEGACY_QUESTION_TYPES.includes(type.id)) {
        expect(checkbox).toBeChecked()
      } else {
        expect(checkbox).not.toBeChecked()
      }
    }

    // An old preset can be played, and a test starts normally.
    await userEvent.click(screen.getByRole('button', { name: 'Skandynawia (3)' }))
    await userEvent.click(screen.getByRole('button', { name: tr('tests.setup.start', {}, Language.En) }))

    expect(screen.getByText(tr('tests.round', { round: 1 }, Language.En))).toBeInTheDocument()
  })

  it('offers all question types, map ones included, to someone who never changed them', async () => {
    seedLegacyStorage()
    localStorage.removeItem(STORAGE_KEYS.testQuestionTypes)
    await renderAppAt('/tests')

    for (const type of QUESTION_TYPES) {
      expect(screen.getByLabelText(type.name.en)).toBeChecked()
    }
  })

  it('writes presets the previous version can still read after a rollback', async () => {
    localStorage.setItem(STORAGE_KEYS.selectedCountries, JSON.stringify(['PL']))
    localStorage.setItem(STORAGE_KEYS.testQuestionTypes, JSON.stringify(['capital-from-country']))
    await renderAppAt('/tests')

    // Finish a run with a mistake, which saves an automatic review preset.
    const input = () => screen.getByPlaceholderText(tr('tests.answerPlaceholder'))

    await userEvent.click(screen.getByRole('button', { name: tr('tests.setup.start') }))
    await userEvent.type(input(), 'Kraków{Enter}')
    await userEvent.keyboard('{Enter}')
    await userEvent.type(input(), 'Warszawa{Enter}')
    await userEvent.keyboard('{Enter}')

    const stored: unknown[] = JSON.parse(localStorage.getItem(STORAGE_KEYS.presets) ?? '[]')

    expect(stored).toHaveLength(1)

    // The previous version's validation, verbatim: extra fields are ignored.
    const legacyIsPreset = (value: unknown) => {
      if (typeof value !== 'object' || value === null) {
        return false
      }

      const preset = value as { id?: unknown; name?: unknown; countries?: unknown }

      return (
        typeof preset.id === 'string' &&
        typeof preset.name === 'string' &&
        Array.isArray(preset.countries) &&
        preset.countries.every((code) => typeof code === 'string')
      )
    }

    expect(stored.every(legacyIsPreset)).toBe(true)
    expect(within(document.body).getByText(tr('tests.finished.title'))).toBeInTheDocument()
  })
})
