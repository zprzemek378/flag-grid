import { useMemo, useState } from 'react'

import { Button } from '@/components/ui/Button'
import { Checkbox } from '@/components/ui/Checkbox'
import { Panel } from '@/components/ui/Panel'
import { ButtonVariant } from '@/components/ui/buttonVariant'
import { QUESTION_TYPES, TEST_KINDS, TestKind, type QuestionType } from '@/constants/tests'
import { ALL_COUNTRY_CODES } from '@/constants/selectionTree'
import { usePersistentSet } from '@/hooks/usePersistentSet'
import { usePresets } from '@/hooks/usePresets'
import { useLanguage } from '@/i18n/useLanguage'
import { STORAGE_KEYS } from '@/storage/localStorage'

import styles from './TestSetup.module.scss'

const CURRENT_SELECTION_ID = 'current-selection'

const ALL_QUESTION_TYPE_IDS = QUESTION_TYPES.map((type) => type.id)

type TestSetupProps = {
  onStart: (countryCodes: string[], types: QuestionType[]) => void
}

/** Picks the country set and the question types, then starts a run. */
export function TestSetup({ onStart }: TestSetupProps) {
  const { t, localize } = useLanguage()
  const { presets } = usePresets()

  // Read-only view of what the Flags tab currently has selected.
  const [selectedCountries] = usePersistentSet(
    STORAGE_KEYS.selectedCountries,
    ALL_COUNTRY_CODES,
    ALL_COUNTRY_CODES,
  )

  const [sourceId, setSourceId] = useState<string>(CURRENT_SELECTION_ID)
  const [kindId, setKindId] = useState<TestKind>(TestKind.Daily)
  const [types, setTypes] = usePersistentSet<QuestionType>(
    STORAGE_KEYS.testQuestionTypes,
    ALL_QUESTION_TYPE_IDS,
    ALL_QUESTION_TYPE_IDS,
  )

  const kind = TEST_KINDS.find((item) => item.id === kindId) ?? TEST_KINDS[0]

  const countryCodes = useMemo(() => {
    if (sourceId === CURRENT_SELECTION_ID) {
      return [...selectedCountries]
    }

    return presets.find((preset) => preset.id === sourceId)?.countries ?? []
  }, [sourceId, selectedCountries, presets])

  const selectedTypes = kind.questionTypes.filter((type) => types.has(type))
  const questionCount = countryCodes.length * selectedTypes.length
  const canStart = questionCount > 0

  const toggleType = (type: QuestionType, checked: boolean) => {
    const next = new Set(types)

    if (checked) {
      next.add(type)
    } else {
      next.delete(type)
    }

    setTypes(next)
  }

  return (
    <Panel title={t('tests.title')} ariaLabel={t('tests.title')}>
      <div className={styles.setup}>
        <div className={styles.section}>
          <span className={styles.sectionTitle}>{t('tests.setup.countrySet')}</span>
          <div className={styles.options}>
            <Button
              small
              variant={ButtonVariant.Secondary}
              active={sourceId === CURRENT_SELECTION_ID}
              onClick={() => setSourceId(CURRENT_SELECTION_ID)}
            >
              {t('tests.setup.currentSelection')} ({selectedCountries.size})
            </Button>
            {presets.map((preset) => (
              <Button
                key={preset.id}
                small
                variant={ButtonVariant.Secondary}
                active={sourceId === preset.id}
                onClick={() => setSourceId(preset.id)}
              >
                {preset.name} ({preset.countries.length})
              </Button>
            ))}
          </div>
          {presets.length === 0 ? (
            <p className={styles.hint}>{t('tests.setup.noPresets')}</p>
          ) : null}
        </div>

        <div className={styles.section}>
          <span className={styles.sectionTitle}>{t('tests.setup.kind')}</span>
          <div className={styles.options}>
            {TEST_KINDS.map((item) => (
              <Button
                key={item.id}
                small
                variant={ButtonVariant.Secondary}
                active={item.id === kindId}
                onClick={() => setKindId(item.id)}
              >
                {localize(item.name)}
              </Button>
            ))}
          </div>
          <p className={styles.kindDescription}>{localize(kind.description)}</p>
        </div>

        <div className={styles.section}>
          <span className={styles.sectionTitle}>{t('tests.setup.questionTypes')}</span>
          <div className={styles.checkboxes}>
            {kind.questionTypes.map((type) => {
              const definition = QUESTION_TYPES.find((item) => item.id === type)

              if (!definition) {
                return null
              }

              return (
                <Checkbox
                  key={type}
                  label={localize(definition.name)}
                  checked={types.has(type)}
                  onChange={(checked) => toggleType(type, checked)}
                />
              )
            })}
          </div>
        </div>

        <div className={styles.summary}>
          <span className={styles.summaryText}>
            {t('tests.setup.summary', {
              countries: countryCodes.length,
              types: selectedTypes.length,
              questions: questionCount,
            })}
          </span>
          <Button
            variant={ButtonVariant.Primary}
            disabled={!canStart}
            onClick={() => onStart(countryCodes, selectedTypes)}
          >
            {t('tests.setup.start')}
          </Button>
        </div>

        {countryCodes.length === 0 ? (
          <p className={styles.warning}>{t('tests.setup.emptySet')}</p>
        ) : null}
        {selectedTypes.length === 0 ? (
          <p className={styles.warning}>{t('tests.setup.pickTypes')}</p>
        ) : null}
      </div>
    </Panel>
  )
}
