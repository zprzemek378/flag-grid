// Builds the map from the real world-atlas file, so the code table, the
// projection and the framing are checked against the data the app ships.

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { beforeAll, describe, expect, it, vi } from 'vitest'

import { COUNTRY_LIST } from '@/constants/countries'

import type { WorldMapData } from './mapView'
import { buildWorldMap } from './worldMap'

// Tests run from the project root.
const ATLAS_PATH = resolve('node_modules/world-atlas/countries-50m.json')

let map: WorldMapData

beforeAll(async () => {
  const atlas = readFileSync(ATLAS_PATH, 'utf8')

  vi.stubGlobal('fetch', vi.fn(async () => new Response(atlas)))
  map = await buildWorldMap()
  vi.unstubAllGlobals()
}, 30_000)

describe('buildWorldMap', () => {
  it('projects to a 1000-unit-wide map shorter than it is wide', () => {
    expect(map.width).toBe(1000)
    expect(map.height).toBeGreaterThan(300)
    expect(map.height).toBeLessThan(map.width)
  })

  it('has a location for every country in the app', () => {
    for (const country of COUNTRY_LIST) {
      expect(map.countries.has(country.code), country.name.en).toBe(true)
    }
  })

  it('draws every country except point-only Tuvalu', () => {
    const drawn = new Set(map.shapes.map((shape) => shape.code))

    for (const country of COUNTRY_LIST) {
      expect(drawn.has(country.code), country.name.en).toBe(country.code !== 'TV')
    }

    expect(map.countries.get('TV')?.area).toBe(0)
  })

  it('leaves Antarctica out', () => {
    // Antarctica would reach the bottom edge of the projection.
    for (const country of map.countries.values()) {
      expect(country.mainBounds[1][1]).toBeLessThanOrEqual(map.height)
    }

    expect(map.shapes.some((shape) => shape.key.startsWith('010-'))).toBe(false)
  })

  it('keeps territories the app does not ask about, without a code', () => {
    expect(map.shapes.some((shape) => shape.code === null)).toBe(true)
  })

  it('merges Somaliland into Somalia and Northern Cyprus into Cyprus', () => {
    expect(map.shapes.filter((shape) => shape.code === 'SO').length).toBeGreaterThanOrEqual(2)
    expect(map.shapes.filter((shape) => shape.code === 'CY').length).toBeGreaterThanOrEqual(2)
  })

  it('finds Kosovo by name', () => {
    expect(map.shapes.some((shape) => shape.code === 'XK')).toBe(true)
  })

  it('frames France on its mainland, not on French Guiana', () => {
    const france = map.countries.get('FR')
    const germany = map.countries.get('DE')

    expect(france).toBeDefined()
    expect(germany).toBeDefined()

    const [[left], [right]] = france!.mainBounds
    const [[germanyLeft]] = germany!.mainBounds

    // Mainland France is narrow and sits right next to Germany.
    expect(right - left).toBeLessThan(50)
    expect(Math.abs(germanyLeft - right)).toBeLessThan(50)
  })

  it('places countries roughly where they are', () => {
    const x = (code: string) => map.countries.get(code)!.centroid[0]
    const y = (code: string) => map.countries.get(code)!.centroid[1]

    expect(x('US')).toBeLessThan(x('PL'))
    expect(x('PL')).toBeLessThan(x('JP'))
    expect(y('NO')).toBeLessThan(y('ZA'))
    expect(y('IS')).toBeLessThan(y('AU'))
  })

  it('gives microstates a tiny area, so they get markers', () => {
    expect(map.countries.get('VA')!.area).toBeLessThan(0.01)
    expect(map.countries.get('RU')!.area).toBeGreaterThan(1000)
  })

  it('fails loudly when the data cannot be fetched', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 404 })))

    await expect(buildWorldMap()).rejects.toThrow('HTTP 404')
  })
})
