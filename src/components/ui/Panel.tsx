import type { ReactNode } from 'react'

import styles from './Panel.module.scss'

type PanelProps = {
  title: ReactNode
  /** Secondary information shown next to the title, such as a count. */
  meta?: ReactNode
  /** Buttons aligned to the right of the header. */
  actions?: ReactNode
  children: ReactNode
  ariaLabel?: string
  /** Adds a disclosure button that hides the body. */
  collapsible?: boolean
  collapsed?: boolean
  onToggleCollapsed?: () => void
  toggleLabel?: string
}

/** Bordered section with a header — the shared shell for the filter panels. */
export function Panel({
  title,
  meta,
  actions,
  children,
  ariaLabel,
  collapsible = false,
  collapsed = false,
  onToggleCollapsed,
  toggleLabel,
}: PanelProps) {
  const isCollapsed = collapsible && collapsed

  return (
    <section className={styles.panel} aria-label={ariaLabel}>
      <div className={styles.header}>
        {collapsible ? (
          <button
            type="button"
            className={styles.disclosure}
            onClick={onToggleCollapsed}
            aria-expanded={!isCollapsed}
            title={toggleLabel}
            aria-label={toggleLabel}
          >
            <span aria-hidden="true">{isCollapsed ? '\u25b8' : '\u25be'}</span>
          </button>
        ) : null}
        <h2 className={styles.title}>{title}</h2>
        {meta ? <span className={styles.meta}>{meta}</span> : null}
        {actions ? <div className={styles.actions}>{actions}</div> : null}
      </div>
      {isCollapsed ? null : <div className={styles.body}>{children}</div>}
    </section>
  )
}
