import { describe, expect, it } from 'vitest'

import {
  AnswerMode,
  QUESTION_TYPES,
  QuestionType,
  TEST_KINDS,
  getQuestionTypeDefinition,
} from './tests'

describe('question types', () => {
  it('defines every QuestionType exactly once', () => {
    const ids = QUESTION_TYPES.map((type) => type.id)

    expect(new Set(ids).size).toBe(ids.length)
    expect([...ids].sort()).toEqual(Object.values(QuestionType).sort())
  })

  it('gives every type a name and a prompt in both languages', () => {
    for (const type of QUESTION_TYPES) {
      expect(type.name.pl).not.toBe('')
      expect(type.name.en).not.toBe('')
      expect(type.prompt.pl).not.toBe('')
      expect(type.prompt.en).not.toBe('')
    }
  })

  it('uses a known answer mode', () => {
    const modes = new Set<string>(Object.values(AnswerMode))

    for (const type of QUESTION_TYPES) {
      expect(modes.has(type.answerMode)).toBe(true)
    }
  })

  it('answers each type the expected way', () => {
    expect(getQuestionTypeDefinition(QuestionType.CountryFromFlag).answerMode).toBe(
      AnswerMode.Typed,
    )
    expect(getQuestionTypeDefinition(QuestionType.FlagFromCountry).answerMode).toBe(
      AnswerMode.SelfAssessed,
    )
    expect(getQuestionTypeDefinition(QuestionType.CountryFromMap).answerMode).toBe(
      AnswerMode.Typed,
    )
    expect(getQuestionTypeDefinition(QuestionType.MapFromCountry).answerMode).toBe(
      AnswerMode.MapPick,
    )
  })

  it('throws for an unknown type', () => {
    expect(() => getQuestionTypeDefinition('nope' as QuestionType)).toThrow(
      'Unknown question type: nope',
    )
  })
})

describe('test kinds', () => {
  it('only offers question types that exist', () => {
    const known = new Set<string>(QUESTION_TYPES.map((type) => type.id))

    for (const kind of TEST_KINDS) {
      expect(kind.questionTypes.length).toBeGreaterThan(0)

      for (const type of kind.questionTypes) {
        expect(known.has(type)).toBe(true)
      }
    }
  })

  it('offers every question type in the Daily test', () => {
    expect(TEST_KINDS[0].questionTypes).toEqual(QUESTION_TYPES.map((type) => type.id))
  })
})
