import { describe, expect, it } from 'vitest'

import { DEFAULT_LANGUAGE, LANGUAGES, Language, isLanguage } from './language'
import { TRANSLATIONS } from './translations'

function placeholders(text: string): string[] {
  return [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort()
}

describe('translations', () => {
  const pl = TRANSLATIONS[Language.Pl]
  const en = TRANSLATIONS[Language.En]

  it('has a dictionary for every language with the same keys', () => {
    for (const language of LANGUAGES) {
      expect(Object.keys(TRANSLATIONS[language]).sort()).toEqual(Object.keys(pl).sort())
    }
  })

  it('has no empty strings', () => {
    for (const language of LANGUAGES) {
      for (const [key, value] of Object.entries(TRANSLATIONS[language])) {
        expect(value.trim(), `${language}:${key}`).not.toBe('')
      }
    }
  })

  it('uses the same placeholders in every language', () => {
    for (const key of Object.keys(pl) as (keyof typeof pl)[]) {
      expect(placeholders(en[key]), key).toEqual(placeholders(pl[key]))
    }
  })
})

describe('languages', () => {
  it('recognises only supported languages', () => {
    expect(isLanguage('pl')).toBe(true)
    expect(isLanguage('en')).toBe(true)
    expect(isLanguage('de')).toBe(false)
    expect(isLanguage(null)).toBe(false)
  })

  it('defaults to Polish', () => {
    expect(DEFAULT_LANGUAGE).toBe(Language.Pl)
  })
})
