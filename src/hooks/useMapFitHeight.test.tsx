import { act, render } from '@testing-library/react'
import { useRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { MAP_FRAME_ATTRIBUTE, useMapFitHeight } from './useMapFitHeight'

const sizes = { top: 100, container: 600, frame: 400 }

function rect(top: number, height: number): DOMRect {
  return { top, height, left: 0, width: 800, bottom: top + height, right: 800, x: 0, y: top } as DOMRect
}

function Probe({ enabled, onHeight }: { enabled: boolean; onHeight: (value: number | null) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const height = useMapFitHeight(ref, enabled)

  onHeight(height)

  return (
    <div ref={ref} data-testid="container">
      <div {...{ [MAP_FRAME_ATTRIBUTE]: '' }} data-testid="frame" />
    </div>
  )
}

function mockLayout() {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
    this: HTMLElement,
  ) {
    if (this.dataset.testid === 'frame') {
      return rect(sizes.top + 150, sizes.frame)
    }

    return rect(sizes.top, sizes.container)
  })
}

describe('useMapFitHeight', () => {
  afterEach(() => {
    Object.assign(sizes, { top: 100, container: 600, frame: 400 })
  })

  it('gives the map whatever height is left on screen', () => {
    mockLayout()
    window.innerHeight = 900

    const onHeight = vi.fn()

    render(<Probe enabled onHeight={onHeight} />)

    // 900 - top 100 - other content (600 - 400) - bottom gap 24.
    expect(onHeight).toHaveBeenLastCalledWith(576)
  })

  it('never goes below the minimum height', () => {
    mockLayout()
    window.innerHeight = 400

    const onHeight = vi.fn()

    render(<Probe enabled onHeight={onHeight} />)

    expect(onHeight).toHaveBeenLastCalledWith(256)
  })

  it('shrinks the map when content below it grows', () => {
    mockLayout()
    window.innerHeight = 900

    const onHeight = vi.fn()

    render(<Probe enabled onHeight={onHeight} />)

    // A result block of 150 px appears under the map.
    sizes.container = 750
    act(() => {
      window.dispatchEvent(new Event('resize'))
    })

    expect(onHeight).toHaveBeenLastCalledWith(426)
  })

  it('returns null when disabled', () => {
    mockLayout()

    const onHeight = vi.fn()

    render(<Probe enabled={false} onHeight={onHeight} />)

    expect(onHeight).toHaveBeenLastCalledWith(null)
  })
})
