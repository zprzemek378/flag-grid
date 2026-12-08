// Answer matching. A typed answer counts when it matches any of the names the
// app knows for that country or capital — Polish, English or native.

import { COUNTRY_LIST, type CountryInfo } from '@/constants/countries'

/**
 * Strips everything that should not decide whether an answer is right:
 * case, diacritics, punctuation and repeated whitespace.
 */
export function normalizeAnswer(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^\p{Letter}\p{Number}]+/gu, ' ')
    .trim()
}

/**
 * Native names sometimes hold several official forms, as in
 * 'België / Belgique'. Each form is accepted on its own.
 */
function splitVariants(text: string): string[] {
  return text
    .split('/')
    .map((part) => part.trim())
    .filter(Boolean)
}

export function getCountryAnswers(country: CountryInfo): string[] {
  return [country.name.pl, country.name.en, ...splitVariants(country.nativeName)]
}

export function getCapitalAnswers(country: CountryInfo): string[] {
  return [country.capital.pl, country.capital.en, ...splitVariants(country.nativeCapital)]
}

export function isAnswerCorrect(input: string, accepted: string[]): boolean {
  const normalized = normalizeAnswer(input)

  if (!normalized) {
    return false
  }

  return accepted.some((answer) => normalizeAnswer(answer) === normalized)
}

/** Normalised name -> country, built on first use. */
function buildIndex(getAnswers: (country: CountryInfo) => string[]): Map<string, CountryInfo> {
  const index = new Map<string, CountryInfo>()

  for (const country of COUNTRY_LIST) {
    for (const answer of getAnswers(country)) {
      const key = normalizeAnswer(answer)

      // First one wins, so a shared name always resolves the same way.
      if (key && !index.has(key)) {
        index.set(key, country)
      }
    }
  }

  return index
}

let countryIndex: Map<string, CountryInfo> | null = null
let capitalIndex: Map<string, CountryInfo> | null = null

/**
 * The country a typed country name refers to, in any known language, or null
 * when the text names no country. Used to show which question a wrong answer
 * would have been right for.
 */
export function findCountryByName(input: string): CountryInfo | null {
  countryIndex ??= buildIndex(getCountryAnswers)

  return countryIndex.get(normalizeAnswer(input)) ?? null
}

/** The country whose capital the typed text names, or null. */
export function findCountryByCapital(input: string): CountryInfo | null {
  capitalIndex ??= buildIndex(getCapitalAnswers)

  return capitalIndex.get(normalizeAnswer(input)) ?? null
}
