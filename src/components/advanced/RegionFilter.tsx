import type { ReactNode } from 'react'

import { ALL_COUNTRY_CODES, type SelectionNode } from '@/constants/selectionTree'
import {
  CheckState,
  getNodeCheckState,
  getNodeCountryCodes,
  setNodeSelection,
  toggleNodeSelection,
} from '@/helpers/selectionTree'
import { useLanguage } from '@/i18n/useLanguage'

import { Button } from '../ui/Button'
import { Checkbox } from '../ui/Checkbox'
import { Panel } from '../ui/Panel'
import { ButtonVariant } from '../ui/buttonVariant'
import styles from './RegionFilter.module.scss'

type RegionBranchProps = {
  node: SelectionNode
  selected: ReadonlySet<string>
  expanded: ReadonlySet<string>
  onToggleSelection: (node: SelectionNode) => void
  onToggleExpanded: (nodeId: string) => void
  depth: number
}

function RegionBranch({
  node,
  selected,
  expanded,
  onToggleSelection,
  onToggleExpanded,
  depth,
}: RegionBranchProps) {
  const { t, localize } = useLanguage()

  const state = getNodeCheckState(node, selected)
  const codes = getNodeCountryCodes(node)
  const isCountry = Boolean(node.countryCode)
  const canExpand = !isCountry && node.children.length > 0
  const isExpanded = expanded.has(node.id)

  const selectedCount = codes.filter((code) => selected.has(code)).length
  const toggleLabel = isExpanded ? t('filters.collapse') : t('filters.expand')

  const label: ReactNode = isCountry ? (
    localize(node.name)
  ) : (
    <>
      {localize(node.name)}
      <span className={styles.count}>
        {selectedCount}/{codes.length}
      </span>
    </>
  )

  return (
    <div className={depth === 1 ? styles.group : undefined}>
      <div className={styles.row}>
        {canExpand ? (
          <button
            type="button"
            className={styles.disclosure}
            onClick={() => onToggleExpanded(node.id)}
            aria-expanded={isExpanded}
            title={toggleLabel}
            aria-label={toggleLabel}
          >
            <span aria-hidden="true">{isExpanded ? '▾' : '▸'}</span>
          </button>
        ) : (
          <span className={styles.disclosurePlaceholder} />
        )}
        <Checkbox
          className={styles.checkbox}
          label={label}
          strong={depth <= 1}
          disabled={codes.length === 0}
          checked={state === CheckState.Checked}
          indeterminate={state === CheckState.Indeterminate}
          onChange={() => onToggleSelection(node)}
        />
      </div>

      {canExpand && isExpanded ? (
        <div className={styles.children}>
          {node.children.map((child) => (
            <RegionBranch
              key={child.id}
              node={child}
              selected={selected}
              expanded={expanded}
              onToggleSelection={onToggleSelection}
              onToggleExpanded={onToggleExpanded}
              depth={depth + 1}
            />
          ))}
        </div>
      ) : null}
    </div>
  )
}

type RegionFilterProps = {
  tree: SelectionNode
  selected: ReadonlySet<string>
  onChange: (next: Set<string>) => void
  expanded: ReadonlySet<string>
  onToggleExpanded: (nodeId: string) => void
  collapsed: boolean
  onToggleCollapsed: () => void
  /** Rendered above the tree — the preset controls live here. */
  children?: ReactNode
}

/**
 * Region filter: World → continent → subregion → country. Every node is
 * checked, unchecked or indeterminate when only some of its countries are
 * selected. Branches are expandable so the panel stays short.
 */
export function RegionFilter({
  tree,
  selected,
  onChange,
  expanded,
  onToggleExpanded,
  collapsed,
  onToggleCollapsed,
  children,
}: RegionFilterProps) {
  const { t } = useLanguage()

  const handleToggleSelection = (node: SelectionNode) => {
    onChange(toggleNodeSelection(node, selected))
  }

  return (
    <Panel
      title={t('filters.title')}
      ariaLabel={t('filters.regions')}
      meta={t('filters.selectedCountries', {
        count: selected.size,
        total: ALL_COUNTRY_CODES.length,
      })}
      collapsible
      collapsed={collapsed}
      onToggleCollapsed={onToggleCollapsed}
      toggleLabel={collapsed ? t('filters.expand') : t('filters.collapse')}
      actions={
        <>
          <Button
            small
            variant={ButtonVariant.Secondary}
            onClick={() => onChange(setNodeSelection(tree, selected, true))}
            disabled={selected.size === ALL_COUNTRY_CODES.length}
          >
            {t('filters.selectAll')}
          </Button>
          <Button
            small
            variant={ButtonVariant.Secondary}
            onClick={() => onChange(setNodeSelection(tree, selected, false))}
            disabled={selected.size === 0}
          >
            {t('filters.clearAll')}
          </Button>
        </>
      }
    >
      {children}
      <div className={styles.tree}>
        {tree.children.map((child) => (
          <RegionBranch
            key={child.id}
            node={child}
            selected={selected}
            expanded={expanded}
            onToggleSelection={handleToggleSelection}
            onToggleExpanded={onToggleExpanded}
            depth={1}
          />
        ))}
      </div>
    </Panel>
  )
}
