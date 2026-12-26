import { useState } from 'react'
import { Link } from 'react-router'
import { findLinked } from '../../../shared/links.ts'
import type { FabricData, RecipeData, Stored, SupplierData } from '../../../shared/records.ts'
import { matches, searchKey } from '../../../shared/search.ts'
import { getRecord, listRecords } from '../api.ts'
import { useI18n } from '../i18n.tsx'
import { Help } from '../ui/Help.tsx'
import { searchFields } from '../searchFields.ts'
import { TextField } from '../ui/fields.tsx'
import { SearchBox, useFilters } from '../ui/SearchBox.tsx'
import { DocumentPanel } from '../ui/DocumentPanel.tsx'
import { DamagedFiles, LoadStatus } from '../ui/Status.tsx'
import { RecordHeader, useRecordForm } from '../ui/useRecordForm.tsx'
import { useSupplierField } from '../ui/useSupplierField.ts'
import { useLoad } from '../useLoad.ts'
import { newestFirst, RecipeTable } from './Recipes.tsx'

export function Fabrics() {
  const { t } = useI18n()
  const filters = useFilters()
  const load = useLoad(() => Promise.all([listRecords('fabrics'), listRecords('suppliers')]))
  const [fabrics, suppliers] = load.data ?? []
  const supplierName = (id: string | null) => suppliers?.records.find((supplier) => supplier.id === id)?.name ?? ''
  const records = (fabrics?.records ?? []).toSorted((a, b) => a.name.localeCompare(b.name))
  const fields = searchFields(t, suppliers?.records)
  const found = records.filter((record) => matches(filters.get('q'), fields.fabrics(record)))
  return (
    <>
      <div className="record-header">
        <h1>{t('fabrics')}</h1><Help of="fabrics" />
        <div className="record-actions"><Link className="button primary" to="/fabrics/new">{t('newFabric')}</Link></div>
      </div>
      <p className="lead">{t('fabricsAbout')}</p>
      {!fabrics ? <LoadStatus load={load} /> : (
        <section>
          <DamagedFiles files={fabrics.damagedFiles} />
          {records.length === 0 ? <p className="empty">{t('noFabrics')}</p> : (
            <>
              <div className="filters"><SearchBox value={filters.get('q')} onChange={(value) => filters.set('q', value)} /></div>
              {found.length === 0 ? <p className="empty">{t('noMatches')}</p> : (
                <table className="list">
                  <thead><tr><th>{t('name')}</th><th>{t('composition')}</th><th>{t('unprintedColor')}</th><th>{t('supplier')}</th></tr></thead>
                  <tbody>
                    {found.map((record) => (
                      <tr key={record.id}>
                        <th scope="row"><Link to={`/fabrics/${record.id}`}><bdi>{record.name}</bdi></Link></th>
                        <td data-label={t('composition')}><bdi>{record.composition}</bdi></td>
                        <td data-label={t('unprintedColor')}><bdi>{record.unprintedColor}</bdi></td>
                        <td data-label={t('supplier')}><bdi>{supplierName(record.supplierId)}</bdi></td>
                      </tr>
                    ))}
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

export function FabricPage({ id }: { id: string | null }) {
  const load = useLoad(() => Promise.all([
    id ? getRecord('fabrics', id) : null, listRecords('fabrics'), listRecords('suppliers'), listRecords('recipes'),
  ]))
  if (!load.data) return <LoadStatus load={load} />
  const [record, fabrics, suppliers, recipes] = load.data
  return <FabricForm record={record} fabrics={fabrics.records} suppliers={suppliers.records} recipes={recipes.records} />
}

function FabricForm({ record, fabrics, suppliers, recipes }: {
  record: Stored<FabricData> | null
  fabrics: Stored<FabricData>[]
  suppliers: Stored<SupplierData>[]
  recipes: Stored<RecipeData>[]
}) {
  const { t } = useI18n()
  const [tried, setTried] = useState(false)
  const supplier = useSupplierField(suppliers, record?.supplierId ?? null)
  const form = useRecordForm({
    collection: 'fabrics',
    address: '/fabrics',
    record,
    initial: {
      name: record?.name ?? '',
      composition: record?.composition ?? '',
      unprintedColor: record?.unprintedColor ?? '',
      characteristics: record?.characteristics ?? '',
      supplier: supplier.initialName,
      reference: record?.reference ?? '',
      notes: record?.notes ?? '',
    },
    toData: async ({ supplier: name, ...data }): Promise<FabricData> => ({ ...data, supplierId: await supplier.toId(name) }),
  })
  const { draft, change } = form
  const nameMissing = draft.name.trim() === ''
  const repeated = nameMissing ? [] : fabrics.filter((other) => other.id !== record?.id && searchKey(other.name) === searchKey(draft.name))
  const printed = record ? newestFirst(recipes.filter((recipe) => findLinked(recipe.fabric, fabrics)?.id === record.id)) : []
  const adjustments = printed.filter((recipe) => recipe.adjustment)
  return (
    <>
      <RecordHeader
        form={form} title={t('newFabric')} errors={tried && nameMissing ? ['needName'] : []}
        onSave={() => { setTried(true); if (!nameMissing) void form.save() }}
      />
      {!record && <p className="lead">{t('optional')}</p>}
      <div className="fields">
        <TextField label={t('name')} value={draft.name} onChange={(name) => change({ name })} />
        <TextField label={t('composition')} value={draft.composition} onChange={(composition) => change({ composition })} suggestions={fabrics.map((fabric) => fabric.composition)} />
        <TextField label={t('unprintedColor')} value={draft.unprintedColor} onChange={(unprintedColor) => change({ unprintedColor })} suggestions={fabrics.map((fabric) => fabric.unprintedColor)} />
        <TextField
          label={t('supplier')} value={draft.supplier} onChange={(name) => change({ supplier: name })}
          suggestions={supplier.suggestions} hint={supplier.hint(draft.supplier)}
        />
        <TextField label={t('fabricReference')} value={draft.reference} onChange={(reference) => change({ reference })} />
      </div>
      {repeated.length > 0 && (
        <p className="notice">{t('repeatedFabric')}{' '}
          {repeated.map((other) => <Link key={other.id} to={`/fabrics/${other.id}`}><bdi>{other.name}</bdi></Link>)}
        </p>
      )}
      <div className="fields">
        <TextField multiline label={t('fabricCharacteristics')} value={draft.characteristics} onChange={(characteristics) => change({ characteristics })} />
        <TextField multiline label={t('fabricNotes')} value={draft.notes} onChange={(notes) => change({ notes })} />
      </div>
      {record && <DocumentPanel collection="fabrics" record={record} />}
      {record && (
        <>
          <section>
            <h2>{t('fabricAdjustments')}</h2>
            {adjustments.length === 0 ? <p className="hint">{t('noAdjustments')}</p> : <AdjustmentTable recipes={adjustments} />}
          </section>
          <section>
            <h2>{t('fabricRecipes')}</h2>
            <div className="section-actions">
              <Link className="button small" to={`/formulation/new?fabric=${record.id}`}>{t('newFormulation')}</Link>
              <Link className="button small" to={`/paste/new?fabric=${record.id}`}>{t('newPaste')}</Link>
            </div>
            {printed.length === 0 ? <p className="hint">{t('noRecipesYet')}</p> : <RecipeTable recipes={printed} />}
          </section>
        </>
      )}
    </>
  )
}

function AdjustmentTable({ recipes }: { recipes: Stored<RecipeData>[] }) {
  const { t } = useI18n()
  const latestResult = (recipe: RecipeData) => recipe.results.toSorted((a, b) => b.date.localeCompare(a.date))[0]?.text ?? ''
  return (
    <table className="list">
      <thead><tr><th>{t('name')}</th><th>{t('originalFabric')}</th><th>{t('whatChanged')}</th><th>{t('whyChanged')}</th><th>{t('latestResult')}</th></tr></thead>
      <tbody>
        {recipes.map((recipe) => (
          <tr key={recipe.id}>
            <th scope="row"><Link to={`/recipes/${recipe.id}`}><bdi>{recipe.name}</bdi></Link></th>
            <td data-label={t('originalFabric')}><bdi>{recipe.adjustment!.fromFabric}</bdi></td>
            <td data-label={t('whatChanged')}><bdi>{recipe.adjustment!.change}</bdi></td>
            <td data-label={t('whyChanged')}><bdi>{recipe.adjustment!.reason}</bdi></td>
            <td data-label={t('latestResult')}><bdi>{latestResult(recipe)}</bdi></td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
