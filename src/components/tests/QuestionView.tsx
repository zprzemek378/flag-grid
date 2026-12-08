import { useMemo, useRef, useState, type ReactNode } from 'react'

import { MultilingualName } from '@/components/advanced/MultilingualName'
import { WorldMap } from '@/components/advanced/WorldMap'
import { Button } from '@/components/ui/Button'
import { ButtonGroup } from '@/components/ui/ButtonGroup'
import { ButtonVariant } from '@/components/ui/buttonVariant'
import { FlagSize } from '@/constants/flags'
import { AnswerMode, QuestionType, getQuestionTypeDefinition } from '@/constants/tests'
import type { CountryInfo } from '@/constants/countries'
import {
  findCountryByCapital,
  findCountryByName,
  getCapitalAnswers,
  getCountryAnswers,
  isAnswerCorrect,
} from '@/helpers/answers'
import { getFlagUrl } from '@/helpers/flagUrl'
import { MapMark } from '@/helpers/mapView'
import { useMapFitHeight } from '@/hooks/useMapFitHeight'
import type { Question } from '@/helpers/testSession'
import { useLanguage } from '@/i18n/useLanguage'

import { ChoiceAnswer } from './ChoiceAnswer'
import { MapPickAnswer } from './MapPickAnswer'
import styles from './QuestionView.module.scss'

type QuestionViewProps = {
  question: Question
  /** Codes of every country in the run; map questions start framed on them. */
  runCountryCodes: readonly string[]
  /** Called when the person moves on; `correct` is what gets recorded. */
  onAnswer: (correct: boolean) => void
}

/** Asks a single question and reports whether it was answered correctly. */
export function QuestionView({ question, runCountryCodes, onAnswer }: QuestionViewProps) {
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
  const showsMapAsQuestion = question.type === QuestionType.CountryFromMap
  const showsCountryAsQuestion =
    question.type === QuestionType.CapitalFromCountry ||
    question.type === QuestionType.FlagFromCountry ||
    question.type === QuestionType.MapFromCountry ||
    definition.answerMode === AnswerMode.Choice

  const selfAssessed = definition.answerMode === AnswerMode.SelfAssessed

  // Map questions fill the screen; the map gives up height as content appears below it.
  const cardRef = useRef<HTMLDivElement>(null)
  const mapHeight = useMapFitHeight(
    cardRef,
    showsMapAsQuestion || definition.answerMode === AnswerMode.MapPick,
  )

  // A wrong answer that still names a real country (or capital) answers some
  // other question; that question is shown next to the correct answer.
  const answeredFor = useMemo<CountryInfo | null>(() => {
    if (verdict !== false) {
      return null
    }

    const match = asksForCapital ? findCountryByCapital(input) : findCountryByName(input)

    return match && match.code !== country.code ? match : null
  }, [verdict, input, asksForCapital, country.code])

  // Stable references, so the map does not reframe on every keystroke. Once
  // checked, the answer turns green and a named country red.
  const mapMarks = useMemo(() => {
    if (verdict === null) {
      return { [country.code]: MapMark.Target }
    }

    return answeredFor
      ? { [answeredFor.code]: MapMark.Wrong, [country.code]: MapMark.Correct }
      : { [country.code]: MapMark.Correct }
  }, [verdict, answeredFor, country.code])
  const mapFrame = useMemo(
    () => (answeredFor ? [country.code, answeredFor.code] : [country.code]),
    [country.code, answeredFor],
  )

  const submit = () => {
    setVerdict(isAnswerCorrect(input, accepted))
  }

  const renderFlag = (item: CountryInfo): ReactNode => (
    <img
      className={styles.pairFlag}
      src={getFlagUrl(item.code, undefined, FlagSize.Xl)}
      alt={localize(item.name)}
    />
  )

  const renderCountry = (item: CountryInfo): ReactNode => (
    <MultilingualName localized={item.name} native={item.nativeName} centered />
  )

  const renderCapital = (item: CountryInfo): ReactNode => (
    <MultilingualName localized={item.capital} native={item.nativeCapital} centered />
  )

  /** The question the wrong answer would have been right for, as prompt → answer. */
  const renderAnsweredFor = (item: CountryInfo): ReactNode => {
    const pair = (prompt: ReactNode, answer: ReactNode) => (
      <div className={styles.pair}>
        {prompt}
        <span className={styles.pairArrow} aria-hidden="true">
          →
        </span>
        {answer}
      </div>
    )

    switch (question.type) {
      case QuestionType.CountryFromFlag:
        return pair(renderFlag(item), renderCountry(item))
      case QuestionType.CountryFromCapital:
        return pair(renderCapital(item), renderCountry(item))
      case QuestionType.CapitalFromCountry:
        return pair(renderCountry(item), renderCapital(item))
      case QuestionType.CountryFromMap:
        return (
          <>
            {renderCountry(item)}
            <span className={styles.hint}>{t('tests.answerFitsMapLegend')}</span>
          </>
        )
      default:
        return null
    }
  }

  return (
    <div
      ref={cardRef}
      className={
        selfAssessed ? `${styles.question} ${styles.selfAssessed}` : styles.question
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

      {showsMapAsQuestion ? (
        <WorldMap
          marks={mapMarks}
          frame={mapFrame}
          label={localize(definition.prompt)}
          height={mapHeight}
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

      {definition.answerMode === AnswerMode.Choice ? (
        <ChoiceAnswer question={question} onAnswer={onAnswer} />
      ) : definition.answerMode === AnswerMode.MapPick ? (
        <MapPickAnswer
          country={country}
          frame={runCountryCodes}
          mapHeight={mapHeight}
          onAnswer={onAnswer}
        />
      ) : selfAssessed ? (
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
                {answeredFor ? (
                  <>
                    <span className={styles.answerLabel}>{t('tests.answerFits')}</span>
                    {renderAnsweredFor(answeredFor)}
                  </>
                ) : null}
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
