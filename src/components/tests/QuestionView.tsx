import { useState } from 'react'

import { MultilingualName } from '@/components/advanced/MultilingualName'
import { Button } from '@/components/ui/Button'
import { ButtonGroup } from '@/components/ui/ButtonGroup'
import { ButtonVariant } from '@/components/ui/buttonVariant'
import { FlagSize } from '@/constants/flags'
import { QuestionType, getQuestionTypeDefinition } from '@/constants/tests'
import { getCapitalAnswers, getCountryAnswers, isAnswerCorrect } from '@/helpers/answers'
import { getFlagUrl } from '@/helpers/flagUrl'
import type { Question } from '@/helpers/testSession'
import { useLanguage } from '@/i18n/useLanguage'

import styles from './QuestionView.module.scss'

type QuestionViewProps = {
  question: Question
  /** Called when the person moves on; `correct` is what gets recorded. */
  onAnswer: (correct: boolean) => void
}

/** Asks a single question and reports whether it was answered correctly. */
export function QuestionView({ question, onAnswer }: QuestionViewProps) {
  const { t, localize } = useLanguage()
  const [input, setInput] = useState('')
  const [verdict, setVerdict] = useState<boolean | null>(null)
  const [revealed, setRevealed] = useState(false)

  const definition = getQuestionTypeDefinition(question.type)
  const { country } = question

  const asksForCapital = question.type === QuestionType.CapitalFromCountry
  const accepted = asksForCapital ? getCapitalAnswers(country) : getCountryAnswers(country)

  const showsFlagAsQuestion = question.type === QuestionType.CountryFromFlag
  const showsCapitalAsQuestion = question.type === QuestionType.CountryFromCapital
  const showsCountryAsQuestion =
    question.type === QuestionType.CapitalFromCountry ||
    question.type === QuestionType.FlagFromCountry

  const submit = () => {
    setVerdict(isAnswerCorrect(input, accepted))
  }

  return (
    <div
      className={
        definition.selfAssessed
          ? `${styles.question} ${styles.selfAssessed}`
          : styles.question
      }
    >
      <p className={styles.prompt}>{localize(definition.prompt)}</p>

      {showsFlagAsQuestion ? (
        <img
          className={styles.flag}
          src={getFlagUrl(country.code, undefined, FlagSize.Xl)}
          alt={localize(definition.prompt)}
        />
      ) : null}

      {showsCapitalAsQuestion ? (
        <MultilingualName
          localized={country.capital}
          native={country.nativeCapital}
          size="lg"
          centered
        />
      ) : null}

      {showsCountryAsQuestion ? (
        <MultilingualName
          localized={country.name}
          native={country.nativeName}
          size="lg"
          centered
        />
      ) : null}

      {definition.selfAssessed ? (
        <>
          {revealed ? (
            <div className={styles.result}>
              <span className={styles.answerLabel}>{t('tests.correctAnswer')}</span>
              <img
                className={styles.flag}
                src={getFlagUrl(country.code, undefined, FlagSize.Xl)}
                alt={localize(country.name)}
              />
            </div>
          ) : null}

          {revealed ? (
            <>
              <ButtonGroup ariaLabel={t('tests.selfAssessLabel')}>
                <Button
                  variant={ButtonVariant.Primary}
                  autoFocus
                  onClick={() => onAnswer(true)}
                >
                  {t('tests.knew')}
                </Button>
                <Button variant={ButtonVariant.Secondary} onClick={() => onAnswer(false)}>
                  {t('tests.didNotKnow')}
                </Button>
              </ButtonGroup>
              <p className={styles.hint}>{t('tests.keyboardHint')}</p>
            </>
          ) : (
            <div className={styles.actions}>
              <Button
                variant={ButtonVariant.Primary}
                autoFocus
                onClick={() => setRevealed(true)}
              >
                {t('tests.reveal')}
              </Button>
            </div>
          )}
        </>
      ) : (
        <>
          {verdict === null ? (
            <form
              className={styles.form}
              onSubmit={(event) => {
                event.preventDefault()
                submit()
              }}
            >
              <input
                className={styles.input}
                type="text"
                value={input}
                autoFocus
                autoComplete="off"
                placeholder={t('tests.answerPlaceholder')}
                onChange={(event) => setInput(event.target.value)}
              />
              <Button type="submit" variant={ButtonVariant.Primary}>
                {t('tests.check')}
              </Button>
            </form>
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
                {verdict ? null : (
                  <span className={styles.given}>
                    {t('tests.yourAnswer', { answer: input.trim() || '—' })}
                  </span>
                )}
                <span className={styles.answerLabel}>{t('tests.correctAnswer')}</span>
                {asksForCapital ? (
                  <MultilingualName
                    localized={country.capital}
                    native={country.nativeCapital}
                    centered
                  />
                ) : (
                  <MultilingualName
                    localized={country.name}
                    native={country.nativeName}
                    centered
                  />
                )}
              </div>
              <div className={styles.actions}>
                <Button
                  variant={ButtonVariant.Primary}
                  autoFocus
                  onClick={() => onAnswer(verdict)}
                >
                  {t('tests.next')}
                </Button>
              </div>
            </>
          )}
        </>
      )}
    </div>
  )
}
