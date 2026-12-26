import { useState } from 'react'
import { Link } from 'react-router'
import type { MaterialData, RecipeData, Stored, SupplierData } from '../../../shared/records.ts'
import { searchKey } from '../../../shared/search.ts'
import { createRecord, getRecord, listRecords } from '../api.ts'
import { useI18n } from '../i18n.tsx'
import { categoryChoices } from '../labels.ts'
import { ChoiceField, TextField } from '../ui/fields.tsx'
import { LoadStatus } from '../ui/Status.tsx'
import { RecordHeader, useRecordForm } from '../ui/useRecordForm.tsx'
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

function MaterialForm({ record, materials, recipes, ...props }: Props) {
  const { t } = useI18n()
  const [suppliers, setSuppliers] = useState(props.suppliers)
  const [tried, setTried] = useState(false)
  const supplierNamed = (name: string) => suppliers.find((supplier) => searchKey(supplier.name) === searchKey(name))
  const currentSupplier = suppliers.find((supplier) => supplier.id === record?.supplierId)

  const form = useRecordForm({
    collection: 'materials',
    address: '/materials',
    record,
    initial: {
      name: record?.name ?? '',
      category: record?.category ?? '',
      supplier: currentSupplier?.name ?? '',
      code: record?.code ?? '',
      characteristics: record?.characteristics ?? '',
      notes: record?.notes ?? '',
    },
    toData: async ({ supplier, ...data }): Promise<MaterialData> => {
      // A deleted supplier cannot be shown, but its link is kept in case it is restored.
      if (supplier.trim() === '') return { ...data, supplierId: currentSupplier ? null : record?.supplierId ?? null }
      const known = currentSupplier?.name === supplier ? currentSupplier : supplierNamed(supplier)
      if (known) return { ...data, supplierId: known.id }
      const created = await createRecord('suppliers', { name: supplier, contact: '', notes: '' })
      setSuppliers((list) => [...list, created])
      return { ...data, supplierId: created.id }
    },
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
          label={t('supplier')} value={draft.supplier} onChange={(supplier) => change({ supplier })}
          suggestions={suppliers.map((supplier) => supplier.name)}
          hint={draft.supplier.trim() !== '' && !supplierNamed(draft.supplier) && t('newSupplierHint', { name: draft.supplier.trim() })}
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
