import {
  ALL_COUNTRY_FIELDS,
  COUNTRY_FIELDS,
  type CountryField,
} from '@/constants/display'
import { useLanguage } from '@/i18n/useLanguage'

import { Button } from '../ui/Button'
import { Checkbox } from '../ui/Checkbox'
import { Panel } from '../ui/Panel'
import { ButtonVariant } from '../ui/buttonVariant'
import styles from './CountryFieldsPanel.module.scss'

type CountryFieldsPanelProps = {
  title: string
  selected: ReadonlySet<CountryField>
  onChange: (next: Set<CountryField>) => void
}

/**
 * Picks which pieces of country data are shown. Used twice on the Flags page:
 * once for the card itself, once for the hover tooltip. The choice is
 * independent of the interface language.
 */
export function CountryFieldsPanel({
  title,
  selected,
  onChange,
}: CountryFieldsPanelProps) {
  const { t, localize } = useLanguage()

  const toggle = (field: CountryField, checked: boolean) => {
    const next = new Set(selected)

    if (checked) {
      next.add(field)
    } else {
      next.delete(field)
    }

    onChange(next)
  }

  return (
    <Panel
      title={title}
      ariaLabel={title}
      actions={
        <>
          <Button
            small
            variant={ButtonVariant.Secondary}
            onClick={() => onChange(new Set(ALL_COUNTRY_FIELDS))}
            disabled={selected.size === ALL_COUNTRY_FIELDS.length}
          >
            {t('filters.selectAll')}
          </Button>
          <Button
            small
            variant={ButtonVariant.Secondary}
            onClick={() => onChange(new Set())}
            disabled={selected.size === 0}
          >
            {t('filters.clearAll')}
          </Button>
        </>
      }
    >
      <div className={styles.options}>
        {COUNTRY_FIELDS.map((field) => (
          <Checkbox
            key={field.id}
            label={localize(field.name)}
            checked={selected.has(field.id)}
            onChange={(checked) => toggle(field.id, checked)}
          />
        ))}
      </div>
    </Panel>
  )
}
