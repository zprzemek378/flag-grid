import { describe, expect, it } from 'vitest'

import { FlagSize, FlagStyle } from '@/constants/flags'

import { LOCAL_FLAGS, getFlagUrl } from './flagUrl'

describe('getFlagUrl', () => {
  it('uses the flat style and the largest size by default', () => {
    expect(getFlagUrl('BE')).toBe('https://flagsapi.com/BE/flat/64.png')
  })

  it('uppercases the code', () => {
    expect(getFlagUrl('pl')).toBe('https://flagsapi.com/PL/flat/64.png')
  })

  it('applies the given style and size', () => {
    expect(getFlagUrl('DE', FlagStyle.Shiny, FlagSize.Sm)).toBe(
      'https://flagsapi.com/DE/shiny/24.png',
    )
  })
})

describe('bundled flags', () => {
  it.each(['XK', 'SY', 'MR'])('serves %s from the app, whatever the style or size', (code) => {
    // A file URL, or a data: URI for files small enough to inline.
    expect(LOCAL_FLAGS[code]).toMatch(/svg/)
    expect(getFlagUrl(code)).toBe(LOCAL_FLAGS[code])
    expect(getFlagUrl(code.toLowerCase(), FlagStyle.Shiny, FlagSize.Xs)).toBe(LOCAL_FLAGS[code])
  })

  it('bundles only those', () => {
    expect(Object.keys(LOCAL_FLAGS).sort()).toEqual(['MR', 'SY', 'XK'])
  })
})
