import { useEffect, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'

import type { CountryInfo } from '@/constants/countries'
import {
  COUNTRY_FIELDS,
  CountryField,
  DEFAULT_CARD_FIELDS,
  DETAIL_FIELDS,
} from '@/constants/display'
import {
  DEFAULT_FLAG_SIZE,
  DEFAULT_FLAG_STYLE,
  type FlagSize,
  type FlagStyle,
} from '@/constants/flags'
import { getCountryFieldValue } from '@/helpers/countryFields'
import { getFlagUrl } from '@/helpers/flagUrl'
import { Language } from '@/i18n/language'
import { useLanguage } from '@/i18n/useLanguage'

import styles from './CountryCard.module.scss'

type CountryCardProps = {
  country: CountryInfo
  /** Fields printed under the flag. Independent of the interface language. */
  visibleFields?: ReadonlySet<CountryField>
  /** Fields shown in the tooltip while the flag is hovered or focused. */
  hoverFields?: ReadonlySet<CountryField>
  flagStyle?: FlagStyle
  flagSize?: FlagSize
}

const DEFAULT_VISIBLE_FIELDS: ReadonlySet<CountryField> = new Set(DEFAULT_CARD_FIELDS)
const NO_FIELDS: ReadonlySet<CountryField> = new Set()

/**
 * Flag with its captions. The name in the interface language comes first; the
 * remaining enabled names follow, smaller. Identical names are shown once.
 */
export function CountryCard({
  country,
  visibleFields = DEFAULT_VISIBLE_FIELDS,
  hoverFields = NO_FIELDS,
  flagStyle = DEFAULT_FLAG_STYLE,
  flagSize = DEFAULT_FLAG_SIZE,
}: CountryCardProps) {
  const { language, localize } = useLanguage()
  const [anchor, setAnchor] = useState<{ x: number; y: number } | null>(null)

  useEffect(() => {
    if (!anchor) {
      return
    }

    // The tooltip is positioned in viewport coordinates, so scrolling stales it.
    const close = () => setAnchor(null)

    window.addEventListener('scroll', close, true)

    return () => window.removeEventListener('scroll', close, true)
  }, [anchor])

  const interfaceName =
    language === Language.Pl ? CountryField.PolishName : CountryField.EnglishName
  const otherName =
    language === Language.Pl ? CountryField.EnglishName : CountryField.PolishName

  const names: string[] = []

  for (const field of [interfaceName, CountryField.NativeName, otherName]) {
    const value = getCountryFieldValue(country, field, language)

    if (visibleFields.has(field) && value && !names.includes(value)) {
      names.push(value)
    }
  }

  const details = DETAIL_FIELDS.filter((field) => visibleFields.has(field))
    .map((field) => {
      const value = getCountryFieldValue(country, field, language)
      const cardLabel = COUNTRY_FIELDS.find((item) => item.id === field)?.cardLabel

      return value && cardLabel ? `${localize(cardLabel)}: ${value}` : value
    })
    .filter(Boolean)

  const tooltipRows = COUNTRY_FIELDS.filter((field) => hoverFields.has(field.id))
    .map((field) => ({
      id: field.id,
      label: localize(field.name),
      value: getCountryFieldValue(country, field.id, language),
    }))
    .filter((row) => row.value)

  const showTooltip = anchor !== null && tooltipRows.length > 0

  const open = (element: HTMLElement) => {
    if (tooltipRows.length === 0) {
      return
    }

    const rect = element.getBoundingClientRect()

    setAnchor({ x: rect.left + rect.width / 2, y: rect.top })
  }

  const tooltipStyle: CSSProperties = anchor
    ? { left: `${anchor.x}px`, top: `${anchor.y}px` }
    : {}

  return (
    <figure className={styles.card}>
      <img
        className={
          tooltipRows.length > 0
            ? `${styles.flag} ${styles.flagInteractive}`
            : styles.flag
        }
        src={getFlagUrl(country.code, flagStyle, flagSize)}
        width={flagSize}
        alt={localize(country.name)}
        loading="lazy"
        tabIndex={tooltipRows.length > 0 ? 0 : undefined}
        onMouseEnter={(event) => open(event.currentTarget)}
        onMouseLeave={() => setAnchor(null)}
        onFocus={(event) => open(event.currentTarget)}
        onBlur={() => setAnchor(null)}
      />

      {names.length > 0 || details.length > 0 ? (
        <figcaption className={styles.details}>
          {names.map((name, index) => (
            <span key={name} className={index === 0 ? styles.name : styles.secondaryName}>
              {name}
            </span>
          ))}
          {details.map((detail) => (
            <span key={detail} className={styles.detail}>
              {detail}
            </span>
          ))}
        </figcaption>
      ) : null}

      {showTooltip
        ? createPortal(
            <div className={styles.tooltip} style={tooltipStyle} role="tooltip">
              {tooltipRows.map((row) => (
                <div key={row.id} className={styles.tooltipRow}>
                  <span className={styles.tooltipLabel}>{row.label}:</span>
                  <span className={styles.tooltipValue}>{row.value}</span>
                </div>
              ))}
            </div>,
            document.body,
          )
        : null}
    </figure>
  )
}
