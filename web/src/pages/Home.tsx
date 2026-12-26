import { Droplets, Palette } from 'lucide-react'
import { Link } from 'react-router'
import { useI18n } from '../i18n.tsx'
import { sections } from '../sections.ts'

const shortcuts = sections.filter(({ path }) => ['/recipes', '/references', '/materials', '/documents'].includes(path))

export function Home() {
  const { t } = useI18n()
  return (
    <>
      <h1>{t('home')}</h1>
      <p className="lead">{t('homeIntro')}</p>
      <div className="start-actions">
        <Link className="button primary" to="/formulation"><Palette size={20} aria-hidden="true" />{t('newFormulation')}</Link>
        <Link className="button" to="/paste"><Droplets size={20} aria-hidden="true" />{t('newPaste')}</Link>
      </div>
      <section>
        <h2>{t('recentWork')}</h2>
        <p className="empty">{t('noRecentWork')}</p>
      </section>
      <section>
        <h2>{t('quickAccess')}</h2>
        <ul className="shortcuts">
          {shortcuts.map(({ path, name, icon: Icon, upcoming }) => (
            <li key={path}>
              <Link to={path}>
                <Icon size={20} aria-hidden="true" />
                <span><strong>{t(name)}</strong>{upcoming && <small>{t(upcoming.about)}</small>}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
