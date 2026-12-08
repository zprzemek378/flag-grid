// Reads one displayable field off a country. Used by both the card captions and
// the hover tooltip, so the two never drift apart.

import { COLONIAL_POWER_NAMES } from '@/constants/colonialPowers'
import type { CountryInfo } from '@/constants/countries'
import { CountryField } from '@/constants/display'
import { DRIVING_SIDE_NAMES } from '@/constants/drivingSide'
import { SPOKEN_LANGUAGE_NAMES, type SpokenLanguage } from '@/constants/languages'
import { SUBREGION_NAMES } from '@/constants/regions'
import type { Language } from '@/i18n/language'

const OTHER_LANGUAGES_PREFIX: Record<Language, string> = { pl: 'też', en: 'also' }
const NEVER_COLONISED: Record<Language, string> = { pl: 'brak', en: 'none' }

function languageList(languages: SpokenLanguage[], language: Language): string {
  return languages.map((item) => SPOKEN_LANGUAGE_NAMES[item][language]).join(', ')
}

export function getCountryFieldValue(
  country: CountryInfo,
  field: CountryField,
  language: Language,
): string {
  switch (field) {
    case CountryField.PolishName:
      return country.name.pl
    case CountryField.EnglishName:
      return country.name.en
    case CountryField.NativeName:
      return country.nativeName
    case CountryField.Capital:
      return country.capital[language]
    case CountryField.Code:
      return country.code
    case CountryField.Languages: {
      const official = languageList(country.officialLanguages, language)

      return country.otherLanguages.length > 0
        ? `${official} (${OTHER_LANGUAGES_PREFIX[language]}: ${languageList(country.otherLanguages, language)})`
        : official
    }
    case CountryField.Subregion:
      return SUBREGION_NAMES[country.subregion]?.[language] ?? ''
    case CountryField.DrivingSide:
      return DRIVING_SIDE_NAMES[country.drivingSide][language]
    case CountryField.ColonialPast:
      // Oldest first, e.g. "Hiszpania → Stany Zjednoczone".
      return country.colonialPowers.length > 0
        ? country.colonialPowers.map((power) => COLONIAL_POWER_NAMES[power][language]).join(' → ')
        : NEVER_COLONISED[language]
  }
}

export function isNameField(field: CountryField): boolean {
  return (
    field === CountryField.PolishName ||
    field === CountryField.EnglishName ||
    field === CountryField.NativeName
  )
}
