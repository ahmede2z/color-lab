import { Link, useNavigate } from 'react-router'
import { matches } from '../../../shared/search.ts'
import { listRecords, uploadDocument } from '../api.ts'
import { useI18n } from '../i18n.tsx'
import { documentLabel, formatDate } from '../labels.ts'
import { SearchBox, useFilters } from '../ui/SearchBox.tsx'
import { DamagedFiles, LoadStatus } from '../ui/Status.tsx'
import { useUpload } from '../ui/Upload.tsx'
import { useLoad } from '../useLoad.ts'

export const fileType = (name: string) => /\.([^.\s]{1,10})$/.exec(name)?.[1]?.toUpperCase() ?? ''

export function Documents() {
  const { language, t } = useI18n()
  const navigate = useNavigate()
  const filters = useFilters()
  const load = useLoad(() => Promise.all([listRecords('documents'), listRecords('suppliers')]))
  const [documents, suppliers] = load.data ?? []
  const added: string[] = []
  const upload = useUpload(
    async (file) => { added.push((await uploadDocument(file)).id) },
    // One new document opens at once, so its details can be filled in.
    (chosen) => { if (added.length === 1 && chosen === 1) void navigate(`/documents/${added[0]}`); else load.reload() },
  )

  const supplierName = (id: string | null) => suppliers?.records.find((supplier) => supplier.id === id)?.name ?? ''
  const records = (documents?.records ?? []).toSorted((a, b) => b.createdAt.localeCompare(a.createdAt))
  const category = filters.get('category')
  const categories = [...new Set(records.map((record) => record.category).filter(Boolean))]
  const found = records.filter((record) => (!category || record.category === category) && matches(filters.get('q'), [
    record.title, documentLabel(t, record.category), supplierName(record.supplierId), record.edition, record.description, record.notes,
    ...record.tags, ...record.links.map((link) => link.name), ...record.files.map((file) => file.name),
  ]))

  return (
    <>
      <div className="record-header">
        <h1>{t('documents')}</h1>
        <div className="record-actions">{upload.button('uploadFiles', { multiple: true, primary: true })}</div>
      </div>
      <p className="lead">{t('uploadHint')}</p>
      {upload.problems}
      {!documents ? <LoadStatus load={load} /> : (
        <section>
          <DamagedFiles files={documents.damagedFiles} />
          {records.length === 0 ? <p className="empty">{t('noDocuments')}</p> : (
            <>
              <div className="filters">
                <SearchBox value={filters.get('q')} onChange={(value) => filters.set('q', value)} />
                <label>{t('category')}
                  <select value={category} onChange={(event) => filters.set('category', event.target.value)}>
                    <option value="">{t('all')}</option>
                    {categories.map((value) => <option key={value} value={value}>{documentLabel(t, value)}</option>)}
                  </select>
                </label>
              </div>
              {found.length === 0 ? <p className="empty">{t('noMatches')}</p> : (
                <table className="list">
                  <thead><tr><th>{t('documentTitle')}</th><th>{t('category')}</th><th>{t('supplier')}</th><th>{t('fileType')}</th><th>{t('uploaded')}</th></tr></thead>
                  <tbody>
                    {found.map((record) => (
                      <tr key={record.id}>
                        <th scope="row"><Link to={`/documents/${record.id}`}><bdi>{record.title}</bdi></Link></th>
                        <td data-label={t('category')}><bdi>{documentLabel(t, record.category)}</bdi></td>
                        <td data-label={t('supplier')}><bdi>{supplierName(record.supplierId)}</bdi></td>
                        <td data-label={t('fileType')}><bdi>{fileType(record.files.at(-1)?.name ?? '')}</bdi></td>
                        <td data-label={t('uploaded')}>{formatDate(record.createdAt, language)}</td>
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
