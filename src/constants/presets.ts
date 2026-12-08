// Named selections of countries, saved locally and shareable as JSON.

export type CountryPreset = {
  id: string
  name: string
  /** ISO alpha-2 codes — short on purpose, so exported JSON stays readable. */
  countries: string[]
  createdAt: string
  updatedAt: string
  /**
   * Present on presets the app saved by itself after a test: the countries
   * missed in that run. Kept apart from the person's own presets in the UI.
   */
  review?: ReviewOrigin
}

export type ReviewOrigin = {
  /**
   * What the run that produced it was drawn from: a preset name or the
   * "[current selection]" tag. A review of a review keeps the original source.
   */
  source: string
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
