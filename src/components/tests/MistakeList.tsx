import type { ReactNode } from 'react'

import { CountryShape } from '@/components/advanced/CountryShape'
import { MultilingualName } from '@/components/advanced/MultilingualName'
import { COLONIAL_POWER_NAMES } from '@/constants/colonialPowers'
import { DRIVING_SIDE_NAMES } from '@/constants/drivingSide'
import { FlagSize } from '@/constants/flags'
import { SPOKEN_LANGUAGE_NAMES } from '@/constants/languages'
import { QuestionType, getQuestionTypeDefinition } from '@/constants/tests'
import { getFlagUrl } from '@/helpers/flagUrl'
import type { Question } from '@/helpers/testSession'
import type { TestMistake } from '@/hooks/useTestSession'
import { useLanguage } from '@/i18n/useLanguage'

import styles from './MistakeList.module.scss'

type MistakeListProps = {
  mistakes: TestMistake[]
}

/** Questions missed at least once, with what was asked, the answer and the tally. */
export function MistakeList({ mistakes }: MistakeListProps) {
  const { t, localize, language } = useLanguage()

  const renderFlag = (question: Question): ReactNode => (
    <img
      className={styles.flag}
      src={getFlagUrl(question.country.code, undefined, FlagSize.Xl)}
      alt={localize(question.country.name)}
      loading="lazy"
    />
  )

  const renderCountry = (question: Question): ReactNode => (
    <MultilingualName
      localized={question.country.name}
      native={question.country.nativeName}
    />
  )

  const renderCapital = (question: Question): ReactNode => (
    <MultilingualName
      localized={question.country.capital}
      native={question.country.nativeCapital}
    />
  )

  const renderShape = (question: Question): ReactNode => (
    <span className={styles.shape}>
      <CountryShape code={question.country.code} label={localize(question.country.name)} />
      <span className={styles.shapeLabel}>{t('tests.mapPick.onMap')}</span>
    </span>
  )

  const renderText = (text: string): ReactNode => <span className={styles.text}>{text}</span>

  const renderFact = (question: Question): ReactNode => {
    const { country } = question

    switch (question.type) {
      case QuestionType.DrivingSideFromCountry:
        return renderText(DRIVING_SIDE_NAMES[country.drivingSide][language])
      case QuestionType.LanguageFromCountry:
        return renderText(
          country.officialLanguages.map((item) => SPOKEN_LANGUAGE_NAMES[item][language]).join(', '),
        )
      default:
        return renderText(
          country.colonialPowers.length > 0
            ? country.colonialPowers
                .map((power) => COLONIAL_POWER_NAMES[power][language])
                .join(' → ')
            : t('tests.choice.neverColonised'),
        )
    }
  }

  const renderSide = (question: Question, side: 'prompt' | 'answer'): ReactNode => {
    switch (question.type) {
      case QuestionType.CountryFromFlag:
        return side === 'prompt' ? renderFlag(question) : renderCountry(question)
      case QuestionType.CountryFromCapital:
        return side === 'prompt' ? renderCapital(question) : renderCountry(question)
      case QuestionType.CapitalFromCountry:
        return side === 'prompt' ? renderCountry(question) : renderCapital(question)
      case QuestionType.FlagFromCountry:
        return side === 'prompt' ? renderCountry(question) : renderFlag(question)
      case QuestionType.CountryFromMap:
        return side === 'prompt' ? renderShape(question) : renderCountry(question)
      case QuestionType.MapFromCountry:
        return side === 'prompt' ? renderCountry(question) : renderShape(question)
      case QuestionType.DrivingSideFromCountry:
      case QuestionType.LanguageFromCountry:
      case QuestionType.ColonialPowerFromCountry:
        return side === 'prompt' ? renderCountry(question) : renderFact(question)
    }
  }

  return (
    <div className={styles.list}>
      {mistakes.map(({ question, wrongCount }) => (
        <div key={question.id} className={styles.row}>
          <div className={styles.body}>
            <span className={styles.type}>
              {localize(getQuestionTypeDefinition(question.type).name)}
            </span>
            <div className={styles.side}>{renderSide(question, 'prompt')}</div>
            <span className={styles.arrow} aria-hidden="true">
              →
            </span>
            <div className={styles.side}>{renderSide(question, 'answer')}</div>
          </div>
          <span className={styles.count}>
            {t('tests.mistakeCount', { count: wrongCount })}
          </span>
        </div>
      ))}
    </div>
  )
}
