import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { tr } from '@/test/render'

/**
 * The router is created when its module loads and reads the address then, so
 * each test loads the app afresh after setting the address.
 */
async function renderAppAt(path: string) {
  window.history.pushState({}, '', path)
  vi.resetModules()

  const { default: App } = await import('./App')

  render(<App />)
}

describe('App', () => {
  it('starts on the home page and navigates through the main routes', async () => {
    await renderAppAt('/')

    expect(screen.getByRole('heading', { name: tr('home.title') })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('link', { name: new RegExp(tr('nav.tests')) }))

    expect(screen.getByRole('heading', { level: 1, name: tr('tests.title') })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('link', { name: new RegExp(tr('nav.flags')) }))

    expect(screen.getByRole('heading', { level: 1, name: tr('flags.title') })).toBeInTheDocument()
  })

  it('shows the not-found page for an unknown address, inside the layout', async () => {
    await renderAppAt('/no-such-page')

    expect(screen.getByRole('heading', { name: tr('notFound.title') })).toBeInTheDocument()
    expect(screen.getByRole('navigation')).toBeInTheDocument()
  })
})
