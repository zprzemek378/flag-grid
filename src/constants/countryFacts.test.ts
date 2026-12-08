// Driving side, languages beyond the official ones and colonial past.

import { describe, expect, it } from 'vitest'

import { COLONIAL_POWERS, COLONIAL_POWER_NAMES, ColonialPower } from './colonialPowers'
import { COUNTRY_LIST } from './countries'
import { DRIVING_SIDES, DrivingSide } from './drivingSide'
import { SPOKEN_LANGUAGE_NAMES, SpokenLanguage } from './languages'

const byCode = new Map(COUNTRY_LIST.map((country) => [country.code, country]))

function codes(predicate: (country: (typeof COUNTRY_LIST)[number]) => boolean): string[] {
  return COUNTRY_LIST.filter(predicate)
    .map((country) => country.code)
    .sort()
}

describe('driving side', () => {
  it('is set for every country', () => {
    for (const country of COUNTRY_LIST) {
      expect(DRIVING_SIDES, country.code).toContain(country.drivingSide)
    }
  })

  it('is left exactly where traffic keeps left', () => {
    expect(codes((country) => country.drivingSide === DrivingSide.Left)).toEqual(
      [
        'AG', 'AU', 'BB', 'BD', 'BN', 'BS', 'BT', 'BW', 'CY', 'DM', 'FJ', 'GB', 'GD', 'GY',
        'ID', 'IE', 'IN', 'JM', 'JP', 'KE', 'KI', 'KN', 'LC', 'LK', 'LS', 'MT', 'MU', 'MV',
        'MW', 'MY', 'MZ', 'NA', 'NP', 'NR', 'NZ', 'PG', 'PK', 'SB', 'SC', 'SG', 'SR', 'SZ',
        'TH', 'TL', 'TO', 'TT', 'TV', 'TZ', 'UG', 'VC', 'WS', 'ZA', 'ZM', 'ZW',
      ].sort(),
    )
  })
})

describe('languages', () => {
  it('gives every country at least one official language', () => {
    for (const country of COUNTRY_LIST) {
      expect(country.officialLanguages.length, country.code).toBeGreaterThan(0)
    }
  })

  it('never repeats a language within a country or lists an official one as other', () => {
    for (const country of COUNTRY_LIST) {
      const all = [...country.officialLanguages, ...country.otherLanguages]

      expect(new Set(all).size, country.code).toBe(all.length)
    }
  })

  it('uses every defined language somewhere, and names each in both languages', () => {
    const used = new Set(
      COUNTRY_LIST.flatMap((country) => [...country.officialLanguages, ...country.otherLanguages]),
    )

    for (const language of Object.values(SpokenLanguage)) {
      expect(used.has(language), language).toBe(true)
      expect(SPOKEN_LANGUAGE_NAMES[language].pl, language).toBeTruthy()
      expect(SPOKEN_LANGUAGE_NAMES[language].en, language).toBeTruthy()
    }
  })

  it('has the data corrections made with this change', () => {
    expect(byCode.get('BI')?.officialLanguages).toContain(SpokenLanguage.English)
    expect(byCode.get('ZA')?.officialLanguages).toHaveLength(11)
    expect(byCode.get('BO')?.officialLanguages).toContain(SpokenLanguage.Guarani)
  })
})

describe('colonial past', () => {
  it('lists only known powers, each once', () => {
    for (const country of COUNTRY_LIST) {
      expect(new Set(country.colonialPowers).size, country.code).toBe(country.colonialPowers.length)

      for (const power of country.colonialPowers) {
        expect(COLONIAL_POWERS, country.code).toContain(power)
      }
    }
  })

  it('never lists a country as its own colonial power', () => {
    const powerOf: Record<string, ColonialPower> = {
      GB: ColonialPower.UnitedKingdom,
      FR: ColonialPower.France,
      ES: ColonialPower.Spain,
      PT: ColonialPower.Portugal,
      NL: ColonialPower.Netherlands,
      BE: ColonialPower.Belgium,
      DE: ColonialPower.Germany,
      IT: ColonialPower.Italy,
      DK: ColonialPower.Denmark,
      US: ColonialPower.UnitedStates,
      JP: ColonialPower.Japan,
    }

    for (const [code, power] of Object.entries(powerOf)) {
      expect(byCode.get(code)?.colonialPowers, code).not.toContain(power)
    }
  })

  it('gives every power at least one former colony and a name', () => {
    for (const power of COLONIAL_POWERS) {
      expect(
        COUNTRY_LIST.some((country) => country.colonialPowers.includes(power)),
        power,
      ).toBe(true)
      expect(COLONIAL_POWER_NAMES[power].pl).toBeTruthy()
    }
  })

  it('treats land empires and wartime occupations as out of scope', () => {
    for (const code of ['PL', 'FI', 'GR', 'TH', 'ET', 'LR', 'CN', 'IR', 'AF', 'KZ', 'TR']) {
      expect(byCode.get(code)?.colonialPowers, code).toEqual([])
    }
  })

  it.each([
    ['AO', [ColonialPower.Portugal]],
    ['CD', [ColonialPower.Belgium]],
    ['NA', [ColonialPower.Germany]],
    ['KR', [ColonialPower.Japan]],
    ['IS', [ColonialPower.Denmark]],
    ['PH', [ColonialPower.Spain, ColonialPower.UnitedStates]],
    ['CM', [ColonialPower.Germany, ColonialPower.France, ColonialPower.UnitedKingdom]],
  ])('%s was ruled by %j, oldest first', (code, powers) => {
    expect(byCode.get(code)?.colonialPowers).toEqual(powers)
  })
})
