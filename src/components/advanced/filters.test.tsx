import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'

import { ALL_COUNTRY_FIELDS, CountryField } from '@/constants/display'
import { ALL_COUNTRY_CODES, SELECTION_TREE } from '@/constants/selectionTree'
import { renderWithProviders, tr } from '@/test/render'

import { CountryFieldsPanel } from './CountryFieldsPanel'
import { RegionFilter } from './RegionFilter'

describe('CountryFieldsPanel', () => {
  it('toggles single fields', async () => {
    const onChange = vi.fn()

    renderWithProviders(
      <CountryFieldsPanel title="Card" selected={new Set([CountryField.Code])} onChange={onChange} />,
    )

    await userEvent.click(screen.getByLabelText('Stolica'))
    expect([...onChange.mock.lastCall![0]]).toEqual([CountryField.Code, CountryField.Capital])

    await userEvent.click(screen.getByLabelText('Kod ISO'))
    expect([...onChange.mock.lastCall![0]]).toEqual([])
  })

  it('selects and clears everything, disabling what would do nothing', async () => {
    const onChange = vi.fn()
    const { rerender } = renderWithProviders(
      <CountryFieldsPanel title="Card" selected={new Set()} onChange={onChange} />,
    )

    expect(screen.getByRole('button', { name: tr('filters.clearAll') })).toBeDisabled()

    await userEvent.click(screen.getByRole('button', { name: tr('filters.selectAll') }))
    expect([...onChange.mock.lastCall![0]]).toEqual(ALL_COUNTRY_FIELDS)

    rerender(
      <CountryFieldsPanel title="Card" selected={new Set(ALL_COUNTRY_FIELDS)} onChange={onChange} />,
    )

    expect(screen.getByRole('button', { name: tr('filters.selectAll') })).toBeDisabled()

    await userEvent.click(screen.getByRole('button', { name: tr('filters.clearAll') }))
    expect(onChange.mock.lastCall![0].size).toBe(0)
  })
})

function StatefulFilter({ initial = new Set<string>(), expandedIds = ['europe'] }) {
  const [selected, setSelected] = useState<ReadonlySet<string>>(initial)
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set(expandedIds))
  const [collapsed, setCollapsed] = useState(false)

  return (
    <RegionFilter
      tree={SELECTION_TREE}
      selected={selected}
      onChange={setSelected}
      expanded={expanded}
      onToggleExpanded={(id) => {
        const next = new Set(expanded)

        if (next.has(id)) {
          next.delete(id)
        } else {
          next.add(id)
        }

        setExpanded(next)
      }}
      collapsed={collapsed}
      onToggleCollapsed={() => setCollapsed(!collapsed)}
    >
      <p>Presets here</p>
    </RegionFilter>
  )
}

describe('RegionFilter', () => {
  const total = ALL_COUNTRY_CODES.length

  it('shows the continents, the selected count and the slot content', () => {
    renderWithProviders(<StatefulFilter />)

    expect(screen.getByText(tr('filters.selectedCountries', { count: 0, total }))).toBeInTheDocument()
    expect(screen.getByLabelText(/^Europa\d/)).toBeInTheDocument()
    expect(screen.getByLabelText(/^Afryka\d/)).toBeInTheDocument()
    expect(screen.getByText('Presets here')).toBeInTheDocument()
  })

  it('selects a whole continent and shows partial parents', async () => {
    renderWithProviders(<StatefulFilter />)

    await userEvent.click(screen.getByLabelText(/^Skandynawia/))

    expect(screen.getByLabelText(/^Skandynawia/)).toBeChecked()
    expect((screen.getByLabelText(/^Europa\d/) as HTMLInputElement).indeterminate).toBe(true)
    expect(screen.getByText(tr('filters.selectedCountries', { count: 3, total }))).toBeInTheDocument()

    await userEvent.click(screen.getByLabelText(/^Europa\d/))

    expect(screen.getByLabelText(/^Europa\d/)).toBeChecked()
  })

  it('expands a subregion to show its countries', async () => {
    renderWithProviders(<StatefulFilter />)

    expect(screen.queryByLabelText('Norwegia')).toBeNull()

    const row = screen.getByLabelText(/^Skandynawia/).closest('div')!.parentElement!

    await userEvent.click(within(row).getByRole('button', { name: tr('filters.expand') }))

    await userEvent.click(screen.getByLabelText('Norwegia'))

    expect(screen.getByLabelText('Norwegia')).toBeChecked()
    expect((screen.getByLabelText(/^Skandynawia/) as HTMLInputElement).indeterminate).toBe(true)
  })

  it('disables subregions that hold no countries', async () => {
    renderWithProviders(<StatefulFilter expandedIds={['asia']} />)

    expect(screen.getByLabelText(/^Syberia/)).toBeDisabled()
  })

  it('selects and clears everything', async () => {
    renderWithProviders(<StatefulFilter />)

    await userEvent.click(screen.getByRole('button', { name: tr('filters.selectAll') }))

    expect(screen.getByText(tr('filters.selectedCountries', { count: total, total }))).toBeInTheDocument()
    expect(screen.getByRole('button', { name: tr('filters.selectAll') })).toBeDisabled()

    await userEvent.click(screen.getByRole('button', { name: tr('filters.clearAll') }))

    expect(screen.getByText(tr('filters.selectedCountries', { count: 0, total }))).toBeInTheDocument()
  })

  it('collapses the panel', async () => {
    renderWithProviders(<StatefulFilter />)

    await userEvent.click(screen.getAllByRole('button', { name: tr('filters.collapse') })[0])

    expect(screen.queryByText('Presets here')).toBeNull()
  })
})
