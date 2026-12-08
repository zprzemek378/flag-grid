import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router-dom'
import { describe, expect, it } from 'vitest'

import { STORAGE_KEYS } from '@/storage/localStorage'
import { renderWithProviders, tr } from '@/test/render'

import { AppLayout } from './AppLayout'

function renderLayout(route = '/') {
  return renderWithProviders(
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<p>Home content</p>} />
        <Route path="flags" element={<p>Flags content</p>} />
        <Route path="tests" element={<p>Tests content</p>} />
      </Route>
    </Routes>,
    { route },
  )
}

describe('AppLayout', () => {
  it('renders the navigation and the page', () => {
    renderLayout()

    const nav = screen.getByRole('navigation', { name: tr('nav.label') })

    expect(nav).toBeInTheDocument()
    expect(screen.getByText('Home content')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: new RegExp(tr('nav.home')) })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  it('navigates between pages and marks the current one', async () => {
    renderLayout()

    await userEvent.click(screen.getByRole('link', { name: new RegExp(tr('nav.tests')) }))

    expect(screen.getByText('Tests content')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: new RegExp(tr('nav.tests')) })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(screen.getByRole('link', { name: new RegExp(tr('nav.home')) })).not.toHaveAttribute(
      'aria-current',
    )
  })

  it('collapses the sidebar and remembers it', async () => {
    renderLayout()

    const toggle = screen.getByRole('button', { name: tr('nav.close') })

    expect(toggle).toHaveAttribute('aria-expanded', 'true')

    await userEvent.click(toggle)

    expect(screen.getByRole('button', { name: tr('nav.open') })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
    expect(screen.getByText('FG')).toBeInTheDocument()
    expect(localStorage.getItem(STORAGE_KEYS.sidebarCollapsed)).toBe('true')
  })

  it('starts collapsed when that was stored', () => {
    localStorage.setItem(STORAGE_KEYS.sidebarCollapsed, 'true')
    renderLayout()

    expect(screen.getByRole('button', { name: tr('nav.open') })).toBeInTheDocument()
  })

  it('switches the interface language', async () => {
    renderLayout()

    const group = screen.getByRole('group', { name: tr('settings.language') })
    const english = [...group.querySelectorAll('button')].find((button) => button.textContent === 'EN')!

    expect(english).toHaveAttribute('aria-pressed', 'false')

    await userEvent.click(english)

    expect(screen.getByRole('link', { name: /Flags/ })).toBeInTheDocument()
    expect(english).toHaveAttribute('aria-pressed', 'true')
  })

  it('toggles the theme', async () => {
    renderLayout()

    const before = document.documentElement.dataset.theme
    const toggle = screen.getByRole('button', {
      name: before === 'dark' ? tr('theme.toggleToLight') : tr('theme.toggleToDark'),
    })

    await userEvent.click(toggle)

    expect(document.documentElement.dataset.theme).not.toBe(before)
  })
})
