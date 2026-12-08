import { screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import type { WorldMapState } from '@/hooks/useWorldMap'
import { FAKE_MAP } from '@/test/fakeWorldMap'
import { renderWithProviders } from '@/test/render'

import { CountryShape } from './CountryShape'

let mapState: WorldMapState = { status: 'ready', map: FAKE_MAP }

vi.mock('@/hooks/useWorldMap', () => ({ useWorldMap: () => mapState }))

describe('CountryShape', () => {
  it('draws only the country, framed on its main polygon', () => {
    mapState = { status: 'ready', map: FAKE_MAP }
    renderWithProviders(<CountryShape code="PL" label="Polska" />)

    const svg = screen.getByRole('img', { name: 'Polska' })
    const [x, y, width, height] = svg.getAttribute('viewBox')!.split(' ').map(Number)

    expect(svg.querySelectorAll('path')).toHaveLength(1)
    // Bounds 100..300 with a 10% margin on each side.
    expect(x).toBeCloseTo(80)
    expect(y).toBeCloseTo(80)
    expect(width).toBeCloseTo(240)
    expect(height).toBeCloseTo(240)
  })

  it('draws a dot for a country known only as a point', () => {
    mapState = { status: 'ready', map: FAKE_MAP }
    renderWithProviders(<CountryShape code="TV" label="Tuvalu" />)

    const svg = screen.getByRole('img', { name: 'Tuvalu' })

    expect(svg.querySelector('circle')).not.toBeNull()
    expect(svg.querySelector('path')).toBeNull()
  })

  it('keeps a labelled placeholder while the map loads or for unknown codes', () => {
    mapState = { status: 'loading' }
    renderWithProviders(<CountryShape code="PL" label="Polska" />)

    expect(screen.getByRole('img', { name: 'Polska' }).tagName).toBe('SPAN')

    mapState = { status: 'ready', map: FAKE_MAP }
    renderWithProviders(<CountryShape code="ZZ" label="Nowhere" />)

    expect(screen.getByRole('img', { name: 'Nowhere' }).tagName).toBe('SPAN')
  })
})
