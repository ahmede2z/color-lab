import { useState } from 'react'
import { Link } from 'react-router'
import { findLinked } from '../../../shared/links.ts'
import { colorSystems, type ColorSystem, type RecipeData, type ReferenceData, type Stored } from '../../../shared/records.ts'
import { matches, searchKey } from '../../../shared/search.ts'
import { getRecord, listRecords } from '../api.ts'
import { useI18n } from '../i18n.tsx'
import { Help } from '../ui/Help.tsx'
import { searchFields } from '../searchFields.ts'
import { systemNames } from '../labels.ts'
import { ColorField, readColor, Swatch } from '../ui/color.tsx'
import { Field, TextField } from '../ui/fields.tsx'
import { SearchBox, useFilters } from '../ui/SearchBox.tsx'
import { DocumentPanel } from '../ui/DocumentPanel.tsx'
import { DamagedFiles, LoadStatus } from '../ui/Status.tsx'
import { RecordHeader, useRecordForm } from '../ui/useRecordForm.tsx'
import { useLoad } from '../useLoad.ts'
import { newestFirst, RecipeTable } from './Recipes.tsx'

export function References() {
  const { t } = useI18n()
  const filters = useFilters()
  const load = useLoad(() => listRecords('references'))
  const records = (load.data?.records ?? []).toSorted((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true }))
  const system = filters.get('system')
  const found = records.filter((record) =>
    (!system || record.system === system) && matches(filters.get('q'), searchFields(t).references(record)))
  return (
    <>
      <div className="record-header">
        <h1>{t('references')}</h1><Help of="references" />
        <div className="record-actions"><Link className="button primary" to="/references/new">{t('newReference')}</Link></div>
      </div>
      <p className="lead">{t('guaranteeNote')}</p>
      {!load.data ? <LoadStatus load={load} /> : (
        <section>
          <DamagedFiles files={load.data.damagedFiles} />
          {records.length === 0 ? <p className="empty">{t('noReferences')}</p> : (
            <>
              <div className="filters">
                <SearchBox value={filters.get('q')} onChange={(value) => filters.set('q', value)} />
                <label>{t('colorSystem')}
                  <select value={system} onChange={(event) => filters.set('system', event.target.value)}>
                    <option value="">{t('all')}</option>
                    {colorSystems.map((value) => <option key={value} value={value}>{t(systemNames[value])}</option>)}
                  </select>
                </label>
              </div>
              {found.length === 0 ? <p className="empty">{t('noMatches')}</p> : (
                <table className="list">
                  <thead><tr><th>{t('colorCode')}</th><th>{t('colorName')}</th><th>{t('colorSystem')}</th></tr></thead>
                  <tbody>
                    {found.map((record) => (
                      <tr key={record.id}>
                        <th scope="row"><span className="linked"><Swatch color={record.color} /><Link to={`/references/${record.id}`}><bdi>{record.code}</bdi></Link></span></th>
                        <td data-label={t('colorName')}><bdi>{record.name}</bdi></td>
                        <td data-label={t('colorSystem')}>{t(systemNames[record.system])}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              <p className="hint">{t('screenColorHint')}</p>
            </>
          )}
        </section>
      )}
    </>
  )
}

export function ReferencePage({ id }: { id: string | null }) {
  const load = useLoad(() => Promise.all([id ? getRecord('references', id) : null, listRecords('references'), listRecords('recipes')]))
  if (!load.data) return <LoadStatus load={load} />
  const [record, references, recipes] = load.data
  return <ReferenceForm record={record} references={references.records} recipes={recipes.records} />
}

function ReferenceForm({ record, references, recipes }: {
  record: Stored<ReferenceData> | null
  references: Stored<ReferenceData>[]
  recipes: Stored<RecipeData>[]
}) {
  const { t } = useI18n()
  const [tried, setTried] = useState(false)
  const form = useRecordForm({
    collection: 'references',
    address: '/references',
    record,
    initial: {
      code: record?.code ?? '',
      system: record?.system ?? ('pantone' as ColorSystem),
      name: record?.name ?? '',
      color: record?.color?.toUpperCase() ?? '',
      notes: record?.notes ?? '',
    },
    toData: (draft): ReferenceData => ({ ...draft, color: readColor(draft.color) ?? null }),
  })
  const { draft, change } = form
  const codeMissing = draft.code.trim() === ''
  const colorWrong = readColor(draft.color) === undefined
  const repeated = codeMissing ? [] : references.filter((other) => other.id !== record?.id && searchKey(other.code) === searchKey(draft.code))
  const made = record ? newestFirst(recipes.filter((recipe) => findLinked(recipe.target, references)?.id === record.id)) : []
  return (
    <>
      <RecordHeader
        form={form} title={t('newReference')}
        errors={tried ? [...(codeMissing ? ['needCode' as const] : []), ...(colorWrong ? ['badColor' as const] : [])] : []}
        onSave={() => { setTried(true); if (!codeMissing && !colorWrong) void form.save() }}
      />
      <p className="lead">{t('guaranteeNote')}</p>
      <div className="fields">
        <TextField label={t('colorCode')} value={draft.code} onChange={(code) => change({ code })} />
        <Field label={t('colorSystem')}>
          {(id) => (
            <select id={id} value={draft.system} onChange={(event) => change({ system: event.target.value as ColorSystem })}>
              {colorSystems.map((value) => <option key={value} value={value}>{t(systemNames[value])}</option>)}
            </select>
          )}
        </Field>
        <TextField label={t('colorName')} value={draft.name} onChange={(name) => change({ name })} />
      </div>
      {repeated.length > 0 && (
        <p className="notice">{t('repeatedColor')}{' '}
          {repeated.map((other) => <Link key={other.id} to={`/references/${other.id}`}><bdi>{other.code}</bdi></Link>)}
        </p>
      )}
      <div className="fields">
        <ColorField value={draft.color} onChange={(color) => change({ color })} />
        <TextField multiline label={t('notes')} value={draft.notes} onChange={(notes) => change({ notes })} />
      </div>
      {record && <DocumentPanel collection="references" record={record} />}
      {record && (
        <section>
          <h2>{t('colorRecipes')}</h2>
          <div className="section-actions">
            <Link className="button small" to={`/formulation/new?target=${record.id}`}>{t('newFormulation')}</Link>
            <Link className="button small" to={`/paste/new?target=${record.id}`}>{t('newPaste')}</Link>
          </div>
          {made.length === 0 ? <p className="hint">{t('noRecipesYet')}</p> : <RecipeTable recipes={made} />}
        </section>
      )}
    </>
  )
}
