import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { QUESTION_TYPES, QuestionType } from '@/constants/tests'
import { STORAGE_KEYS } from '@/storage/localStorage'
import { renderWithProviders, tr } from '@/test/render'

import { TestSetup } from './TestSetup'

const ALL_TYPES = QUESTION_TYPES.map((type) => type.id)

function seedPresets(presets: object[]) {
  localStorage.setItem(STORAGE_KEYS.presets, JSON.stringify(presets))
}

function renderSetup() {
  const onStart = vi.fn()

  renderWithProviders(<TestSetup onStart={onStart} />)

  return { onStart }
}

function startButton() {
  return screen.getByRole('button', { name: tr('tests.setup.start') })
}

describe('TestSetup', () => {
  it('starts from the Flags tab selection with every question type', async () => {
    localStorage.setItem(STORAGE_KEYS.selectedCountries, JSON.stringify(['PL', 'DE']))

    const { onStart } = renderSetup()

    expect(screen.getByRole('button', { name: `${tr('tests.setup.currentSelection')} (2)` })).toBeInTheDocument()
    expect(
      screen.getByText(tr('tests.setup.summary', { countries: 2, types: ALL_TYPES.length, questions: 2 * ALL_TYPES.length })),
    ).toBeInTheDocument()

    await userEvent.click(startButton())

    expect(onStart).toHaveBeenCalledWith(['PL', 'DE'], ALL_TYPES, '[bieżący wybór]')
  })

  it('lists every question type and remembers the choice', async () => {
    renderSetup()

    for (const type of QUESTION_TYPES) {
      expect(screen.getByLabelText(type.name.pl)).toBeChecked()
    }

    await userEvent.click(screen.getByLabelText(QUESTION_TYPES[0].name.pl))

    expect(JSON.parse(localStorage.getItem(STORAGE_KEYS.testQuestionTypes) ?? '[]')).not.toContain(
      QUESTION_TYPES[0].id,
    )
  })

  it('keeps question types in the kind order, whatever order they were ticked', async () => {
    localStorage.setItem(
      STORAGE_KEYS.testQuestionTypes,
      JSON.stringify([QuestionType.MapFromCountry, QuestionType.CountryFromFlag]),
    )
    localStorage.setItem(STORAGE_KEYS.selectedCountries, JSON.stringify(['PL']))

    const { onStart } = renderSetup()

    await userEvent.click(startButton())

    expect(onStart.mock.lastCall![1]).toEqual([QuestionType.CountryFromFlag, QuestionType.MapFromCountry])
  })

  it('cannot start without question types', async () => {
    localStorage.setItem(STORAGE_KEYS.testQuestionTypes, '[]')
    renderSetup()

    expect(startButton()).toBeDisabled()
    expect(screen.getByText(tr('tests.setup.pickTypes'))).toBeInTheDocument()
  })

  it('cannot start with an empty country set', () => {
    localStorage.setItem(STORAGE_KEYS.selectedCountries, '[]')
    renderSetup()

    expect(startButton()).toBeDisabled()
    expect(screen.getByText(tr('tests.setup.emptySet'))).toBeInTheDocument()
  })

  it('hints at presets when there are none', () => {
    renderSetup()

    expect(screen.getByText(tr('tests.setup.noPresets'))).toBeInTheDocument()
  })

  it('runs a preset and names it as the source', async () => {
    seedPresets([{ id: 'b', name: 'Bałkany', countries: ['RS', 'HR', 'BA'] }])

    const { onStart } = renderSetup()

    await userEvent.click(screen.getByRole('button', { name: 'Bałkany (3)' }))
    await userEvent.click(startButton())

    expect(onStart).toHaveBeenCalledWith(['RS', 'HR', 'BA'], ALL_TYPES, 'Bałkany')
  })

  it('lists automatic presets apart, newest first, and keeps their original source', async () => {
    seedPresets([
      { id: 'old', name: 'Do powtórki 1', countries: ['PL'], createdAt: '2026-01-01', review: { source: 'Bałkany' } },
      { id: 'own', name: 'Własny', countries: ['PL', 'DE'] },
      { id: 'new', name: 'Do powtórki 2', countries: ['DE'], createdAt: '2026-02-01', review: { source: '[bieżący wybór]' } },
    ])

    const { onStart } = renderSetup()
    const group = screen.getByText(tr('presets.reviewGroup')).parentElement!

    expect(within(group).getAllByRole('button').map((button) => button.textContent)).toEqual([
      'Do powtórki 2 (1)',
      'Do powtórki 1 (1)',
    ])
    expect(within(group).queryByRole('button', { name: /Własny/ })).toBeNull()

    await userEvent.click(within(group).getByRole('button', { name: 'Do powtórki 1 (1)' }))
    await userEvent.click(startButton())

    expect(onStart).toHaveBeenCalledWith(['PL'], ALL_TYPES, 'Bałkany')
  })

  it('shows the Daily kind and its description', () => {
    renderSetup()

    expect(screen.getByRole('button', { name: 'Codzienny' })).toBeInTheDocument()
  })
})
