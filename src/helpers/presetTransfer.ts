// Turns a selection into shareable JSON and back. Pure: the caller decides what
// to do with the result.

import {
  PRESET_FORMAT,
  PRESET_FORMAT_VERSION,
  type PresetTransferPayload,
} from '@/constants/presets'

export function buildPresetPayload(
  name: string,
  countries: string[],
  exportedAt: string = new Date().toISOString(),
): PresetTransferPayload {
  const sorted = [...countries].sort()

  return {
    format: PRESET_FORMAT,
    version: PRESET_FORMAT_VERSION,
    name,
    exportedAt,
    countryCount: sorted.length,
    countries: sorted,
  }
}

export function serializePreset(payload: PresetTransferPayload): string {
  return JSON.stringify(payload, null, 2)
}

export type PresetParseResult =
  | { ok: true; name: string; countries: string[]; unknownCodes: string[] }
  | { ok: false; reason: 'invalid-json' | 'wrong-format' | 'no-countries' }

/**
 * Reads exported JSON. Codes outside `knownCodes` are reported rather than
 * imported, so a typo or a stale export never poisons the selection.
 */
export function parsePresetPayload(
  text: string,
  knownCodes: ReadonlySet<string>,
): PresetParseResult {
  let parsed: unknown

  try {
    parsed = JSON.parse(text)
  } catch {
    return { ok: false, reason: 'invalid-json' }
  }

  if (typeof parsed !== 'object' || parsed === null) {
    return { ok: false, reason: 'wrong-format' }
  }

  const payload = parsed as Partial<PresetTransferPayload>

  if (payload.format !== PRESET_FORMAT || !Array.isArray(payload.countries)) {
    return { ok: false, reason: 'wrong-format' }
  }

  const codes: string[] = []
  const unknownCodes: string[] = []

  for (const item of payload.countries) {
    if (typeof item !== 'string') {
      continue
    }

    const code = item.trim().toUpperCase()

    if (!code || codes.includes(code)) {
      continue
    }

    if (knownCodes.has(code)) {
      codes.push(code)
    } else {
      unknownCodes.push(code)
    }
  }

  if (codes.length === 0) {
    return { ok: false, reason: 'no-countries' }
  }

  const name = typeof payload.name === 'string' && payload.name.trim() ? payload.name.trim() : ''

  return { ok: true, name, countries: codes, unknownCodes }
}
