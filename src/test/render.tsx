// Rendering helpers shared by the component tests.

import { render, type RenderOptions } from '@testing-library/react'
import type { ReactElement, ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'

import { LanguageProvider } from '@/i18n/LanguageProvider'
import { Language } from '@/i18n/language'
import { TRANSLATIONS, type TranslationKey } from '@/i18n/translations'
import { STORAGE_KEYS } from '@/storage/localStorage'
import { ThemeProvider } from '@/theme/ThemeProvider'

type ProviderOptions = {
  language?: Language
  route?: string
}

/** Renders inside the app's providers and a router, in the given language. */
export function renderWithProviders(
  ui: ReactElement,
  { language = Language.Pl, route = '/', ...options }: ProviderOptions & RenderOptions = {},
) {
  localStorage.setItem(STORAGE_KEYS.language, language)

  const Wrapper = ({ children }: { children: ReactNode }) => (
    <ThemeProvider>
      <LanguageProvider>
        <MemoryRouter initialEntries={[route]}>{children}</MemoryRouter>
      </LanguageProvider>
    </ThemeProvider>
  )

  return render(ui, { wrapper: Wrapper, ...options })
}

/** An interface string as the app shows it, with `{placeholders}` filled in. */
export function tr(
  key: TranslationKey,
  params: Record<string, string | number> = {},
  language: Language = Language.Pl,
): string {
  return TRANSLATIONS[language][key].replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match,
  )
}
