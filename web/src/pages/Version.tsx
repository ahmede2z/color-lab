import { Link, useParams } from 'react-router'
import { amounts } from '../../../shared/compare.ts'
import type { RecipeData } from '../../../shared/records.ts'
import { listVersions } from '../api.ts'
import { formatShare, formatWeight } from '../format.ts'
import { useI18n } from '../i18n.tsx'
import { formatDate, kindNames, pasteLabel, roleNames } from '../labels.ts'
import { LoadStatus } from '../ui/Status.tsx'
import { useLoad } from '../useLoad.ts'

export const newRecipeAddress = (kind: RecipeData['kind']) => (kind === 'paste' ? '/paste/new' : '/formulation/new')

/** One saved version, shown exactly as it was. */
export function VersionPage() {
  const { language, t } = useI18n()
  const { id = '', revision = '' } = useParams()
  const load = useLoad(() => listVersions(id), id)
  if (!load.data) return <LoadStatus load={load} />
  const versions = load.data.records
  const recipe = versions.find((version) => version.revision === Number(revision))
  if (!recipe) {
    return (
      <>
        <h1>{t('versions')}</h1>
        <p className="notice" role="alert">{t(load.data.damagedFiles.length > 0 ? 'recordDamaged' : 'versionMissing')}</p>
        <Link to={`/recipes/${id}`}>{t('openCurrent')}</Link>
      </>
    )
  }
  const current = versions[0]!
  const isCurrent = recipe.revision === current.revision
  const calculation = amounts(recipe)
  const details: [string, string][] = [
    [t('reference'), recipe.reference], [t('target'), recipe.target.name], [t('fabric'), recipe.fabric.name],
    [t('pasteType'), pasteLabel(t, recipe.pasteType)], [t('linkedPaste'), recipe.linkedPaste.name], [t('application'), recipe.application],
    [t('batch'), recipe.batch === null ? '' : formatWeight(recipe.batch, recipe.unit)],
    [t('originalFabric'), recipe.adjustment?.fromFabric ?? ''], [t('whatChanged'), recipe.adjustment?.change ?? ''], [t('whyChanged'), recipe.adjustment?.reason ?? ''],
    [t('preparationNotes'), recipe.preparationNotes],
  ]
  return (
    <>
      <div className="record-header">
        <h1 dir="auto">{recipe.name}</h1>
        <div className="record-actions">
          {!isCurrent && <Link className="button" to={compareAddress(id, recipe.revision, id, current.revision)}>{t('compareWithCurrent')}</Link>}
          <Link className="button" to={sheetAddress(id, recipe.revision)}>{t('preparationSheet')}</Link>
          <Link className="button primary" to={`${newRecipeAddress(recipe.kind)}?from=${id}&version=${recipe.revision}`}>{t('useVersion')}</Link>
        </div>
      </div>
      <p className="lead">{t(kindNames[recipe.kind])} · {t('version', { revision: recipe.revision })} · {formatDate(recipe.updatedAt, language)}</p>
      <p className="notice version-note">{!isCurrent && `${t('oldVersion')} `}<Link to={`/recipes/${id}`}>{t('openCurrent')}</Link></p>
      <dl className="details">
        {details.filter(([, value]) => value.trim() !== '').map(([label, value]) => <div key={label}><dt>{label}</dt><dd><bdi>{value}</bdi></dd></div>)}
      </dl>
      <section>
        <h2>{t('ingredients')}</h2>
        <table className="list numbers">
          <thead><tr><th>{t('ingredient')}</th><th>{t('role')}</th><th>{t('weight')}</th><th>{t('share')}</th><th>{t('note')}</th></tr></thead>
          <tbody>
            {recipe.ingredients.map((line, i) => (
              <tr key={line.key}>
                <th scope="row"><bdi>{line.material.name}</bdi></th>
                <td data-label={t('role')}>{t(roleNames[line.role])}</td>
                <td data-label={t('weight')}><bdi dir="ltr">{weightText(calculation.lines[i]!.weight, recipe)}</bdi></td>
                <td data-label={t('share')}><bdi dir="ltr">{shareText(calculation.lines[i]!.share)}</bdi></td>
                <td data-label={t('note')}><bdi>{line.note}</bdi></td>
              </tr>
            ))}
            <tr>
              <th scope="row">{t('total')}</th><td />
              <td data-label={t('weight')}><bdi dir="ltr">{weightText(calculation.totalWeight, recipe)}</bdi></td>
              <td data-label={t('share')}><bdi dir="ltr">{shareText(calculation.totalShare)}</bdi></td><td />
            </tr>
          </tbody>
        </table>
      </section>
      {recipe.results.length > 0 && (
        <section>
          <h2>{t('results')}</h2>
          <dl className="details">{recipe.results.map((result) => <div key={result.key}><dt><bdi>{result.date}</bdi></dt><dd><bdi>{result.text}</bdi></dd></div>)}</dl>
        </section>
      )}
    </>
  )
}

const weightText = (weight: number | null, recipe: RecipeData) => (weight === null ? '–' : formatWeight(weight, recipe.unit))
const shareText = (share: number | null) => (share === null ? '–' : formatShare(share))

export const sheetAddress = (id: string, revision: number) => `/recipes/${id}/versions/${revision}/prepare`

export const compareAddress = (a: string, av: number, b: string, bv: number) => `/compare?a=${a}&av=${av}&b=${b}&bv=${bv}`
