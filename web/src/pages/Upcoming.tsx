import { Link } from 'react-router'
import { useI18n } from '../i18n.tsx'
import type { Section } from '../sections.ts'

export function Upcoming({ name, upcoming }: { name: Section['name']; upcoming: NonNullable<Section['upcoming']> }) {
  const { t } = useI18n()
  return (
    <>
      <h1>{t(name)}</h1>
      <p className="lead">{t(upcoming.about)}</p>
      <div className="empty">
        <strong>{t('notBuiltYet')}</strong>
        <p>{t('notBuiltYetDetail', { stage: upcoming.stage })}</p>
        <Link to="/">{t('backHome')}</Link>
      </div>
    </>
  )
}
