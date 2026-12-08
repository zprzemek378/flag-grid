// Types of the prepared world map and the pure arithmetic of zooming and
// panning it. Kept free of d3 so it can ship in the main bundle while the map
// data itself is loaded lazily.

/** [[left, top], [right, bottom]] in map units. */
export type MapBounds = [[number, number], [number, number]]

export type MapShape = {
  key: string
  /** Alpha-2 code of the country the shape belongs to; null for territories the app does not ask about. */
  code: string | null
  /** SVG path data. */
  d: string
}

export type MapCountry = {
  code: string
  /** Projected area of all its shapes, in square map units. 0 for point-only countries. */
  area: number
  /** Bounds of its largest polygon: what a view frames to show the country. */
  mainBounds: MapBounds
  /** Centre of the largest polygon; where its marker goes. */
  centroid: [number, number]
}

export type WorldMapData = {
  width: number
  height: number
  shapes: MapShape[]
  countries: Map<string, MapCountry>
}

/** How a country is painted on the map. */
export const MapMark = {
  /** The country a question points at. */
  Target: 'target',
  /** Picked by the person, not yet checked. */
  Selected: 'selected',
  Correct: 'correct',
  Wrong: 'wrong',
} as const

export type MapMark = (typeof MapMark)[keyof typeof MapMark]

/** Screen position = map position × k + (x, y), in viewport units. */
export type MapView = {
  k: number
  x: number
  y: number
}

export type Viewport = {
  width: number
  height: number
}

export const MAX_ZOOM = 80

/**
 * Countries smaller than this on screen (square CSS px) get a marker, so a
 * microstate can still be seen and tapped.
 */
export const MARKER_AREA_THRESHOLD = 10

/** Smallest frame, in map units, so a single small country keeps its neighbours in view. */
export const MIN_FRAME_SPAN = 110

export function unionBounds(list: MapBounds[]): MapBounds | null {
  if (list.length === 0) {
    return null
  }

  let [[left, top], [right, bottom]] = list[0]

  for (const [[x0, y0], [x1, y1]] of list) {
    left = Math.min(left, x0)
    top = Math.min(top, y0)
    right = Math.max(right, x1)
    bottom = Math.max(bottom, y1)
  }

  return [
    [left, top],
    [right, bottom],
  ]
}

/** Grows the bounds around their centre until each side is at least `span`. */
export function expandBounds(bounds: MapBounds, span: number): MapBounds {
  const [[x0, y0], [x1, y1]] = bounds
  const cx = (x0 + x1) / 2
  const cy = (y0 + y1) / 2
  const halfWidth = Math.max(x1 - x0, span) / 2
  const halfHeight = Math.max(y1 - y0, span) / 2

  return [
    [cx - halfWidth, cy - halfHeight],
    [cx + halfWidth, cy + halfHeight],
  ]
}

/** The zoom that shows the whole map. */
export function minZoom(map: WorldMapData, viewport: Viewport): number {
  return Math.min(viewport.width / map.width, viewport.height / map.height)
}

/**
 * Keeps the zoom within limits and stops the map from being dragged out of
 * the viewport: the map's middle always stays reachable.
 */
export function clampView(view: MapView, map: WorldMapData, viewport: Viewport): MapView {
  const k = Math.min(Math.max(view.k, minZoom(map, viewport)), MAX_ZOOM)
  const scaledWidth = map.width * k
  const scaledHeight = map.height * k

  const clampAxis = (offset: number, scaled: number, size: number) => {
    // Smaller than the viewport: centre it. Larger: no gap at either edge.
    if (scaled <= size) {
      return (size - scaled) / 2
    }

    return Math.min(0, Math.max(size - scaled, offset))
  }

  return {
    k,
    x: clampAxis(view.x, scaledWidth, viewport.width),
    y: clampAxis(view.y, scaledHeight, viewport.height),
  }
}

/** The view that centres `bounds` with some margin around them. */
export function fitBounds(
  bounds: MapBounds,
  map: WorldMapData,
  viewport: Viewport,
  padding = 1.25,
): MapView {
  const [[x0, y0], [x1, y1]] = bounds
  const width = Math.max(x1 - x0, 1)
  const height = Math.max(y1 - y0, 1)
  const k = Math.min(viewport.width / width, viewport.height / height) / padding

  return clampView(
    {
      k,
      x: viewport.width / 2 - ((x0 + x1) / 2) * k,
      y: viewport.height / 2 - ((y0 + y1) / 2) * k,
    },
    map,
    viewport,
  )
}

/** Zooms by `factor`, keeping the viewport point `[px, py]` still. */
export function zoomAt(
  view: MapView,
  factor: number,
  [px, py]: [number, number],
  map: WorldMapData,
  viewport: Viewport,
): MapView {
  const k = Math.min(Math.max(view.k * factor, minZoom(map, viewport)), MAX_ZOOM)
  const ratio = k / view.k

  return clampView(
    { k, x: px - (px - view.x) * ratio, y: py - (py - view.y) * ratio },
    map,
    viewport,
  )
}

/** Frames the given countries, falling back to the whole map. */
export function frameCountries(
  codes: readonly string[],
  map: WorldMapData,
  viewport: Viewport,
): MapView {
  const bounds = unionBounds(
    codes
      .map((code) => map.countries.get(code)?.mainBounds)
      .filter((item): item is MapBounds => Boolean(item)),
  )

  if (!bounds) {
    return clampView({ k: 0, x: 0, y: 0 }, map, viewport)
  }

  return fitBounds(expandBounds(bounds, MIN_FRAME_SPAN), map, viewport)
}
