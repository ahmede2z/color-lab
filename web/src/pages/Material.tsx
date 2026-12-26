import { useState } from 'react'
import { Link } from 'react-router'
import type { MaterialData, RecipeData, Stored, SupplierData } from '../../../shared/records.ts'
import { searchKey } from '../../../shared/search.ts'
import { getRecord, listRecords } from '../api.ts'
import { useI18n } from '../i18n.tsx'
import { categoryChoices } from '../labels.ts'
import { ChoiceField, TextField } from '../ui/fields.tsx'
import { DocumentPanel } from '../ui/DocumentPanel.tsx'
import { LoadStatus } from '../ui/Status.tsx'
import { RecordHeader, useRecordForm } from '../ui/useRecordForm.tsx'
import { useSupplierField } from '../ui/useSupplierField.ts'
import { useLoad } from '../useLoad.ts'
import { MaterialTabs } from './Materials.tsx'

export function MaterialPage({ id }: { id: string | null }) {
  const load = useLoad(() => Promise.all([
    id ? getRecord('materials', id) : null, listRecords('materials'), listRecords('suppliers'), listRecords('recipes'),
  ]))
  if (!load.data) return <LoadStatus load={load} />
  const [record, materials, suppliers, recipes] = load.data
  return <MaterialForm record={record} materials={materials.records} suppliers={suppliers.records} recipes={recipes.records} />
}

type Props = {
  record: Stored<MaterialData> | null
  materials: Stored<MaterialData>[]
  suppliers: Stored<SupplierData>[]
  recipes: Stored<RecipeData>[]
}

function MaterialForm({ record, materials, suppliers, recipes }: Props) {
  const { t } = useI18n()
  const [tried, setTried] = useState(false)
  const supplier = useSupplierField(suppliers, record?.supplierId ?? null)

  const form = useRecordForm({
    collection: 'materials',
    address: '/materials',
    record,
    initial: {
      name: record?.name ?? '',
      category: record?.category ?? '',
      supplier: supplier.initialName,
      code: record?.code ?? '',
      characteristics: record?.characteristics ?? '',
      notes: record?.notes ?? '',
    },
    toData: async ({ supplier: name, ...data }): Promise<MaterialData> => ({ ...data, supplierId: await supplier.toId(name) }),
  })
  const { draft, change } = form

  const same = (a: string, b: string) => searchKey(a) !== '' && searchKey(a) === searchKey(b)
  const repeated = materials.filter((other) =>
    other.id !== record?.id && (same(other.name, draft.name) || same(other.code, draft.code)))
  const usedIn = record ? recipes.filter((recipe) => recipe.ingredients.some((line) => line.material.id === record.id)) : []
  const nameMissing = draft.name.trim() === ''

  return (
    <>
      <RecordHeader
        form={form} title={t('newMaterial')} errors={tried && nameMissing ? ['needName'] : []}
        onSave={() => { setTried(true); if (!nameMissing) void form.save() }}
      />
      <MaterialTabs current="materials" />
      {!record && <p className="lead">{t('optional')}</p>}
      <div className="fields">
        <TextField label={t('name')} value={draft.name} onChange={(name) => change({ name })} />
        <ChoiceField
          label={t('category')} value={draft.category} onChange={(category) => change({ category })}
          choices={categoryChoices(t)} used={materials.map((material) => material.category)}
        />
        <TextField
          label={t('supplier')} value={draft.supplier} onChange={(name) => change({ supplier: name })}
          suggestions={supplier.suggestions}
          hint={supplier.hint(draft.supplier)}
        />
        <TextField label={t('productCode')} value={draft.code} onChange={(code) => change({ code })} />
      </div>
      {repeated.length > 0 && (
        <p className="notice">
          {t('repeatedMaterial')}{' '}
          {repeated.map((other) => <Link key={other.id} to={`/materials/${other.id}`}><bdi>{other.name}</bdi></Link>)}
        </p>
      )}
      <div className="fields">
        <TextField multiline label={t('characteristics')} value={draft.characteristics} onChange={(characteristics) => change({ characteristics })} />
        <TextField multiline label={t('materialNotes')} value={draft.notes} onChange={(notes) => change({ notes })} />
      </div>
      {record && <DocumentPanel collection="materials" record={record} />}
      {record && (
        <section>
          <h2>{t('usedInRecipes')}</h2>
          {usedIn.length === 0 ? <p className="hint">{t('notUsedYet')}</p> : (
            <ul className="links">{usedIn.map((recipe) => <li key={recipe.id}><Link to={`/recipes/${recipe.id}`}><bdi>{recipe.name}</bdi></Link></li>)}</ul>
          )}
        </section>
      )}
    </>
  )
}
