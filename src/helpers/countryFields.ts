// Reads one displayable field off a country. Used by both the card captions and
// the hover tooltip, so the two never drift apart.

import type { CountryInfo } from '@/constants/countries'
import { CountryField } from '@/constants/display'
import { SPOKEN_LANGUAGE_NAMES } from '@/constants/languages'
import { SUBREGION_NAMES } from '@/constants/regions'
import type { Language } from '@/i18n/language'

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
    case CountryField.Languages:
      return country.officialLanguages
        .map((item) => SPOKEN_LANGUAGE_NAMES[item][language])
        .join(', ')
    case CountryField.Subregion:
      return SUBREGION_NAMES[country.subregion]?.[language] ?? ''
  }
}

export function isNameField(field: CountryField): boolean {
  return (
    field === CountryField.PolishName ||
    field === CountryField.EnglishName ||
    field === CountryField.NativeName
  )
}
