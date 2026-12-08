import { screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { Country, getCountry } from '@/constants/countries'
import { QuestionType, getQuestionTypeDefinition } from '@/constants/tests'
import type { WorldMapState } from '@/hooks/useWorldMap'
import { FAKE_MAP } from '@/test/fakeWorldMap'
import { renderWithProviders, tr } from '@/test/render'

import { MistakeList } from './MistakeList'

const mapState: WorldMapState = { status: 'ready', map: FAKE_MAP }

vi.mock('@/hooks/useWorldMap', () => ({ useWorldMap: () => mapState }))

const poland = getCountry(Country.Poland)

function mistake(type: QuestionType, wrongCount = 1) {
  return { question: { id: `${type}:PL`, type, country: poland }, wrongCount }
}

function row(type: QuestionType) {
  return screen.getByText(getQuestionTypeDefinition(type).name.pl).closest('div')!.parentElement!
}

describe('MistakeList', () => {
  it('shows each mistake with its type and tally', () => {
    renderWithProviders(
      <MistakeList
        mistakes={[mistake(QuestionType.CountryFromFlag, 3), mistake(QuestionType.CapitalFromCountry)]}
      />,
    )

    expect(screen.getByText(tr('tests.mistakeCount', { count: 3 }))).toBeInTheDocument()
    expect(screen.getByText(tr('tests.mistakeCount', { count: 1 }))).toBeInTheDocument()
  })

  it.each([
    [QuestionType.CountryFromFlag, 'flag', 'name'],
    [QuestionType.FlagFromCountry, 'name', 'flag'],
    [QuestionType.CountryFromMap, 'shape', 'name'],
    [QuestionType.MapFromCountry, 'name', 'shape'],
  ])('%s shows %s → %s', (type, promptSide, answerSide) => {
    renderWithProviders(<MistakeList mistakes={[mistake(type)]} />)

    const sides = [...row(type).querySelectorAll(':scope > div > div')]
    const kind = (side: Element) =>
      side.querySelector('img') ? 'flag' : side.querySelector('svg') ? 'shape' : 'name'

    expect(sides.map(kind)).toEqual([promptSide, answerSide])
  })

  it('shows the capital for capital questions', () => {
    renderWithProviders(
      <MistakeList
        mistakes={[mistake(QuestionType.CountryFromCapital), mistake(QuestionType.CapitalFromCountry)]}
      />,
    )

    expect(screen.getAllByText('Warszawa')).toHaveLength(2)
  })

  it('labels the map shape', () => {
    renderWithProviders(<MistakeList mistakes={[mistake(QuestionType.MapFromCountry)]} />)

    expect(screen.getByRole('img', { name: 'Polska' })).toBeInTheDocument()
    expect(screen.getByText(tr('tests.mapPick.onMap'))).toBeInTheDocument()
  })

  it('shows the facts asked about in button questions', () => {
    renderWithProviders(
      <MistakeList
        mistakes={[
          mistake(QuestionType.DrivingSideFromCountry),
          mistake(QuestionType.LanguageFromCountry),
          mistake(QuestionType.ColonialPowerFromCountry),
        ]}
      />,
    )

    expect(screen.getByText('prawostronny')).toBeInTheDocument()
    expect(screen.getByText('polski')).toBeInTheDocument()
    expect(screen.getByText(tr('tests.choice.neverColonised'))).toBeInTheDocument()
  })
})

