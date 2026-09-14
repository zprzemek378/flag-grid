// Test definitions. A test kind bundles the question types it may draw from,
// so adding a new kind means adding an entry here and nothing else.

import type { LocalizedText } from '@/i18n/language'

export const TestKind = {
  Daily: 'daily',
} as const

export type TestKind = (typeof TestKind)[keyof typeof TestKind]

export const QuestionType = {
  CountryFromFlag: 'country-from-flag',
  CountryFromCapital: 'country-from-capital',
  CapitalFromCountry: 'capital-from-country',
  FlagFromCountry: 'flag-from-country',
} as const

export type QuestionType = (typeof QuestionType)[keyof typeof QuestionType]

export type QuestionTypeDefinition = {
  id: QuestionType
  name: LocalizedText
  /** Instruction shown above the question. */
  prompt: LocalizedText
  /**
   * True when there is nothing to type: the answer is revealed and the person
   * marks themselves right or wrong.
   */
  selfAssessed: boolean
}

export const QUESTION_TYPES: QuestionTypeDefinition[] = [
  {
    id: QuestionType.CountryFromFlag,
    name: { pl: 'Kraj na podstawie flagi', en: 'Country from flag' },
    prompt: { pl: 'Jaki to kraj?', en: 'Which country is this?' },
    selfAssessed: false,
  },
  {
    id: QuestionType.CountryFromCapital,
    name: { pl: 'Kraj na podstawie stolicy', en: 'Country from capital' },
    prompt: {
      pl: 'Którego kraju jest to stolica?',
      en: 'Which country has this capital?',
    },
    selfAssessed: false,
  },
  {
    id: QuestionType.CapitalFromCountry,
    name: { pl: 'Stolica na podstawie kraju', en: 'Capital from country' },
    prompt: { pl: 'Jaka jest stolica tego kraju?', en: 'What is this country capital?' },
    selfAssessed: false,
  },
  {
    id: QuestionType.FlagFromCountry,
    name: { pl: 'Flaga na podstawie kraju', en: 'Flag from country' },
    prompt: {
      pl: 'Przypomnij sobie flagę, a potem odkryj odpowiedź i oceń się sam.',
      en: 'Picture the flag, then reveal the answer and judge yourself.',
    },
    selfAssessed: true,
  },
]

export type TestKindDefinition = {
  id: TestKind
  name: LocalizedText
  description: LocalizedText
  /** Question types this kind offers. The extension point for new kinds. */
  questionTypes: QuestionType[]
}

export const TEST_KINDS: TestKindDefinition[] = [
  {
    id: TestKind.Daily,
    name: { pl: 'Codzienny', en: 'Daily' },
    description: {
      pl: 'Każdy kraj z presetu pojawia się raz dla każdego zaznaczonego rodzaju pytania.',
      en: 'Every country in the preset appears once per selected question type.',
    },
    questionTypes: [
      QuestionType.CountryFromFlag,
      QuestionType.CountryFromCapital,
      QuestionType.CapitalFromCountry,
      QuestionType.FlagFromCountry,
    ],
  },
]

export function getQuestionTypeDefinition(id: QuestionType): QuestionTypeDefinition {
  const definition = QUESTION_TYPES.find((item) => item.id === id)

  if (!definition) {
    throw new Error(`Unknown question type: ${id}`)
  }

  return definition
}
