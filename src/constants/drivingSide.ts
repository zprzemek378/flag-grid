// Which side of the road traffic keeps to. Every country in the data drives on
// one side nationwide; territories with the other side (Hong Kong, Macau,
// Gibraltar…) are not countries here.

import type { LocalizedText } from '@/i18n/language'

export const DrivingSide = {
  Left: 'left',
  Right: 'right',
} as const

export type DrivingSide = (typeof DrivingSide)[keyof typeof DrivingSide]

export const DRIVING_SIDES: DrivingSide[] = [DrivingSide.Left, DrivingSide.Right]

export const DRIVING_SIDE_NAMES: Record<DrivingSide, LocalizedText> = {
  [DrivingSide.Left]: { pl: 'lewostronny', en: 'left' },
  [DrivingSide.Right]: { pl: 'prawostronny', en: 'right' },
}
