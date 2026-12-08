import { fireEvent, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { Country, getCountry } from '@/constants/countries'
import { CountryField, DEFAULT_HOVER_FIELDS } from '@/constants/display'
import { FlagSize, FlagStyle } from '@/constants/flags'
import { Language } from '@/i18n/language'
import { renderWithProviders } from '@/test/render'

import { CountryCard } from './CountryCard'

const germany = getCountry(Country.Germany)
const austria = getCountry(Country.Austria)

describe('CountryCard', () => {
  it('shows the flag and the names by default, interface language first', () => {
    renderWithProviders(<CountryCard country={germany} />)

    const flag = screen.getByRole('img', { name: 'Niemcy' })

    expect(flag).toHaveAttribute('src', 'https://flagsapi.com/DE/flat/64.png')
    expect(screen.getByText('Niemcy').nextSibling).toHaveTextContent('Deutschland')
    expect(screen.getByText('Germany')).toBeInTheDocument()
  })

  it('orders names for English readers', () => {
    renderWithProviders(<CountryCard country={germany} />, { language: Language.En })

    expect(screen.getByText('Germany').nextSibling).toHaveTextContent('Deutschland')
  })

  it('shows only the chosen fields, with duplicates once', () => {
    renderWithProviders(
      <CountryCard
        country={austria}
        visibleFields={new Set([CountryField.PolishName, CountryField.EnglishName, CountryField.Capital])}
      />,
    )

    expect(screen.getAllByText('Austria')).toHaveLength(1)
    expect(screen.queryByText('Österreich')).toBeNull()
    expect(screen.getByText('Wiedeń')).toBeInTheDocument()
  })

  it('has no caption when no field is visible', () => {
    renderWithProviders(<CountryCard country={austria} visibleFields={new Set()} />)

    expect(screen.queryByText('Austria')).toBeNull()
    expect(document.querySelector('figcaption')).toBeNull()
  })

  it('honours the flag style and size', () => {
    renderWithProviders(
      <CountryCard country={austria} flagStyle={FlagStyle.Shiny} flagSize={FlagSize.Sm} />,
    )

    expect(screen.getByRole('img')).toHaveAttribute('src', 'https://flagsapi.com/AT/shiny/24.png')
  })

  it('opens a tooltip with the hover fields on hover and focus', () => {
    renderWithProviders(
      <CountryCard
        country={austria}
        hoverFields={new Set([CountryField.Capital, CountryField.Code])}
      />,
    )

    const flag = screen.getByRole('img')

    expect(flag).toHaveAttribute('tabindex', '0')
    expect(screen.queryByRole('tooltip')).toBeNull()

    fireEvent.mouseEnter(flag)

    const tooltip = screen.getByRole('tooltip')

    expect(tooltip).toHaveTextContent('Stolica:')
    expect(tooltip).toHaveTextContent('Wiedeń')
    expect(tooltip).toHaveTextContent('AT')

    fireEvent.mouseLeave(flag)
    expect(screen.queryByRole('tooltip')).toBeNull()

    fireEvent.focus(flag)
    expect(screen.getByRole('tooltip')).toBeInTheDocument()

    // Scrolling makes the position stale, so the tooltip closes.
    fireEvent.scroll(window)
    expect(screen.queryByRole('tooltip')).toBeNull()
  })

  it('is not focusable and has no tooltip without hover fields', () => {
    renderWithProviders(<CountryCard country={austria} />)

    const flag = screen.getByRole('img')

    expect(flag).not.toHaveAttribute('tabindex')

    fireEvent.mouseEnter(flag)

    expect(screen.queryByRole('tooltip')).toBeNull()
  })

  it('labels the driving side and colonial past on the card, but not the capital', () => {
    renderWithProviders(
      <CountryCard
        country={getCountry(Country.Angola)}
        visibleFields={
          new Set([CountryField.Capital, CountryField.DrivingSide, CountryField.ColonialPast])
        }
      />,
    )

    expect(screen.getByText('Luanda')).toBeInTheDocument()
    expect(screen.getByText('Ruch: prawostronny')).toBeInTheDocument()
    expect(screen.getByText('Kolonia: Portugalia')).toBeInTheDocument()
  })

  it('shows the new fields in the default tooltip', () => {
    renderWithProviders(
      <CountryCard country={getCountry(Country.Japan)} hoverFields={new Set(DEFAULT_HOVER_FIELDS)} />,
    )

    fireEvent.mouseEnter(screen.getByRole('img'))

    const tooltip = screen.getByRole('tooltip')

    expect(tooltip).toHaveTextContent('Strona ruchu:lewostronny')
    expect(tooltip).toHaveTextContent('Przeszłość kolonialna:brak')
  })
})

