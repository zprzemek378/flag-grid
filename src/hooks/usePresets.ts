import { useCallback, useState } from 'react'

import { ALL_COUNTRY_CODES } from '@/constants/selectionTree'
import type { CountryPreset, ReviewOrigin } from '@/constants/presets'
import { uniquePresetName } from '@/helpers/reviewPreset'
import { readStoredPresets, writeStoredPresets } from '@/storage/presets'

const KNOWN_CODES: ReadonlySet<string> = new Set(ALL_COUNTRY_CODES)

function createId(): string {
  return `preset-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

/** Why a rename was refused, or 'ok'. */
export type RenameResult = 'ok' | 'empty' | 'taken'

export type PresetsApi = {
  presets: CountryPreset[]
  /** Creates a preset, or overwrites the one that already carries this name. */
  savePreset: (name: string, countries: string[]) => void
  /**
   * Always creates a new preset: a taken name gets a ' (2)'-style suffix
   * instead of overwriting. Returns the preset as saved.
   */
  addPreset: (name: string, countries: string[], review?: ReviewOrigin) => CountryPreset
  updatePreset: (id: string, countries: string[]) => void
  /**
   * Gives a preset a new name, refusing an empty one or one another preset
   * already has (case aside). Automatic presets stay automatic.
   */
  renamePreset: (id: string, name: string) => RenameResult
  deletePreset: (id: string) => void
}

export function usePresets(): PresetsApi {
  const [presets, setPresets] = useState<CountryPreset[]>(() =>
    readStoredPresets(KNOWN_CODES),
  )

  const savePreset = useCallback(
    (name: string, countries: string[]) => {
      const trimmed = name.trim()

      if (!trimmed) {
        return
      }

      const now = new Date().toISOString()

      setPresets((current) => {
        const existing = current.find(
          (preset) => preset.name.toLowerCase() === trimmed.toLowerCase(),
        )

        // Saving by hand over an automatic preset makes it the person's own.
        const next = existing
          ? current.map((preset) =>
              preset.id === existing.id
                ? { ...preset, countries: [...countries], updatedAt: now, review: undefined }
                : preset,
            )
          : [
              ...current,
              {
                id: createId(),
                name: trimmed,
                countries: [...countries],
                createdAt: now,
                updatedAt: now,
              },
            ]

        writeStoredPresets(next)

        return next
      })
    },
    [],
  )

  const updatePreset = useCallback((id: string, countries: string[]) => {
    const now = new Date().toISOString()

    setPresets((current) => {
      const next = current.map((preset) =>
        preset.id === id ? { ...preset, countries: [...countries], updatedAt: now } : preset,
      )

      writeStoredPresets(next)

      return next
    })
  }, [])

  const renamePreset = useCallback((id: string, name: string): RenameResult => {
    const trimmed = name.trim()

    if (!trimmed) {
      return 'empty'
    }

    // Read storage, as addPreset does, so a name taken elsewhere is seen.
    const stored = readStoredPresets(KNOWN_CODES)

    if (
      stored.some(
        (preset) => preset.id !== id && preset.name.toLowerCase() === trimmed.toLowerCase(),
      )
    ) {
      return 'taken'
    }

    const now = new Date().toISOString()
    const next = stored.map((preset) =>
      preset.id === id ? { ...preset, name: trimmed, updatedAt: now } : preset,
    )

    writeStoredPresets(next)
    setPresets(next)

    return 'ok'
  }, [])

  const deletePreset = useCallback(
    (id: string) => {
      setPresets((current) => {
        const next = current.filter((preset) => preset.id !== id)

        writeStoredPresets(next)

        return next
      })
    },
    [],
  )

  const addPreset = useCallback((name: string, countries: string[], review?: ReviewOrigin) => {
    // Read storage rather than this hook's state: another mounted instance may
    // have saved a preset since, and its name must not be reused.
    const stored = readStoredPresets(KNOWN_CODES)
    const now = new Date().toISOString()
    const preset: CountryPreset = {
      id: createId(),
      name: uniquePresetName(name.trim(), stored.map((item) => item.name)),
      countries: [...countries],
      createdAt: now,
      updatedAt: now,
      review,
    }
    const next = [...stored, preset]

    writeStoredPresets(next)
    setPresets(next)

    return preset
  }, [])

  return { presets, savePreset, addPreset, updatePreset, renamePreset, deletePreset }
}
