import { Link, useSearchParams } from 'react-router'
import { compareRecipes } from '../../../shared/compare.ts'
import type { RecipeData, Stored } from '../../../shared/records.ts'
import { listRecords, listVersions } from '../api.ts'
import { formatChange, formatShare, formatWeight } from '../format.ts'
import { useI18n } from '../i18n.tsx'
import { Help } from '../ui/Help.tsx'
import { formatDate, kindNames, pasteLabel } from '../labels.ts'
import { Field } from '../ui/fields.tsx'
import { DamagedFiles, LoadStatus } from '../ui/Status.tsx'
import { useLoad } from '../useLoad.ts'
import { newestFirst } from './Recipes.tsx'

type Side = 'a' | 'b'

/** The two choices live in the page address, so a comparison can be reloaded or returned to. */
export function Compare() {
  const { language, t } = useI18n()
  const [params, setParams] = useSearchParams()
  const ids = { a: params.get('a') ?? '', b: params.get('b') ?? '' }
  const recipes = useLoad(() => listRecords('recipes'))
  const versionsA = useLoad(async () => (ids.a ? listVersions(ids.a) : null), ids.a)
  const versionsB = useLoad(async () => (ids.b ? listVersions(ids.b) : null), ids.b)
  if (!recipes.data) return <LoadStatus load={recipes} />

  const loads = { a: versionsA, b: versionsB }
  const versions = (side: Side) => (loads[side].data?.records ?? []).filter((version) => version.id === ids[side])
  const chosen = (side: Side) =>
    versions(side).find((version) => version.revision === Number(params.get(`${side}v`))) ?? versions(side)[0]
  const choose = (part: Record<string, string>) => setParams({ ...Object.fromEntries(params), ...part }, { replace: true })
  const [a, b] = [chosen('a'), chosen('b')]

  const picker = (side: Side) => (
    <div className="compare-side">
      <Field label={t(side === 'a' ? 'firstRecipe' : 'secondRecipe')}>
        {(id) => (
          <select id={id} value={ids[side]} onChange={(event) => choose({ [side]: event.target.value, [`${side}v`]: '' })}>
            <option value="">{t('chooseRecipe')}</option>
            {newestFirst(recipes.data!.records).map((recipe) => <option key={recipe.id} value={recipe.id}>{recipe.name}</option>)}
          </select>
        )}
      </Field>
      {versions(side).length > 0 && (
        <Field label={t('versionLabel')}>
          {(id) => (
            <select id={id} value={chosen(side)!.revision} onChange={(event) => choose({ [`${side}v`]: event.target.value })}>
              {versions(side).map((version) => <option key={version.revision} value={version.revision}>{version.revision} · {formatDate(version.updatedAt, language)}</option>)}
            </select>
          )}
        </Field>
      )}
      {loads[side].error !== null && <LoadStatus load={loads[side]} />}
      <DamagedFiles files={loads[side].data?.damagedFiles ?? []} />
    </div>
  )

  return (
    <>
      <div className="record-header"><h1>{t('compareRecipes')}</h1><Help of="compare" /></div>
      <p className="lead">{t('compareLead')}</p>
      <div className="compare-sides">{picker('a')}{picker('b')}</div>
      {a && b && <Comparison a={a} b={b} />}
    </>
  )
}

function Comparison({ a, b }: { a: Stored<RecipeData>; b: Stored<RecipeData> }) {
  const { t } = useI18n()
  const { rows, totals } = compareRecipes(a, b)
  const unit = a.unit === 'kg' && b.unit === 'kg' ? 'kg' : 'g'
  const weight = (value: number) => formatWeight(value, unit)
  const amount = (value: { weight: number | null; share: number | null } | null) => value === null
    ? <span className="muted">{t('notInRecipe')}</span>
    : <bdi dir="ltr">{value.weight === null ? '–' : weight(value.weight)}<small>{value.share === null ? '–' : formatShare(value.share)}</small></bdi>
  const difference = (weightChange: number | null, shareChange: number | null) => weightChange === null && shareChange === null ? '–' : (
    <bdi dir="ltr">
      {weightChange === null ? '–' : formatChange(weightChange, weight)}
      <small>{shareChange === null ? '–' : formatChange(shareChange, formatShare)}</small>
    </bdi>
  )
  const total = (value: number | null) => <bdi dir="ltr">{value === null ? '–' : weight(value)}</bdi>
  const versionTitle = ({ name, revision }: Stored<RecipeData>) => t('originVersion', { name, revision })
  const heading = (recipe: Stored<RecipeData>) => (
    <th><Link to={`/recipes/${recipe.id}/versions/${recipe.revision}`}>{versionTitle(recipe)}</Link></th>
  )
  const columns = [versionTitle(a), versionTitle(b)] as const

  const results = (recipe: RecipeData) => recipe.results.map((result) => `${result.date} ${result.text}`.trim()).join('\n')
  const details: [string, string, string][] = ([
    ['type', (r) => t(kindNames[r.kind])], ['target', (r) => r.target.name], ['fabric', (r) => r.fabric.name],
    ['pasteType', (r) => pasteLabel(t, r.pasteType)], ['linkedPaste', (r) => r.linkedPaste.name], ['application', (r) => r.application],
    ['whatChanged', (r) => r.adjustment?.change ?? ''], ['whyChanged', (r) => r.adjustment?.reason ?? ''],
    ['preparationNotes', (r) => r.preparationNotes], ['results', results],
  ] satisfies [Parameters<typeof t>[0], (recipe: RecipeData) => string][])
    .map(([key, read]): [string, string, string] => [t(key), read(a), read(b)])
    .filter(([, left, right]) => left !== '' || right !== '')

  return (
    <>
      <section>
        <h2>{t('ingredients')}</h2>
        {totals.change !== null && Math.abs(totals.change) > 0.01 && <p className="hint compare-note">{t('compareBatchNote')}</p>}
        <table className="list numbers">
          <thead><tr><th>{t('ingredient')}</th>{heading(a)}{heading(b)}<th>{t('difference')}</th></tr></thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.key}>
                <th scope="row"><bdi>{row.name}</bdi></th>
                <td data-label={columns[0]}>{amount(row.a)}</td>
                <td data-label={columns[1]}>{amount(row.b)}</td>
                <td data-label={t('difference')}>{difference(row.weightChange, row.shareChange)}</td>
              </tr>
            ))}
            <tr>
              <th scope="row">{t('total')}</th>
              <td data-label={columns[0]}>{total(totals.a)}</td>
              <td data-label={columns[1]}>{total(totals.b)}</td>
              <td data-label={t('difference')}>{totals.change === null ? '–' : <bdi dir="ltr">{formatChange(totals.change, weight)}</bdi>}</td>
            </tr>
          </tbody>
        </table>
      </section>
      <section>
        <h2>{t('details')}</h2>
        <table className="list">
          <thead><tr><th />{heading(a)}{heading(b)}<th>{t('difference')}</th></tr></thead>
          <tbody>
            {details.map(([label, left, right]) => (
              <tr key={label}>
                <th scope="row">{label}</th>
                <td data-label={columns[0]} className="lines"><bdi>{left || '–'}</bdi></td>
                <td data-label={columns[1]} className="lines"><bdi>{right || '–'}</bdi></td>
                <td data-label={t('difference')}>{left === right ? <span className="muted">{t('same')}</span> : <strong>{t('different')}</strong>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  )
}
