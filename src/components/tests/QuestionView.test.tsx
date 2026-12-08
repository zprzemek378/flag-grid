import { fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { Country, getCountry, type CountryInfo } from '@/constants/countries'
import { QuestionType, getQuestionTypeDefinition } from '@/constants/tests'
import type { Question } from '@/helpers/testSession'
import type { WorldMapState } from '@/hooks/useWorldMap'
import { FAKE_MAP, mockElementSize, preferReducedMotion } from '@/test/fakeWorldMap'
import { renderWithProviders, tr } from '@/test/render'

import { QuestionView } from './QuestionView'

const mapState: WorldMapState = { status: 'ready', map: FAKE_MAP }

vi.mock('@/hooks/useWorldMap', () => ({ useWorldMap: () => mapState }))

const poland = getCountry(Country.Poland)
const germany = getCountry(Country.Germany)

function question(type: QuestionType, country: CountryInfo = poland): Question {
  return { id: `${type}:${country.code}`, type, country }
}

function renderQuestion(type: QuestionType, country: CountryInfo = poland) {
  const onAnswer = vi.fn()

  renderWithProviders(
    <QuestionView
      question={question(type, country)}
      runCountryCodes={['PL', 'DE']}
      onAnswer={onAnswer}
    />,
  )

  return { onAnswer }
}

async function answer(text: string) {
  const input = screen.getByPlaceholderText(tr('tests.answerPlaceholder'))

  if (text) {
    await userEvent.type(input, text)
  }

  await userEvent.click(screen.getByRole('button', { name: tr('tests.check') }))
}

function resultBox() {
  return screen.getByText(tr('tests.correctAnswer')).parentElement!
}

function prompt(type: QuestionType) {
  return getQuestionTypeDefinition(type).prompt.pl
}

describe('QuestionView', () => {
  beforeEach(() => {
    mockElementSize()
    preferReducedMotion()
  })

  describe('country from flag', () => {
    it('shows the flag and focuses the answer field', () => {
      renderQuestion(QuestionType.CountryFromFlag)

      expect(screen.getByText(prompt(QuestionType.CountryFromFlag))).toBeInTheDocument()
      expect(screen.getByRole('img')).toHaveAttribute('src', 'https://flagsapi.com/PL/flat/64.png')
      expect(screen.getByPlaceholderText(tr('tests.answerPlaceholder'))).toHaveFocus()
    })

    it('accepts a correct answer in any language and moves on', async () => {
      const { onAnswer } = renderQuestion(QuestionType.CountryFromFlag)

      await answer('poland')

      expect(screen.getByText(tr('tests.resultCorrect'))).toBeInTheDocument()
      expect(screen.queryByText(tr('tests.answerFits'))).toBeNull()

      await userEvent.click(screen.getByRole('button', { name: tr('tests.next') }))

      expect(onAnswer).toHaveBeenCalledWith(true)
    })

    it('submits with Enter and continues with Enter', async () => {
      const { onAnswer } = renderQuestion(QuestionType.CountryFromFlag)

      await userEvent.type(screen.getByPlaceholderText(tr('tests.answerPlaceholder')), 'Polska{Enter}')

      expect(screen.getByRole('button', { name: tr('tests.next') })).toHaveFocus()

      await userEvent.keyboard('{Enter}')

      expect(onAnswer).toHaveBeenCalledWith(true)
    })

    it('shows the flag of the country that was named instead', async () => {
      const { onAnswer } = renderQuestion(QuestionType.CountryFromFlag)

      await answer('Szwecja')

      expect(screen.getByText(tr('tests.resultIncorrect'))).toBeInTheDocument()
      expect(screen.getByText(tr('tests.yourAnswer', { answer: 'Szwecja' }))).toBeInTheDocument()
      expect(within(resultBox()).getByText('Polska')).toBeInTheDocument()

      const fits = screen.getByText(tr('tests.answerFits')).nextElementSibling as HTMLElement

      expect(within(fits).getByRole('img', { name: 'Szwecja' })).toHaveAttribute(
        'src',
        'https://flagsapi.com/SE/flat/64.png',
      )
      expect(within(fits).getByText('Szwecja')).toBeInTheDocument()

      await userEvent.click(screen.getByRole('button', { name: tr('tests.next') }))

      expect(onAnswer).toHaveBeenCalledWith(false)
    })

    it('shows nothing extra for a name that is no country', async () => {
      renderQuestion(QuestionType.CountryFromFlag)

      await answer('Atlantyda')

      expect(screen.getByText(tr('tests.resultIncorrect'))).toBeInTheDocument()
      expect(screen.queryByText(tr('tests.answerFits'))).toBeNull()
    })

    it('records an empty answer as wrong and shows a dash', async () => {
      renderQuestion(QuestionType.CountryFromFlag)

      await answer('')

      expect(screen.getByText(tr('tests.yourAnswer', { answer: '—' }))).toBeInTheDocument()
    })
  })

  describe('country from capital', () => {
    it('shows the capital and, on a miss, the capital of the named country', async () => {
      renderQuestion(QuestionType.CountryFromCapital)

      expect(screen.getByText('Warszawa')).toBeInTheDocument()

      await answer('Szwecja')

      const fits = screen.getByText(tr('tests.answerFits')).nextElementSibling as HTMLElement

      expect(within(fits).getByText('Sztokholm')).toBeInTheDocument()
      expect(within(fits).getByText('Szwecja')).toBeInTheDocument()
    })
  })

  describe('capital from country', () => {
    it('accepts the capital, also in the native form', async () => {
      renderQuestion(QuestionType.CapitalFromCountry, getCountry(Country.Austria))

      await answer('Wien')

      expect(screen.getByText(tr('tests.resultCorrect'))).toBeInTheDocument()
    })

    it('says whose capital the wrong answer is', async () => {
      renderQuestion(QuestionType.CapitalFromCountry, germany)

      await answer('Amsterdam')

      expect(within(resultBox()).getByText('Berlin')).toBeInTheDocument()

      const fits = screen.getByText(tr('tests.answerFits')).nextElementSibling as HTMLElement

      expect(within(fits).getByText('Holandia')).toBeInTheDocument()
      expect(within(fits).getByText('Amsterdam')).toBeInTheDocument()
    })

    it('does not match a country name when a capital is asked for', async () => {
      renderQuestion(QuestionType.CapitalFromCountry, germany)

      await answer('Holandia')

      expect(screen.queryByText(tr('tests.answerFits'))).toBeNull()
    })
  })

  describe('flag from country', () => {
    it('reveals the flag and lets the person judge themselves', async () => {
      const { onAnswer } = renderQuestion(QuestionType.FlagFromCountry)

      expect(screen.queryByRole('img')).toBeNull()
      expect(screen.queryByPlaceholderText(tr('tests.answerPlaceholder'))).toBeNull()

      await userEvent.click(screen.getByRole('button', { name: tr('tests.reveal') }))

      expect(screen.getByRole('img', { name: 'Polska' })).toBeInTheDocument()
      expect(screen.getByRole('group', { name: tr('tests.selfAssessLabel') })).toBeInTheDocument()

      await userEvent.click(screen.getByRole('button', { name: tr('tests.didNotKnow') }))

      expect(onAnswer).toHaveBeenCalledWith(false)
    })

    it('records "I knew it" as correct, with the arrow keys and Enter', async () => {
      const { onAnswer } = renderQuestion(QuestionType.FlagFromCountry)

      await userEvent.click(screen.getByRole('button', { name: tr('tests.reveal') }))

      expect(screen.getByRole('button', { name: tr('tests.knew') })).toHaveFocus()

      await userEvent.keyboard('{ArrowRight}{ArrowLeft}{Enter}')

      expect(onAnswer).toHaveBeenCalledWith(true)
    })
  })

  describe('country from map', () => {
    it('highlights the country on the map', () => {
      renderQuestion(QuestionType.CountryFromMap)

      expect(document.querySelector('path[data-code="PL"]')).toHaveAttribute('data-mark', 'target')
      expect(screen.getByPlaceholderText(tr('tests.answerPlaceholder'))).toBeInTheDocument()
    })

    it('turns the answer green when right', async () => {
      renderQuestion(QuestionType.CountryFromMap)

      await answer('Polska')

      expect(document.querySelector('path[data-code="PL"]')).toHaveAttribute('data-mark', 'correct')
    })

    it('shows the named country in red when wrong', async () => {
      renderQuestion(QuestionType.CountryFromMap)

      await answer('Niemcy')

      expect(document.querySelector('path[data-code="PL"]')).toHaveAttribute('data-mark', 'correct')
      expect(document.querySelector('path[data-code="DE"]')).toHaveAttribute('data-mark', 'wrong')
      expect(screen.getByText(tr('tests.answerFitsMapLegend'))).toBeInTheDocument()
    })
  })

  describe('find the country on the map', () => {
    it('shows the name and asks for a pick before checking', async () => {
      renderQuestion(QuestionType.MapFromCountry)

      expect(screen.getByText('Polska')).toBeInTheDocument()
      expect(screen.queryByPlaceholderText(tr('tests.answerPlaceholder'))).toBeNull()

      await userEvent.click(screen.getByRole('button', { name: tr('tests.check') }))

      expect(screen.getByText(tr('tests.mapPick.pickFirst'))).toBeInTheDocument()
    })

    it('marks the pick, and a correct pick turns green', async () => {
      const { onAnswer } = renderQuestion(QuestionType.MapFromCountry)
      const target = document.querySelector('path[data-code="PL"]')!

      fireEvent.pointerDown(target, { pointerId: 1, button: 0, clientX: 5, clientY: 5 })
      fireEvent.pointerUp(target, { pointerId: 1, clientX: 5, clientY: 5 })

      expect(target).toHaveAttribute('data-mark', 'selected')

      await userEvent.click(screen.getByRole('button', { name: tr('tests.check') }))

      expect(screen.getByText(tr('tests.resultCorrect'))).toBeInTheDocument()
      expect(document.querySelector('path[data-code="PL"]')).toHaveAttribute('data-mark', 'correct')

      await userEvent.click(screen.getByRole('button', { name: tr('tests.next') }))

      expect(onAnswer).toHaveBeenCalledWith(true)
    })

    it('names a wrong pick only after checking', async () => {
      const { onAnswer } = renderQuestion(QuestionType.MapFromCountry)
      const germanyShape = document.querySelector('path[data-code="DE"]')!

      fireEvent.pointerDown(germanyShape, { pointerId: 1, button: 0, clientX: 5, clientY: 5 })
      fireEvent.pointerUp(germanyShape, { pointerId: 1, clientX: 5, clientY: 5 })

      // Picking must not give the name away.
      expect(screen.queryByText(/Niemcy/)).toBeNull()

      await userEvent.keyboard('{Enter}')

      expect(screen.getByText(tr('tests.resultIncorrect'))).toBeInTheDocument()
      expect(screen.getByText(tr('tests.mapPick.yourPick', { country: 'Niemcy' }))).toBeInTheDocument()
      expect(document.querySelector('path[data-code="DE"]')).toHaveAttribute('data-mark', 'wrong')
      expect(document.querySelector('path[data-code="PL"]')).toHaveAttribute('data-mark', 'correct')

      // The map is read-only now.
      fireEvent.pointerDown(document.querySelector('path[data-code="PL"]')!, {
        pointerId: 2,
        button: 0,
      })
      fireEvent.pointerUp(document.querySelector('path[data-code="PL"]')!, { pointerId: 2 })
      expect(document.querySelector('path[data-code="DE"]')).toHaveAttribute('data-mark', 'wrong')

      await userEvent.click(screen.getByRole('button', { name: tr('tests.next') }))

      expect(onAnswer).toHaveBeenCalledWith(false)
    })

    it('does not confirm with Enter before anything is picked', async () => {
      renderQuestion(QuestionType.MapFromCountry)

      await userEvent.keyboard('{Enter}')

      expect(screen.queryByText(tr('tests.resultIncorrect'))).toBeNull()
      expect(screen.getByRole('button', { name: tr('tests.check') })).toBeInTheDocument()
    })
  })
})
