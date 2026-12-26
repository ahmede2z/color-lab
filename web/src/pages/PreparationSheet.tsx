import { Printer } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { evaluate, toDraft } from '../recipe/draft.ts'
import { listVersions } from '../api.ts'
import { formatShare, formatWeight } from '../format.ts'
import { useI18n } from '../i18n.tsx'
import { formatDate, pasteLabel } from '../labels.ts'
import { LoadStatus } from '../ui/Status.tsx'
import { useLoad } from '../useLoad.ts'

/** One saved version in large text, for reading or printing while mixing. */
export function PreparationSheet() {
  const { language, t } = useI18n()
  const { id = '', revision = '' } = useParams()
  const load = useLoad(() => listVersions(id), id)
  if (!load.data) return <LoadStatus load={load} />
  const recipe = load.data.records.find((version) => version.revision === Number(revision))
  if (!recipe) return <p className="notice" role="alert">{t('versionMissing')}</p>

  const { calculation, warnings } = evaluate(toDraft(recipe))
  const missingWeight = recipe.ingredients.length === 0 || calculation.lines.some((line) => line.weight === null)
  const mismatch = warnings.some((warning) => warning.key === 'totalMismatch')
  const weight = (grams: number | null) => <bdi dir="ltr">{grams === null ? '–' : formatWeight(grams, recipe.unit)}</bdi>
  const share = (value: number | null) => <bdi dir="ltr">{value === null ? '–' : formatShare(value)}</bdi>
  const details = [
    [t('reference'), recipe.reference], [t('target'), recipe.target.name], [t('fabric'), recipe.fabric.name],
    [t('pasteType'), pasteLabel(t, recipe.pasteType)], [t('linkedPaste'), recipe.linkedPaste.name], [t('application'), recipe.application],
    [t('batch'), recipe.batch === null ? '' : formatWeight(recipe.batch, recipe.unit)],
  ].filter(([, value]) => value!.trim() !== '')

  return (
    <div className="sheet">
      <div className="record-header">
        <h1 dir="auto">{recipe.name}</h1>
        <div className="record-actions no-print">
          <Link className="button" to={`/recipes/${id}`}>{t('backToRecipe')}</Link>
          <button className="button primary" onClick={() => window.print()}><Printer size={18} aria-hidden="true" />{t('print')}</button>
        </div>
      </div>
      <p className="lead">{t('preparationSheet')} · {t('version', { revision: recipe.revision })} · {formatDate(recipe.updatedAt, language)}</p>
      {(missingWeight || mismatch) && (
        <div className="notice" role="alert">
          {missingWeight && <p>{t('sheetNoWeight')}</p>}
          {mismatch && <p>{t('sheetMismatch')}</p>}
        </div>
      )}
      <dl className="details">{details.map(([label, value]) => <div key={label}><dt>{label}</dt><dd><bdi>{value}</bdi></dd></div>)}</dl>
      <table>
        <thead><tr><th>{t('added')}</th><th>{t('ingredient')}</th><th>{t('weight')}</th><th>{t('share')}</th><th>{t('note')}</th></tr></thead>
        <tbody>
          {recipe.ingredients.map((line, i) => (
            <tr key={line.key}>
              <td><input type="checkbox" aria-label={`${t('added')}: ${line.material.name}`} /></td>
              <th scope="row"><bdi>{line.material.name}</bdi><small><bdi>{[line.material.code, line.material.supplier].filter(Boolean).join(' · ')}</bdi></small></th>
              <td className="sheet-weight">{weight(calculation.lines[i]!.weight)}</td>
              <td>{share(calculation.lines[i]!.share)}</td>
              <td><bdi>{line.note}</bdi></td>
            </tr>
          ))}
        </tbody>
        <tfoot><tr><td /><th scope="row">{t('total')}</th><td className="sheet-weight">{weight(calculation.totalWeight)}</td><td>{share(calculation.totalShare)}</td><td /></tr></tfoot>
      </table>
      {recipe.preparationNotes.trim() !== '' && (
        <section>
          <h2>{t('preparationNotes')}</h2>
          <p className="lines"><bdi>{recipe.preparationNotes}</bdi></p>
        </section>
      )}
    </div>
  )
}
