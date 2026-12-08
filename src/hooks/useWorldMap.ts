import { useCallback, useEffect, useState } from 'react'

import type { WorldMapData } from '@/helpers/mapView'

let loaded: WorldMapData | null = null
let pending: Promise<WorldMapData> | null = null

/** Loads the map once per page; a failed attempt can be retried. */
function loadWorldMap(): Promise<WorldMapData> {
  pending ??= import('@/helpers/worldMap')
    .then((module) => module.buildWorldMap())
    .then((map) => {
      loaded = map
      return map
    })
    .catch((error: unknown) => {
      pending = null
      throw error
    })

  return pending
}

export type WorldMapState =
  | { status: 'loading' }
  | { status: 'error'; retry: () => void }
  | { status: 'ready'; map: WorldMapData }

/**
 * The world map, fetched on first use. Later callers get it synchronously, so
 * moving to the next question never flashes a loading state.
 */
export function useWorldMap(): WorldMapState {
  const [map, setMap] = useState<WorldMapData | null>(loaded)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (map) {
      return
    }

    let active = true

    loadWorldMap().then(
      (result) => {
        if (active) {
          setMap(result)
        }
      },
      () => {
        if (active) {
          setFailed(true)
        }
      },
    )

    return () => {
      active = false
    }
  }, [map, attempt])

  const retry = useCallback(() => {
    setFailed(false)
    setAttempt((value) => value + 1)
  }, [])

  if (map) {
    return { status: 'ready', map }
  }

  return failed ? { status: 'error', retry } : { status: 'loading' }
}
