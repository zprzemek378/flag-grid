// A tiny stand-in for the world map: two countries side by side, a microstate
// between them and one territory the app does not ask about.

import { vi } from 'vitest'

import type { WorldMapData } from '@/helpers/mapView'

export const FAKE_MAP: WorldMapData = {
  width: 1000,
  height: 500,
  shapes: [
    { key: 'pl', code: 'PL', d: 'M100 100 H300 V300 H100 Z' },
    { key: 'de', code: 'DE', d: 'M400 100 H600 V300 H400 Z' },
    { key: 'gl', code: null, d: 'M700 50 H900 V150 H700 Z' },
    { key: 'va', code: 'VA', d: 'M350 200 H350.1 V200.1 H350 Z' },
  ],
  countries: new Map([
    ['PL', { code: 'PL', area: 40_000, mainBounds: [[100, 100], [300, 300]], centroid: [200, 200] }],
    ['DE', { code: 'DE', area: 40_000, mainBounds: [[400, 100], [600, 300]], centroid: [500, 200] }],
    ['VA', { code: 'VA', area: 0.01, mainBounds: [[350, 200], [350.1, 200.1]], centroid: [350, 200] }],
    ['TV', { code: 'TV', area: 0, mainBounds: [[950, 400], [950, 400]], centroid: [950, 400] }],
  ]),
}

/** Every element reports the same box, so the map has a size to lay out in. */
export function mockElementSize(width = 800, height = 500) {
  return vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({
    x: 0,
    y: 0,
    top: 0,
    left: 0,
    width,
    height,
    right: width,
    bottom: height,
    toJSON: () => ({}),
  } as DOMRect)
}

/** Makes animations jump straight to their end. */
export function preferReducedMotion() {
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (query) => ({ matches: query.includes('reduced-motion'), media: query }) as MediaQueryList,
  )
}
