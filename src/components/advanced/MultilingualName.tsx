import type { LocalizedText } from '@/i18n/language'
import { Language } from '@/i18n/language'
import { useLanguage } from '@/i18n/useLanguage'

import styles from './MultilingualName.module.scss'

type MultilingualNameProps = {
  /** Polish and English forms of the name. */
  localized: LocalizedText
  /** Form in the country's own language. */
  native: string
  size?: 'md' | 'lg'
  centered?: boolean
}

/**
 * Renders a name in every language the app knows: the interface language first,
 * then the native form, then the other interface language. Duplicates are shown
 * once. This is the same convention the flag cards use.
 */
export function MultilingualName({
  localized,
  native,
  size = 'md',
  centered = false,
}: MultilingualNameProps) {
  const { language } = useLanguage()

  const order =
    language === Language.Pl
      ? [localized.pl, native, localized.en]
      : [localized.en, native, localized.pl]

  const names: string[] = []

  for (const name of order) {
    if (name && !names.includes(name)) {
      names.push(name)
    }
  }

  const classNames = [styles.names, styles[size], centered ? styles.centered : null]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={classNames}>
      {names.map((name, index) => (
        <span key={name} className={index === 0 ? styles.primary : styles.secondary}>
          {name}
        </span>
      ))}
    </div>
  )
}
