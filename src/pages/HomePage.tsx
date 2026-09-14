import { useLanguage } from '@/i18n/useLanguage'

import styles from './HomePage.module.scss'

export function HomePage() {
  const { t } = useLanguage()

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>{t('home.title')}</h1>
    </div>
  )
}
