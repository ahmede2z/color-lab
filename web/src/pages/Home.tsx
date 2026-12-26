import { Droplets, Palette } from 'lucide-react'
import { Link } from 'react-router'
import { listRecords } from '../api.ts'
import { useI18n } from '../i18n.tsx'
import { sections } from '../sections.ts'
import { DamagedFiles, LoadStatus } from '../ui/Status.tsx'
import { useLoad } from '../useLoad.ts'
import { newestFirst, RecipeTable } from './Recipes.tsx'

const shortcuts = sections.filter(({ path }) => ['/recipes', '/references', '/materials', '/documents'].includes(path))

export function Home() {
  const { t } = useI18n()
  const load = useLoad(() => listRecords('recipes'))
  const recent = newestFirst(load.data?.records ?? []).slice(0, 5)
  return (
    <>
      <h1>{t('home')}</h1>
      <p className="lead">{t('homeIntro')}</p>
      <div className="start-actions">
        <Link className="button primary" to="/formulation/new"><Palette size={20} aria-hidden="true" />{t('newFormulation')}</Link>
        <Link className="button" to="/paste/new"><Droplets size={20} aria-hidden="true" />{t('newPaste')}</Link>
      </div>
      <section>
        <h2>{t('recentWork')}</h2>
        {!load.data ? <LoadStatus load={load} /> : (
          <>
            <DamagedFiles files={load.data.damagedFiles} />
            {recent.length === 0 ? <p className="empty">{t('noRecentWork')}</p> : <RecipeTable recipes={recent} />}
          </>
        )}
      </section>
      <section>
        <h2>{t('quickAccess')}</h2>
        <ul className="shortcuts">
          {shortcuts.map(({ path, name, icon: Icon, about }) => (
            <li key={path}>
              <Link to={path}>
                <Icon size={20} aria-hidden="true" />
                <span><strong>{t(name)}</strong>{about && <small>{t(about)}</small>}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
