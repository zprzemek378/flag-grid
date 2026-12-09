import { useMemo, useState } from 'react'

import { WorldMap } from '@/components/advanced/WorldMap'
import { Button } from '@/components/ui/Button'
import { ButtonVariant } from '@/components/ui/buttonVariant'
import { COUNTRY_LIST, type CountryInfo } from '@/constants/countries'
import { MapMark } from '@/helpers/mapView'
import { useEnterToContinue } from '@/hooks/useDocumentKeys'
import { useLanguage } from '@/i18n/useLanguage'

import styles from './QuestionView.module.scss'

const COUNTRIES_BY_CODE = new Map(
  COUNTRY_LIST.map((country) => [country.code, country] as const),
)

type MapPickAnswerProps = {
  country: CountryInfo
  /** Countries the map starts framed on: the whole run, so the view gives nothing away. */
  frame: readonly string[]
  /** Map height in CSS px, fitted to the screen by the question view. */
  mapHeight: number | null
  onAnswer: (correct: boolean) => void
}

/**
 * The answer half of a map question: tapping a country is the answer — there
 * is no confirm step. Dragging and pinching only move the map. Enter, or the
 * button, then moves on.
 */
export function MapPickAnswer({ country, frame, mapHeight, onAnswer }: MapPickAnswerProps) {
  const { t, localize } = useLanguage()
  const [selected, setSelected] = useState<string | null>(null)

  const verdict = selected === null ? null : selected === country.code

  useEnterToContinue(() => onAnswer(verdict === true), verdict !== null)

  const marks = useMemo(() => {
    if (verdict === null) {
      return {}
    }

    return selected && selected !== country.code
      ? { [selected]: MapMark.Wrong, [country.code]: MapMark.Correct }
      : { [country.code]: MapMark.Correct }
  }, [selected, verdict, country.code])

  // After checking, frame the answer, together with the miss if there was one.
  const mapFrame = useMemo(
    () =>
      verdict === null
        ? frame
        : [country.code, ...(selected && selected !== country.code ? [selected] : [])],
    [verdict, frame, country.code, selected],
  )

  const picked = selected ? COUNTRIES_BY_CODE.get(selected) : undefined

  return (
    <>
      <WorldMap
        marks={marks}
        frame={mapFrame}
        label={t('tests.mapPick.hint')}
        height={mapHeight}
        onSelect={verdict === null ? setSelected : undefined}
      />

      {verdict === null ? (
        <p className={styles.hint}>{t('tests.mapPick.hint')}</p>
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
              <>
                <span className={styles.given}>
                  {t('tests.mapPick.yourPick', {
                    country: picked ? localize(picked.name) : '—',
                  })}
                </span>
                <span className={styles.hint}>{t('tests.mapPick.legend')}</span>
              </>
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
  )
}
