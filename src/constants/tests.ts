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
  CountryFromMap: 'country-from-map',
  MapFromCountry: 'map-from-country',
  DrivingSideFromCountry: 'driving-side-from-country',
  LanguageFromCountry: 'language-from-country',
  ColonialPowerFromCountry: 'colonial-power-from-country',
} as const

export type QuestionType = (typeof QuestionType)[keyof typeof QuestionType]

/** How a question is answered. */
export const AnswerMode = {
  /** A name is typed and checked against every known form. */
  Typed: 'typed',
  /** Nothing to type: the answer is revealed and the person marks themselves. */
  SelfAssessed: 'self-assessed',
  /** The country is picked on the world map. */
  MapPick: 'map-pick',
  /** One of a few buttons is picked (see helpers/choiceQuestions.ts). */
  Choice: 'choice',
} as const

export type AnswerMode = (typeof AnswerMode)[keyof typeof AnswerMode]

export type QuestionTypeDefinition = {
  id: QuestionType
  name: LocalizedText
  /** Instruction shown above the question. */
  prompt: LocalizedText
  answerMode: AnswerMode
}

export const QUESTION_TYPES: QuestionTypeDefinition[] = [
  {
    id: QuestionType.CountryFromFlag,
    name: { pl: 'Kraj na podstawie flagi', en: 'Country from flag' },
    prompt: { pl: 'Jaki to kraj?', en: 'Which country is this?' },
    answerMode: AnswerMode.Typed,
  },
  {
    id: QuestionType.CountryFromCapital,
    name: { pl: 'Kraj na podstawie stolicy', en: 'Country from capital' },
    prompt: {
      pl: 'Którego kraju jest to stolica?',
      en: 'Which country has this capital?',
    },
    answerMode: AnswerMode.Typed,
  },
  {
    id: QuestionType.CapitalFromCountry,
    name: { pl: 'Stolica na podstawie kraju', en: 'Capital from country' },
    prompt: { pl: 'Jaka jest stolica tego kraju?', en: 'What is this country capital?' },
    answerMode: AnswerMode.Typed,
  },
  {
    id: QuestionType.FlagFromCountry,
    name: { pl: 'Flaga na podstawie kraju', en: 'Flag from country' },
    prompt: {
      pl: 'Przypomnij sobie flagę, a potem odkryj odpowiedź i oceń się sam.',
      en: 'Picture the flag, then reveal the answer and judge yourself.',
    },
    answerMode: AnswerMode.SelfAssessed,
  },
  {
    id: QuestionType.CountryFromMap,
    name: { pl: 'Kraj na podstawie mapy', en: 'Country from map' },
    prompt: {
      pl: 'Jaki kraj jest zaznaczony na mapie?',
      en: 'Which country is highlighted on the map?',
    },
    answerMode: AnswerMode.Typed,
  },
  {
    id: QuestionType.MapFromCountry,
    name: { pl: 'Kraj na mapie na podstawie nazwy', en: 'Find the country on the map' },
    prompt: { pl: 'Wskaż ten kraj na mapie.', en: 'Find this country on the map.' },
    answerMode: AnswerMode.MapPick,
  },
  {
    id: QuestionType.DrivingSideFromCountry,
    name: { pl: 'Strona ruchu na podstawie kraju', en: 'Driving side from country' },
    prompt: {
      pl: 'Po której stronie drogi jeździ się w tym kraju?',
      en: 'Which side of the road does this country drive on?',
    },
    answerMode: AnswerMode.Choice,
  },
  {
    id: QuestionType.LanguageFromCountry,
    name: { pl: 'Język urzędowy na podstawie kraju', en: 'Official language from country' },
    prompt: {
      pl: 'Który z tych języków jest urzędowy w tym kraju?',
      en: 'Which of these languages is official in this country?',
    },
    answerMode: AnswerMode.Choice,
  },
  {
    id: QuestionType.ColonialPowerFromCountry,
    name: { pl: 'Przeszłość kolonialna kraju', en: 'Colonial past of a country' },
    prompt: {
      pl: 'Czyją kolonią był ten kraj?',
      en: 'Whose colony was this country?',
    },
    answerMode: AnswerMode.Choice,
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
      QuestionType.CountryFromMap,
      QuestionType.MapFromCountry,
      QuestionType.DrivingSideFromCountry,
      QuestionType.LanguageFromCountry,
      QuestionType.ColonialPowerFromCountry,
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
