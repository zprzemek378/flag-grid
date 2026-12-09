import type { ReactNode } from 'react'

import { PAD_KEYS, PAD_KEY_LABELS, type PadSlot } from '@/constants/answerPad'
import { useDocumentKeys } from '@/hooks/useDocumentKeys'

import styles from './AnswerPad.module.scss'

export type PadItem = {
  slot: PadSlot
  label: ReactNode
  /** After answering: the right answer, or the wrong one that was picked. */
  mark?: 'correct' | 'wrong'
  /** Marks the slot that was picked. */
  picked?: boolean
}

type AnswerPadProps = {
  items: PadItem[]
  /** Called once per press; ignored while `disabled`. */
  onPick: (slot: PadSlot) => void
  disabled?: boolean
  ariaLabel: string
}

/**
 * Up to five answers in a cross — up, left, Enter, right, down — each picked
 * at once by its key (arrows or W A S D, Enter for the middle) or by a click.
 * There is no separate confirm step.
 */
export function AnswerPad({ items, onPick, disabled = false, ariaLabel }: AnswerPadProps) {
  useDocumentKeys((key) => {
    const slot = PAD_KEYS[key]

    if (!slot || !items.some((item) => item.slot === slot)) {
      return false
    }

    onPick(slot)

    return true
  }, !disabled)

  return (
    <div className={styles.pad} role="group" aria-label={ariaLabel}>
      {items.map((item) => (
        <button
          key={item.slot}
          type="button"
          className={styles.slot}
          data-slot={item.slot}
          data-mark={item.mark}
          aria-pressed={item.picked ?? false}
          aria-keyshortcuts={keyShortcuts(item.slot)}
          disabled={disabled}
          onClick={() => onPick(item.slot)}
        >
          <span className={styles.key} aria-hidden="true">
            {PAD_KEY_LABELS[item.slot]}
          </span>
          <span className={styles.label}>{item.label}</span>
        </button>
      ))}
    </div>
  )
}

function keyShortcuts(slot: PadSlot): string {
  return Object.entries(PAD_KEYS)
    .filter(([, value]) => value === slot)
    .map(([key]) => (key.length === 1 ? key.toUpperCase() : key))
    .join(' ')
}
