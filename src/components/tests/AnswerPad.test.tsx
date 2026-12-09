import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { PadSlot } from '@/constants/answerPad'
import { renderWithProviders } from '@/test/render'

import { AnswerPad } from './AnswerPad'

const ALL = [
  { slot: PadSlot.Up, label: 'up' },
  { slot: PadSlot.Left, label: 'left' },
  { slot: PadSlot.Center, label: 'center' },
  { slot: PadSlot.Right, label: 'right' },
  { slot: PadSlot.Down, label: 'down' },
]

function renderPad(extra?: React.ReactNode, disabled = false) {
  const onPick = vi.fn()

  renderWithProviders(
    <>
      <AnswerPad items={ALL} onPick={onPick} ariaLabel="Pad" disabled={disabled} />
      {extra}
    </>,
  )

  return onPick
}

describe('AnswerPad', () => {
  it.each([
    ['{ArrowUp}', PadSlot.Up],
    ['w', PadSlot.Up],
    ['{ArrowLeft}', PadSlot.Left],
    ['a', PadSlot.Left],
    ['{Enter}', PadSlot.Center],
    ['{ArrowRight}', PadSlot.Right],
    ['D', PadSlot.Right],
    ['{ArrowDown}', PadSlot.Down],
    ['s', PadSlot.Down],
  ])('%s picks %s', async (key, slot) => {
    const onPick = renderPad()

    await userEvent.keyboard(key)

    expect(onPick).toHaveBeenCalledOnce()
    expect(onPick).toHaveBeenCalledWith(slot)
  })

  it('picks with a click', async () => {
    const onPick = renderPad()

    await userEvent.click(screen.getByRole('button', { name: 'down' }))

    expect(onPick).toHaveBeenCalledWith(PadSlot.Down)
  })

  it('lays the slots out where their keys are', () => {
    renderPad()

    expect(
      [...screen.getByRole('group', { name: 'Pad' }).querySelectorAll('button')].map(
        (button) => button.dataset.slot,
      ),
    ).toEqual(['up', 'left', 'center', 'right', 'down'])
  })

  it('leaves keys alone while typing in a field', async () => {
    const onPick = renderPad(<input aria-label="Field" />)

    await userEvent.type(screen.getByRole('textbox', { name: 'Field' }), 'wasd{Enter}')

    expect(onPick).not.toHaveBeenCalled()
  })

  it('lets Enter activate a focused button instead of the middle slot', async () => {
    const onOther = vi.fn()
    const onPick = renderPad(<button onClick={onOther}>Other</button>)

    screen.getByRole('button', { name: 'Other' }).focus()
    await userEvent.keyboard('{Enter}')

    expect(onOther).toHaveBeenCalledOnce()
    expect(onPick).not.toHaveBeenCalled()
  })

  it('does nothing while disabled', async () => {
    const onPick = renderPad(undefined, true)

    await userEvent.keyboard('{ArrowUp}{Enter}')

    expect(onPick).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'up' })).toBeDisabled()
  })

  it('stops the page from scrolling on the keys it uses', () => {
    renderPad()

    const event = new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true })

    document.body.dispatchEvent(event)

    expect(event.defaultPrevented).toBe(true)
  })
})
