// Pure functions that read a flag profile. They answer the two questions every
// table axis needs: which colours a flag really shows, and in what order.

import type { CountryInfo } from '@/constants/countries'
import type { FlagColor } from '@/constants/flags'

export const ColorOrder = {
  /** The first of the two colours comes first. */
  First: 'first',
  /** An A-B-A pattern, where neither colour comes first. */
  Symmetric: 'symmetric',
  /** The second of the two colours comes first. */
  Second: 'second',
} as const

export type ColorOrder = (typeof ColorOrder)[keyof typeof ColorOrder]

/**
 * Colours that decide which family a flag belongs to: the field colours, plus
 * the emblem colours when the field alone is monochrome (Japan, Turkey, China).
 */
export function getSignificantColors(country: CountryInfo): FlagColor[] {
  const { colors, emblemColors } = country.flag

  if (new Set(colors).size >= 2) {
    return colors
  }

  return [...colors, ...emblemColors]
}

/** Reading order of every colour on the flag, field before emblem. */
export function getColorSequence(country: CountryInfo): FlagColor[] {
  return [...country.flag.colors, ...country.flag.emblemColors]
}

export function hasColors(country: CountryInfo, colors: FlagColor[]): boolean {
  const significant = new Set(getSignificantColors(country))

  return colors.every((color) => significant.has(color))
}

/** Colours beyond the ones that define the family, in reading order. */
export function getExtraColors(country: CountryInfo, base: FlagColor[]): FlagColor[] {
  const baseSet = new Set(base)
  const seen = new Set<FlagColor>()

  return getSignificantColors(country).filter((color) => {
    if (baseSet.has(color) || seen.has(color)) {
      return false
    }

    seen.add(color)

    return true
  })
}

/**
 * Which of the two colours comes first — the axis that tells Poland from Monaco.
 * Symmetric band patterns (Austria, Canada) have no order at all.
 */
export function getColorOrder(
  country: CountryInfo,
  first: FlagColor,
  second: FlagColor,
): ColorOrder | null {
  if (country.flag.symmetricBands) {
    return ColorOrder.Symmetric
  }

  const sequence = getColorSequence(country)
  const firstIndex = sequence.indexOf(first)
  const secondIndex = sequence.indexOf(second)

  if (firstIndex === -1 || secondIndex === -1) {
    return null
  }

  return firstIndex < secondIndex ? ColorOrder.First : ColorOrder.Second
}
