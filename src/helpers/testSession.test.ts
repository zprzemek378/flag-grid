import { afterEach, describe, expect, it, vi } from 'vitest'

import { COUNTRY_LIST } from '@/constants/countries'
import { QuestionType } from '@/constants/tests'

import { buildQuestions, shuffle } from './testSession'

describe('shuffle', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('returns a permutation and leaves the input untouched', () => {
    const input = [1, 2, 3, 4, 5, 6, 7, 8]
    const result = shuffle(input)

    expect(input).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
    expect([...result].sort()).toEqual(input)
    expect(result).not.toBe(input)
  })

  it('follows Fisher-Yates for a fixed random source', () => {
    // Always swapping with index 0 rotates the array.
    vi.spyOn(Math, 'random').mockReturnValue(0)

    expect(shuffle(['a', 'b', 'c'])).toEqual(['b', 'c', 'a'])
  })

  it('handles empty and single-item lists', () => {
    expect(shuffle([])).toEqual([])
    expect(shuffle(['x'])).toEqual(['x'])
  })
})

describe('buildQuestions', () => {
  const countries = COUNTRY_LIST.slice(0, 3)
  const types = [QuestionType.CountryFromFlag, QuestionType.MapFromCountry]

  it('asks one question per country per type', () => {
    const questions = buildQuestions(countries, types)

    expect(questions).toHaveLength(6)
    expect(new Set(questions.map((question) => question.id)).size).toBe(6)
  })

  it('builds stable ids from type and code', () => {
    const [first] = buildQuestions(countries, types)

    expect(first.id).toBe(`${QuestionType.CountryFromFlag}:${countries[0].code}`)
    expect(first.country).toBe(countries[0])
  })

  it('returns nothing without countries or types', () => {
    expect(buildQuestions([], types)).toEqual([])
    expect(buildQuestions(countries, [])).toEqual([])
  })
})
