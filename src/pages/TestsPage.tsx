import { useState } from 'react'

import { TestRunner } from '@/components/tests/TestRunner'
import { TestSetup } from '@/components/tests/TestSetup'
import { COUNTRY_LIST, type CountryInfo } from '@/constants/countries'
import type { QuestionType } from '@/constants/tests'
import { useLanguage } from '@/i18n/useLanguage'

import styles from './TestsPage.module.scss'

type RunConfig = {
  countries: CountryInfo[]
  types: QuestionType[]
}

const COUNTRIES_BY_CODE = new Map(
  COUNTRY_LIST.map((country) => [country.code, country] as const),
)

export function TestsPage() {
  const { t } = useLanguage()
  const [run, setRun] = useState<RunConfig | null>(null)

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>{t('tests.title')}</h1>

      {run ? (
        <TestRunner
          countries={run.countries}
          types={run.types}
          onExit={() => setRun(null)}
        />
      ) : (
        <>
          <p className={styles.intro}>{t('tests.intro')}</p>
          <TestSetup
            onStart={(codes, types) =>
              setRun({
                countries: codes
                  .map((code) => COUNTRIES_BY_CODE.get(code))
                  .filter((country): country is CountryInfo => Boolean(country)),
                types,
              })
            }
          />
        </>
      )}
    </div>
  )
}
