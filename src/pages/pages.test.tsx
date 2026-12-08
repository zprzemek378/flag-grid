import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import { COUNTRY_LIST } from '@/constants/countries'
import { STORAGE_KEYS } from '@/storage/localStorage'
import { renderWithProviders, tr } from '@/test/render'

import { FlagsPage } from './FlagsPage'
import { HomePage } from './HomePage'
import { NotFoundPage } from './NotFoundPage'

describe('HomePage', () => {
  it('shows the title', () => {
    renderWithProviders(<HomePage />)

    expect(screen.getByRole('heading', { name: tr('home.title') })).toBeInTheDocument()
  })
})

describe('NotFoundPage', () => {
  it('explains and links home', () => {
    renderWithProviders(<NotFoundPage />)

    expect(screen.getByRole('heading', { name: tr('notFound.title') })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: tr('notFound.back') })).toHaveAttribute('href', '/')
  })
})

describe('FlagsPage', () => {
  const total = COUNTRY_LIST.length

  it('shows every flag by default, grouped into tables', () => {
    renderWithProviders(<FlagsPage />)

    expect(screen.getByRole('heading', { level: 1, name: tr('flags.title') })).toBeInTheDocument()
    expect(screen.getAllByRole('img')).toHaveLength(total)
    expect(screen.getByRole('heading', { name: 'Biało-czerwone' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Krzyże' })).toBeInTheDocument()
    expect(screen.getByText(new RegExp(`^Widoczne flagi: ${total} z ${total}`))).toBeInTheDocument()
  })

  it('shows only the selected countries', () => {
    localStorage.setItem(STORAGE_KEYS.selectedCountries, JSON.stringify(['PL', 'NO']))
    renderWithProviders(<FlagsPage />)

    expect(screen.getAllByRole('img').map((img) => img.getAttribute('alt')).sort()).toEqual([
      'Norwegia',
      'Polska',
    ])
    expect(screen.getByText(`Widoczne flagi: 2 z ${total}, w 2 tabelach.`)).toBeInTheDocument()
  })

  it('says when nothing is selected', async () => {
    renderWithProviders(<FlagsPage />)

    const filters = screen.getByRole('region', { name: tr('filters.regions') })

    await userEvent.click(within(filters).getByRole('button', { name: tr('filters.clearAll') }))

    expect(screen.getByText(tr('flags.empty'))).toBeInTheDocument()
    expect(screen.queryAllByRole('img')).toHaveLength(0)
    expect(JSON.parse(localStorage.getItem(STORAGE_KEYS.selectedCountries) ?? '')).toEqual([])
  })

  it('applies a preset to the selection', async () => {
    localStorage.setItem(
      STORAGE_KEYS.presets,
      JSON.stringify([{ id: 'n', name: 'Nordic', countries: ['NO', 'SE'] }]),
    )
    renderWithProviders(<FlagsPage />)

    await userEvent.click(screen.getByRole('button', { name: /Nordic/ }))

    expect(screen.getAllByRole('img')).toHaveLength(2)
  })

  it('changes what the cards show', async () => {
    localStorage.setItem(STORAGE_KEYS.selectedCountries, JSON.stringify(['AT']))
    renderWithProviders(<FlagsPage />)

    expect(screen.queryByText('Wiedeń')).toBeNull()

    const cardPanel = screen.getByRole('region', { name: tr('display.card') })

    await userEvent.click(within(cardPanel).getByLabelText('Stolica'))

    expect(screen.getByText('Wiedeń')).toBeInTheDocument()
  })

  it('remembers a collapsed filter panel', async () => {
    renderWithProviders(<FlagsPage />)

    const filters = screen.getByRole('region', { name: tr('filters.regions') })

    await userEvent.click(within(filters).getAllByRole('button', { name: tr('filters.collapse') })[0])

    expect(localStorage.getItem(STORAGE_KEYS.regionPanelCollapsed)).toBe('true')
  })
})
