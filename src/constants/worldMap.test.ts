import { describe, expect, it } from 'vitest'

import { COUNTRY_LIST } from './countries'
import { CODE_BY_FEATURE_NAME, ISO_NUMERIC_BY_CODE, POINT_COUNTRIES } from './worldMap'

describe('world map code table', () => {
  it('maps every country except Kosovo to a three-digit numeric code', () => {
    for (const country of COUNTRY_LIST) {
      if (country.code === 'XK') {
        continue
      }

      expect(ISO_NUMERIC_BY_CODE[country.code], country.name.en).toMatch(/^\d{3}$/)
    }
  })

  it('never gives two countries the same numeric code', () => {
    const numeric = Object.values(ISO_NUMERIC_BY_CODE)

    expect(new Set(numeric).size).toBe(numeric.length)
  })

  it('only lists codes the app knows', () => {
    const known = new Set(COUNTRY_LIST.map((country) => country.code))

    for (const code of [
      ...Object.keys(ISO_NUMERIC_BY_CODE),
      ...Object.values(CODE_BY_FEATURE_NAME),
      ...Object.keys(POINT_COUNTRIES),
    ]) {
      expect(known.has(code), code).toBe(true)
    }
  })

  it('matches Kosovo by name, since it has no ISO code', () => {
    expect(CODE_BY_FEATURE_NAME.Kosovo).toBe('XK')
    expect(ISO_NUMERIC_BY_CODE.XK).toBeUndefined()
  })

  it('stores point countries as valid longitude and latitude', () => {
    for (const [longitude, latitude] of Object.values(POINT_COUNTRIES)) {
      expect(Math.abs(longitude)).toBeLessThanOrEqual(180)
      expect(Math.abs(latitude)).toBeLessThanOrEqual(90)
    }
  })
})
