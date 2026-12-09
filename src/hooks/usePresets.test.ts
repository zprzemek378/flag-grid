import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { STORAGE_KEYS } from '@/storage/localStorage'
import { readStoredPresets } from '@/storage/presets'

import { usePresets } from './usePresets'

const KNOWN = new Set(['PL', 'DE', 'SE', 'NO'])

function stored() {
  return readStoredPresets(KNOWN)
}

describe('usePresets', () => {
  it('starts empty', () => {
    expect(renderHook(() => usePresets()).result.current.presets).toEqual([])
  })

  it('saves a preset and persists it', () => {
    const { result } = renderHook(() => usePresets())

    act(() => result.current.savePreset('  Nordic  ', ['SE', 'NO']))

    expect(result.current.presets).toHaveLength(1)
    expect(result.current.presets[0]).toMatchObject({ name: 'Nordic', countries: ['SE', 'NO'] })
    expect(stored()).toEqual(result.current.presets)
  })

  it('ignores a blank name', () => {
    const { result } = renderHook(() => usePresets())

    act(() => result.current.savePreset('   ', ['PL']))

    expect(result.current.presets).toEqual([])
  })

  it('overwrites a preset with the same name, ignoring case', () => {
    const { result } = renderHook(() => usePresets())

    act(() => result.current.savePreset('Nordic', ['SE']))
    const { id } = result.current.presets[0]
    act(() => result.current.savePreset('NORDIC', ['NO']))

    expect(result.current.presets).toHaveLength(1)
    expect(result.current.presets[0]).toMatchObject({ id, name: 'Nordic', countries: ['NO'] })
  })

  it('turns an automatic preset into an own one when saved over by hand', () => {
    const { result } = renderHook(() => usePresets())

    act(() => {
      result.current.addPreset('Review', ['PL'], { source: 'Europa' })
    })
    act(() => result.current.savePreset('Review', ['DE']))

    expect(result.current.presets[0].review).toBeUndefined()
    expect(stored()[0].review).toBeUndefined()
  })

  it('updates and deletes by id', () => {
    const { result } = renderHook(() => usePresets())

    act(() => result.current.savePreset('A', ['PL']))
    act(() => result.current.savePreset('B', ['DE']))

    const [a, b] = result.current.presets

    act(() => result.current.updatePreset(a.id, ['SE']))

    expect(result.current.presets[0].countries).toEqual(['SE'])

    act(() => result.current.deletePreset(a.id))

    expect(result.current.presets.map((preset) => preset.id)).toEqual([b.id])
    expect(stored().map((preset) => preset.id)).toEqual([b.id])
  })

  it('addPreset never overwrites: a taken name gets a suffix', () => {
    const { result } = renderHook(() => usePresets())
    let first = result.current.presets[0]
    let second = first

    act(() => {
      first = result.current.addPreset('Review', ['PL'], { source: 'x' })
    })
    act(() => {
      second = result.current.addPreset('review', ['DE'], { source: 'x' })
    })

    expect(first.name).toBe('Review')
    expect(second.name).toBe('review (2)')
    expect(first.id).not.toBe(second.id)
    expect(result.current.presets).toHaveLength(2)
    expect(second.review).toEqual({ source: 'x' })
  })

  it('addPreset sees presets saved by another instance', () => {
    const one = renderHook(() => usePresets())
    const two = renderHook(() => usePresets())

    act(() => {
      one.result.current.addPreset('Shared', ['PL'])
    })

    let created = one.result.current.presets[0]

    act(() => {
      created = two.result.current.addPreset('Shared', ['DE'])
    })

    expect(created.name).toBe('Shared (2)')
    expect(stored().map((preset) => preset.name)).toEqual(['Shared', 'Shared (2)'])
  })

  it('reads presets already in storage', () => {
    localStorage.setItem(
      STORAGE_KEYS.presets,
      JSON.stringify([{ id: 'x', name: 'Old', countries: ['PL', 'ZZ'] }]),
    )

    const { result } = renderHook(() => usePresets())

    expect(result.current.presets[0]).toMatchObject({ id: 'x', countries: ['PL'] })
  })

  describe('renamePreset', () => {
    function setup() {
      const { result } = renderHook(() => usePresets())

      act(() => {
        result.current.savePreset('Nordic', ['SE', 'NO'])
        result.current.savePreset('Central', ['PL', 'DE'])
      })

      return result
    }

    it('renames a preset, trimmed, and persists it', () => {
      const result = setup()
      const id = result.current.presets[0].id
      let outcome = ''

      act(() => {
        outcome = result.current.renamePreset(id, '  Skandynawia  ')
      })

      expect(outcome).toBe('ok')
      expect(result.current.presets[0]).toMatchObject({ id, name: 'Skandynawia', countries: ['SE', 'NO'] })
      expect(stored()[0].name).toBe('Skandynawia')
    })

    it('refuses an empty name', () => {
      const result = setup()

      let outcome = ''

      act(() => {
        outcome = result.current.renamePreset(result.current.presets[0].id, '   ')
      })

      expect(outcome).toBe('empty')
      expect(result.current.presets[0].name).toBe('Nordic')
    })

    it('refuses a name another preset has, ignoring case', () => {
      const result = setup()

      let outcome = ''

      act(() => {
        outcome = result.current.renamePreset(result.current.presets[0].id, 'CENTRAL')
      })

      expect(outcome).toBe('taken')
      expect(stored().map((preset) => preset.name)).toEqual(['Nordic', 'Central'])
    })

    it('allows changing only the case of its own name', () => {
      const result = setup()

      let outcome = ''

      act(() => {
        outcome = result.current.renamePreset(result.current.presets[0].id, 'NORDIC')
      })

      expect(outcome).toBe('ok')
      expect(result.current.presets[0].name).toBe('NORDIC')
    })

    it('keeps an automatic preset automatic', () => {
      const { result } = renderHook(() => usePresets())

      act(() => {
        result.current.addPreset('Do powtórki', ['PL'], { source: 'Bałkany' })
      })
      act(() => {
        result.current.renamePreset(result.current.presets[0].id, 'Moje słabe kraje')
      })

      expect(stored()[0]).toMatchObject({ name: 'Moje słabe kraje', review: { source: 'Bałkany' } })
    })
  })
})

