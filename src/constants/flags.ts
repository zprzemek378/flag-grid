import type { LocalizedText } from '@/i18n/language'

/** Flag rendering styles offered by flagsapi.com. */
export const FlagStyle = {
  Flat: 'flat',
  Shiny: 'shiny',
} as const

export type FlagStyle = (typeof FlagStyle)[keyof typeof FlagStyle]

/** Flag sizes (width in px) supported by flagsapi.com. */
export const FlagSize = {
  Xs: 16,
  Sm: 24,
  Md: 32,
  Lg: 48,
  Xl: 64,
} as const

export type FlagSize = (typeof FlagSize)[keyof typeof FlagSize]

/** Base URL of the flag API: https://flagsapi.com/:code/:style/:size.png */
export const FLAG_API_BASE_URL = 'https://flagsapi.com'

/** Defaults used when a component does not pass its own settings. */
export const DEFAULT_FLAG_STYLE: FlagStyle = FlagStyle.Flat
export const DEFAULT_FLAG_SIZE: FlagSize = FlagSize.Xl

/** Colours used to describe a flag. Light blue counts as blue, maroon as red. */
export const FlagColor = {
  White: 'white',
  Red: 'red',
  Blue: 'blue',
  Green: 'green',
  Yellow: 'yellow',
  Black: 'black',
  Orange: 'orange',
} as const

export type FlagColor = (typeof FlagColor)[keyof typeof FlagColor]

/** Structural pattern of the flag field. */
export const FlagLayout = {
  HorizontalBands: 'horizontal-bands',
  VerticalBands: 'vertical-bands',
  /** Cross offset towards the hoist, as on the Nordic flags. */
  NordicCross: 'nordic-cross',
  /** Cross centred on the field. */
  Cross: 'cross',
  Diagonal: 'diagonal',
  /** Triangle at the hoist. */
  Triangle: 'triangle',
  /** Distinct rectangle in the upper hoist corner. */
  Canton: 'canton',
  /** Plain field whose only feature is an emblem. */
  PlainField: 'plain-field',
} as const

export type FlagLayout = (typeof FlagLayout)[keyof typeof FlagLayout]

export const FLAG_COLOR_NAMES: Record<FlagColor, LocalizedText> = {
  [FlagColor.White]: { pl: 'biały', en: 'white' },
  [FlagColor.Red]: { pl: 'czerwony', en: 'red' },
  [FlagColor.Blue]: { pl: 'niebieski', en: 'blue' },
  [FlagColor.Green]: { pl: 'zielony', en: 'green' },
  [FlagColor.Yellow]: { pl: 'żółty', en: 'yellow' },
  [FlagColor.Black]: { pl: 'czarny', en: 'black' },
  [FlagColor.Orange]: { pl: 'pomarańczowy', en: 'orange' },
}

export const FLAG_LAYOUT_NAMES: Record<FlagLayout, LocalizedText> = {
  [FlagLayout.HorizontalBands]: { pl: 'pasy poziome', en: 'horizontal bands' },
  [FlagLayout.VerticalBands]: { pl: 'pasy pionowe', en: 'vertical bands' },
  [FlagLayout.NordicCross]: { pl: 'krzyż skandynawski', en: 'Nordic cross' },
  [FlagLayout.Cross]: { pl: 'krzyż centralny', en: 'centred cross' },
  [FlagLayout.Diagonal]: { pl: 'układ skośny', en: 'diagonal' },
  [FlagLayout.Triangle]: { pl: 'trójkąt przy drzewcu', en: 'hoist triangle' },
  [FlagLayout.Canton]: { pl: 'kanton', en: 'canton' },
  [FlagLayout.PlainField]: { pl: 'jednolite pole z godłem', en: 'plain field with an emblem' },
}
