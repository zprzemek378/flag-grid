import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { WorldMapData } from '@/helpers/mapView'

const buildWorldMap = vi.fn<() => Promise<WorldMapData>>()

vi.mock('@/helpers/worldMap', () => ({ buildWorldMap: () => buildWorldMap() }))

const MAP: WorldMapData = { width: 1000, height: 500, shapes: [], countries: new Map() }

/** A fresh module per test, so the page-wide cache starts empty. */
async function loadHook() {
  vi.resetModules()

  return (await import('./useWorldMap')).useWorldMap
}

describe('useWorldMap', () => {
  beforeEach(() => {
    buildWorldMap.mockReset()
  })

  it('loads the map once and shares it', async () => {
    buildWorldMap.mockResolvedValue(MAP)

    const useWorldMap = await loadHook()
    const first = renderHook(() => useWorldMap())

    expect(first.result.current.status).toBe('loading')

    await waitFor(() => expect(first.result.current).toEqual({ status: 'ready', map: MAP }))

    // A later user gets it synchronously, without a loading flash.
    const second = renderHook(() => useWorldMap())

    expect(second.result.current).toEqual({ status: 'ready', map: MAP })
    expect(buildWorldMap).toHaveBeenCalledTimes(1)
  })

  it('shares a load that is still in flight', async () => {
    let resolve: (map: WorldMapData) => void = () => {}

    buildWorldMap.mockReturnValue(new Promise((done) => (resolve = done)))

    const useWorldMap = await loadHook()
    const one = renderHook(() => useWorldMap())
    const two = renderHook(() => useWorldMap())

    await act(async () => resolve(MAP))

    expect(one.result.current.status).toBe('ready')
    expect(two.result.current.status).toBe('ready')
    expect(buildWorldMap).toHaveBeenCalledTimes(1)
  })

  it('reports an error and can retry', async () => {
    buildWorldMap.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(MAP)

    const useWorldMap = await loadHook()
    const { result } = renderHook(() => useWorldMap())

    await waitFor(() => expect(result.current.status).toBe('error'))

    act(() => {
      if (result.current.status === 'error') {
        result.current.retry()
      }
    })

    expect(result.current.status).toBe('loading')

    await waitFor(() => expect(result.current.status).toBe('ready'))
    expect(buildWorldMap).toHaveBeenCalledTimes(2)
  })

  it('ignores a result that arrives after unmounting', async () => {
    let resolve: (map: WorldMapData) => void = () => {}

    buildWorldMap.mockReturnValue(new Promise((done) => (resolve = done)))

    const useWorldMap = await loadHook()
    const { unmount } = renderHook(() => useWorldMap())

    unmount()

    await act(async () => resolve(MAP))

    // A new user still benefits from the finished load.
    expect(renderHook(() => useWorldMap()).result.current.status).toBe('ready')
  })
})
