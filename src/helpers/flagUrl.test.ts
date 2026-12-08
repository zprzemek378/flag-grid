import { describe, expect, it } from 'vitest'

import { FlagSize, FlagStyle } from '@/constants/flags'

import { getFlagUrl } from './flagUrl'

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
