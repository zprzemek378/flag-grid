import { useMemo } from 'react'

import { CountryCard } from '@/components/advanced/CountryCard'
import { CountryFieldsPanel } from '@/components/advanced/CountryFieldsPanel'
import { PresetManager } from '@/components/advanced/PresetManager'
import { RegionFilter } from '@/components/advanced/RegionFilter'
import { Table, type TableHeader } from '@/components/advanced/Table'
import { COUNTRY_LIST } from '@/constants/countries'
import {
  ALL_COUNTRY_FIELDS,
  DEFAULT_CARD_FIELDS,
  DEFAULT_HOVER_FIELDS,
  type CountryField,
} from '@/constants/display'
import { FLAG_TABLES } from '@/constants/flagTables'
import {
  ALL_COUNTRY_CODES,
  DEFAULT_EXPANDED_NODE_IDS,
  BRANCH_NODE_IDS,
  SELECTION_TREE,
} from '@/constants/selectionTree'
import { isCountrySelected } from '@/helpers/countryFilters'
import { buildFlagTaxonomy, cellKey, type FlagTableModel } from '@/helpers/flagTables'
import { usePersistentBoolean } from '@/hooks/usePersistentBoolean'
import { usePersistentSet } from '@/hooks/usePersistentSet'
import { useLanguage } from '@/i18n/useLanguage'
import { STORAGE_KEYS } from '@/storage/localStorage'

import styles from './FlagsPage.module.scss'

type FlagTableSectionProps = {
  model: FlagTableModel
  visibleFields: ReadonlySet<CountryField>
  hoverFields: ReadonlySet<CountryField>
}

function FlagTableSection({ model, visibleFields, hoverFields }: FlagTableSectionProps) {
  const { t, localize } = useLanguage()

  const columns = useMemo<TableHeader[]>(
    () =>
      model.columns.map((column) => ({
        id: column.id,
        content: localize(column.name),
      })),
    [model, localize],
  )

  const rows = useMemo<TableHeader[]>(
    () =>
      model.rows.map((row) => ({
        id: row.id,
        content: localize(row.name),
      })),
    [model, localize],
  )

  const renderCell = (rowId: string, columnId: string) => {
    const countries = model.cells.get(cellKey(rowId, columnId))

    if (!countries || countries.length === 0) {
      return <span className={styles.empty}>{t('flags.cellEmpty')}</span>
    }

    return (
      <div className={styles.cell}>
        {countries.map((country) => (
          <CountryCard
            key={country.id}
            country={country}
            visibleFields={visibleFields}
            hoverFields={hoverFields}
          />
        ))}
      </div>
    )
  }

  return (
    <section className={styles.section}>
      <div className={styles.sectionHeader}>
        <h2 className={styles.sectionTitle}>{localize(model.definition.name)}</h2>
        <span className={styles.sectionCount}>
          {t('flags.tableCount', { count: model.count })}
        </span>
      </div>
      <p className={styles.sectionDescription}>{localize(model.definition.description)}</p>
      <Table columns={columns} rows={rows} renderCell={renderCell} />
    </section>
  )
}

export function FlagsPage() {
  const { t } = useLanguage()
  // Every country is selected by default.
  const [selectedCountries, setSelectedCountries] = usePersistentSet(
    STORAGE_KEYS.selectedCountries,
    ALL_COUNTRY_CODES,
    ALL_COUNTRY_CODES,
  )
  const [expandedNodes, setExpandedNodes] = usePersistentSet(
    STORAGE_KEYS.expandedRegionNodes,
    DEFAULT_EXPANDED_NODE_IDS,
    BRANCH_NODE_IDS,
  )
  const [filtersCollapsed, setFiltersCollapsed] = usePersistentBoolean(
    STORAGE_KEYS.regionPanelCollapsed,
    false,
  )
  const [visibleFields, setVisibleFields] = usePersistentSet<CountryField>(
    STORAGE_KEYS.cardFields,
    DEFAULT_CARD_FIELDS,
    ALL_COUNTRY_FIELDS,
  )
  const [hoverFields, setHoverFields] = usePersistentSet<CountryField>(
    STORAGE_KEYS.hoverFields,
    DEFAULT_HOVER_FIELDS,
    ALL_COUNTRY_FIELDS,
  )

  const visibleCountries = useMemo(
    () => COUNTRY_LIST.filter((country) => isCountrySelected(country, selectedCountries)),
    [selectedCountries],
  )

  const taxonomy = useMemo(
    () => buildFlagTaxonomy(visibleCountries, FLAG_TABLES),
    [visibleCountries],
  )

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>{t('flags.title')}</h1>
      <p className={styles.intro}>{t('flags.intro')}</p>

      <RegionFilter
        tree={SELECTION_TREE}
        selected={selectedCountries}
        onChange={setSelectedCountries}
        expanded={expandedNodes}
        onToggleExpanded={(nodeId) => {
          const next = new Set(expandedNodes)

          if (next.has(nodeId)) {
            next.delete(nodeId)
          } else {
            next.add(nodeId)
          }

          setExpandedNodes(next)
        }}
        collapsed={filtersCollapsed}
        onToggleCollapsed={() => setFiltersCollapsed(!filtersCollapsed)}
      >
        <PresetManager
          selectedCountries={[...selectedCountries]}
          onApply={(codes) => setSelectedCountries(new Set(codes))}
        />
      </RegionFilter>

      <div className={styles.panels}>
        <CountryFieldsPanel
          title={t('display.card')}
          selected={visibleFields}
          onChange={setVisibleFields}
        />
        <CountryFieldsPanel
          title={t('display.hover')}
          selected={hoverFields}
          onChange={setHoverFields}
        />
      </div>

      <p className={styles.summary}>
        {t('flags.summary', {
          shown: visibleCountries.length,
          total: COUNTRY_LIST.length,
          tables: taxonomy.models.length,
        })}
      </p>

      {visibleCountries.length === 0 ? <p>{t('flags.empty')}</p> : null}

      <div className={styles.tables}>
        {taxonomy.models.map((model) => (
          <FlagTableSection
            key={model.definition.id}
            model={model}
            visibleFields={visibleFields}
            hoverFields={hoverFields}
          />
        ))}

        {taxonomy.leftovers.length > 0 ? (
          <section className={styles.section}>
            <div className={styles.sectionHeader}>
              <h2 className={styles.sectionTitle}>{t('flags.leftovers.title')}</h2>
              <span className={styles.sectionCount}>
                {t('flags.tableCount', { count: taxonomy.leftovers.length })}
              </span>
            </div>
            <p className={styles.sectionDescription}>{t('flags.leftovers.description')}</p>
            <div className={styles.grid}>
              {taxonomy.leftovers.map((country) => (
                <CountryCard
                  key={country.id}
                  country={country}
                  visibleFields={visibleFields}
                  hoverFields={hoverFields}
                />
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </div>
  )
}
