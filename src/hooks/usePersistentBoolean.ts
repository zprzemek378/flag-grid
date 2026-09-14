import { useCallback, useState } from 'react'

import { readStoredString, writeStoredString } from '@/storage/localStorage'

/** A boolean flag kept in localStorage, such as "this panel is collapsed". */
export function usePersistentBoolean(
  key: string,
  defaultValue: boolean,
): [boolean, (next: boolean) => void] {
  const [value, setValue] = useState(() => {
    const stored = readStoredString(key)

    if (stored === 'true') {
      return true
    }

    if (stored === 'false') {
      return false
    }

    return defaultValue
  })

  const update = useCallback(
    (next: boolean) => {
      setValue(next)
      writeStoredString(key, String(next))
    },
    [key],
  )

  return [value, update]
}
