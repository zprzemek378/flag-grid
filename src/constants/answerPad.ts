// The answer pad: up to five answers laid out like the keys that pick them —
// a cross of arrows around Enter. W A S D mirror the arrows.

export const PadSlot = {
  Up: 'up',
  Left: 'left',
  Center: 'center',
  Right: 'right',
  Down: 'down',
} as const

export type PadSlot = (typeof PadSlot)[keyof typeof PadSlot]

/** Slots in the order answers fill them when the order does not matter. */
export const PAD_SLOTS: PadSlot[] = [
  PadSlot.Up,
  PadSlot.Left,
  PadSlot.Center,
  PadSlot.Right,
  PadSlot.Down,
]

/** The four arrow slots, for answers that leave Enter to a fixed option. */
export const ARROW_SLOTS: PadSlot[] = [PadSlot.Up, PadSlot.Left, PadSlot.Right, PadSlot.Down]

/** `KeyboardEvent.key` → slot. Letters are matched case-insensitively. */
export const PAD_KEYS: Readonly<Record<string, PadSlot>> = {
  ArrowUp: PadSlot.Up,
  ArrowLeft: PadSlot.Left,
  ArrowRight: PadSlot.Right,
  ArrowDown: PadSlot.Down,
  w: PadSlot.Up,
  a: PadSlot.Left,
  s: PadSlot.Down,
  d: PadSlot.Right,
  Enter: PadSlot.Center,
}

/** What the slot's key badge shows. */
export const PAD_KEY_LABELS: Record<PadSlot, string> = {
  [PadSlot.Up]: '↑ W',
  [PadSlot.Left]: '← A',
  [PadSlot.Center]: 'Enter',
  [PadSlot.Right]: '→ D',
  [PadSlot.Down]: '↓ S',
}
