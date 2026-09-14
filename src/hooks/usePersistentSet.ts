import { useCallback, useState } from 'react'

import { readStoredJson, writeStoredJson } from '@/storage/localStorage'

/**
 * A set of ids kept in localStorage. Stored ids are validated against the
 * currently allowed ones, so renaming a region or dropping a field cannot
 * resurrect a value that no longer exists. An empty stored array is a real
 * choice — "everything unchecked" — and is not replaced by the defaults.
 */
export function usePersistentSet<T extends string>(
  key: string,
  defaults: readonly T[],
  allowed: readonly T[],
): [ReadonlySet<T>, (next: Set<T>) => void] {
  const [value, setValue] = useState<ReadonlySet<T>>(() => {
    const stored = readStoredJson<unknown>(key)

    if (!Array.isArray(stored)) {
      return new Set(defaults)
    }

    const allowedSet = new Set<string>(allowed)

    return new Set(
      stored.filter((item): item is T => typeof item === 'string' && allowedSet.has(item)),
    )
  })

  const update = useCallback(
    (next: Set<T>) => {
      setValue(next)
      writeStoredJson(key, [...next])
    },
    [key],
  )

  return [value, update]
}
