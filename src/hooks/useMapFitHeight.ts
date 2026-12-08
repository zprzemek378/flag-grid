import { useLayoutEffect, useState, type RefObject } from 'react'

/** Attribute that marks the map frame inside a measured container. */
export const MAP_FRAME_ATTRIBUTE = 'data-map-frame'

/** Below this the map is too small to use; the page scrolls instead. */
const MIN_HEIGHT_PX = 256
/** Room left under the container: the page's own bottom padding. */
const BOTTOM_GAP_PX = 24
/** Ignore sub-pixel jitter between measurements. */
const TOLERANCE_PX = 2

/**
 * The map height (CSS px) that makes `container` end at the bottom of the
 * screen. Everything else in the container keeps its natural height, so when
 * a result block appears under the map, the map shrinks instead of pushing the
 * buttons off screen.
 *
 * Returns null until measured, and whenever `enabled` is false.
 */
export function useMapFitHeight(
  container: RefObject<HTMLElement | null>,
  enabled: boolean,
): number | null {
  const [height, setHeight] = useState<number | null>(null)

  useLayoutEffect(() => {
    const element = container.current

    if (!enabled || !element) {
      return
    }

    const update = () => {
      const frame = element.querySelector<HTMLElement>(`[${MAP_FRAME_ATTRIBUTE}]`)

      if (!frame) {
        return
      }

      const rect = element.getBoundingClientRect()
      const top = rect.top + window.scrollY
      // Neither value depends on the map's own height, so setting it cannot
      // feed back into the next measurement.
      const rest = rect.height - frame.getBoundingClientRect().height
      const next = Math.max(
        MIN_HEIGHT_PX,
        Math.floor(window.innerHeight - top - rest - BOTTOM_GAP_PX),
      )

      setHeight((previous) =>
        previous !== null && Math.abs(previous - next) < TOLERANCE_PX ? previous : next,
      )
    }

    update()

    const observer = new ResizeObserver(update)

    observer.observe(element)

    // On a touchscreen the address bar shows and hides while scrolling, which
    // changes only the height; refitting then would resize the map mid-gesture.
    let lastWidth = window.innerWidth
    const coarsePointer = window.matchMedia('(pointer: coarse)').matches

    const handleResize = () => {
      if (coarsePointer && window.innerWidth === lastWidth) {
        return
      }

      lastWidth = window.innerWidth
      update()
    }

    window.addEventListener('resize', handleResize)

    return () => {
      observer.disconnect()
      window.removeEventListener('resize', handleResize)
    }
  }, [container, enabled])

  return enabled ? height : null
}
