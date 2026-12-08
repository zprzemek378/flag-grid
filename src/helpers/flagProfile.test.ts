import { describe, expect, it } from 'vitest'

import { Country, getCountry } from '@/constants/countries'
import { FlagColor } from '@/constants/flags'

import {
  ColorOrder,
  getColorOrder,
  getColorSequence,
  getExtraColors,
  getSignificantColors,
  hasColors,
} from './flagProfile'

const poland = getCountry(Country.Poland)
const monaco = getCountry(Country.Monaco)
const austria = getCountry(Country.Austria)
const japan = getCountry(Country.Japan)
const turkey = getCountry(Country.Turkey)
const ethiopia = getCountry(Country.Ethiopia)
const netherlands = getCountry(Country.Netherlands)

describe('getSignificantColors', () => {
  it('uses the field colours when the field has two or more', () => {
    expect(getSignificantColors(poland)).toEqual([FlagColor.White, FlagColor.Red])
    // Ethiopia's emblem colours do not count, so it is not white-and-red.
    expect(getSignificantColors(ethiopia)).toEqual([
      FlagColor.Green,
      FlagColor.Yellow,
      FlagColor.Red,
    ])
  })

  it('adds emblem colours when the field is monochrome', () => {
    expect(getSignificantColors(japan)).toEqual([FlagColor.White, FlagColor.Red])
    expect(getSignificantColors(turkey)).toEqual([FlagColor.Red, FlagColor.White])
  })
})

describe('getColorSequence', () => {
  it('reads the field before the emblem', () => {
    expect(getColorSequence(ethiopia)).toEqual([
      FlagColor.Green,
      FlagColor.Yellow,
      FlagColor.Red,
      FlagColor.Blue,
      FlagColor.White,
    ])
  })
})

describe('hasColors', () => {
  it('checks the significant colours only', () => {
    expect(hasColors(poland, [FlagColor.White, FlagColor.Red])).toBe(true)
    expect(hasColors(japan, [FlagColor.White, FlagColor.Red])).toBe(true)
    expect(hasColors(ethiopia, [FlagColor.White, FlagColor.Red])).toBe(false)
    expect(hasColors(poland, [])).toBe(true)
  })
})

describe('getExtraColors', () => {
  it('lists colours beyond the base once, in reading order', () => {
    expect(getExtraColors(netherlands, [FlagColor.White, FlagColor.Red])).toEqual([
      FlagColor.Blue,
    ])
    expect(getExtraColors(poland, [FlagColor.White, FlagColor.Red])).toEqual([])
  })
})

describe('getColorOrder', () => {
  it('tells Poland from Monaco', () => {
    expect(getColorOrder(poland, FlagColor.White, FlagColor.Red)).toBe(ColorOrder.First)
    expect(getColorOrder(monaco, FlagColor.White, FlagColor.Red)).toBe(ColorOrder.Second)
  })

  it('puts Japan in the white-first column and Turkey in the red-first one', () => {
    expect(getColorOrder(japan, FlagColor.White, FlagColor.Red)).toBe(ColorOrder.First)
    expect(getColorOrder(turkey, FlagColor.White, FlagColor.Red)).toBe(ColorOrder.Second)
  })

  it('treats A-B-A patterns as symmetric', () => {
    expect(austria.flag.symmetricBands).toBe(true)
    expect(getColorOrder(austria, FlagColor.White, FlagColor.Red)).toBe(ColorOrder.Symmetric)
  })

  it('returns null when a colour is missing', () => {
    expect(getColorOrder(poland, FlagColor.White, FlagColor.Blue)).toBeNull()
  })
})
