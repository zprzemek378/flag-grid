import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { Country, getCountry } from '@/constants/countries'
import { QuestionType } from '@/constants/tests'
import { STORAGE_KEYS } from '@/storage/localStorage'
import { renderWithProviders, tr } from '@/test/render'

import { TestRunner } from './TestRunner'

const poland = getCountry(Country.Poland)
const germany = getCountry(Country.Germany)

function renderRunner(countries = [poland], source = 'Bałkany') {
  const onExit = vi.fn()
  const onPracticeMistakes = vi.fn()

  renderWithProviders(
    <TestRunner
      countries={countries}
      types={[QuestionType.CapitalFromCountry]}
      source={source}
      onExit={onExit}
      onPracticeMistakes={onPracticeMistakes}
    />,
  )

  return { onExit, onPracticeMistakes }
}

/** Answers the current capital question right or wrong, then moves on. */
async function answerCurrent(correct: boolean) {
  const name = screen.getByText(/^(Polska|Niemcy)$/).textContent
  const capital = name === 'Polska' ? 'Warszawa' : 'Berlin'

  await userEvent.type(
    screen.getByPlaceholderText(tr('tests.answerPlaceholder')),
    correct ? capital : 'nie wiem',
  )
  await userEvent.click(screen.getByRole('button', { name: tr('tests.check') }))
  await userEvent.click(screen.getByRole('button', { name: tr('tests.next') }))
}

function storedPresets() {
  return JSON.parse(localStorage.getItem(STORAGE_KEYS.presets) ?? '[]')
}

describe('TestRunner', () => {
  it('shows the round, progress and counters', async () => {
    renderRunner([poland, germany])

    expect(screen.getByText(tr('tests.round', { round: 1 }))).toBeInTheDocument()
    expect(screen.getByText(tr('tests.progress', { mastered: 0, total: 2 }))).toBeInTheDocument()

    await answerCurrent(false)

    expect(screen.getByText(tr('tests.stats.answers', { count: 1 }))).toBeInTheDocument()
    expect(screen.getByText(tr('tests.stats.incorrect', { count: 1 }))).toBeInTheDocument()

    await answerCurrent(true)

    expect(screen.getByText(tr('tests.round', { round: 2 }))).toBeInTheDocument()
    expect(screen.getByText(tr('tests.progress', { mastered: 1, total: 2 }))).toBeInTheDocument()
  })

  it('lets the person stop', async () => {
    const { onExit } = renderRunner()

    await userEvent.click(screen.getByRole('button', { name: tr('tests.abort') }))

    expect(onExit).toHaveBeenCalledOnce()
  })

  it('finishes without a review preset when nothing was missed', async () => {
    renderRunner()

    await answerCurrent(true)

    expect(screen.getByRole('heading', { name: tr('tests.finished.title') })).toBeInTheDocument()
    expect(screen.getByText(tr('tests.finished.noMistakes'))).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Powtórz błędy/ })).toBeNull()
    expect(storedPresets()).toEqual([])
  })

  it('saves the missed countries as a review preset named after the date and source', async () => {
    renderRunner([poland, germany])

    await answerCurrent(false)
    await answerCurrent(true)
    await answerCurrent(true)

    const presets = storedPresets()

    expect(presets).toHaveLength(1)
    expect(presets[0].name).toMatch(/^Do powtórki \d{4}-\d{2}-\d{2} \d{2}:\d{2} · Bałkany$/)
    expect(presets[0].countries).toHaveLength(1)
    expect(presets[0].review).toEqual({ source: 'Bałkany' })

    expect(
      screen.getByText(tr('tests.finished.reviewPreset', { name: presets[0].name, count: 1 })),
    ).toBeInTheDocument()
    expect(screen.getByText(tr('tests.finished.mistakes'))).toBeInTheDocument()
  })

  it('offers to practise the mistakes right away', async () => {
    const { onPracticeMistakes } = renderRunner()

    await answerCurrent(false)
    await answerCurrent(true)

    await userEvent.click(
      screen.getByRole('button', { name: tr('tests.finished.practiseMistakes', { count: 1 }) }),
    )

    expect(onPracticeMistakes).toHaveBeenCalledWith(
      expect.objectContaining({ countries: ['PL'], review: { source: 'Bałkany' } }),
    )
  })

  it('saves a new preset for every finished run, without overwriting', async () => {
    renderRunner()

    await answerCurrent(false)
    await answerCurrent(true)
    await userEvent.click(screen.getByRole('button', { name: tr('tests.finished.restart') }))

    // The note belongs to the previous run.
    expect(screen.queryByText(/zapisano jako preset/)).toBeNull()

    await answerCurrent(false)
    await answerCurrent(true)

    const names = storedPresets().map((preset: { name: string }) => preset.name)

    expect(names).toHaveLength(2)
    expect(new Set(names).size).toBe(2)
  })

  it('goes back to the settings from the summary', async () => {
    const { onExit } = renderRunner()

    await answerCurrent(true)
    await userEvent.click(screen.getByRole('button', { name: tr('tests.finished.settings') }))

    expect(onExit).toHaveBeenCalledOnce()
  })
})
