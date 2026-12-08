// The preset saved after a test: every country answered wrong at least once,
// so the weak spots of one session can be drilled in the next.

import type { CountryPreset } from '@/constants/presets'
import { Language } from '@/i18n/language'

const REVIEW_PREFIX: Record<Language, string> = {
  [Language.Pl]: 'Do powtórki',
  [Language.En]: 'To review',
}

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

const CURRENT_SELECTION_TAG: Record<Language, string> = {
  [Language.Pl]: '[bieżący wybór]',
  [Language.En]: '[current selection]',
}

/** Where a run came from: a saved preset, or the Flags tab selection. */
export function describeRunSource(preset: CountryPreset | null, language: Language): string {
  if (!preset) {
    return CURRENT_SELECTION_TAG[language]
  }

  // A review of a review names the original set, so names never nest.
  return preset.review?.source ?? preset.name
}

/**
 * 'Do powtórki 2026-12-08 21:45 · Skandynawia'. The date is year-first, so the
 * presets sort chronologically by name, and local time, because that is what
 * the person remembers.
 */
export function buildReviewPresetName(date: Date, language: Language, source: string): string {
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
  const time = `${pad(date.getHours())}:${pad(date.getMinutes())}`

  return `${REVIEW_PREFIX[language]} ${day} ${time} · ${source}`
}

/** The person's own presets as stored, then the automatic ones, newest first. */
export function splitPresets(presets: readonly CountryPreset[]): {
  own: CountryPreset[]
  review: CountryPreset[]
} {
  return {
    own: presets.filter((preset) => !preset.review),
    review: presets
      .filter((preset) => preset.review)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  }
}

/**
 * `base`, or `base (2)`, `base (3)`… — the first one no existing preset uses.
 * Compared case-insensitively, as preset names are everywhere else.
 */
export function uniquePresetName(base: string, existing: readonly string[]): string {
  const taken = new Set(existing.map((name) => name.trim().toLowerCase()))

  if (!taken.has(base.toLowerCase())) {
    return base
  }

  for (let suffix = 2; ; suffix += 1) {
    const candidate = `${base} (${suffix})`

    if (!taken.has(candidate.toLowerCase())) {
      return candidate
    }
  }
}

/** Unique codes of the given countries, sorted so the preset reads predictably. */
export function collectReviewCountries(codes: readonly string[]): string[] {
  return [...new Set(codes)].sort()
}
