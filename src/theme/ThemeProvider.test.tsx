import { act, render, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'

import { STORAGE_KEYS } from '@/storage/localStorage'

import { ThemeProvider } from './ThemeProvider'
import { Theme, isTheme } from './theme'
import { useTheme } from './useTheme'

const wrapper = ({ children }: { children: ReactNode }) => <ThemeProvider>{children}</ThemeProvider>

function mockPrefersDark(dark: boolean) {
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (query) => ({ matches: dark && query.includes('dark'), media: query }) as MediaQueryList,
  )
}

describe('ThemeProvider', () => {
  it('follows the system preference when nothing is stored', () => {
    mockPrefersDark(true)

    expect(renderHook(() => useTheme(), { wrapper }).result.current.theme).toBe(Theme.Dark)
    expect(document.documentElement.dataset.theme).toBe('dark')
  })

  it('defaults to light without a dark preference', () => {
    mockPrefersDark(false)

    expect(renderHook(() => useTheme(), { wrapper }).result.current.theme).toBe(Theme.Light)
  })

  it('prefers the stored theme over the system one', () => {
    mockPrefersDark(true)
    localStorage.setItem(STORAGE_KEYS.theme, Theme.Light)

    expect(renderHook(() => useTheme(), { wrapper }).result.current.theme).toBe(Theme.Light)
  })

  it('toggles, persists and marks the document', () => {
    mockPrefersDark(false)

    const { result } = renderHook(() => useTheme(), { wrapper })

    act(() => result.current.toggleTheme())

    expect(result.current.theme).toBe(Theme.Dark)
    expect(localStorage.getItem(STORAGE_KEYS.theme)).toBe('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')

    act(() => result.current.setTheme(Theme.Light))

    expect(result.current.theme).toBe(Theme.Light)
  })

  it('recognises valid theme values', () => {
    expect(isTheme('light')).toBe(true)
    expect(isTheme('dark')).toBe(true)
    expect(isTheme('sepia')).toBe(false)
  })

  it('throws a clear error outside the provider', () => {
    const Broken = () => {
      useTheme()
      return null
    }
    const original = console.error
    console.error = () => {}

    try {
      expect(() => render(<Broken />)).toThrow('useTheme must be used inside <ThemeProvider>')
    } finally {
      console.error = original
    }
  })
})
