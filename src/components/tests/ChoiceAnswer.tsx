import { useState } from 'react'

import { Button } from '@/components/ui/Button'
import { ButtonVariant } from '@/components/ui/buttonVariant'
import type { PadSlot } from '@/constants/answerPad'
import { COLONIAL_POWER_NAMES } from '@/constants/colonialPowers'
import type { CountryInfo } from '@/constants/countries'
import { SPOKEN_LANGUAGE_NAMES } from '@/constants/languages'
import { QuestionType } from '@/constants/tests'
import {
  NEVER_COLONISED,
  buildChoices,
  countriesColonisedBy,
  countriesWithOfficialLanguage,
  type Choice,
} from '@/helpers/choiceQuestions'
import type { Question } from '@/helpers/testSession'
import { useEnterToContinue } from '@/hooks/useDocumentKeys'
import { useLanguage } from '@/i18n/useLanguage'

import { AnswerPad, type PadItem } from './AnswerPad'
import styles from './QuestionView.module.scss'

/** How many countries a "your answer fits" hint names before "+N". */
const FITS_LIMIT = 6

type ChoiceAnswerProps = {
  question: Question
  onAnswer: (correct: boolean) => void
}

/**
 * The answer half of a button question: each option sits on the answer pad
 * and its key (or a click) answers at once. Right and wrong show in colour;
 * Enter then moves on.
 */
export function ChoiceAnswer({ question, onAnswer }: ChoiceAnswerProps) {
  const { t, localize } = useLanguage()
  // Drawn once per question; a repeat in a later round remounts and redraws.
  const [{ options, correctId }] = useState(() => buildChoices(question.type, question.country))
  const [picked, setPicked] = useState<Choice | null>(null)

  const verdict = picked ? picked.id === correctId : null

  useEnterToContinue(() => onAnswer(verdict === true), verdict !== null)

  const items: PadItem[] = options.map((option) => ({
    slot: option.slot,
    label: localize(option.label),
    picked: picked?.id === option.id,
    mark: !picked
      ? undefined
      : option.id === correctId
        ? 'correct'
        : option.id === picked.id
          ? 'wrong'
          : undefined,
  }))

  const pick = (slot: PadSlot) => {
    setPicked(options.find((option) => option.slot === slot) ?? null)
  }

  return (
    <>
      <AnswerPad
        items={items}
        onPick={pick}
        disabled={picked !== null}
        ariaLabel={t('tests.choiceLabel')}
      />

      {verdict === null ? (
        <p className={styles.hint}>{t('tests.padHint')}</p>
      ) : (
        <>
          <div className={styles.result}>
            <span
              className={
                verdict
                  ? `${styles.verdict} ${styles.verdictCorrect}`
                  : `${styles.verdict} ${styles.verdictIncorrect}`
              }
            >
              {verdict ? t('tests.resultCorrect') : t('tests.resultIncorrect')}
            </span>
            <FullAnswer country={question.country} type={question.type} />
            {verdict || !picked ? null : <AnswerFits type={question.type} picked={picked} />}
          </div>
          <div className={styles.actions}>
            <Button variant={ButtonVariant.Primary} autoFocus onClick={() => onAnswer(verdict)}>
              {t('tests.next')}
            </Button>
          </div>
        </>
      )}
    </>
  )
}

/** Everything that would have been right: all official languages, every power. */
function FullAnswer({ country, type }: { country: CountryInfo; type: QuestionType }) {
  const { t, language } = useLanguage()

  if (type === QuestionType.LanguageFromCountry) {
    return (
      <>
        <span className={styles.answerLabel}>{t('tests.choice.officialLanguages')}</span>
        <span>
          {country.officialLanguages.map((item) => SPOKEN_LANGUAGE_NAMES[item][language]).join(', ')}
        </span>
        {country.otherLanguages.length > 0 ? (
          <span className={styles.given}>
            {t('tests.choice.otherLanguages', {
              languages: country.otherLanguages
                .map((item) => SPOKEN_LANGUAGE_NAMES[item][language])
                .join(', '),
            })}
          </span>
        ) : null}
      </>
    )
  }

  if (type === QuestionType.ColonialPowerFromCountry && country.colonialPowers.length > 1) {
    return (
      <>
        <span className={styles.answerLabel}>{t('tests.choice.allPowers')}</span>
        <span>
          {country.colonialPowers.map((power) => COLONIAL_POWER_NAMES[power][language]).join(' → ')}
        </span>
      </>
    )
  }

  return null
}

/** Where the wrong pick would have been right: picked → countries. */
function AnswerFits({ type, picked }: { type: QuestionType; picked: Choice }) {
  const { t, localize } = useLanguage()

  let countries: CountryInfo[] = []

  if (type === QuestionType.LanguageFromCountry) {
    countries = countriesWithOfficialLanguage(picked.id)
  } else if (type === QuestionType.ColonialPowerFromCountry && picked.id !== NEVER_COLONISED) {
    countries = countriesColonisedBy(picked.id)
  }

  if (countries.length === 0) {
    return null
  }

  const names = countries.slice(0, FITS_LIMIT).map((country) => localize(country.name))
  const rest = countries.length - names.length

  return (
    <>
      <span className={styles.answerLabel}>{t('tests.answerFits')}</span>
      <div className={styles.pair}>
        <span>{localize(picked.label)}</span>
        <span className={styles.pairArrow} aria-hidden="true">
          →
        </span>
        <span>
          {names.join(', ')}
          {rest > 0 ? ` ${t('tests.choice.andMore', { count: rest })}` : ''}
        </span>
      </div>
    </>
  )
}
