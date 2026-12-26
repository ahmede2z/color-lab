import { Link } from 'react-router'
import type { RecipeData, Stored } from '../../../shared/records.ts'
import { matches } from '../../../shared/search.ts'
import { listRecords } from '../api.ts'
import { useI18n } from '../i18n.tsx'
import { Help } from '../ui/Help.tsx'
import { searchFields } from '../searchFields.ts'
import { formatDate } from '../labels.ts'
import { SearchBox, useFilters } from '../ui/SearchBox.tsx'
import { DamagedFiles, LoadStatus } from '../ui/Status.tsx'
import { useLoad } from '../useLoad.ts'
import { newestFirst } from './Recipes.tsx'
import { compareAddress } from './Version.tsx'

export function History() {
  const { language, t } = useI18n()
  const filters = useFilters()
  const load = useLoad(() => listRecords('recipes'))
  const recipes = newestFirst(load.data?.records ?? [])
  const show = filters.get('show')
  const fields = searchFields(t)
  const found = recipes.filter((recipe) =>
    (show !== 'copies' || (recipe.origin && !recipe.adjustment))
    && (show !== 'adjustments' || recipe.adjustment)
    && matches(filters.get('q'), fields.recipes(recipe)))

  function activity(recipe: Stored<RecipeData>) {
    const source = recipe.origin && t(recipe.adjustment ? 'activityAdjusted' : 'activityCopy', { name: `\u2068${recipe.origin.name}\u2069` })
    const update = recipe.revision > 1 ? t('activityUpdated', { revision: recipe.revision }) : source ? null : t('activityNew')
    return [source, update].filter(Boolean).join(' · ')
  }

  return (
    <>
      <div className="record-header">
        <h1>{t('history')}</h1><Help of="history" />
        <div className="record-actions"><Link className="button" to="/compare">{t('compareRecipes')}</Link></div>
      </div>
      <p className="lead">{t('historyAbout')}</p>
      {!load.data ? <LoadStatus load={load} /> : (
        <section>
          <DamagedFiles files={load.data.damagedFiles} />
          {recipes.length === 0 ? <p className="empty">{t('noRecentWork')}</p> : (
            <>
              <div className="filters">
                <SearchBox value={filters.get('q')} onChange={(value) => filters.set('q', value)} />
                <label>{t('show')}
                  <select value={show} onChange={(event) => filters.set('show', event.target.value)}>
                    <option value="">{t('allWork')}</option>
                    <option value="copies">{t('onlyCopies')}</option>
                    <option value="adjustments">{t('onlyAdjustments')}</option>
                  </select>
                </label>
              </div>
              {found.length === 0 ? <p className="empty">{t('noMatches')}</p> : (
                <table className="list">
                  <thead><tr><th>{t('name')}</th><th>{t('activity')}</th><th>{t('updated')}</th><th /></tr></thead>
                  <tbody>
                    {found.map((recipe) => {
                      const original = recipe.origin && recipes.some((other) => other.id === recipe.origin!.id) ? recipe.origin : null
                      return (
                        <tr key={recipe.id}>
                          <th scope="row"><Link to={`/recipes/${recipe.id}`}><bdi>{recipe.name}</bdi></Link></th>
                          <td data-label={t('activity')}>{activity(recipe)}</td>
                          <td data-label={t('updated')}>{formatDate(recipe.updatedAt, language)}</td>
                          <td data-label="">
                            {original
                              ? <Link to={compareAddress(original.id, original.revision, recipe.id, recipe.revision)}>{t('compare')}</Link>
                              : recipe.revision > 1 && <Link to={compareAddress(recipe.id, recipe.revision - 1, recipe.id, recipe.revision)}>{t('compare')}</Link>}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              )}
            </>
          )}
        </section>
      )}
    </>
  )
}
