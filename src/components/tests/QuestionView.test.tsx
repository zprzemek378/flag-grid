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
    it('reveals with Enter, then records "I knew it" with Enter', async () => {
      const { onAnswer } = renderQuestion(QuestionType.FlagFromCountry)

      expect(screen.queryByRole('img')).toBeNull()
      expect(screen.queryByPlaceholderText(tr('tests.answerPlaceholder'))).toBeNull()

      await userEvent.keyboard('{Enter}')

      expect(screen.getByRole('img', { name: 'Polska' })).toBeInTheDocument()
      expect(onAnswer).not.toHaveBeenCalled()

      const pad = screen.getByRole('group', { name: tr('tests.selfAssessLabel') })

      expect(pad.querySelector('[data-slot="center"]')).toHaveTextContent(tr('tests.knew'))
      expect(pad.querySelector('[data-slot="down"]')).toHaveTextContent(tr('tests.didNotKnow'))

      // Arrows without a slot do nothing.
      await userEvent.keyboard('{ArrowLeft}{ArrowRight}{ArrowUp}')
      expect(onAnswer).not.toHaveBeenCalled()

      await userEvent.keyboard('{Enter}')

      expect(onAnswer).toHaveBeenCalledOnce()
      expect(onAnswer).toHaveBeenCalledWith(true)
    })

    it.each(['{ArrowDown}', 's'])('records "I did not know" with %s', async (key) => {
      const { onAnswer } = renderQuestion(QuestionType.FlagFromCountry)

      await userEvent.click(screen.getByRole('button', { name: tr('tests.reveal') }))
      await userEvent.keyboard(key)

      expect(onAnswer).toHaveBeenCalledWith(false)
    })

    it('answers once per press', async () => {
      const { onAnswer } = renderQuestion(QuestionType.FlagFromCountry)

      await userEvent.keyboard('{Enter}')
      await userEvent.click(screen.getByRole('button', { name: tr('tests.didNotKnow') }))

      expect(onAnswer).toHaveBeenCalledTimes(1)
      expect(onAnswer).toHaveBeenCalledWith(false)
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
    function tapShape(code: string, pointerId = 1) {
      const shape = document.querySelector(`path[data-code="${code}"]`)!

      fireEvent.pointerDown(shape, { pointerId, button: 0, clientX: 5, clientY: 5 })
      fireEvent.pointerUp(shape, { pointerId, clientX: 5, clientY: 5 })
    }

    it('shows the name and no check button', () => {
      renderQuestion(QuestionType.MapFromCountry)

      expect(screen.getByText('Polska')).toBeInTheDocument()
      expect(screen.queryByPlaceholderText(tr('tests.answerPlaceholder'))).toBeNull()
      expect(screen.queryByRole('button', { name: tr('tests.check') })).toBeNull()
      expect(screen.getByText(tr('tests.mapPick.hint'))).toBeInTheDocument()
    })

    it('answers as soon as a country is tapped, then Enter moves on', async () => {
      const { onAnswer } = renderQuestion(QuestionType.MapFromCountry)

      tapShape('PL')

      expect(screen.getByText(tr('tests.resultCorrect'))).toBeInTheDocument()
      expect(document.querySelector('path[data-code="PL"]')).toHaveAttribute('data-mark', 'correct')
      expect(onAnswer).not.toHaveBeenCalled()

      await userEvent.keyboard('{Enter}')

      expect(onAnswer).toHaveBeenCalledOnce()
      expect(onAnswer).toHaveBeenCalledWith(true)
    })

    it('names a wrong pick, and the map is read-only after', async () => {
      const { onAnswer } = renderQuestion(QuestionType.MapFromCountry)

      tapShape('DE')

      expect(screen.getByText(tr('tests.resultIncorrect'))).toBeInTheDocument()
      expect(screen.getByText(tr('tests.mapPick.yourPick', { country: 'Niemcy' }))).toBeInTheDocument()
      expect(document.querySelector('path[data-code="DE"]')).toHaveAttribute('data-mark', 'wrong')
      expect(document.querySelector('path[data-code="PL"]')).toHaveAttribute('data-mark', 'correct')

      tapShape('PL', 2)
      expect(document.querySelector('path[data-code="DE"]')).toHaveAttribute('data-mark', 'wrong')
      expect(screen.getByText(tr('tests.resultIncorrect'))).toBeInTheDocument()

      await userEvent.click(screen.getByRole('button', { name: tr('tests.next') }))

      expect(onAnswer).toHaveBeenCalledWith(false)
    })

    it('ignores Enter before anything is tapped', async () => {
      const { onAnswer } = renderQuestion(QuestionType.MapFromCountry)

      await userEvent.keyboard('{Enter}')

      expect(screen.queryByText(tr('tests.resultIncorrect'))).toBeNull()
      expect(onAnswer).not.toHaveBeenCalled()
    })

    it('does not answer when the map is only dragged', () => {
      renderQuestion(QuestionType.MapFromCountry)

      const shape = document.querySelector('path[data-code="DE"]')!

      fireEvent.pointerDown(shape, { pointerId: 1, button: 0, clientX: 100, clientY: 100 })
      fireEvent.pointerMove(shape, { pointerId: 1, clientX: 160, clientY: 140 })
      fireEvent.pointerUp(shape, { pointerId: 1, clientX: 160, clientY: 140 })

      expect(screen.queryByText(tr('tests.resultIncorrect'))).toBeNull()
    })
  })

  describe('choice questions', () => {
    function pad() {
      return screen.getByRole('group', { name: tr('tests.choiceLabel') })
    }

    /** slot → answer text, read off the pad. */
    function slots(): Record<string, string> {
      return Object.fromEntries(
        [...pad().querySelectorAll('button')].map((button) => [
          button.dataset.slot,
          button.lastElementChild?.textContent ?? '',
        ]),
      )
    }

    function slotButton(slot: string) {
      return pad().querySelector(`button[data-slot="${slot}"]`) as HTMLButtonElement
    }

    it('puts left- and right-hand traffic on ← and →, with key badges', () => {
      renderQuestion(QuestionType.DrivingSideFromCountry, getCountry(Country.UnitedKingdom))

      expect(screen.getByText(prompt(QuestionType.DrivingSideFromCountry))).toBeInTheDocument()
      expect(screen.getByText('Wielka Brytania')).toBeInTheDocument()
      expect(slots()).toEqual({ left: 'lewostronny', right: 'prawostronny' })
      expect(slotButton('left')).toHaveTextContent('← A')
      expect(slotButton('right')).toHaveAttribute('aria-keyshortcuts', 'ArrowRight D')
      expect(screen.getByText(tr('tests.padHint'))).toBeInTheDocument()
    })

    it('answers at once with an arrow, then moves on with Enter', async () => {
      const { onAnswer } = renderQuestion(QuestionType.DrivingSideFromCountry)

      await userEvent.keyboard('{ArrowRight}')

      expect(screen.getByText(tr('tests.resultCorrect'))).toBeInTheDocument()
      expect([...pad().querySelectorAll('button')].every((button) => button.disabled)).toBe(true)
      expect(onAnswer).not.toHaveBeenCalled()

      // More presses change nothing.
      await userEvent.keyboard('{ArrowLeft}')
      expect(screen.getByText(tr('tests.resultCorrect'))).toBeInTheDocument()

      await userEvent.keyboard('{Enter}')

      expect(onAnswer).toHaveBeenCalledOnce()
      expect(onAnswer).toHaveBeenCalledWith(true)
    })

    it.each([
      ['a', 'wrong'],
      ['A', 'wrong'],
      ['d', 'correct'],
    ])('takes W A S D as arrows (%s)', async (key, mark) => {
      renderQuestion(QuestionType.DrivingSideFromCountry)

      await userEvent.keyboard(key)

      const picked = key.toLowerCase() === 'a' ? 'left' : 'right'

      expect(slotButton(picked)).toHaveAttribute('data-mark', mark)
    })

    it('ignores keys without a slot', async () => {
      renderQuestion(QuestionType.DrivingSideFromCountry)

      await userEvent.keyboard('{ArrowUp}{ArrowDown}ws{Enter}x')

      expect(screen.queryByText(tr('tests.resultCorrect'))).toBeNull()
      expect(screen.queryByText(tr('tests.resultIncorrect'))).toBeNull()
    })

    it('ignores keys pressed with Ctrl, Alt or Meta', async () => {
      renderQuestion(QuestionType.DrivingSideFromCountry)

      await userEvent.keyboard('{Control>}{ArrowLeft}{/Control}{Alt>}a{/Alt}')

      expect(screen.queryByText(tr('tests.resultIncorrect'))).toBeNull()
    })

    it('marks a clicked wrong answer and the right one', async () => {
      const { onAnswer } = renderQuestion(QuestionType.DrivingSideFromCountry)

      await userEvent.click(screen.getByRole('button', { name: 'lewostronny' }))

      expect(screen.getByText(tr('tests.resultIncorrect'))).toBeInTheDocument()
      expect(slotButton('left')).toHaveAttribute('aria-pressed', 'true')
      expect(slotButton('left')).toHaveAttribute('data-mark', 'wrong')
      expect(slotButton('right')).toHaveAttribute('data-mark', 'correct')
      // Nothing else fits a driving side.
      expect(screen.queryByText(tr('tests.answerFits'))).toBeNull()

      await userEvent.click(screen.getByRole('button', { name: tr('tests.next') }))

      expect(onAnswer).toHaveBeenCalledWith(false)
    })

    it('fills all five slots with languages, one official', async () => {
      renderQuestion(QuestionType.LanguageFromCountry, getCountry(Country.Switzerland))

      const bySlot = slots()
      const official = ['niemiecki', 'francuski', 'włoski', 'retoromański']

      expect(Object.keys(bySlot).sort()).toEqual(['center', 'down', 'left', 'right', 'up'])
      expect(Object.values(bySlot).filter((label) => official.includes(label))).toHaveLength(1)

      const rightSlot = Object.keys(bySlot).find((slot) => official.includes(bySlot[slot]))!
      const key = { up: '{ArrowUp}', left: '{ArrowLeft}', center: '{Enter}', right: '{ArrowRight}', down: '{ArrowDown}' }[rightSlot]!

      await userEvent.keyboard(key)

      expect(screen.getByText(tr('tests.resultCorrect'))).toBeInTheDocument()
      expect(screen.getByText(tr('tests.choice.officialLanguages'))).toBeInTheDocument()
      expect(screen.getByText('niemiecki, francuski, włoski, retoromański')).toBeInTheDocument()
    })

    it('says where a wrongly picked language is official', async () => {
      renderQuestion(QuestionType.LanguageFromCountry, poland)

      const [slot, label] = Object.entries(slots()).find(([, text]) => text !== 'polski')!

      await userEvent.click(slotButton(slot))

      expect(screen.getByText(tr('tests.resultIncorrect'))).toBeInTheDocument()
      expect(screen.getByText(tr('tests.choice.officialLanguages')).nextElementSibling).toHaveTextContent(
        /^polski$/,
      )
      expect(
        screen.getByText(tr('tests.choice.otherLanguages', { languages: 'kaszubski, niemiecki' })),
      ).toBeInTheDocument()

      const fits = screen.getByText(tr('tests.answerFits')).nextElementSibling as HTMLElement

      expect(within(fits).getByText(label)).toBeInTheDocument()
    })

    it('puts "never a colony" on Enter and four powers on the arrows', async () => {
      renderQuestion(QuestionType.ColonialPowerFromCountry, getCountry(Country.Philippines))

      const bySlot = slots()

      expect(bySlot.center).toBe(tr('tests.choice.neverColonised'))
      expect(Object.keys(bySlot)).toHaveLength(5)

      const rightSlot = Object.keys(bySlot).find((slot) =>
        ['Hiszpania', 'Stany Zjednoczone'].includes(bySlot[slot]),
      )!

      await userEvent.click(slotButton(rightSlot))

      expect(screen.getByText(tr('tests.resultCorrect'))).toBeInTheDocument()
      expect(screen.getByText(tr('tests.choice.allPowers'))).toBeInTheDocument()
      expect(screen.getByText('Hiszpania → Stany Zjednoczone')).toBeInTheDocument()
    })

    it('answers "never a colony" with Enter', async () => {
      const { onAnswer } = renderQuestion(QuestionType.ColonialPowerFromCountry, getCountry(Country.Thailand))

      await userEvent.keyboard('{Enter}')

      expect(screen.getByText(tr('tests.resultCorrect'))).toBeInTheDocument()

      await userEvent.keyboard('{Enter}')

      expect(onAnswer).toHaveBeenCalledWith(true)
    })

    it('shows no hint for a wrong "never"', async () => {
      renderQuestion(QuestionType.ColonialPowerFromCountry, getCountry(Country.Angola))

      await userEvent.keyboard('{Enter}')

      expect(screen.getByText(tr('tests.resultIncorrect'))).toBeInTheDocument()
      expect(screen.queryByText(tr('tests.answerFits'))).toBeNull()
    })

    it('names other colonies of a wrongly picked power', async () => {
      renderQuestion(QuestionType.ColonialPowerFromCountry, getCountry(Country.Angola))

      const [slot, label] = Object.entries(slots()).find(
        ([, text]) => text !== 'Portugalia' && text !== tr('tests.choice.neverColonised'),
      )!

      await userEvent.click(slotButton(slot))

      const fits = screen.getByText(tr('tests.answerFits')).nextElementSibling as HTMLElement

      expect(fits).toHaveTextContent(label)
      expect(fits.textContent).not.toMatch(/Angola/)
    })
  })
})
