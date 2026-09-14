import { Button } from '@/components/ui/Button'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { ButtonVariant } from '@/components/ui/buttonVariant'
import type { CountryInfo } from '@/constants/countries'
import type { QuestionType } from '@/constants/tests'
import { useTestSession } from '@/hooks/useTestSession'
import { useLanguage } from '@/i18n/useLanguage'

import { MistakeList } from './MistakeList'
import { QuestionView } from './QuestionView'
import styles from './TestRunner.module.scss'

type TestRunnerProps = {
  countries: CountryInfo[]
  types: QuestionType[]
  /** Back to the setup screen. */
  onExit: () => void
}

/** Drives one test run: progress, the current question, and the summary. */
export function TestRunner({ countries, types, onExit }: TestRunnerProps) {
  const { t } = useLanguage()
  const session = useTestSession(countries, types)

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

          <div className={styles.actions}>
            <Button variant={ButtonVariant.Primary} onClick={session.restart}>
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
          onAnswer={session.answer}
        />
      )}
    </div>
  )
}
