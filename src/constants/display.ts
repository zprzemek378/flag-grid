// What a country card may show. These options are independent of the interface
// language: you can read the app in Polish and still show only English names.

import type { LocalizedText } from '@/i18n/language'

export const CountryField = {
  PolishName: 'pl',
  EnglishName: 'en',
  NativeName: 'native',
  Capital: 'capital',
  Code: 'code',
  Languages: 'languages',
  Subregion: 'subregion',
  DrivingSide: 'driving-side',
  ColonialPast: 'colonial-past',
} as const

export type CountryField = (typeof CountryField)[keyof typeof CountryField]

export type CountryFieldDefinition = {
  id: CountryField
  name: LocalizedText
  /**
   * Prefix on a card, for values that mean little alone ("left", "France").
   * The tooltip always labels its rows, so it uses `name`.
   */
  cardLabel?: LocalizedText
}

export const COUNTRY_FIELDS: CountryFieldDefinition[] = [
  { id: CountryField.PolishName, name: { pl: 'Nazwa polska', en: 'Polish name' } },
  { id: CountryField.EnglishName, name: { pl: 'Nazwa angielska', en: 'English name' } },
  { id: CountryField.NativeName, name: { pl: 'Nazwa oryginalna', en: 'Native name' } },
  { id: CountryField.Capital, name: { pl: 'Stolica', en: 'Capital' } },
  { id: CountryField.Code, name: { pl: 'Kod ISO', en: 'ISO code' } },
  // Official languages, then other widely spoken ones.
  { id: CountryField.Languages, name: { pl: 'Języki', en: 'Languages' } },
  { id: CountryField.Subregion, name: { pl: 'Region', en: 'Region' } },
  {
    id: CountryField.DrivingSide,
    name: { pl: 'Strona ruchu', en: 'Driving side' },
    cardLabel: { pl: 'Ruch', en: 'Drives on' },
  },
  {
    id: CountryField.ColonialPast,
    name: { pl: 'Przeszłość kolonialna', en: 'Colonial past' },
    cardLabel: { pl: 'Kolonia', en: 'Colony of' },
  },
]

export const ALL_COUNTRY_FIELDS: CountryField[] = COUNTRY_FIELDS.map((field) => field.id)

/** The three name fields, in the order a card lists them after the interface one. */
export const NAME_FIELDS: CountryField[] = [
  CountryField.PolishName,
  CountryField.EnglishName,
  CountryField.NativeName,
]

/** Non-name fields, in the order both the card and the tooltip list them. */
export const DETAIL_FIELDS: CountryField[] = [
  CountryField.Capital,
  CountryField.Code,
  CountryField.Languages,
  CountryField.Subregion,
  CountryField.DrivingSide,
  CountryField.ColonialPast,
]

/** Cards stay compact by default: names only. */
export const DEFAULT_CARD_FIELDS: CountryField[] = NAME_FIELDS

/** Hovering is where the extra detail lives. */
export const DEFAULT_HOVER_FIELDS: CountryField[] = [
  CountryField.NativeName,
  ...DETAIL_FIELDS,
]
