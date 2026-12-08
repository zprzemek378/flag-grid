import { useState } from 'react'

import { TestRunner } from '@/components/tests/TestRunner'
import { TestSetup } from '@/components/tests/TestSetup'
import { COUNTRY_LIST, type CountryInfo } from '@/constants/countries'
import type { QuestionType } from '@/constants/tests'
import { describeRunSource } from '@/helpers/reviewPreset'
import { useLanguage } from '@/i18n/useLanguage'

import styles from './TestsPage.module.scss'

type RunConfig = {
  /** Remounts the runner, so every run starts from a fresh session. */
  id: number
  countries: CountryInfo[]
  types: QuestionType[]
  source: string
}

const COUNTRIES_BY_CODE = new Map(
  COUNTRY_LIST.map((country) => [country.code, country] as const),
)

function toCountries(codes: string[]): CountryInfo[] {
  return codes
    .map((code) => COUNTRIES_BY_CODE.get(code))
    .filter((country): country is CountryInfo => Boolean(country))
}

export function TestsPage() {
  const { t, language } = useLanguage()
  const [run, setRun] = useState<RunConfig | null>(null)

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>{t('tests.title')}</h1>

      {run ? (
        <TestRunner
          key={run.id}
          countries={run.countries}
          types={run.types}
          source={run.source}
          onExit={() => setRun(null)}
          onPracticeMistakes={(preset) =>
            setRun({
              id: run.id + 1,
              countries: toCountries(preset.countries),
              types: run.types,
              source: describeRunSource(preset, language),
            })
          }
        />
      ) : (
        <>
          <p className={styles.intro}>{t('tests.intro')}</p>
          <TestSetup
            onStart={(codes, types, source) =>
              setRun({ id: Date.now(), countries: toCountries(codes), types, source })
            }
          />
        </>
      )}
    </div>
  )
}
