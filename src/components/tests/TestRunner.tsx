import { useMemo, useState } from 'react'

import { Button } from '@/components/ui/Button'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { ButtonVariant } from '@/components/ui/buttonVariant'
import type { CountryInfo } from '@/constants/countries'
import type { QuestionType } from '@/constants/tests'
import type { CountryPreset } from '@/constants/presets'
import { buildReviewPresetName, collectReviewCountries } from '@/helpers/reviewPreset'
import { usePresets } from '@/hooks/usePresets'
import { useTestSession } from '@/hooks/useTestSession'
import { useLanguage } from '@/i18n/useLanguage'

import { MistakeList } from './MistakeList'
import { QuestionView } from './QuestionView'
import styles from './TestRunner.module.scss'

type TestRunnerProps = {
  countries: CountryInfo[]
  types: QuestionType[]
  /** What the countries were drawn from; named in the review preset. */
  source: string
  /** Back to the setup screen. */
  onExit: () => void
  /** Starts a fresh run over the countries missed in this one. */
  onPracticeMistakes: (preset: CountryPreset) => void
}

/** Drives one test run: progress, the current question, and the summary. */
export function TestRunner({
  countries,
  types,
  source,
  onExit,
  onPracticeMistakes,
}: TestRunnerProps) {
  const { t, language } = useLanguage()
  const session = useTestSession(countries, types)
  const { addPreset } = usePresets()
  const countryCodes = useMemo(() => countries.map((country) => country.code), [countries])

  // Every finished run with mistakes leaves a preset of the countries missed,
  // in any question type, so they can be drilled straight away next time.
  const [reviewPreset, setReviewPreset] = useState<CountryPreset | null>(null)

  const handleAnswer = (correct: boolean) => {
    // A correct answer to the last question ends the run; the mistakes are
    // final at that point, since this answer adds none.
    if (correct && session.isLastQuestion) {
      const missed = collectReviewCountries(
        session.mistakes.map(({ question }) => question.country.code),
      )

      if (missed.length > 0) {
        setReviewPreset(
          addPreset(buildReviewPresetName(new Date(), language, source), missed, { source }),
        )
      }
    }

    session.answer(correct)
  }

  const restart = () => {
    setReviewPreset(null)
    session.restart()
  }

  return (
    <div className={styles.runner}>
      <div className={styles.header}>
        <span className={styles.round}>{t('tests.round', { round: session.round })}</span>
        <Button small variant={ButtonVariant.Ghost} onClick={onExit}>
          {t('tests.abort')}
        </Button>
      </div>

      <ProgressBar
        value={session.mastered}
        max={session.total}
        ariaLabel={t('tests.title')}
        label={
          <>
            <span>
              {t('tests.progress', {
                mastered: session.mastered,
                total: session.total,
              })}
            </span>
            <span>{t('tests.stats.answers', { count: session.answerCount })}</span>
            <span className={styles.correct}>
              {t('tests.stats.correct', { count: session.correctCount })}
            </span>
            <span className={styles.incorrect}>
              {t('tests.stats.incorrect', { count: session.incorrectCount })}
            </span>
          </>
        }
      />

      {session.finished || !session.current ? (
        <div className={styles.finished}>
          <h2 className={styles.finishedTitle}>{t('tests.finished.title')}</h2>
          <p className={styles.finishedSummary}>
            {t('tests.finished.summary', {
              total: session.total,
              answers: session.answerCount,
              incorrect: session.incorrectCount,
            })}
          </p>
          {session.mistakes.length > 0 ? (
            <div className={styles.mistakes}>
              <h3 className={styles.mistakesTitle}>{t('tests.finished.mistakes')}</h3>
              <MistakeList mistakes={session.mistakes} />
            </div>
          ) : (
            <p className={styles.finishedSummary}>{t('tests.finished.noMistakes')}</p>
          )}

          {reviewPreset ? (
            <p className={styles.reviewNote}>
              {t('tests.finished.reviewPreset', {
                name: reviewPreset.name,
                count: reviewPreset.countries.length,
              })}
            </p>
          ) : null}

          <div className={styles.actions}>
            {reviewPreset ? (
              <Button
                variant={ButtonVariant.Primary}
                onClick={() => onPracticeMistakes(reviewPreset)}
              >
                {t('tests.finished.practiseMistakes', {
                  count: reviewPreset.countries.length,
                })}
              </Button>
            ) : null}
            <Button
              variant={reviewPreset ? ButtonVariant.Secondary : ButtonVariant.Primary}
              onClick={restart}
            >
              {t('tests.finished.restart')}
            </Button>
            <Button variant={ButtonVariant.Secondary} onClick={onExit}>
              {t('tests.finished.settings')}
            </Button>
          </div>
        </div>
      ) : (
        <QuestionView
          // A repeated question must remount, so its input starts empty.
          key={`${session.current.id}-${session.answerCount}`}
          question={session.current}
          runCountryCodes={countryCodes}
          onAnswer={handleAnswer}
        />
      )}
    </div>
  )
}
