import { act, render, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it } from 'vitest'

import { STORAGE_KEYS } from '@/storage/localStorage'

import { LanguageProvider } from './LanguageProvider'
import { Language } from './language'
import { useLanguage } from './useLanguage'

const wrapper = ({ children }: { children: ReactNode }) => (
  <LanguageProvider>{children}</LanguageProvider>
)

describe('LanguageProvider', () => {
  it('starts in Polish and sets the document language', () => {
    const { result } = renderHook(() => useLanguage(), { wrapper })

    expect(result.current.language).toBe(Language.Pl)
    expect(document.documentElement.lang).toBe('pl')
    expect(result.current.t('nav.flags')).toBe('Flagi')
  })

  it('restores the stored language and ignores an invalid one', () => {
    localStorage.setItem(STORAGE_KEYS.language, Language.En)

    expect(renderHook(() => useLanguage(), { wrapper }).result.current.language).toBe(Language.En)

    localStorage.setItem(STORAGE_KEYS.language, 'klingon')

    expect(renderHook(() => useLanguage(), { wrapper }).result.current.language).toBe(Language.Pl)
  })

  it('switches language, persists it and translates again', () => {
    const { result } = renderHook(() => useLanguage(), { wrapper })

    act(() => result.current.setLanguage(Language.En))

    expect(result.current.t('nav.flags')).toBe('Flags')
    expect(localStorage.getItem(STORAGE_KEYS.language)).toBe('en')
    expect(document.documentElement.lang).toBe('en')
  })

  it('fills placeholders and leaves unknown ones in place', () => {
    const { result } = renderHook(() => useLanguage(), { wrapper })

    expect(result.current.t('tests.round', { round: 3 })).toBe('Runda 3')
    expect(result.current.t('tests.round', {})).toBe('Runda {round}')
    expect(result.current.t('tests.round')).toBe('Runda {round}')
  })

  it('localizes data in the current language', () => {
    const { result } = renderHook(() => useLanguage(), { wrapper })

    expect(result.current.localize({ pl: 'Polska', en: 'Poland' })).toBe('Polska')

    act(() => result.current.setLanguage(Language.En))

    expect(result.current.localize({ pl: 'Polska', en: 'Poland' })).toBe('Poland')
  })

  it('throws a clear error outside the provider', () => {
    const Broken = () => {
      useLanguage()
      return null
    }

    // React logs the error it rethrows; keep the output clean.
    const original = console.error
    console.error = () => {}

    try {
      expect(() => render(<Broken />)).toThrow('useLanguage must be used inside <LanguageProvider>')
    } finally {
      console.error = original
    }
  })
})
