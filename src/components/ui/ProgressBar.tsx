import type { ReactNode } from 'react'

import styles from './ProgressBar.module.scss'

type ProgressBarProps = {
  value: number
  max: number
  /** Text shown under the bar, typically counters. */
  label?: ReactNode
  ariaLabel?: string
}

export function ProgressBar({ value, max, label, ariaLabel }: ProgressBarProps) {
  const percent = max > 0 ? Math.round((value / max) * 100) : 0

  return (
    <div className={styles.wrapper}>
      <div
        className={styles.track}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-label={ariaLabel}
      >
        <div className={styles.fill} style={{ width: `${percent}%` }} />
      </div>
      {label ? <div className={styles.label}>{label}</div> : null}
    </div>
  )
}
