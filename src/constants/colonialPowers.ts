// Colonial powers a country was ruled by before independence. The scope is the
// classic empires: colonies, protectorates and League of Nations mandates held
// by the powers below. Rule by neighbouring land empires (Ottoman, Russian,
// Austro-Hungarian, Soviet) and wartime occupations are deliberately left out,
// so e.g. Poland or Ethiopia count as never colonised.

import type { LocalizedText } from '@/i18n/language'

export const ColonialPower = {
  UnitedKingdom: 'united-kingdom',
  France: 'france',
  Spain: 'spain',
  Portugal: 'portugal',
  Netherlands: 'netherlands',
  Belgium: 'belgium',
  Germany: 'germany',
  Italy: 'italy',
  Denmark: 'denmark',
  UnitedStates: 'united-states',
  Japan: 'japan',
} as const

export type ColonialPower = (typeof ColonialPower)[keyof typeof ColonialPower]

export const COLONIAL_POWERS: ColonialPower[] = Object.values(ColonialPower)

export const COLONIAL_POWER_NAMES: Record<ColonialPower, LocalizedText> = {
  [ColonialPower.UnitedKingdom]: { pl: 'Wielka Brytania', en: 'United Kingdom' },
  [ColonialPower.France]: { pl: 'Francja', en: 'France' },
  [ColonialPower.Spain]: { pl: 'Hiszpania', en: 'Spain' },
  [ColonialPower.Portugal]: { pl: 'Portugalia', en: 'Portugal' },
  [ColonialPower.Netherlands]: { pl: 'Holandia', en: 'Netherlands' },
  [ColonialPower.Belgium]: { pl: 'Belgia', en: 'Belgium' },
  [ColonialPower.Germany]: { pl: 'Niemcy', en: 'Germany' },
  [ColonialPower.Italy]: { pl: 'Włochy', en: 'Italy' },
  [ColonialPower.Denmark]: { pl: 'Dania', en: 'Denmark' },
  [ColonialPower.UnitedStates]: { pl: 'Stany Zjednoczone', en: 'United States' },
  [ColonialPower.Japan]: { pl: 'Japonia', en: 'Japan' },
}
