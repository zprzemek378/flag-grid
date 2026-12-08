import { describe, expect, it } from 'vitest'

import {
  MAX_ZOOM,
  MIN_FRAME_SPAN,
  clampView,
  expandBounds,
  fitBounds,
  frameCountries,
  minZoom,
  unionBounds,
  zoomAt,
  type MapBounds,
  type WorldMapData,
} from './mapView'

const MAP: WorldMapData = {
  width: 1000,
  height: 500,
  shapes: [],
  countries: new Map([
    ['AA', { code: 'AA', area: 100, mainBounds: [[100, 100], [140, 120]], centroid: [120, 110] }],
    ['BB', { code: 'BB', area: 400, mainBounds: [[600, 300], [800, 400]], centroid: [700, 350] }],
  ]),
}

const VIEWPORT = { width: 1000, height: 600 }

/** Map point -> viewport point under a view. */
function project(view: { k: number; x: number; y: number }, [x, y]: [number, number]) {
  return [x * view.k + view.x, y * view.k + view.y]
}

describe('bounds helpers', () => {
  it('unions bounds', () => {
    expect(
      unionBounds([
        [[0, 10], [5, 20]],
        [[-5, 15], [3, 30]],
      ]),
    ).toEqual([[-5, 10], [5, 30]])
    expect(unionBounds([])).toBeNull()
  })

  it('expands small bounds around their centre', () => {
    expect(expandBounds([[10, 10], [20, 20]], 100)).toEqual([[-35, -35], [65, 65]])
  })

  it('leaves bounds that are already large enough', () => {
    const bounds: MapBounds = [[0, 0], [300, 200]]

    expect(expandBounds(bounds, 100)).toEqual(bounds)
  })
})

describe('minZoom', () => {
  it('is the zoom that fits the whole map', () => {
    expect(minZoom(MAP, VIEWPORT)).toBe(1)
    expect(minZoom(MAP, { width: 500, height: 600 })).toBe(0.5)
  })
})

describe('clampView', () => {
  it('centres a map smaller than the viewport', () => {
    expect(clampView({ k: 1, x: 300, y: -50 }, MAP, VIEWPORT)).toEqual({ k: 1, x: 0, y: 50 })
  })

  it('keeps zoom within limits', () => {
    expect(clampView({ k: 0.01, x: 0, y: 0 }, MAP, VIEWPORT).k).toBe(1)
    expect(clampView({ k: 10_000, x: 0, y: 0 }, MAP, VIEWPORT).k).toBe(MAX_ZOOM)
  })

  it('leaves no gap at the edges of a zoomed-in map', () => {
    const view = clampView({ k: 4, x: 500, y: 500 }, MAP, VIEWPORT)

    expect(view.x).toBe(0)
    expect(view.y).toBe(0)

    const far = clampView({ k: 4, x: -99_999, y: -99_999 }, MAP, VIEWPORT)

    expect(far.x).toBe(VIEWPORT.width - MAP.width * 4)
    expect(far.y).toBe(VIEWPORT.height - MAP.height * 4)
  })
})

describe('fitBounds', () => {
  it('centres the bounds in the viewport', () => {
    const bounds: MapBounds = [[400, 200], [600, 300]]
    const view = fitBounds(bounds, MAP, VIEWPORT)
    const [cx, cy] = project(view, [500, 250])

    expect(cx).toBeCloseTo(500)
    expect(cy).toBeCloseTo(300)
  })

  it('keeps the whole bounds visible with a margin', () => {
    const view = fitBounds([[400, 200], [600, 300]], MAP, VIEWPORT, 1.25)
    const [left, top] = project(view, [400, 200])
    const [right, bottom] = project(view, [600, 300])

    expect(left).toBeGreaterThan(0)
    expect(top).toBeGreaterThan(0)
    expect(right).toBeLessThan(VIEWPORT.width)
    expect(bottom).toBeLessThan(VIEWPORT.height)
  })

  it('handles zero-size bounds', () => {
    const view = fitBounds([[500, 250], [500, 250]], MAP, VIEWPORT)

    expect(view.k).toBe(MAX_ZOOM)
  })
})

describe('zoomAt', () => {
  it('keeps the anchor point still', () => {
    const start = clampView({ k: 2, x: -500, y: -300 }, MAP, VIEWPORT)
    const anchor: [number, number] = [400, 300]
    const mapPoint: [number, number] = [
      (anchor[0] - start.x) / start.k,
      (anchor[1] - start.y) / start.k,
    ]
    const zoomed = zoomAt(start, 1.5, anchor, MAP, VIEWPORT)
    const [x, y] = project(zoomed, mapPoint)

    expect(zoomed.k).toBeCloseTo(3)
    expect(x).toBeCloseTo(anchor[0])
    expect(y).toBeCloseTo(anchor[1])
  })

  it('stops at the zoom limits', () => {
    expect(zoomAt({ k: 1, x: 0, y: 50 }, 0.1, [0, 0], MAP, VIEWPORT).k).toBe(1)
    expect(zoomAt({ k: 70, x: 0, y: 0 }, 10, [0, 0], MAP, VIEWPORT).k).toBe(MAX_ZOOM)
  })
})

describe('frameCountries', () => {
  it('frames a single small country with at least the minimum span', () => {
    const view = frameCountries(['AA'], MAP, VIEWPORT)
    const visibleWidth = VIEWPORT.width / view.k

    expect(visibleWidth).toBeGreaterThanOrEqual(MIN_FRAME_SPAN)

    const [cx, cy] = project(view, [120, 110])

    expect(cx).toBeGreaterThan(0)
    expect(cx).toBeLessThan(VIEWPORT.width)
    expect(cy).toBeGreaterThan(0)
    expect(cy).toBeLessThan(VIEWPORT.height)
  })

  it('frames several countries together', () => {
    const view = frameCountries(['AA', 'BB'], MAP, VIEWPORT)

    for (const point of [[100, 100], [800, 400]] as [number, number][]) {
      const [x, y] = project(view, point)

      expect(x).toBeGreaterThanOrEqual(0)
      expect(x).toBeLessThanOrEqual(VIEWPORT.width)
      expect(y).toBeGreaterThanOrEqual(0)
      expect(y).toBeLessThanOrEqual(VIEWPORT.height)
    }
  })

  it('shows the whole map when no known country is given', () => {
    expect(frameCountries([], MAP, VIEWPORT)).toEqual({ k: 1, x: 0, y: 50 })
    expect(frameCountries(['ZZ'], MAP, VIEWPORT)).toEqual({ k: 1, x: 0, y: 50 })
  })
})
