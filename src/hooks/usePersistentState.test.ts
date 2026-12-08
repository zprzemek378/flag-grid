import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { usePersistentBoolean } from './usePersistentBoolean'
import { usePersistentSet } from './usePersistentSet'

describe('usePersistentBoolean', () => {
  it('uses the default until something is stored', () => {
    expect(renderHook(() => usePersistentBoolean('b', true)).result.current[0]).toBe(true)

    localStorage.setItem('b', 'false')

    expect(renderHook(() => usePersistentBoolean('b', true)).result.current[0]).toBe(false)
  })

  it('ignores a stored value that is not a boolean', () => {
    localStorage.setItem('b', 'maybe')

    expect(renderHook(() => usePersistentBoolean('b', false)).result.current[0]).toBe(false)
  })

  it('updates and persists', () => {
    const { result } = renderHook(() => usePersistentBoolean('b', false))

    act(() => result.current[1](true))

    expect(result.current[0]).toBe(true)
    expect(localStorage.getItem('b')).toBe('true')
  })
})

describe('usePersistentSet', () => {
  const allowed = ['a', 'b', 'c'] as const

  it('starts from the defaults when nothing is stored', () => {
    const { result } = renderHook(() => usePersistentSet('s', ['a'], allowed))

    expect([...result.current[0]]).toEqual(['a'])
  })

  it('keeps an empty stored set as a real choice', () => {
    localStorage.setItem('s', '[]')

    const { result } = renderHook(() => usePersistentSet('s', ['a'], allowed))

    expect(result.current[0].size).toBe(0)
  })

  it('drops stored values that are no longer allowed', () => {
    localStorage.setItem('s', JSON.stringify(['a', 'gone', 7, 'c']))

    const { result } = renderHook(() => usePersistentSet('s', [], allowed))

    expect([...result.current[0]]).toEqual(['a', 'c'])
  })

  it('falls back to the defaults for a value that is not a list', () => {
    localStorage.setItem('s', '{"a":1}')

    const { result } = renderHook(() => usePersistentSet('s', ['b'], allowed))

    expect([...result.current[0]]).toEqual(['b'])
  })

  it('updates and persists', () => {
    const { result } = renderHook(() => usePersistentSet<string>('s', [], allowed))

    act(() => result.current[1](new Set(['b', 'c'])))

    expect([...result.current[0]]).toEqual(['b', 'c'])
    expect(JSON.parse(localStorage.getItem('s') ?? '')).toEqual(['b', 'c'])
  })
})
