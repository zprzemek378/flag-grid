// Named selections of countries, saved locally and shareable as JSON.

export type CountryPreset = {
  id: string
  name: string
  /** ISO alpha-2 codes — short on purpose, so exported JSON stays readable. */
  countries: string[]
  createdAt: string
  updatedAt: string
}

/** Identifies our own exports and lets future versions stay readable. */
export const PRESET_FORMAT = 'flag-grid.country-preset'
export const PRESET_FORMAT_VERSION = 1

export type PresetTransferPayload = {
  format: typeof PRESET_FORMAT
  version: number
  name: string
  exportedAt: string
  /** Redundant with `countries.length`, but useful when reading the file by eye. */
  countryCount: number
  countries: string[]
}
