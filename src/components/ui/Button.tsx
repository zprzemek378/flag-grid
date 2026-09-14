import type { ButtonHTMLAttributes } from 'react'

import { ButtonVariant } from './buttonVariant'
import styles from './Button.module.scss'

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
  small?: boolean
  iconOnly?: boolean
  /** Highlights the button as the current choice (e.g. in the language switcher). */
  active?: boolean
}

export function Button({
  variant = ButtonVariant.Secondary,
  small = false,
  iconOnly = false,
  active = false,
  className,
  type = 'button',
  ...rest
}: ButtonProps) {
  const classNames = [
    styles.button,
    styles[variant],
    active ? styles.active : null,
    small ? styles.small : null,
    iconOnly ? styles.iconOnly : null,
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return <button type={type} className={classNames} {...rest} />
}
