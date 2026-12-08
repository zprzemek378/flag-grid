import { describe, expect, it } from 'vitest'

import { COUNTRIES, COUNTRY_LIST, Country, getCountry } from './countries'
import { FlagColor, FlagLayout } from './flags'
import { SPOKEN_LANGUAGE_NAMES } from './languages'
import { REGION_TREE, Subregion, type RegionNode } from './regions'

const FLAG_COLORS = new Set<string>(Object.values(FlagColor))
const FLAG_LAYOUTS = new Set<string>(Object.values(FlagLayout))

function collectSubregions(node: RegionNode): string[] {
  if (!node.children || node.children.length === 0) {
    return [node.id]
  }

  return node.children.flatMap(collectSubregions)
}

const LEAF_SUBREGIONS = new Set(collectSubregions(REGION_TREE))

describe('country data', () => {
  it('lists every Country id exactly once', () => {
    expect(COUNTRY_LIST).toHaveLength(Object.values(Country).length)
    expect(new Set(COUNTRY_LIST.map((country) => country.id)).size).toBe(COUNTRY_LIST.length)
  })

  it('keys each record by its own id', () => {
    for (const [key, country] of Object.entries(COUNTRIES)) {
      expect(country.id).toBe(key)
    }
  })

  it('uses unique, upper-case ISO alpha-2 codes', () => {
    const codes = COUNTRY_LIST.map((country) => country.code)

    expect(new Set(codes).size).toBe(codes.length)

    for (const code of codes) {
      expect(code).toMatch(/^[A-Z]{2}$/)
    }
  })

  it.each(COUNTRY_LIST.map((country) => [country.name.en, country] as const))(
    '%s has complete names and a capital in every language',
    (_, country) => {
      expect(country.name.pl.trim()).not.toBe('')
      expect(country.name.en.trim()).not.toBe('')
      expect(country.nativeName.trim()).not.toBe('')
      expect(country.capital.pl.trim()).not.toBe('')
      expect(country.capital.en.trim()).not.toBe('')
      expect(country.nativeCapital.trim()).not.toBe('')
    },
  )

  it('places every country in a subregion that is a leaf of the region tree', () => {
    for (const country of COUNTRY_LIST) {
      expect(LEAF_SUBREGIONS.has(country.subregion), country.name.en).toBe(true)
    }
  })

  it('uses only subregions the Subregion constant knows', () => {
    const known = new Set<string>(Object.values(Subregion))

    for (const country of COUNTRY_LIST) {
      expect(known.has(country.subregion)).toBe(true)
    }
  })

  it('names at least one official language, each with a translation', () => {
    for (const country of COUNTRY_LIST) {
      expect(country.officialLanguages.length, country.name.en).toBeGreaterThan(0)

      for (const language of country.officialLanguages) {
        expect(SPOKEN_LANGUAGE_NAMES[language], `${country.name.en}: ${language}`).toBeDefined()
      }
    }
  })

  it('describes every flag with known colours and a known layout', () => {
    for (const { name, flag } of COUNTRY_LIST) {
      expect(flag.colors.length, name.en).toBeGreaterThan(0)
      expect(FLAG_LAYOUTS.has(flag.layout), name.en).toBe(true)

      for (const color of [...flag.colors, ...flag.emblemColors]) {
        expect(FLAG_COLORS.has(color), `${name.en}: ${color}`).toBe(true)
      }
    }
  })

  it('marks a flag with emblem colours as having an emblem', () => {
    for (const { name, flag } of COUNTRY_LIST) {
      if (flag.emblemColors.length > 0) {
        expect(flag.hasEmblem, name.en).toBe(true)
      }
    }
  })

  it('getCountry returns the record for an id', () => {
    expect(getCountry(Country.Poland).code).toBe('PL')
    expect(getCountry(Country.Germany).capital.en).toBe('Berlin')
  })
})
