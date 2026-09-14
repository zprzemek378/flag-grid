// Answer matching. A typed answer counts when it matches any of the names the
// app knows for that country or capital — Polish, English or native.

import type { CountryInfo } from '@/constants/countries'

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
