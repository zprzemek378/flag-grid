// Options for the questions answered with buttons. Pure, with an injectable
// random source, so the option sets can be checked without a UI.

import { ARROW_SLOTS, PAD_SLOTS, PadSlot } from '@/constants/answerPad'
import {
  COLONIAL_POWERS,
  COLONIAL_POWER_NAMES,
  type ColonialPower,
} from '@/constants/colonialPowers'
import { COUNTRY_LIST, type CountryInfo } from '@/constants/countries'
import { DRIVING_SIDE_NAMES, DrivingSide } from '@/constants/drivingSide'
import { SPOKEN_LANGUAGE_NAMES, type SpokenLanguage } from '@/constants/languages'
import { REGION_TREE } from '@/constants/regions'
import { QuestionType } from '@/constants/tests'
import type { LocalizedText } from '@/i18n/language'

export type Choice = {
  /** A DrivingSide, SpokenLanguage, ColonialPower or NEVER_COLONISED. */
  id: string
  label: LocalizedText
  /** Where it sits on the answer pad, i.e. which key picks it. */
  slot: PadSlot
}

export type ChoiceSet = {
  options: Choice[]
  correctId: string
}

/** The "was never a colony" option of colonial questions. */
export const NEVER_COLONISED = 'never'

const NEVER_COLONISED_LABEL: LocalizedText = { pl: 'nie był kolonią', en: 'never a colony' }

/** Language and colonial questions fill every slot of the answer pad. */
export const CHOICE_COUNT = PAD_SLOTS.length

type Random = () => number

function shuffled<T>(items: readonly T[], random: Random): T[] {
  const result = [...items]

  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1))
    const current = result[index]

    result[index] = result[swapIndex]
    result[swapIndex] = current
  }

  return result
}

function pickOne<T>(items: readonly T[], random: Random): T {
  return items[Math.floor(random() * items.length)]
}

const CONTINENT_BY_SUBREGION: ReadonlyMap<string, string> = new Map(
  (REGION_TREE.children ?? []).flatMap((continent) =>
    (continent.children ?? []).map((subregion) => [subregion.id, continent.id] as const),
  ),
)

function officialLanguagesOf(countries: CountryInfo[]): SpokenLanguage[] {
  return [...new Set(countries.flatMap((country) => country.officialLanguages))]
}

/**
 * Wrong options for a language question, nearest first: official languages of
 * the same subregion, then of the continent, then of the world. Anything
 * spoken in the country — official or not — is never offered as wrong.
 */
function languageDistractors(country: CountryInfo, count: number, random: Random) {
  const spoken = new Set([...country.officialLanguages, ...country.otherLanguages])
  const continent = CONTINENT_BY_SUBREGION.get(country.subregion)
  const tiers = [
    COUNTRY_LIST.filter((item) => item.subregion === country.subregion),
    COUNTRY_LIST.filter((item) => CONTINENT_BY_SUBREGION.get(item.subregion) === continent),
    COUNTRY_LIST,
  ]
  const picked: SpokenLanguage[] = []

  for (const tier of tiers) {
    const candidates = officialLanguagesOf(tier).filter(
      (language) => !spoken.has(language) && !picked.includes(language),
    )

    picked.push(...shuffled(candidates, random).slice(0, count - picked.length))

    if (picked.length === count) {
      break
    }
  }

  return picked
}

const languageChoice = (language: SpokenLanguage, index: number): Choice => ({
  id: language,
  label: SPOKEN_LANGUAGE_NAMES[language],
  slot: PAD_SLOTS[index],
})

const powerChoice = (power: ColonialPower, index: number): Choice => ({
  id: power,
  label: COLONIAL_POWER_NAMES[power],
  slot: ARROW_SLOTS[index],
})

const neverChoice: Choice = {
  id: NEVER_COLONISED,
  label: NEVER_COLONISED_LABEL,
  slot: PadSlot.Center,
}

export function isChoiceQuestion(type: QuestionType): boolean {
  return (
    type === QuestionType.DrivingSideFromCountry ||
    type === QuestionType.LanguageFromCountry ||
    type === QuestionType.ColonialPowerFromCountry
  )
}

/** The buttons for one question; exactly one of them is correct. */
export function buildChoices(
  type: QuestionType,
  country: CountryInfo,
  random: Random = Math.random,
): ChoiceSet {
  switch (type) {
    case QuestionType.DrivingSideFromCountry:
      // Left on ←, right on →.
      return {
        options: [
          { id: DrivingSide.Left, label: DRIVING_SIDE_NAMES.left, slot: PadSlot.Left },
          { id: DrivingSide.Right, label: DRIVING_SIDE_NAMES.right, slot: PadSlot.Right },
        ],
        correctId: country.drivingSide,
      }

    case QuestionType.LanguageFromCountry: {
      const correct = pickOne(country.officialLanguages, random)
      const options = [correct, ...languageDistractors(country, CHOICE_COUNT - 1, random)]

      return { options: shuffled(options, random).map(languageChoice), correctId: correct }
    }

    case QuestionType.ColonialPowerFromCountry: {
      // "Never a colony" is always offered, on Enter; the powers go on the
      // arrows. A country ruled by several powers shows only one of them.
      const ruled = country.colonialPowers
      const others = shuffled(
        COLONIAL_POWERS.filter((power) => !ruled.includes(power)),
        random,
      )

      if (ruled.length === 0) {
        return {
          options: [...others.slice(0, ARROW_SLOTS.length).map(powerChoice), neverChoice],
          correctId: NEVER_COLONISED,
        }
      }

      const correct = pickOne(ruled, random)
      const powers = shuffled([correct, ...others.slice(0, ARROW_SLOTS.length - 1)], random)

      return { options: [...powers.map(powerChoice), neverChoice], correctId: correct }
    }

    default:
      throw new Error(`Not a choice question: ${type}`)
  }
}

/** Countries where a language is official, for "your answer fits" hints. */
export function countriesWithOfficialLanguage(language: string): CountryInfo[] {
  return COUNTRY_LIST.filter((country) =>
    country.officialLanguages.includes(language as SpokenLanguage),
  )
}

/** Countries a power once ruled, for "your answer fits" hints. */
export function countriesColonisedBy(power: string): CountryInfo[] {
  return COUNTRY_LIST.filter((country) =>
    country.colonialPowers.includes(power as ColonialPower),
  )
}
