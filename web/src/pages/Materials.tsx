import { Link } from 'react-router'
import { matches } from '../../../shared/search.ts'
import { listRecords } from '../api.ts'
import { useI18n } from '../i18n.tsx'
import { Help } from '../ui/Help.tsx'
import { searchFields } from '../searchFields.ts'
import { categoryLabel } from '../labels.ts'
import { SearchBox, useFilters } from '../ui/SearchBox.tsx'
import { DamagedFiles, LoadStatus } from '../ui/Status.tsx'
import { useLoad } from '../useLoad.ts'

export function MaterialTabs({ current }: { current: 'materials' | 'suppliers' }) {
  const { t } = useI18n()
  return (
    <div className="tabs">
      <Link to="/materials" aria-current={current === 'materials' ? 'page' : undefined}>{t('materials')}</Link>
      <Link to="/materials/suppliers" aria-current={current === 'suppliers' ? 'page' : undefined}>{t('suppliers')}</Link>
    </div>
  )
}

export function Materials() {
  const { t } = useI18n()
  const filters = useFilters()
  const load = useLoad(() => Promise.all([listRecords('materials'), listRecords('suppliers')]))
  const [materials, suppliers] = load.data ?? []

  const supplierName = (id: string | null) => suppliers?.records.find((supplier) => supplier.id === id)?.name ?? ''
  const records = (materials?.records ?? []).toSorted((a, b) => a.name.localeCompare(b.name))
  const categories = [...new Set(records.map((record) => record.category).filter(Boolean))]
  const category = filters.get('category')
  const fields = searchFields(t, suppliers?.records)
  const found = records.filter((record) =>
    (!category || record.category === category)
    && matches(filters.get('q'), fields.materials(record)))

  return (
    <>
      <div className="record-header">
        <h1>{t('materials')}</h1><Help of="materials" />
        <div className="record-actions"><Link className="button primary" to="/materials/new">{t('newMaterial')}</Link></div>
      </div>
      <MaterialTabs current="materials" />
      {!materials ? <LoadStatus load={load} /> : (
        <>
          <DamagedFiles files={materials.damagedFiles} />
          {records.length === 0 ? <p className="empty">{t('noMaterials')}</p> : (
            <>
              <div className="filters">
                <SearchBox value={filters.get('q')} onChange={(value) => filters.set('q', value)} />
                <label>
                  {t('category')}
                  <select value={category} onChange={(event) => filters.set('category', event.target.value)}>
                    <option value="">{t('all')}</option>
                    {categories.map((value) => <option key={value} value={value}>{categoryLabel(t, value)}</option>)}
                  </select>
                </label>
              </div>
              {found.length === 0 ? <p className="empty">{t('noMatches')}</p> : (
                <table className="list">
                  <thead><tr><th>{t('name')}</th><th>{t('category')}</th><th>{t('supplier')}</th><th>{t('productCode')}</th></tr></thead>
                  <tbody>
                    {found.map((record) => (
                      <tr key={record.id}>
                        <th scope="row"><Link to={`/materials/${record.id}`}><bdi>{record.name}</bdi></Link></th>
                        <td data-label={t('category')}><bdi>{categoryLabel(t, record.category)}</bdi></td>
                        <td data-label={t('supplier')}><bdi>{supplierName(record.supplierId)}</bdi></td>
                        <td data-label={t('productCode')}><bdi>{record.code}</bdi></td>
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
