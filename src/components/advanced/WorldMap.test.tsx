import { fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { MapMark } from '@/helpers/mapView'
import type { WorldMapState } from '@/hooks/useWorldMap'
import { FAKE_MAP, mockElementSize, preferReducedMotion } from '@/test/fakeWorldMap'
import { renderWithProviders, tr } from '@/test/render'

import { WorldMap } from './WorldMap'

let mapState: WorldMapState = { status: 'ready', map: FAKE_MAP }

vi.mock('@/hooks/useWorldMap', () => ({ useWorldMap: () => mapState }))

function zoom(): number {
  const transform = document.querySelector('svg > g')?.getAttribute('transform') ?? ''

  return Number(/scale\(([\d.]+)\)/.exec(transform)?.[1])
}

function shape(code: string) {
  return document.querySelector(`path[data-code="${code}"]`) as SVGPathElement
}

function tap(element: Element, x = 10, y = 10) {
  fireEvent.pointerDown(element, { pointerId: 1, button: 0, clientX: x, clientY: y })
  fireEvent.pointerUp(element, { pointerId: 1, clientX: x, clientY: y })
}

describe('WorldMap', () => {
  beforeEach(() => {
    mapState = { status: 'ready', map: FAKE_MAP }
    mockElementSize()
    preferReducedMotion()
  })

  it('shows a loading state', () => {
    mapState = { status: 'loading' }
    renderWithProviders(<WorldMap frame={[]} label="Map" />)

    expect(screen.getByText(tr('map.loading'))).toBeInTheDocument()
  })

  it('offers a retry when loading failed', async () => {
    const retry = vi.fn()

    mapState = { status: 'error', retry }
    renderWithProviders(<WorldMap frame={[]} label="Map" />)

    expect(screen.getByText(tr('map.error'))).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: tr('map.retry') }))

    expect(retry).toHaveBeenCalledOnce()
  })

  it('draws every shape, coding only the countries the app knows', () => {
    renderWithProviders(<WorldMap frame={[]} label="World" />)

    expect(screen.getByRole('img', { name: 'World' })).toBeInTheDocument()
    expect(document.querySelectorAll('path')).toHaveLength(4)
    expect(document.querySelectorAll('path[data-code]')).toHaveLength(3)
  })

  it('paints marked countries', () => {
    renderWithProviders(
      <WorldMap frame={['PL']} label="Map" marks={{ PL: MapMark.Target, DE: MapMark.Wrong }} />,
    )

    expect(shape('PL')).toHaveAttribute('data-mark', 'target')
    expect(shape('DE')).toHaveAttribute('data-mark', 'wrong')
    expect(shape('VA')).not.toHaveAttribute('data-mark')
  })

  it('draws marked countries last, so their borders stay visible', () => {
    renderWithProviders(<WorldMap frame={[]} label="Map" marks={{ PL: MapMark.Correct }} />)

    const codes = [...document.querySelectorAll('path')].map((path) => path.getAttribute('data-code'))

    expect(codes.at(-1)).toBe('PL')
  })

  it('marks tiny countries and point-only ones with a dot', () => {
    renderWithProviders(<WorldMap frame={[]} label="Map" marks={{ VA: MapMark.Target }} />)

    const markers = [...document.querySelectorAll('g[data-code] > circle[data-mark], g[data-code]')]
      .map((node) => node.getAttribute('data-code'))
      .filter(Boolean)

    expect(markers).toEqual(expect.arrayContaining(['VA', 'TV']))
    expect(markers).not.toContain('PL')
    expect(document.querySelector('g[data-code="VA"] circle[data-mark="target"]')).not.toBeNull()
  })

  it('reports a tapped country', () => {
    const onSelect = vi.fn()

    renderWithProviders(<WorldMap frame={[]} label="Map" onSelect={onSelect} />)

    tap(shape('DE'))

    expect(onSelect).toHaveBeenCalledWith('DE')
  })

  it('reports a tapped marker as its country', () => {
    const onSelect = vi.fn()

    renderWithProviders(<WorldMap frame={[]} label="Map" onSelect={onSelect} />)

    tap(document.querySelector('g[data-code="VA"] circle')!)

    expect(onSelect).toHaveBeenCalledWith('VA')
  })

  it('ignores taps on the sea and on territories', () => {
    const onSelect = vi.fn()

    renderWithProviders(<WorldMap frame={[]} label="Map" onSelect={onSelect} />)

    tap(screen.getByRole('img'))
    tap(document.querySelector('path:not([data-code])')!)

    expect(onSelect).not.toHaveBeenCalled()
  })

  it('treats a drag as panning, not as a tap', () => {
    const onSelect = vi.fn()

    renderWithProviders(<WorldMap frame={['PL']} label="Map" onSelect={onSelect} />)

    const before = document.querySelector('svg > g')!.getAttribute('transform')
    const target = shape('PL')

    fireEvent.pointerDown(target, { pointerId: 1, button: 0, clientX: 100, clientY: 100 })
    fireEvent.pointerMove(target, { pointerId: 1, clientX: 160, clientY: 130 })
    fireEvent.pointerUp(target, { pointerId: 1, clientX: 160, clientY: 130 })

    expect(onSelect).not.toHaveBeenCalled()
    expect(document.querySelector('svg > g')!.getAttribute('transform')).not.toBe(before)
  })

  it('does not count a pinch as a tap', () => {
    const onSelect = vi.fn()

    renderWithProviders(<WorldMap frame={['PL']} label="Map" onSelect={onSelect} />)

    const target = shape('PL')
    const before = zoom()

    fireEvent.pointerDown(target, { pointerId: 1, button: 0, clientX: 100, clientY: 100 })
    fireEvent.pointerDown(target, { pointerId: 2, button: 0, clientX: 200, clientY: 100 })
    fireEvent.pointerMove(target, { pointerId: 2, clientX: 300, clientY: 100 })
    fireEvent.pointerUp(target, { pointerId: 2, clientX: 300, clientY: 100 })
    fireEvent.pointerUp(target, { pointerId: 1, clientX: 100, clientY: 100 })

    expect(zoom()).toBeGreaterThan(before)
    expect(onSelect).not.toHaveBeenCalled()
  })

  it('ignores the right mouse button', () => {
    const onSelect = vi.fn()

    renderWithProviders(<WorldMap frame={[]} label="Map" onSelect={onSelect} />)

    fireEvent.pointerDown(shape('PL'), { pointerId: 1, button: 2, pointerType: 'mouse' })
    fireEvent.pointerUp(shape('PL'), { pointerId: 1 })

    expect(onSelect).not.toHaveBeenCalled()
  })

  it('is not tappable without onSelect', () => {
    renderWithProviders(<WorldMap frame={[]} label="Map" />)

    expect(() => tap(shape('PL'))).not.toThrow()
  })

  it('zooms with the buttons and resets to the frame', async () => {
    renderWithProviders(<WorldMap frame={[]} label="Map" />)

    const start = zoom()

    await userEvent.click(screen.getByRole('button', { name: tr('map.zoomIn') }))
    expect(zoom()).toBeCloseTo(start * 1.75)

    await userEvent.click(screen.getByRole('button', { name: tr('map.zoomOut') }))
    expect(zoom()).toBeCloseTo(start)

    await userEvent.click(screen.getByRole('button', { name: tr('map.zoomIn') }))
    await userEvent.click(screen.getByRole('button', { name: tr('map.reset') }))
    expect(zoom()).toBeCloseTo(start)
  })

  it('zooms with the wheel', () => {
    renderWithProviders(<WorldMap frame={[]} label="Map" />)

    const start = zoom()

    fireEvent.wheel(screen.getByRole('img'), { deltaY: -200, clientX: 400, clientY: 250 })
    expect(zoom()).toBeGreaterThan(start)

    fireEvent.wheel(screen.getByRole('img'), { deltaY: 2000, clientX: 400, clientY: 250 })
    expect(zoom()).toBeCloseTo(start)
  })

  it('frames the given countries closer than the whole world', () => {
    renderWithProviders(<WorldMap frame={['PL']} label="Map" />)

    const framed = zoom()

    renderWithProviders(<WorldMap frame={[]} label="Other" />)

    const zooms = [...document.querySelectorAll('svg > g')].map((g) =>
      Number(/scale\(([\d.]+)\)/.exec(g.getAttribute('transform') ?? '')?.[1]),
    )

    expect(framed).toBeGreaterThan(zooms[1])
  })

  it('moves to a new frame when it changes', () => {
    const { rerender } = renderWithProviders(<WorldMap frame={[]} label="Map" />)
    const world = zoom()

    rerender(<WorldMap frame={['DE']} label="Map" />)

    expect(zoom()).toBeGreaterThan(world)
  })

  it('takes its height from the caller', () => {
    renderWithProviders(<WorldMap frame={[]} label="Map" height={333} />)

    expect(screen.getByRole('img').parentElement).toHaveStyle({ height: '333px' })
  })
})
