import { Link } from 'react-router'
import { useI18n } from '../i18n.tsx'
import type { Section } from '../sections.ts'

export function Upcoming({ section: { name, about, stage } }: { section: Section }) {
  const { t } = useI18n()
  return (
    <>
      <h1>{t(name)}</h1>
      {about && <p className="lead">{t(about)}</p>}
      <div className="empty">
        <strong>{t('notBuiltYet')}</strong>
        <p>{t('notBuiltYetDetail', { stage: stage! })}</p>
        <Link to="/">{t('backHome')}</Link>
      </div>
    </>
  )
}
