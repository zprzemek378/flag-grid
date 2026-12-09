import { useEffect, useRef } from 'react'

/** Elements that own their keys: typing goes to them, Enter activates them. */
const KEY_OWNERS = 'input, textarea, select, [contenteditable="true"]'
const ACTIVATABLE = 'button, a[href]'

/**
 * Listens for keys anywhere on the page while `enabled`. The handler returns
 * true when it used the key, which then does nothing else (no scrolling).
 * Keys typed into fields are left alone, and so is Enter or Space on a focused
 * button or link, which activates that element instead.
 */
export function useDocumentKeys(handler: (key: string) => boolean, enabled = true) {
  const handlerRef = useRef(handler)

  useEffect(() => {
    handlerRef.current = handler
  })

  useEffect(() => {
    if (!enabled) {
      return
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || event.defaultPrevented) {
        return
      }

      const target = event.target instanceof Element ? event.target : null

      if (target?.closest(KEY_OWNERS)) {
        return
      }

      if ((event.key === 'Enter' || event.key === ' ') && target?.closest(ACTIVATABLE)) {
        return
      }

      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key

      if (handlerRef.current(key)) {
        event.preventDefault()
      }
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [enabled])
}

/** Enter anywhere moves on, e.g. to the next question once one is answered. */
export function useEnterToContinue(onContinue: () => void, enabled = true) {
  useDocumentKeys((key) => {
    if (key !== 'Enter') {
      return false
    }

    onContinue()

    return true
  }, enabled)
}
