import { useMemo } from 'react'

import { expandBounds } from '@/helpers/mapView'
import { useWorldMap } from '@/hooks/useWorldMap'

import styles from './CountryShape.module.scss'

type CountryShapeProps = {
  code: string
  label: string
}

/**
 * The outline of a single country, scaled to a thumbnail. Framed on its
 * largest polygon, so France shows mainland France rather than half the globe.
 */
export function CountryShape({ code, label }: CountryShapeProps) {
  const state = useWorldMap()
  const map = state.status === 'ready' ? state.map : null

  const shape = useMemo(() => {
    const country = map?.countries.get(code)

    if (!map || !country) {
      return null
    }

    const [[x0, y0], [x1, y1]] = country.mainBounds
    // A little room around the outline.
    const margin = Math.max(x1 - x0, y1 - y0) * 0.1
    const [[left, top], [right, bottom]] = expandBounds(
      [
        [x0 - margin, y0 - margin],
        [x1 + margin, y1 + margin],
      ],
      // Never a zero-size frame; a point-only country gets room for its dot.
      country.area === 0 ? 1 : 0.01,
    )

    return {
      viewBox: `${left} ${top} ${right - left} ${bottom - top}`,
      paths: map.shapes.filter((item) => item.code === code),
      // Point-only countries (Tuvalu) have no outline; draw a dot instead.
      dot: country.area === 0 ? { cx: country.centroid[0], cy: country.centroid[1], r: 0.15 } : null,
    }
  }, [map, code])

  if (!shape) {
    return <span className={styles.shape} role="img" aria-label={label} />
  }

  return (
    <svg className={styles.shape} viewBox={shape.viewBox} role="img" aria-label={label}>
      {shape.paths.map((item) => (
        <path key={item.key} d={item.d} className={styles.outline} />
      ))}
      {shape.dot ? <circle className={styles.outline} {...shape.dot} /> : null}
    </svg>
  )
}
