// Definitions of the flag tables. A table is any group of flags that look alike:
// it can be defined by a colour family (white + red) or by structure (crosses).
// Every flag lands in the first table whose `matches` accepts it, so the tables
// stay disjoint the same way a country belongs to exactly one subregion.

import {
  ColorOrder,
  getColorOrder,
  getExtraColors,
  hasColors,
} from '@/helpers/flagProfile'
import type { LocalizedText } from '@/i18n/language'

import type { CountryInfo } from './countries'
import {
  FLAG_COLOR_NAMES,
  FLAG_LAYOUT_NAMES,
  FlagColor,
  FlagLayout,
  type FlagColor as FlagColorValue,
} from './flags'

export type FlagBucket = {
  id: string
  name: LocalizedText
  matches: (country: CountryInfo) => boolean
}

export type FlagTableDefinition = {
  id: string
  name: LocalizedText
  /** One line explaining what makes these flags similar. */
  description: LocalizedText
  matches: (country: CountryInfo) => boolean
  columns: FlagBucket[]
  rows: FlagBucket[]
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

function localized(pl: string, en: string): LocalizedText {
  return { pl, en }
}

const EXTRA_NONE = 'none'
const EXTRA_MULTIPLE = 'multiple'

/** Layouts a colour-family table can contain, in the order rows are listed. */
const FAMILY_LAYOUTS: FlagLayout[] = [
  FlagLayout.HorizontalBands,
  FlagLayout.VerticalBands,
  FlagLayout.Triangle,
  FlagLayout.Diagonal,
  FlagLayout.Canton,
  FlagLayout.PlainField,
]

const EXTRA_COLORS: FlagColorValue[] = [
  FlagColor.White,
  FlagColor.Red,
  FlagColor.Blue,
  FlagColor.Green,
  FlagColor.Yellow,
  FlagColor.Black,
  FlagColor.Orange,
]

function extraGroupId(country: CountryInfo, base: FlagColorValue[]): string {
  const extras = getExtraColors(country, base)

  if (extras.length === 0) {
    return EXTRA_NONE
  }

  if (extras.length === 1) {
    return extras[0]
  }

  return EXTRA_MULTIPLE
}

function rowName(layout: FlagLayout, extra: string): LocalizedText {
  const layoutName = FLAG_LAYOUT_NAMES[layout]

  if (extra === EXTRA_NONE) {
    return localized(capitalize(layoutName.pl), capitalize(layoutName.en))
  }

  if (extra === EXTRA_MULTIPLE) {
    return localized(
      `${capitalize(layoutName.pl)}, kilka dodatkowych barw`,
      `${capitalize(layoutName.en)}, several extra colours`,
    )
  }

  const colorName = FLAG_COLOR_NAMES[extra as FlagColorValue]

  return localized(
    `${capitalize(layoutName.pl)}, z ${colorName.pl}m`,
    `${capitalize(layoutName.en)}, with ${colorName.en}`,
  )
}

/** Rows of a colour family: every layout crossed with every extra colour. */
function familyRows(base: FlagColorValue[]): FlagBucket[] {
  const extras = [
    EXTRA_NONE,
    ...EXTRA_COLORS.filter((color) => !base.includes(color)),
    EXTRA_MULTIPLE,
  ]

  return FAMILY_LAYOUTS.flatMap((layout) =>
    extras.map((extra) => ({
      id: `${layout}--${extra}`,
      name: rowName(layout, extra),
      matches: (country: CountryInfo) =>
        country.flag.layout === layout && extraGroupId(country, base) === extra,
    })),
  )
}

/** Columns of a colour family: which of the two colours comes first. */
function familyColumns(first: FlagColorValue, second: FlagColorValue): FlagBucket[] {
  const firstName = FLAG_COLOR_NAMES[first]
  const secondName = FLAG_COLOR_NAMES[second]

  return [
    {
      id: 'first',
      name: localized(`Najpierw ${firstName.pl}`, `${capitalize(firstName.en)} first`),
      matches: (country) => getColorOrder(country, first, second) === ColorOrder.First,
    },
    {
      id: 'symmetric',
      name: localized('Symetryczne (A-B-A)', 'Symmetric (A-B-A)'),
      matches: (country) => getColorOrder(country, first, second) === ColorOrder.Symmetric,
    },
    {
      id: 'second',
      name: localized(`Najpierw ${secondName.pl}`, `${capitalize(secondName.en)} first`),
      matches: (country) => getColorOrder(country, first, second) === ColorOrder.Second,
    },
  ]
}

function colorFamilyTable(
  first: FlagColorValue,
  second: FlagColorValue,
  name: LocalizedText,
  description: LocalizedText,
): FlagTableDefinition {
  const base = [first, second]

  return {
    id: `${first}-${second}`,
    name,
    description,
    matches: (country) => hasColors(country, base),
    columns: familyColumns(first, second),
    rows: familyRows(base),
  }
}

/** Structural table: every flag whose defining feature is a cross. */
const crossTable: FlagTableDefinition = {
  id: 'crosses',
  name: localized('Krzyże', 'Crosses'),
  description: localized(
    'Flagi, których cechą rozpoznawczą jest krzyż — kolor pola i kolor krzyża ważą tu więcej niż kolejność barw.',
    'Flags defined by a cross — the field and cross colours matter more here than colour order.',
  ),
  matches: (country) =>
    country.flag.layout === FlagLayout.NordicCross ||
    country.flag.layout === FlagLayout.Cross,
  columns: EXTRA_COLORS.map((color) => ({
    id: color,
    name: localized(
      `Pole ${FLAG_COLOR_NAMES[color].pl}e`,
      `${capitalize(FLAG_COLOR_NAMES[color].en)} field`,
    ),
    matches: (country: CountryInfo) => country.flag.colors[0] === color,
  })),
  rows: [FlagLayout.NordicCross, FlagLayout.Cross].map((layout) => ({
    id: layout,
    name: localized(
      capitalize(FLAG_LAYOUT_NAMES[layout].pl),
      capitalize(FLAG_LAYOUT_NAMES[layout].en),
    ),
    matches: (country: CountryInfo) => country.flag.layout === layout,
  })),
}

/**
 * Tables in priority order. Structural groups come first, so a Nordic cross is
 * never pulled apart by a colour family.
 */
export const FLAG_TABLES: FlagTableDefinition[] = [
  crossTable,
  colorFamilyTable(
    FlagColor.White,
    FlagColor.Red,
    localized('Biało-czerwone', 'White and red'),
    localized(
      'Największa rodzina flag świata. Kolumny rozdzielają Polskę od Monako, wiersze — dodatkową barwę i układ.',
      'The largest family of flags. Columns tell Poland from Monaco, rows add the extra colour and the layout.',
    ),
  ),
  colorFamilyTable(
    FlagColor.Red,
    FlagColor.Yellow,
    localized('Czerwono-żółte', 'Red and yellow'),
    localized(
      'Druga co do wielkości rodzina — obejmuje tricolory panafrykańskie i flagi z żółtym godłem na czerwieni.',
      'The second largest family — Pan-African tricolours and yellow emblems on red.',
    ),
  ),
  colorFamilyTable(
    FlagColor.Blue,
    FlagColor.White,
    localized('Niebiesko-białe', 'Blue and white'),
    localized(
      'Flagi Ameryki Środkowej, Grecji, Izraela i Somalii — bardzo do siebie podobne.',
      'Central America, Greece, Israel and Somalia — a set that is easy to confuse.',
    ),
  ),
  colorFamilyTable(
    FlagColor.Green,
    FlagColor.Red,
    localized('Zielono-czerwone', 'Green and red'),
    localized(
      'Bez bieli i żółci: zieleń zestawiona bezpośrednio z czerwienią.',
      'Neither white nor yellow: green set directly against red.',
    ),
  ),
  colorFamilyTable(
    FlagColor.Blue,
    FlagColor.Red,
    localized('Niebiesko-czerwone', 'Blue and red'),
    localized(
      'Niebieski i czerwony bez bieli jako trzeciej barwy pola.',
      'Blue and red without white as a third field colour.',
    ),
  ),
  colorFamilyTable(
    FlagColor.Green,
    FlagColor.White,
    localized('Zielono-białe', 'Green and white'),
    localized(
      'Flagi muzułmańskie i afrykańskie oparte na zieleni z bielą.',
      'Muslim and African flags built on green with white.',
    ),
  ),
  colorFamilyTable(
    FlagColor.Green,
    FlagColor.Yellow,
    localized('Zielono-żółte', 'Green and yellow'),
    localized(
      'Zieleń z żółcią bez czerwieni — mała, ale wyraźnie odrębna grupa.',
      'Green with yellow and no red — small but clearly distinct.',
    ),
  ),
  colorFamilyTable(
    FlagColor.Blue,
    FlagColor.Yellow,
    localized('Niebiesko-żółte', 'Blue and yellow'),
    localized(
      'Ukraina, Kazachstan, Palau i podobne — niebieskie pole z żółtym akcentem.',
      'Ukraine, Kazakhstan, Palau and the like — a blue field with a yellow accent.',
    ),
  ),
  colorFamilyTable(
    FlagColor.Red,
    FlagColor.Black,
    localized('Czerwono-czarne', 'Red and black'),
    localized(
      'Czerwień z czernią bez bieli — najmniejsza z nazwanych rodzin.',
      'Red with black and no white — the smallest named family.',
    ),
  ),
]
