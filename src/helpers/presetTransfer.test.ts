import { describe, expect, it } from 'vitest'

import { PRESET_FORMAT, PRESET_FORMAT_VERSION } from '@/constants/presets'

import { buildPresetPayload, parsePresetPayload, serializePreset } from './presetTransfer'

const KNOWN = new Set(['PL', 'DE', 'SE', 'NO'])

describe('buildPresetPayload', () => {
  it('sorts the codes and records the count and format', () => {
    const payload = buildPresetPayload('Nordic', ['SE', 'NO', 'DK'], '2026-01-01T00:00:00.000Z')

    expect(payload).toEqual({
      format: PRESET_FORMAT,
      version: PRESET_FORMAT_VERSION,
      name: 'Nordic',
      exportedAt: '2026-01-01T00:00:00.000Z',
      countryCount: 3,
      countries: ['DK', 'NO', 'SE'],
    })
  })

  it('does not mutate the input', () => {
    const codes = ['SE', 'NO']

    buildPresetPayload('x', codes)

    expect(codes).toEqual(['SE', 'NO'])
  })
})

describe('parsePresetPayload', () => {
  it('round-trips an export', () => {
    const json = serializePreset(buildPresetPayload('Mine', ['PL', 'DE']))

    expect(parsePresetPayload(json, KNOWN)).toEqual({
      ok: true,
      name: 'Mine',
      countries: ['DE', 'PL'],
      unknownCodes: [],
    })
  })

  it('serializes as indented JSON', () => {
    expect(serializePreset(buildPresetPayload('a', ['PL']))).toContain('\n  "format"')
  })

  it('uppercases, trims and de-duplicates codes', () => {
    const json = JSON.stringify({ format: PRESET_FORMAT, countries: [' pl', 'PL', 'de '] })

    expect(parsePresetPayload(json, KNOWN)).toMatchObject({ ok: true, countries: ['PL', 'DE'] })
  })

  it('reports unknown codes instead of importing them', () => {
    const json = JSON.stringify({ format: PRESET_FORMAT, countries: ['PL', 'XX', 'zz'] })

    expect(parsePresetPayload(json, KNOWN)).toMatchObject({
      ok: true,
      countries: ['PL'],
      unknownCodes: ['XX', 'ZZ'],
    })
  })

  it('skips entries that are not strings', () => {
    const json = JSON.stringify({ format: PRESET_FORMAT, countries: ['PL', 5, null, {}] })

    expect(parsePresetPayload(json, KNOWN)).toMatchObject({ ok: true, countries: ['PL'] })
  })

  it('returns an empty name when none is given', () => {
    const json = JSON.stringify({ format: PRESET_FORMAT, name: '   ', countries: ['PL'] })

    expect(parsePresetPayload(json, KNOWN)).toMatchObject({ ok: true, name: '' })
  })

  it.each([
    ['not json', 'invalid-json'],
    ['{', 'invalid-json'],
    ['null', 'wrong-format'],
    ['42', 'wrong-format'],
    ['{"countries":["PL"]}', 'wrong-format'],
    [`{"format":"${PRESET_FORMAT}"}`, 'wrong-format'],
    [`{"format":"${PRESET_FORMAT}","countries":"PL"}`, 'wrong-format'],
    [`{"format":"${PRESET_FORMAT}","countries":[]}`, 'no-countries'],
    [`{"format":"${PRESET_FORMAT}","countries":["XX"]}`, 'no-countries'],
  ])('rejects %s as %s', (text, reason) => {
    expect(parsePresetPayload(text, KNOWN)).toEqual({ ok: false, reason })
  })
})
