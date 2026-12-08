import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { Language } from '@/i18n/language'
import { renderWithProviders } from '@/test/render'

import { Modal } from './Modal'
import { MultilingualName } from './MultilingualName'
import { Table } from './Table'

describe('Modal', () => {
  it('renders a labelled dialog into the body', () => {
    render(
      <div data-testid="host">
        <Modal title="Export" closeLabel="Close" onClose={() => {}}>
          Content
        </Modal>
      </div>,
    )

    const dialog = screen.getByRole('dialog', { name: 'Export' })

    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(screen.getByTestId('host')).not.toContainElement(dialog)
  })

  it('closes on Escape, on the close button and on the backdrop only', async () => {
    const onClose = vi.fn()

    render(
      <Modal title="Export" closeLabel="Close" onClose={onClose}>
        Content
      </Modal>,
    )

    await userEvent.keyboard('{Escape}')
    await userEvent.click(screen.getByRole('button', { name: 'Close' }))
    // Clicks inside the dialog must not close it.
    await userEvent.click(screen.getByText('Content'))

    expect(onClose).toHaveBeenCalledTimes(2)

    fireEvent.click(screen.getByRole('presentation'))

    expect(onClose).toHaveBeenCalledTimes(3)
  })

  it('stops listening for Escape once closed', async () => {
    const onClose = vi.fn()
    const { unmount } = render(
      <Modal title="Export" closeLabel="Close" onClose={onClose}>
        Content
      </Modal>,
    )

    unmount()
    await userEvent.keyboard('{Escape}')

    expect(onClose).not.toHaveBeenCalled()
  })
})

describe('Table', () => {
  it('renders headers on both axes and a cell per pair', () => {
    const renderCell = vi.fn((row: string, column: string) => `${row}/${column}`)

    render(
      <Table
        caption="Flags"
        cornerContent="↘"
        columns={[
          { id: 'c1', content: 'Col 1' },
          { id: 'c2', content: 'Col 2' },
        ]}
        rows={[{ id: 'r1', content: 'Row 1' }]}
        renderCell={renderCell}
      />,
    )

    expect(screen.getByRole('table', { name: 'Flags' })).toBeInTheDocument()
    expect(screen.getAllByRole('columnheader').map((cell) => cell.textContent)).toEqual([
      'Col 1',
      'Col 2',
    ])
    expect(screen.getByRole('rowheader')).toHaveTextContent('Row 1')
    expect(screen.getByText('r1/c1')).toBeInTheDocument()
    expect(screen.getByText('r1/c2')).toBeInTheDocument()
    expect(screen.getByText('↘')).toBeInTheDocument()
    expect(renderCell).toHaveBeenCalledTimes(2)
  })
})

describe('MultilingualName', () => {
  const austria = { pl: 'Austria', en: 'Austria' }
  const germany = { pl: 'Niemcy', en: 'Germany' }

  it('lists the interface language, the native form and the other language', () => {
    renderWithProviders(<MultilingualName localized={germany} native="Deutschland" />)

    expect(screen.getAllByText(/./).map((node) => node.textContent)).toEqual(
      expect.arrayContaining(['Niemcy', 'Deutschland', 'Germany']),
    )
    expect(screen.getByText('Niemcy').nextSibling).toHaveTextContent('Deutschland')
  })

  it('puts English first in English', () => {
    renderWithProviders(<MultilingualName localized={germany} native="Deutschland" />, {
      language: Language.En,
    })

    expect(screen.getByText('Germany').nextSibling).toHaveTextContent('Deutschland')
  })

  it('shows identical names once', () => {
    renderWithProviders(<MultilingualName localized={austria} native="Österreich" />)

    expect(screen.getAllByText('Austria')).toHaveLength(1)
    expect(screen.getByText('Österreich')).toBeInTheDocument()
  })
})
