import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import { QuestionType } from '@/constants/tests'
import { STORAGE_KEYS } from '@/storage/localStorage'
import { renderWithProviders, tr } from '@/test/render'

import { TestsPage } from './TestsPage'

function setupStorage(countries: string[]) {
  localStorage.setItem(STORAGE_KEYS.selectedCountries, JSON.stringify(countries))
  localStorage.setItem(
    STORAGE_KEYS.testQuestionTypes,
    JSON.stringify([QuestionType.CapitalFromCountry]),
  )
}

async function answer(text: string) {
  await userEvent.type(screen.getByPlaceholderText(tr('tests.answerPlaceholder')), text)
  await userEvent.click(screen.getByRole('button', { name: tr('tests.check') }))
  await userEvent.click(screen.getByRole('button', { name: tr('tests.next') }))
}

describe('TestsPage', () => {
  it('runs a test from the setup and returns to it', async () => {
    setupStorage(['PL'])
    renderWithProviders(<TestsPage />)

    expect(screen.getByText(tr('tests.intro'))).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: tr('tests.setup.start') }))

    expect(screen.queryByText(tr('tests.intro'))).toBeNull()
    expect(screen.getByText('Polska')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: tr('tests.abort') }))

    expect(screen.getByText(tr('tests.intro'))).toBeInTheDocument()
  })

  it('practises the mistakes in a fresh run, then lists the review preset in setup', async () => {
    setupStorage(['PL'])
    renderWithProviders(<TestsPage />)

    await userEvent.click(screen.getByRole('button', { name: tr('tests.setup.start') }))
    await answer('Kraków')
    await answer('Warszawa')

    await userEvent.click(
      screen.getByRole('button', { name: tr('tests.finished.practiseMistakes', { count: 1 }) }),
    )

    // A brand-new session: round 1, nothing answered yet.
    expect(screen.getByText(tr('tests.round', { round: 1 }))).toBeInTheDocument()
    expect(screen.getByText(tr('tests.stats.answers', { count: 0 }))).toBeInTheDocument()

    // Miss again: the second review keeps the original source in its name.
    await answer('Gdańsk')
    await answer('Warszawa')

    const names = JSON.parse(localStorage.getItem(STORAGE_KEYS.presets) ?? '[]').map(
      (preset: { name: string }) => preset.name,
    )

    expect(names).toHaveLength(2)

    // Both runs may end within the same minute, so the second name can carry
    // a " (2)" suffix; the source is the original one either way.
    expect(names).toEqual([
      expect.stringMatching(/ · \[bieżący wybór\]$/),
      expect.stringMatching(/ · \[bieżący wybór\]( \(2\))?$/),
    ])

    await userEvent.click(screen.getByRole('button', { name: tr('tests.finished.settings') }))

    const group = screen.getByText(tr('presets.reviewGroup')).parentElement!

    expect(within(group).getAllByRole('button')).toHaveLength(2)
  })
})
