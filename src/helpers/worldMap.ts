// Turns the world-atlas TopoJSON into ready-to-draw SVG paths. This module pulls
// in d3-geo, topojson-client and a ~750 kB data file, so it is only ever loaded
// through a dynamic import (see hooks/useWorldMap.ts).

import { geoNaturalEarth1, geoPath } from 'd3-geo'
import type { Feature, FeatureCollection, Geometry, Polygon } from 'geojson'
import { feature } from 'topojson-client'
import type { GeometryCollection, Topology } from 'topojson-specification'
// Served as a separate static file, so it is cached and parsed as plain JSON.
import worldAtlasUrl from 'world-atlas/countries-50m.json?url'

import {
  CODE_BY_FEATURE_NAME,
  EXCLUDED_FEATURE_NAMES,
  ISO_NUMERIC_BY_CODE,
  POINT_COUNTRIES,
} from '@/constants/worldMap'
import type { MapBounds, MapCountry, MapShape, WorldMapData } from '@/helpers/mapView'

/** Width of the map in SVG user units; the height follows from the projection. */
const MAP_WIDTH = 1000

type FeatureProperties = { name: string }

type WorldTopology = Topology<{ countries: GeometryCollection<FeatureProperties> }>

const CODE_BY_ISO_NUMERIC = new Map(
  Object.entries(ISO_NUMERIC_BY_CODE).map(([code, numeric]) => [numeric, code] as const),
)

function resolveCode(item: Feature<Geometry, FeatureProperties>): string | null {
  if (item.id !== undefined) {
    const code = CODE_BY_ISO_NUMERIC.get(String(item.id))

    if (code) {
      return code
    }
  }

  return CODE_BY_FEATURE_NAME[item.properties.name] ?? null
}

/** Each outer ring of a (multi)polygon as a polygon of its own. */
function splitPolygons(geometry: Geometry): Polygon[] {
  if (geometry.type === 'Polygon') {
    return [geometry]
  }

  if (geometry.type === 'MultiPolygon') {
    return geometry.coordinates.map((coordinates) => ({ type: 'Polygon', coordinates }))
  }

  return []
}

type CountryAccumulator = {
  area: number
  largestArea: number
  mainBounds: MapBounds
  centroid: [number, number]
}

export async function buildWorldMap(): Promise<WorldMapData> {
  const response = await fetch(worldAtlasUrl)

  if (!response.ok) {
    throw new Error(`Failed to load the world map: HTTP ${response.status}`)
  }

  const topology = (await response.json()) as WorldTopology
  const collection = feature(topology, topology.objects.countries) as FeatureCollection<
    Geometry,
    FeatureProperties
  >

  const features = collection.features.filter(
    (item) => !EXCLUDED_FEATURE_NAMES.has(item.properties.name),
  )

  const projection = geoNaturalEarth1().fitWidth(MAP_WIDTH, {
    type: 'FeatureCollection',
    features,
  })
  const path = geoPath(projection)
  const [, [, mapBottom]] = path.bounds({ type: 'FeatureCollection', features })

  const shapes: MapShape[] = []
  const accumulators = new Map<string, CountryAccumulator>()

  features.forEach((item, index) => {
    const d = path(item)

    if (!d) {
      return
    }

    const code = resolveCode(item)

    shapes.push({ key: `${item.id ?? item.properties.name}-${index}`, code, d })

    if (!code) {
      return
    }

    // The largest polygon frames the country, so France is not stretched to
    // French Guiana nor the United States to Alaska.
    const entry = accumulators.get(code) ?? {
      area: 0,
      largestArea: -1,
      mainBounds: [
        [0, 0],
        [0, 0],
      ],
      centroid: [0, 0],
    }

    for (const polygon of splitPolygons(item.geometry)) {
      const area = path.area(polygon)

      entry.area += area

      if (area > entry.largestArea) {
        entry.largestArea = area
        entry.mainBounds = path.bounds(polygon) as MapBounds
        entry.centroid = path.centroid(polygon) as [number, number]
      }
    }

    accumulators.set(code, entry)
  })

  const countries = new Map<string, MapCountry>()

  for (const [code, entry] of accumulators) {
    countries.set(code, {
      code,
      area: entry.area,
      mainBounds: entry.mainBounds,
      centroid: entry.centroid,
    })
  }

  for (const [code, coordinates] of Object.entries(POINT_COUNTRIES)) {
    const point = projection(coordinates)

    if (!point || countries.has(code)) {
      continue
    }

    const [x, y] = point

    countries.set(code, {
      code,
      area: 0,
      mainBounds: [
        [x, y],
        [x, y],
      ],
      centroid: [x, y],
    })
  }

  return {
    width: MAP_WIDTH,
    height: Math.ceil(mapBottom),
    shapes,
    countries,
  }
}
