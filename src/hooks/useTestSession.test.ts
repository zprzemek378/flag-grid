import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { COUNTRY_LIST } from '@/constants/countries'
import { QuestionType } from '@/constants/tests'

import { useTestSession } from './useTestSession'

const countries = COUNTRY_LIST.slice(0, 3)
const types: QuestionType[] = [QuestionType.CountryFromFlag]

function setup(list = countries, questionTypes = types) {
  return renderHook(() => useTestSession(list, questionTypes))
}

describe('useTestSession', () => {
  it('starts with every question queued', () => {
    const { result } = setup()

    expect(result.current.total).toBe(3)
    expect(result.current.mastered).toBe(0)
    expect(result.current.round).toBe(1)
    expect(result.current.current).not.toBeNull()
    expect(result.current.finished).toBe(false)
    expect(result.current.isLastQuestion).toBe(false)
  })

  it('finishes after every question is answered correctly once', () => {
    const { result } = setup()
    const seen = new Set<string>()

    for (let index = 0; index < 3; index += 1) {
      seen.add(result.current.current!.id)
      act(() => result.current.answer(true))
    }

    expect(seen.size).toBe(3)
    expect(result.current.finished).toBe(true)
    expect(result.current.current).toBeNull()
    expect(result.current.mastered).toBe(3)
    expect(result.current.answerCount).toBe(3)
    expect(result.current.correctCount).toBe(3)
    expect(result.current.incorrectCount).toBe(0)
    expect(result.current.mistakes).toEqual([])
    expect(result.current.round).toBe(1)
  })

  it('sends a wrong answer into the next round', () => {
    const { result } = setup()
    const missed = result.current.current!.id

    act(() => result.current.answer(false))
    act(() => result.current.answer(true))
    act(() => result.current.answer(true))

    expect(result.current.round).toBe(2)
    expect(result.current.finished).toBe(false)
    expect(result.current.current?.id).toBe(missed)
    expect(result.current.isLastQuestion).toBe(true)

    act(() => result.current.answer(true))

    expect(result.current.finished).toBe(true)
    expect(result.current.answerCount).toBe(4)
    expect(result.current.incorrectCount).toBe(1)
    expect(result.current.mistakes).toEqual([
      { question: expect.objectContaining({ id: missed }), wrongCount: 1 },
    ])
  })

  it('keeps asking until the answer is right, counting every miss', () => {
    const { result } = setup([countries[0]])

    act(() => result.current.answer(false))
    act(() => result.current.answer(false))

    expect(result.current.round).toBe(3)

    act(() => result.current.answer(true))

    expect(result.current.finished).toBe(true)
    expect(result.current.mistakes[0].wrongCount).toBe(2)
  })

  it('sorts mistakes most-missed first', () => {
    const { result } = setup(countries.slice(0, 2))
    const first = result.current.current!.id

    // Round 1: miss both.
    act(() => result.current.answer(false))
    act(() => result.current.answer(false))
    // Round 2: miss `first` again, get the other right.
    const order = [result.current.current!.id]
    act(() => result.current.answer(result.current.current!.id !== first))
    order.push(result.current.current!.id)
    act(() => result.current.answer(result.current.current!.id !== first))

    expect(result.current.mistakes.map((item) => [item.question.id, item.wrongCount])).toEqual([
      [first, 2],
      [order.find((id) => id !== first), 1],
    ])
  })

  it('flags the only remaining question as the last one', () => {
    const { result } = setup(countries.slice(0, 2))

    expect(result.current.isLastQuestion).toBe(false)

    act(() => result.current.answer(true))

    expect(result.current.isLastQuestion).toBe(true)
  })

  it('does not treat the last question of a round as last while misses are pending', () => {
    const { result } = setup(countries.slice(0, 2))

    act(() => result.current.answer(false))

    expect(result.current.isLastQuestion).toBe(false)
  })

  it('restarts from scratch', () => {
    const { result } = setup()

    act(() => result.current.answer(false))
    act(() => result.current.restart())

    expect(result.current.answerCount).toBe(0)
    expect(result.current.incorrectCount).toBe(0)
    expect(result.current.mistakes).toEqual([])
    expect(result.current.round).toBe(1)
    expect(result.current.mastered).toBe(0)
  })

  it('is finished right away with nothing to ask, and ignores answers', () => {
    const { result } = setup([], types)

    expect(result.current.total).toBe(0)
    expect(result.current.finished).toBe(true)

    act(() => result.current.answer(true))

    expect(result.current.answerCount).toBe(0)
  })

  it('asks each country once per type', () => {
    const { result } = setup(countries, [QuestionType.CountryFromFlag, QuestionType.MapFromCountry])

    expect(result.current.total).toBe(6)
  })
})
