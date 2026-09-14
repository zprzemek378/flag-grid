// Presets live in localStorage. Everything read back is validated, because the
// value can be hand-edited or left over from an older version of the app.

import type { CountryPreset } from '@/constants/presets'

import { STORAGE_KEYS, readStoredJson, writeStoredJson } from './localStorage'

function isPreset(value: unknown): value is CountryPreset {
  if (typeof value !== 'object' || value === null) {
    return false
  }

  const preset = value as Partial<CountryPreset>

  return (
    typeof preset.id === 'string' &&
    typeof preset.name === 'string' &&
    Array.isArray(preset.countries) &&
    preset.countries.every((code) => typeof code === 'string')
  )
}

export function readStoredPresets(knownCodes: ReadonlySet<string>): CountryPreset[] {
  const stored = readStoredJson<unknown>(STORAGE_KEYS.presets)

  if (!Array.isArray(stored)) {
    return []
  }

  return stored.filter(isPreset).map((preset) => ({
    ...preset,
    countries: preset.countries.filter((code) => knownCodes.has(code)),
    createdAt: preset.createdAt ?? new Date().toISOString(),
    updatedAt: preset.updatedAt ?? preset.createdAt ?? new Date().toISOString(),
  }))
}

export function writeStoredPresets(presets: CountryPreset[]): void {
  writeStoredJson(STORAGE_KEYS.presets, presets)
}
