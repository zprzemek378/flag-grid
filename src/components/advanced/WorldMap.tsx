import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent,
} from 'react'

import { Button } from '@/components/ui/Button'
import { ButtonVariant } from '@/components/ui/buttonVariant'
import {
  MARKER_AREA_THRESHOLD,
  clampView,
  frameCountries,
  zoomAt,
  type MapMark,
  type MapShape,
  type MapView,
  type Viewport,
  type WorldMapData,
} from '@/helpers/mapView'
import { MAP_FRAME_ATTRIBUTE } from '@/hooks/useMapFitHeight'
import { useWorldMap } from '@/hooks/useWorldMap'
import { useLanguage } from '@/i18n/useLanguage'

import styles from './WorldMap.module.scss'

/** Width of the viewport in SVG units; its height follows the element's aspect. */
const VIEWPORT_WIDTH = 1000
/** A press that moves less than this (CSS px) is a tap, not a drag. */
const TAP_TOLERANCE_PX = 8
const MARKER_RADIUS_PX = 5
/** Markers are tapped with a finger, so the hit area is larger than the dot. */
const MARKER_HIT_RADIUS_PX = 14
const ZOOM_STEP = 1.75
const ANIMATION_MS = 450

type WorldMapProps = {
  /** Countries to paint, keyed by alpha-2 code. */
  marks?: Readonly<Record<string, MapMark>>
  /**
   * Countries the view frames. Changing the list moves the view to the new
   * frame; the person can still pan and zoom freely in between.
   */
  frame: readonly string[]
  /** Makes countries tappable. Without it the map is only for looking at. */
  onSelect?: (code: string) => void
  label: string
  /** Height in CSS px. Without it the stylesheet's viewport-based default applies. */
  height?: number | null
}

/** A pannable, zoomable world map. Loads its data on first use. */
export function WorldMap(props: WorldMapProps) {
  const { t } = useLanguage()
  const state = useWorldMap()

  if (state.status === 'ready') {
    return <MapCanvas map={state.map} {...props} />
  }

  return (
    <div
      className={`${styles.frame} ${styles.placeholder}`}
      style={props.height ? { height: props.height } : undefined}
      {...{ [MAP_FRAME_ATTRIBUTE]: '' }}
    >
      {state.status === 'loading' ? (
        <span>{t('map.loading')}</span>
      ) : (
        <>
          <span>{t('map.error')}</span>
          <Button small variant={ButtonVariant.Secondary} onClick={state.retry}>
            {t('map.retry')}
          </Button>
        </>
      )}
    </div>
  )
}

type ShapesLayerProps = {
  shapes: MapShape[]
  marks: Readonly<Record<string, MapMark>>
}

/**
 * Every country outline. Memoised because the paths are large and never
 * change while the person pans and zooms.
 */
const ShapesLayer = memo(function ShapesLayer({ shapes, marks }: ShapesLayerProps) {
  // Painted countries go last, so their borders are not covered by neighbours.
  const ordered = useMemo(() => {
    const plain = shapes.filter((shape) => !shape.code || !marks[shape.code])
    const marked = shapes.filter((shape) => shape.code && marks[shape.code])

    return [...plain, ...marked]
  }, [shapes, marks])

  return (
    <g>
      {ordered.map((shape) => (
        <path
          key={shape.key}
          d={shape.d}
          className={shape.code ? styles.country : styles.territory}
          data-code={shape.code ?? undefined}
          data-mark={shape.code ? marks[shape.code] : undefined}
        />
      ))}
    </g>
  )
})

const NO_MARKS: Readonly<Record<string, MapMark>> = {}

type MapCanvasProps = WorldMapProps & {
  map: WorldMapData
}

type Gesture = {
  /** Where the first pointer went down, in CSS px. */
  origin: [number, number]
  moved: boolean
  /** A second finger joined, so this is a pinch and never a tap. */
  multiTouch: boolean
  code: string | null
}

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function MapCanvas({
  map,
  marks = NO_MARKS,
  frame,
  onSelect,
  label,
  height,
}: MapCanvasProps) {
  const { t } = useLanguage()
  const containerRef = useRef<HTMLDivElement>(null)
  const svgRef = useRef<SVGSVGElement>(null)

  // Element size in CSS px; the viewport keeps the same aspect ratio.
  const [size, setSize] = useState<{ width: number; height: number } | null>(null)
  const viewport = useMemo<Viewport | null>(
    () =>
      size
        ? { width: VIEWPORT_WIDTH, height: (VIEWPORT_WIDTH * size.height) / size.width }
        : null,
    [size],
  )

  const [view, setView] = useState<MapView | null>(null)
  // Event handlers read these, so a fast gesture never works on a stale view.
  const viewRef = useRef<MapView | null>(null)
  const viewportRef = useRef<Viewport | null>(null)
  const framedKeyRef = useRef<string | null>(null)
  const animationRef = useRef<number | null>(null)
  const pointersRef = useRef(new Map<number, [number, number]>())
  const gestureRef = useRef<Gesture | null>(null)

  const frameKey = frame.join(',')
  // The svg only mounts once the element has been measured.
  const ready = Boolean(viewport && view)

  const applyView = useCallback((next: MapView) => {
    viewRef.current = next
    setView(next)
  }, [])

  const stopAnimation = useCallback(() => {
    if (animationRef.current !== null) {
      cancelAnimationFrame(animationRef.current)
      animationRef.current = null
    }
  }, [])

  /** Glides to `target`, zooming on a log scale so the motion feels even. */
  const animateTo = useCallback(
    (target: MapView) => {
      stopAnimation()

      const from = viewRef.current
      const current = viewportRef.current

      if (!from || !current || prefersReducedMotion()) {
        applyView(target)
        return
      }

      const centreOf = (item: MapView): [number, number] => [
        (current.width / 2 - item.x) / item.k,
        (current.height / 2 - item.y) / item.k,
      ]
      const [fromX, fromY] = centreOf(from)
      const [toX, toY] = centreOf(target)
      const fromLog = Math.log(from.k)
      const toLog = Math.log(target.k)
      const start = performance.now()

      const step = (now: number) => {
        const progress = Math.min(1, (now - start) / ANIMATION_MS)
        const eased = 1 - (1 - progress) ** 3

        if (progress >= 1) {
          animationRef.current = null
          applyView(target)
          return
        }

        const k = Math.exp(fromLog + (toLog - fromLog) * eased)
        const cx = fromX + (toX - fromX) * eased
        const cy = fromY + (toY - fromY) * eased

        applyView({ k, x: current.width / 2 - cx * k, y: current.height / 2 - cy * k })
        animationRef.current = requestAnimationFrame(step)
      }

      animationRef.current = requestAnimationFrame(step)
    },
    [applyView, stopAnimation],
  )

  useEffect(() => stopAnimation, [stopAnimation])

  // Track the element size.
  useLayoutEffect(() => {
    const element = containerRef.current

    if (!element) {
      return
    }

    const measure = () => {
      const { width, height } = element.getBoundingClientRect()

      if (width === 0 || height === 0) {
        return
      }

      setSize((previous) =>
        previous && previous.width === width && previous.height === height
          ? previous
          : { width, height },
      )
    }

    measure()

    const observer = new ResizeObserver(measure)

    observer.observe(element)

    return () => observer.disconnect()
  }, [])

  // Frame the countries on first layout and whenever the frame changes;
  // on a plain resize keep the same centre.
  useLayoutEffect(() => {
    if (!viewport) {
      return
    }

    const previousViewport = viewportRef.current
    const current = viewRef.current

    viewportRef.current = viewport

    if (!current || framedKeyRef.current === null) {
      framedKeyRef.current = frameKey
      applyView(frameCountries(frameKey ? frameKey.split(',') : [], map, viewport))
      return
    }

    if (framedKeyRef.current !== frameKey) {
      framedKeyRef.current = frameKey
      animateTo(frameCountries(frameKey ? frameKey.split(',') : [], map, viewport))
      return
    }

    if (previousViewport && previousViewport !== viewport) {
      // Resized mid-glide (the map shrinks as the result appears): aim the
      // glide at the frame as it fits the new size.
      if (animationRef.current !== null) {
        animateTo(frameCountries(frameKey ? frameKey.split(',') : [], map, viewport))
        return
      }

      applyView(
        clampView(
          {
            ...current,
            x: current.x + (viewport.width - previousViewport.width) / 2,
            y: current.y + (viewport.height - previousViewport.height) / 2,
          },
          map,
          viewport,
        ),
      )
    }
  }, [viewport, frameKey, map, applyView, animateTo])

  /** Client coordinates to viewport units. */
  const toViewport = useCallback((clientX: number, clientY: number): [number, number] => {
    const svg = svgRef.current
    const current = viewportRef.current

    if (!svg || !current) {
      return [0, 0]
    }

    const rect = svg.getBoundingClientRect()

    return [
      ((clientX - rect.left) * current.width) / rect.width,
      ((clientY - rect.top) * current.height) / rect.height,
    ]
  }, [])

  // Wheel zoom needs a non-passive listener to keep the page from scrolling.
  useEffect(() => {
    const svg = svgRef.current

    if (!svg) {
      return
    }

    const handleWheel = (event: WheelEvent) => {
      const current = viewRef.current
      const currentViewport = viewportRef.current

      if (!current || !currentViewport) {
        return
      }

      event.preventDefault()
      stopAnimation()

      const lineHeight = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16 : 1
      // Trackpad pinches arrive as wheel events with ctrlKey and small deltas.
      const sensitivity = event.ctrlKey ? 0.01 : 0.0015
      const factor = Math.exp(-event.deltaY * lineHeight * sensitivity)

      applyView(
        zoomAt(current, factor, toViewport(event.clientX, event.clientY), map, currentViewport),
      )
    }

    svg.addEventListener('wheel', handleWheel, { passive: false })

    return () => svg.removeEventListener('wheel', handleWheel)
  }, [ready, map, applyView, stopAnimation, toViewport])

  const handlePointerDown = (event: PointerEvent<SVGSVGElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) {
      return
    }

    stopAnimation()
    event.currentTarget.setPointerCapture(event.pointerId)

    const pointers = pointersRef.current

    pointers.set(event.pointerId, toViewport(event.clientX, event.clientY))

    if (pointers.size === 1) {
      const hit = (event.target as Element).closest('[data-code]')

      gestureRef.current = {
        origin: [event.clientX, event.clientY],
        moved: false,
        multiTouch: false,
        code: hit?.getAttribute('data-code') ?? null,
      }
    } else if (gestureRef.current) {
      gestureRef.current.multiTouch = true
    }
  }

  const handlePointerMove = (event: PointerEvent<SVGSVGElement>) => {
    const pointers = pointersRef.current
    const previous = pointers.get(event.pointerId)
    const current = viewRef.current
    const currentViewport = viewportRef.current

    if (!previous || !current || !currentViewport) {
      return
    }

    const point = toViewport(event.clientX, event.clientY)
    const gesture = gestureRef.current

    if (
      gesture &&
      !gesture.moved &&
      Math.hypot(event.clientX - gesture.origin[0], event.clientY - gesture.origin[1]) >
        TAP_TOLERANCE_PX
    ) {
      gesture.moved = true
    }

    if (pointers.size === 1) {
      pointers.set(event.pointerId, point)

      if (!gesture?.moved) {
        return
      }

      applyView(
        clampView(
          {
            k: current.k,
            x: current.x + point[0] - previous[0],
            y: current.y + point[1] - previous[1],
          },
          map,
          currentViewport,
        ),
      )
      return
    }

    // Pinch: zoom by the change in finger distance, pan by the midpoint shift.
    const other = [...pointers.entries()].find(([id]) => id !== event.pointerId)?.[1]

    pointers.set(event.pointerId, point)

    if (!other) {
      return
    }

    const previousDistance = Math.hypot(previous[0] - other[0], previous[1] - other[1])
    const nextDistance = Math.hypot(point[0] - other[0], point[1] - other[1])

    if (previousDistance === 0) {
      return
    }

    const previousMid: [number, number] = [
      (previous[0] + other[0]) / 2,
      (previous[1] + other[1]) / 2,
    ]
    const zoomed = zoomAt(
      current,
      nextDistance / previousDistance,
      previousMid,
      map,
      currentViewport,
    )

    applyView(
      clampView(
        {
          k: zoomed.k,
          x: zoomed.x + (point[0] + other[0]) / 2 - previousMid[0],
          y: zoomed.y + (point[1] + other[1]) / 2 - previousMid[1],
        },
        map,
        currentViewport,
      ),
    )
  }

  const handlePointerEnd = (event: PointerEvent<SVGSVGElement>) => {
    const pointers = pointersRef.current

    if (!pointers.delete(event.pointerId) || pointers.size > 0) {
      return
    }

    const gesture = gestureRef.current

    gestureRef.current = null

    if (
      event.type === 'pointerup' &&
      gesture &&
      !gesture.moved &&
      !gesture.multiTouch &&
      gesture.code &&
      onSelect
    ) {
      onSelect(gesture.code)
    }
  }

  const zoomBy = (factor: number) => {
    const current = viewRef.current
    const currentViewport = viewportRef.current

    if (!current || !currentViewport) {
      return
    }

    animateTo(
      zoomAt(
        current,
        factor,
        [currentViewport.width / 2, currentViewport.height / 2],
        map,
        currentViewport,
      ),
    )
  }

  const resetView = () => {
    const currentViewport = viewportRef.current

    if (currentViewport) {
      animateTo(frameCountries(frameKey ? frameKey.split(',') : [], map, currentViewport))
    }
  }

  // CSS px per map unit at the current zoom; markers are sized in CSS px.
  const pixelsPerUnit = view && size ? (size.width / VIEWPORT_WIDTH) * view.k : 0

  const markers = useMemo(() => {
    if (pixelsPerUnit === 0) {
      return []
    }

    const visibleArea = pixelsPerUnit * pixelsPerUnit

    return [...map.countries.values()]
      .filter((country) => country.area * visibleArea < MARKER_AREA_THRESHOLD)
      .sort((a, b) => Number(Boolean(marks[a.code])) - Number(Boolean(marks[b.code])))
  }, [map, marks, pixelsPerUnit])

  const interactive = Boolean(onSelect)

  return (
    <div
      ref={containerRef}
      className={
        interactive ? `${styles.frame} ${styles.interactive}` : styles.frame
      }
      style={height ? { height } : undefined}
      {...{ [MAP_FRAME_ATTRIBUTE]: '' }}
    >
      {ready && viewport && view ? (
        <svg
          ref={svgRef}
          className={styles.svg}
          viewBox={`0 0 ${viewport.width} ${viewport.height}`}
          role="img"
          aria-label={label}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
        >
          <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
            <ShapesLayer shapes={map.shapes} marks={marks} />
            <g>
              {markers.map((country) => {
                const [cx, cy] = country.centroid

                return (
                  <g key={country.code} data-code={country.code}>
                    <circle
                      className={styles.markerHit}
                      cx={cx}
                      cy={cy}
                      r={MARKER_HIT_RADIUS_PX / pixelsPerUnit}
                    />
                    <circle
                      className={styles.marker}
                      cx={cx}
                      cy={cy}
                      r={MARKER_RADIUS_PX / pixelsPerUnit}
                      data-mark={marks[country.code]}
                    />
                  </g>
                )
              })}
            </g>
          </g>
        </svg>
      ) : null}

      <div className={styles.controls}>
        <Button
          iconOnly
          variant={ButtonVariant.Secondary}
          aria-label={t('map.zoomIn')}
          title={t('map.zoomIn')}
          onClick={() => zoomBy(ZOOM_STEP)}
        >
          +
        </Button>
        <Button
          iconOnly
          variant={ButtonVariant.Secondary}
          aria-label={t('map.zoomOut')}
          title={t('map.zoomOut')}
          onClick={() => zoomBy(1 / ZOOM_STEP)}
        >
          −
        </Button>
        <Button
          iconOnly
          variant={ButtonVariant.Secondary}
          aria-label={t('map.reset')}
          title={t('map.reset')}
          onClick={resetView}
        >
          ⟲
        </Button>
      </div>
    </div>
  )
}
