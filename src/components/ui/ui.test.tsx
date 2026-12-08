import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { Button } from './Button'
import { ButtonGroup } from './ButtonGroup'
import { Checkbox } from './Checkbox'
import { Panel } from './Panel'
import { ProgressBar } from './ProgressBar'

describe('Button', () => {
  it('is a plain button by default and passes props through', async () => {
    const onClick = vi.fn()

    render(
      <Button onClick={onClick} aria-label="Go">
        Go
      </Button>,
    )

    const button = screen.getByRole('button', { name: 'Go' })

    expect(button).toHaveAttribute('type', 'button')

    await userEvent.click(button)

    expect(onClick).toHaveBeenCalledOnce()
  })

  it('does not fire when disabled', async () => {
    const onClick = vi.fn()

    render(
      <Button disabled onClick={onClick}>
        No
      </Button>,
    )

    await userEvent.click(screen.getByRole('button'))

    expect(onClick).not.toHaveBeenCalled()
  })

  it('can submit a form', () => {
    const onSubmit = vi.fn((event: { preventDefault: () => void }) => event.preventDefault())

    render(
      <form onSubmit={onSubmit}>
        <Button type="submit">Send</Button>
      </form>,
    )

    fireEvent.click(screen.getByRole('button'))

    expect(onSubmit).toHaveBeenCalledOnce()
  })
})

describe('Checkbox', () => {
  it('reports the new checked state', async () => {
    const onChange = vi.fn()

    render(<Checkbox checked={false} onChange={onChange} label="Poland" />)

    await userEvent.click(screen.getByLabelText('Poland'))

    expect(onChange).toHaveBeenCalledWith(true)
  })

  it('shows the indeterminate state on the element', () => {
    render(<Checkbox checked={false} indeterminate onChange={() => {}} label="Europe" />)

    expect((screen.getByLabelText('Europe') as HTMLInputElement).indeterminate).toBe(true)
  })

  it('is never indeterminate while checked', () => {
    render(<Checkbox checked indeterminate onChange={() => {}} label="Europe" />)

    expect((screen.getByLabelText('Europe') as HTMLInputElement).indeterminate).toBe(false)
  })

  it('can be disabled', () => {
    render(<Checkbox checked={false} disabled onChange={() => {}} label="Siberia" />)

    expect(screen.getByLabelText('Siberia')).toBeDisabled()
  })
})

describe('ButtonGroup', () => {
  function renderGroup() {
    render(
      <ButtonGroup ariaLabel="Choice">
        <Button>One</Button>
        <Button>Two</Button>
        <Button disabled>Off</Button>
        <Button>Three</Button>
      </ButtonGroup>,
    )

    return {
      one: screen.getByRole('button', { name: 'One' }),
      two: screen.getByRole('button', { name: 'Two' }),
      three: screen.getByRole('button', { name: 'Three' }),
    }
  }

  it('moves focus with the arrow keys, skipping disabled buttons and wrapping', async () => {
    const { one, two, three } = renderGroup()

    one.focus()
    await userEvent.keyboard('{ArrowRight}')
    expect(two).toHaveFocus()

    await userEvent.keyboard('{ArrowDown}')
    expect(three).toHaveFocus()

    await userEvent.keyboard('{ArrowRight}')
    expect(one).toHaveFocus()

    await userEvent.keyboard('{ArrowLeft}')
    expect(three).toHaveFocus()

    await userEvent.keyboard('{ArrowUp}')
    expect(two).toHaveFocus()
  })

  it('jumps to the ends with Home and End', async () => {
    const { one, two, three } = renderGroup()

    two.focus()
    await userEvent.keyboard('{End}')
    expect(three).toHaveFocus()

    await userEvent.keyboard('{Home}')
    expect(one).toHaveFocus()
  })

  it('is a labelled group', () => {
    renderGroup()

    expect(screen.getByRole('group', { name: 'Choice' })).toBeInTheDocument()
  })
})

describe('ProgressBar', () => {
  it('exposes its value and fills proportionally', () => {
    render(<ProgressBar value={1} max={4} ariaLabel="Progress" label="1 of 4" />)

    const bar = screen.getByRole('progressbar', { name: 'Progress' })

    expect(bar).toHaveAttribute('aria-valuenow', '1')
    expect(bar).toHaveAttribute('aria-valuemax', '4')
    expect(bar.firstElementChild).toHaveStyle({ width: '25%' })
    expect(screen.getByText('1 of 4')).toBeInTheDocument()
  })

  it('stays empty when there is nothing to do', () => {
    render(<ProgressBar value={0} max={0} ariaLabel="Progress" />)

    expect(screen.getByRole('progressbar').firstElementChild).toHaveStyle({ width: '0%' })
  })
})

describe('Panel', () => {
  it('renders title, meta, actions and body', () => {
    render(
      <Panel title="Filters" meta="3 of 5" actions={<button type="button">All</button>} ariaLabel="Panel">
        Body
      </Panel>,
    )

    expect(screen.getByRole('region', { name: 'Panel' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Filters' })).toBeInTheDocument()
    expect(screen.getByText('3 of 5')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'All' })).toBeInTheDocument()
    expect(screen.getByText('Body')).toBeInTheDocument()
  })

  it('collapses its body', async () => {
    const onToggle = vi.fn()
    const { rerender } = render(
      <Panel title="T" collapsible onToggleCollapsed={onToggle} toggleLabel="Toggle">
        Body
      </Panel>,
    )

    const toggle = screen.getByRole('button', { name: 'Toggle' })

    expect(toggle).toHaveAttribute('aria-expanded', 'true')

    await userEvent.click(toggle)

    expect(onToggle).toHaveBeenCalledOnce()

    rerender(
      <Panel title="T" collapsible collapsed onToggleCollapsed={onToggle} toggleLabel="Toggle">
        Body
      </Panel>,
    )

    expect(screen.queryByText('Body')).toBeNull()
    expect(screen.getByRole('button', { name: 'Toggle' })).toHaveAttribute('aria-expanded', 'false')
  })

  it('ignores collapsed when it is not collapsible', () => {
    render(
      <Panel title="T" collapsed>
        Body
      </Panel>,
    )

    expect(screen.getByText('Body')).toBeInTheDocument()
  })
})
