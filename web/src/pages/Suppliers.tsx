import { useState } from 'react'
import { Link } from 'react-router'
import type { FabricData, MaterialData, Stored, SupplierData } from '../../../shared/records.ts'
import { matches } from '../../../shared/search.ts'
import { getRecord, listRecords } from '../api.ts'
import { useI18n } from '../i18n.tsx'
import { searchFields } from '../searchFields.ts'
import { TextField } from '../ui/fields.tsx'
import { SearchBox, useFilters } from '../ui/SearchBox.tsx'
import { DocumentPanel } from '../ui/DocumentPanel.tsx'
import { DamagedFiles, LoadStatus } from '../ui/Status.tsx'
import { RecordHeader, useRecordForm } from '../ui/useRecordForm.tsx'
import { useLoad } from '../useLoad.ts'
import { MaterialTabs } from './Materials.tsx'

export function Suppliers() {
  const { t } = useI18n()
  const filters = useFilters()
  const load = useLoad(() => listRecords('suppliers'))
  const records = (load.data?.records ?? []).toSorted((a, b) => a.name.localeCompare(b.name))
  const found = records.filter((record) => matches(filters.get('q'), searchFields(t).suppliers(record)))
  return (
    <>
      <div className="record-header">
        <h1>{t('suppliers')}</h1>
        <div className="record-actions"><Link className="button primary" to="/materials/suppliers/new">{t('newSupplier')}</Link></div>
      </div>
      <MaterialTabs current="suppliers" />
      {!load.data ? <LoadStatus load={load} /> : (
        <>
          <DamagedFiles files={load.data.damagedFiles} />
          {records.length === 0 ? <p className="empty">{t('noSuppliers')}</p> : (
            <>
              <div className="filters"><SearchBox value={filters.get('q')} onChange={(value) => filters.set('q', value)} /></div>
              {found.length === 0 ? <p className="empty">{t('noMatches')}</p> : (
                <table className="list">
                  <thead><tr><th>{t('name')}</th><th>{t('contact')}</th></tr></thead>
                  <tbody>
                    {found.map((record) => (
                      <tr key={record.id}>
                        <th scope="row"><Link to={`/materials/suppliers/${record.id}`}><bdi>{record.name}</bdi></Link></th>
                        <td data-label={t('contact')}><bdi>{record.contact}</bdi></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </>
          )}
        </>
      )}
    </>
  )
}

export function SupplierPage({ id }: { id: string | null }) {
  const load = useLoad(() => Promise.all([id ? getRecord('suppliers', id) : null, listRecords('materials'), listRecords('fabrics')]))
  if (!load.data) return <LoadStatus load={load} />
  return <SupplierForm record={load.data[0]} materials={load.data[1].records} fabrics={load.data[2].records} />
}

function SupplierForm({ record, materials, fabrics }: {
  record: Stored<SupplierData> | null
  materials: Stored<MaterialData>[]
  fabrics: Stored<FabricData>[]
}) {
  const { t } = useI18n()
  const [tried, setTried] = useState(false)
  const form = useRecordForm({
    collection: 'suppliers',
    address: '/materials/suppliers',
    record,
    initial: { name: record?.name ?? '', contact: record?.contact ?? '', notes: record?.notes ?? '' },
    toData: (draft) => draft,
  })
  const { draft, change } = form
  const nameMissing = draft.name.trim() === ''
  const supplied = record ? materials.filter((material) => material.supplierId === record.id) : []
  const supplierFabrics = record ? fabrics.filter((fabric) => fabric.supplierId === record.id) : []
  return (
    <>
      <RecordHeader
        form={form} title={t('newSupplier')} errors={tried && nameMissing ? ['needName'] : []}
        onSave={() => { setTried(true); if (!nameMissing) void form.save() }}
      />
      <MaterialTabs current="suppliers" />
      <div className="fields">
        <TextField label={t('name')} value={draft.name} onChange={(name) => change({ name })} />
        <TextField multiline label={t('contact')} value={draft.contact} onChange={(contact) => change({ contact })} />
        <TextField multiline label={t('notes')} value={draft.notes} onChange={(notes) => change({ notes })} />
      </div>
      {record && <DocumentPanel collection="suppliers" record={record} />}
      {supplied.length > 0 && (
        <section>
          <h2>{t('supplierMaterials')}</h2>
          <ul className="links">{supplied.map((material) => <li key={material.id}><Link to={`/materials/${material.id}`}><bdi>{material.name}</bdi></Link></li>)}</ul>
        </section>
      )}
      {supplierFabrics.length > 0 && (
        <section>
          <h2>{t('supplierFabrics')}</h2>
          <ul className="links">{supplierFabrics.map((fabric) => <li key={fabric.id}><Link to={`/fabrics/${fabric.id}`}><bdi>{fabric.name}</bdi></Link></li>)}</ul>
        </section>
      )}
    </>
  )
}
