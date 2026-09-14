// Builds the question list for a test run. Pure, so the order can be checked
// in isolation from the React state that drives the run.

import type { CountryInfo } from '@/constants/countries'
import type { QuestionType } from '@/constants/tests'

export type Question = {
  /** Stable across rounds, so a repeated question keeps its identity. */
  id: string
  type: QuestionType
  country: CountryInfo
}

/** Fisher-Yates, on a copy. */
export function shuffle<T>(items: readonly T[]): T[] {
  const result = [...items]

  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1))
    const current = result[index]

    result[index] = result[swapIndex]
    result[swapIndex] = current
  }

  return result
}

/** One question per country per selected type. */
export function buildQuestions(
  countries: CountryInfo[],
  types: QuestionType[],
): Question[] {
  const questions: Question[] = []

  for (const country of countries) {
    for (const type of types) {
      questions.push({ id: `${type}:${country.code}`, type, country })
    }
  }

  return questions
}
