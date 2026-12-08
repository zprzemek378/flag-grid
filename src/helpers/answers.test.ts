import { describe, expect, it } from 'vitest'

import { COUNTRY_LIST, Country, getCountry } from '@/constants/countries'

import {
  findCountryByCapital,
  findCountryByName,
  getCapitalAnswers,
  getCountryAnswers,
  isAnswerCorrect,
  normalizeAnswer,
} from './answers'

const poland = getCountry(Country.Poland)
const belgium = getCountry(Country.Belgium)
const germany = getCountry(Country.Germany)

describe('normalizeAnswer', () => {
  it.each([
    ['Polska', 'polska'],
    ['  POLSKA  ', 'polska'],
    ['Wiedeń', 'wieden'],
    ['Côte d’Ivoire', 'cote d ivoire'],
    ['Guinea-Bissau', 'guinea bissau'],
    ['São Tomé', 'sao tome'],
    ['Bosnia  and   Herzegovina', 'bosnia and herzegovina'],
    ['St. Kitts', 'st kitts'],
    ['!!!', ''],
    ['', ''],
  ])('%j -> %j', (input, expected) => {
    expect(normalizeAnswer(input)).toBe(expected)
  })

  it('keeps non-Latin letters', () => {
    expect(normalizeAnswer('日本')).toBe('日本')
  })
})

describe('accepted answers', () => {
  it('accepts the Polish, English and native country name', () => {
    expect(getCountryAnswers(germany)).toEqual(['Niemcy', 'Germany', 'Deutschland'])
  })

  it('splits native names with several official forms', () => {
    expect(getCountryAnswers(belgium)).toEqual(['Belgia', 'Belgium', 'België', 'Belgique'])
    expect(getCapitalAnswers(belgium)).toEqual(['Bruksela', 'Brussels', 'Brussel', 'Bruxelles'])
  })

  it('every country accepts its own names, and every capital its own', () => {
    for (const country of COUNTRY_LIST) {
      expect(isAnswerCorrect(country.name.pl, getCountryAnswers(country))).toBe(true)
      expect(isAnswerCorrect(country.name.en, getCountryAnswers(country))).toBe(true)
      expect(isAnswerCorrect(country.capital.pl, getCapitalAnswers(country))).toBe(true)
      expect(isAnswerCorrect(country.capital.en, getCapitalAnswers(country))).toBe(true)
    }
  })
})

describe('isAnswerCorrect', () => {
  const accepted = getCountryAnswers(poland)

  it('ignores case, diacritics and surrounding space', () => {
    expect(isAnswerCorrect('  pOLSKA ', accepted)).toBe(true)
    expect(isAnswerCorrect('poland', accepted)).toBe(true)
    expect(isAnswerCorrect('Wiedén', getCapitalAnswers(getCountry(Country.Austria)))).toBe(true)
  })

  it('rejects other names and empty input', () => {
    expect(isAnswerCorrect('Niemcy', accepted)).toBe(false)
    expect(isAnswerCorrect('', accepted)).toBe(false)
    expect(isAnswerCorrect('   ', accepted)).toBe(false)
    expect(isAnswerCorrect('---', accepted)).toBe(false)
  })

  it('does not accept a prefix or a longer text', () => {
    expect(isAnswerCorrect('Pol', accepted)).toBe(false)
    expect(isAnswerCorrect('Polska Rzeczpospolita', accepted)).toBe(false)
  })
})

describe('findCountryByName', () => {
  it('finds a country by any of its names', () => {
    expect(findCountryByName('Szwecja')?.code).toBe('SE')
    expect(findCountryByName('sweden')?.code).toBe('SE')
    expect(findCountryByName('Sverige')?.code).toBe('SE')
    expect(findCountryByName('Belgique')?.code).toBe('BE')
  })

  it('returns null for text that names no country', () => {
    expect(findCountryByName('Atlantyda')).toBeNull()
    expect(findCountryByName('')).toBeNull()
    expect(findCountryByName('Berlin')).toBeNull()
  })

  it('resolves every country name back to that country', () => {
    for (const country of COUNTRY_LIST) {
      expect(findCountryByName(country.name.pl)?.code, country.name.pl).toBe(country.code)
      expect(findCountryByName(country.name.en)?.code, country.name.en).toBe(country.code)
    }
  })
})

describe('findCountryByCapital', () => {
  it('finds the country whose capital is named', () => {
    expect(findCountryByCapital('Amsterdam')?.code).toBe('NL')
    expect(findCountryByCapital('warszawa')?.code).toBe('PL')
    expect(findCountryByCapital('Wien')?.code).toBe('AT')
  })

  it('returns null for text that names no capital', () => {
    expect(findCountryByCapital('Holandia')).toBeNull()
    expect(findCountryByCapital('Gotham')).toBeNull()
  })

  it('resolves every capital back to its country', () => {
    for (const country of COUNTRY_LIST) {
      expect(findCountryByCapital(country.capital.pl)?.code, country.capital.pl).toBe(
        country.code,
      )
    }
  })
})
