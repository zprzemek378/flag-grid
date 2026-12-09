import { describe, expect, it } from 'vitest'

import { ARROW_SLOTS, PAD_SLOTS, PadSlot } from '@/constants/answerPad'
import { COLONIAL_POWERS } from '@/constants/colonialPowers'
import { COUNTRY_LIST, Country, getCountry } from '@/constants/countries'
import { DrivingSide } from '@/constants/drivingSide'
import { SpokenLanguage } from '@/constants/languages'
import { QUESTION_TYPES, QuestionType } from '@/constants/tests'

import {
  CHOICE_COUNT,
  NEVER_COLONISED,
  buildChoices,
  countriesColonisedBy,
  countriesWithOfficialLanguage,
  isChoiceQuestion,
} from './choiceQuestions'

/** A repeatable random source (mulberry32). */
function seeded(seed: number) {
  let state = seed

  return () => {
    state = (state + 0x6d2b79f5) | 0

    let value = Math.imul(state ^ (state >>> 15), 1 | state)

    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value

    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }
}

const SEEDS = [1, 2, 3, 42, 1234]

describe('isChoiceQuestion', () => {
  it('covers exactly the button questions', () => {
    expect(QUESTION_TYPES.filter((type) => isChoiceQuestion(type.id)).map((type) => type.id)).toEqual([
      QuestionType.DrivingSideFromCountry,
      QuestionType.LanguageFromCountry,
      QuestionType.ColonialPowerFromCountry,
    ])
  })

  it('refuses to build buttons for other questions', () => {
    expect(() => buildChoices(QuestionType.CountryFromFlag, getCountry(Country.Poland))).toThrow()
  })
})

describe('driving side questions', () => {
  it('always offer left then right', () => {
    const uk = buildChoices(QuestionType.DrivingSideFromCountry, getCountry(Country.UnitedKingdom))
    const poland = buildChoices(QuestionType.DrivingSideFromCountry, getCountry(Country.Poland))

    expect(uk.options.map((option) => option.id)).toEqual([DrivingSide.Left, DrivingSide.Right])
    expect(uk.options.map((option) => option.label.pl)).toEqual(['lewostronny', 'prawostronny'])
    expect(uk.correctId).toBe(DrivingSide.Left)
    expect(poland.correctId).toBe(DrivingSide.Right)
  })
})

describe('language questions', () => {
  it.each(SEEDS)('give every country four options with exactly one spoken there (seed %i)', (seed) => {
    const random = seeded(seed)

    for (const country of COUNTRY_LIST) {
      const { options, correctId } = buildChoices(QuestionType.LanguageFromCountry, country, random)
      const ids = options.map((option) => option.id)
      const spoken = new Set<string>([...country.officialLanguages, ...country.otherLanguages])

      expect(ids, country.code).toHaveLength(CHOICE_COUNT)
      expect(new Set(ids).size, country.code).toBe(CHOICE_COUNT)
      expect(country.officialLanguages, country.code).toContain(correctId)
      expect(ids.filter((id) => spoken.has(id)), country.code).toEqual([correctId])
    }
  })

  it('prefers wrong options from the same part of the world', () => {
    const random = seeded(7)
    const austria = getCountry(Country.Austria)
    const european = new Set<string>(
      COUNTRY_LIST.filter((country) =>
        ['scandinavia', 'nordic-europe', 'british-isles', 'western-europe', 'central-europe', 'balkans', 'southern-europe', 'eastern-europe'].includes(country.subregion),
      ).flatMap((country) => country.officialLanguages),
    )

    for (let round = 0; round < 20; round += 1) {
      const { options } = buildChoices(QuestionType.LanguageFromCountry, austria, random)

      for (const option of options) {
        expect(european.has(option.id), option.id).toBe(true)
      }
    }
  })

  it('varies which official language is asked for', () => {
    const random = seeded(3)
    const switzerland = getCountry(Country.Switzerland)
    const asked = new Set(
      Array.from({ length: 40 }, () =>
        buildChoices(QuestionType.LanguageFromCountry, switzerland, random).correctId,
      ),
    )

    expect(asked.size).toBeGreaterThan(1)
  })
})

describe('colonial questions', () => {
  it.each(SEEDS)('give every country one right option and "never" last (seed %i)', (seed) => {
    const random = seeded(seed)

    for (const country of COUNTRY_LIST) {
      const { options, correctId } = buildChoices(
        QuestionType.ColonialPowerFromCountry,
        country,
        random,
      )
      const ids = options.map((option) => option.id)
      const right = ids.filter(
        (id) =>
          (id === NEVER_COLONISED && country.colonialPowers.length === 0) ||
          country.colonialPowers.includes(id as never),
      )

      expect(ids, country.code).toHaveLength(CHOICE_COUNT)
      expect(new Set(ids).size, country.code).toBe(CHOICE_COUNT)
      expect(ids.at(-1), country.code).toBe(NEVER_COLONISED)
      expect(right, country.code).toEqual([correctId])
    }
  })

  it('makes "never a colony" the answer for countries without a colonial past', () => {
    const { options, correctId } = buildChoices(
      QuestionType.ColonialPowerFromCountry,
      getCountry(Country.Thailand),
    )

    expect(correctId).toBe(NEVER_COLONISED)
    expect(options.at(-1)?.label.pl).toBe('nie był kolonią')
    expect(options.slice(0, -1).every((option) => COLONIAL_POWERS.includes(option.id as never))).toBe(true)
  })
})

describe('answer hints', () => {
  it('finds countries by official language', () => {
    const codes = countriesWithOfficialLanguage(SpokenLanguage.Italian).map((country) => country.code)

    expect(codes.sort()).toEqual(['CH', 'IT', 'SM', 'VA'])
  })

  it('finds former colonies of a power', () => {
    const codes = countriesColonisedBy('belgium').map((country) => country.code)

    expect(codes.sort()).toEqual(['BI', 'CD', 'RW'])
  })
})

describe('answer pad slots', () => {
  it('puts left-hand traffic on ← and right-hand on →', () => {
    const { options } = buildChoices(QuestionType.DrivingSideFromCountry, getCountry(Country.Japan))

    expect(options.map((option) => [option.id, option.slot])).toEqual([
      [DrivingSide.Left, PadSlot.Left],
      [DrivingSide.Right, PadSlot.Right],
    ])
  })

  it.each(SEEDS)('gives each of the five languages its own slot (seed %i)', (seed) => {
    const random = seeded(seed)

    for (const country of COUNTRY_LIST) {
      const { options } = buildChoices(QuestionType.LanguageFromCountry, country, random)

      expect(options.map((option) => option.slot).sort(), country.code).toEqual([...PAD_SLOTS].sort())
    }
  })

  it.each(SEEDS)('keeps "never a colony" on Enter and powers on the arrows (seed %i)', (seed) => {
    const random = seeded(seed)

    for (const country of COUNTRY_LIST) {
      const { options } = buildChoices(QuestionType.ColonialPowerFromCountry, country, random)
      const never = options.find((option) => option.id === NEVER_COLONISED)
      const powers = options.filter((option) => option.id !== NEVER_COLONISED)

      expect(never?.slot, country.code).toBe(PadSlot.Center)
      expect(powers.map((option) => option.slot).sort(), country.code).toEqual([...ARROW_SLOTS].sort())
    }
  })
})

