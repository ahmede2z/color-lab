import { Link } from 'react-router'
import type { RecipeData, RecipeKind, Stored } from '../../../shared/records.ts'
import { recipeKinds } from '../../../shared/records.ts'
import { matches } from '../../../shared/search.ts'
import { listRecords } from '../api.ts'
import { useI18n } from '../i18n.tsx'
import { Help } from '../ui/Help.tsx'
import { searchFields } from '../searchFields.ts'
import { formatDate, kindNames, pasteLabel } from '../labels.ts'
import { SearchBox, useFilters } from '../ui/SearchBox.tsx'
import { DamagedFiles, LoadStatus } from '../ui/Status.tsx'
import { useLoad } from '../useLoad.ts'

export const newestFirst = (recipes: Stored<RecipeData>[]) =>
  recipes.toSorted((a, b) => b.updatedAt.localeCompare(a.updatedAt))

export function RecipeTable({ recipes }: { recipes: Stored<RecipeData>[] }) {
  const { language, t } = useI18n()
  return (
    <table className="list">
      <thead>
        <tr><th>{t('name')}</th><th>{t('type')}</th><th>{t('reference')}</th><th>{t('target')}</th><th>{t('fabric')}</th><th>{t('updated')}</th></tr>
      </thead>
      <tbody>
        {recipes.map((recipe) => (
          <tr key={recipe.id}>
            <th scope="row"><Link to={`/recipes/${recipe.id}`}><bdi>{recipe.name}</bdi></Link></th>
            <td data-label={t('type')}>{t(kindNames[recipe.kind])}</td>
            <td data-label={t('reference')}><bdi>{recipe.reference}</bdi></td>
            <td data-label={t('target')}><bdi>{recipe.target.name}</bdi></td>
            <td data-label={t('fabric')}><bdi>{recipe.fabric.name}</bdi></td>
            <td data-label={t('updated')}>{formatDate(recipe.updatedAt, language)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/** The starting screen for one type of recipe. */
export function RecipeSection({ kind }: { kind: RecipeKind }) {
  const { t } = useI18n()
  const load = useLoad(() => listRecords('recipes'))
  const recipes = newestFirst(load.data?.records.filter((recipe) => recipe.kind === kind) ?? [])
  const isColor = kind === 'color'
  return (
    <>
      <div className="record-header">
        <h1>{t(isColor ? 'formulation' : 'paste')}</h1><Help of={kind === 'color' ? 'formulation' : 'paste'} />
        <div className="record-actions">
          <Link className="button primary" to={isColor ? '/formulation/new' : '/paste/new'}>{t(isColor ? 'newFormulation' : 'newPaste')}</Link>
        </div>
      </div>
      <p className="lead">{t(isColor ? 'formulationAbout' : 'pasteAbout')}</p>
      {!load.data ? <LoadStatus load={load} /> : (
        <section>
          <DamagedFiles files={load.data.damagedFiles} />
          {recipes.length === 0 ? <p className="empty">{t('noRecipes')}</p> : <RecipeTable recipes={recipes} />}
        </section>
      )}
    </>
  )
}

export function RecipeLibrary() {
  const { t } = useI18n()
  const filters = useFilters()
  const load = useLoad(() => listRecords('recipes'))
  const recipes = newestFirst(load.data?.records ?? [])
  const used = (read: (recipe: RecipeData) => string) =>
    [...new Set(recipes.map(read).filter((text) => text.trim() !== ''))].sort((a, b) => a.localeCompare(b))
  const [kind, paste, fabric] = [filters.get('kind'), filters.get('paste'), filters.get('fabric')]
  const fields = searchFields(t)
  const found = recipes.filter((recipe) =>
    (!kind || recipe.kind === kind)
    && (!paste || recipe.pasteType === paste)
    && (!fabric || recipe.fabric.name === fabric)
    && matches(filters.get('q'), fields.recipes(recipe)))

  return (
    <>
      <div className="record-header"><h1>{t('recipes')}</h1><Help of="recipes" /></div>
      <p className="lead">{t('recipesAbout')}</p>
      {!load.data ? <LoadStatus load={load} /> : (
        <section>
          <DamagedFiles files={load.data.damagedFiles} />
          {recipes.length === 0 ? <p className="empty">{t('noRecipes')}</p> : (
            <>
              <div className="filters">
                <SearchBox value={filters.get('q')} onChange={(value) => filters.set('q', value)} />
                <label>{t('type')}
                  <select value={kind} onChange={(event) => filters.set('kind', event.target.value)}>
                    <option value="">{t('all')}</option>
                    {recipeKinds.map((value) => <option key={value} value={value}>{t(kindNames[value])}</option>)}
                  </select>
                </label>
                <label>{t('pasteType')}
                  <select value={paste} onChange={(event) => filters.set('paste', event.target.value)}>
                    <option value="">{t('all')}</option>
                    {used((recipe) => recipe.pasteType).map((value) => <option key={value} value={value}>{pasteLabel(t, value)}</option>)}
                  </select>
                </label>
                <label>{t('fabric')}
                  <select value={fabric} onChange={(event) => filters.set('fabric', event.target.value)}>
                    <option value="">{t('all')}</option>
                    {used((recipe) => recipe.fabric.name).map((value) => <option key={value}>{value}</option>)}
                  </select>
                </label>
                {filters.active && <button className="button small" onClick={filters.clear}>{t('clearFilters')}</button>}
              </div>
              {found.length === 0 ? <p className="empty">{t('noMatches')}</p> : <RecipeTable recipes={found} />}
            </>
          )}
        </section>
      )}
    </>
  )
}
