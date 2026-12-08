import { describe, expect, it } from 'vitest'

import { COUNTRY_LIST, Country, getCountry } from '@/constants/countries'
import { ALL_COUNTRY_FIELDS, CountryField } from '@/constants/display'
import { Language } from '@/i18n/language'

import { getCountryFieldValue, isNameField } from './countryFields'
import { filterSelectedCountries, isCountrySelected } from './countryFilters'

const austria = getCountry(Country.Austria)

describe('getCountryFieldValue', () => {
  it.each([
    [CountryField.PolishName, Language.Pl, 'Austria'],
    [CountryField.EnglishName, Language.Pl, 'Austria'],
    [CountryField.NativeName, Language.En, 'Österreich'],
    [CountryField.Capital, Language.Pl, 'Wiedeń'],
    [CountryField.Capital, Language.En, 'Vienna'],
    [CountryField.Code, Language.Pl, 'AT'],
    [CountryField.Subregion, Language.Pl, 'Europa Środkowa'],
    [CountryField.Subregion, Language.En, 'Central Europe'],
  ])('%s in %s', (field, language, expected) => {
    expect(getCountryFieldValue(austria, field, language)).toBe(expected)
  })

  it('lists languages in the interface language', () => {
    expect(getCountryFieldValue(austria, CountryField.Languages, Language.Pl)).toBe('niemiecki')
    expect(getCountryFieldValue(austria, CountryField.Languages, Language.En)).toBe('German')
  })

  it('returns a value for every field of every country', () => {
    for (const country of COUNTRY_LIST) {
      for (const field of ALL_COUNTRY_FIELDS) {
        expect(getCountryFieldValue(country, field, Language.En), `${country.code} ${field}`).not.toBe(
          '',
        )
      }
    }
  })
})

describe('isNameField', () => {
  it('is true only for the three name fields', () => {
    expect(ALL_COUNTRY_FIELDS.filter(isNameField)).toEqual([
      CountryField.PolishName,
      CountryField.EnglishName,
      CountryField.NativeName,
    ])
  })
})

describe('country filters', () => {
  it('keeps only the selected countries, in order', () => {
    const selected = new Set(['PL', 'AT'])

    expect(isCountrySelected(austria, selected)).toBe(true)
    expect(filterSelectedCountries(COUNTRY_LIST, selected).map((country) => country.code)).toEqual(
      COUNTRY_LIST.filter((country) => selected.has(country.code)).map((country) => country.code),
    )
    expect(filterSelectedCountries(COUNTRY_LIST, new Set())).toEqual([])
  })
})
