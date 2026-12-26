import { Link } from 'react-router'
import { recordTitle } from '../../../shared/links.ts'
import { linkableCollections, type CollectionName, type RecordData, type Stored } from '../../../shared/records.ts'
import { matches } from '../../../shared/search.ts'
import { listRecords } from '../api.ts'
import { useI18n } from '../i18n.tsx'
import { categoryLabel, collectionTitles, documentLabel, kindNames, recordAddress } from '../labels.ts'
import { searchFields } from '../searchFields.ts'
import type { StringKey } from '../strings.ts'
import { useFilters } from '../ui/SearchBox.tsx'
import { DamagedFiles, LoadStatus } from '../ui/Status.tsx'
import { useLoad } from '../useLoad.ts'

const LIMIT = 8

export function Search() {
  const { t } = useI18n()
  const query = useFilters().get('q')
  const load = useLoad(async () => {
    const names = [...linkableCollections, 'documents'] as const
    const lists = await Promise.all(names.map(async (name) => [name, await listRecords(name)] as const))
    return Object.fromEntries(lists) as { [K in CollectionName]: { records: Stored<RecordData[K]>[]; damagedFiles: string[] } }
  })
  if (!load.data) return <LoadStatus load={load} />
  const data = load.data
  const fields = searchFields(t, data.suppliers.records)

  function group<K extends CollectionName>(name: K, title: StringKey, detail: (record: Stored<RecordData[K]>) => string) {
    const found = data[name].records
      .filter((record) => matches(query, fields[name](record)))
      .toSorted((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    if (found.length === 0) return null
    const address = name === 'suppliers' ? '/materials/suppliers' : `/${name}`
    return (
      <section key={name}>
        <h2>{t(title)}</h2>
        <ul className="connected">
          {found.slice(0, LIMIT).map((record) => (
            <li key={record.id}>
              <Link to={name === 'documents' ? `/documents/${record.id}` : recordAddress(name, record.id)}><bdi>{recordTitle(record)}</bdi></Link>
              <small className="muted"><bdi>{detail(record)}</bdi></small>
            </li>
          ))}
        </ul>
        {found.length > LIMIT && <Link to={`${address}?q=${encodeURIComponent(query)}`}>{t('showAll', { count: found.length })}</Link>}
      </section>
    )
  }
  const groups = query.trim() === '' ? [] : [
    group('recipes', collectionTitles.recipes, (record) => [t(kindNames[record.kind]), record.target.name, record.fabric.name].filter(Boolean).join(' · ')),
    group('references', collectionTitles.references, (record) => record.name),
    group('fabrics', collectionTitles.fabrics, (record) => record.composition),
    group('materials', collectionTitles.materials, (record) => [categoryLabel(t, record.category), record.code].filter(Boolean).join(' · ')),
    group('suppliers', collectionTitles.suppliers, () => ''),
    group('documents', 'documents', (record) => documentLabel(t, record.category)),
  ].filter(Boolean)

  return (
    <>
      <h1>{t('searchResults')}</h1>
      <DamagedFiles files={Object.values(data).flatMap((list) => list.damagedFiles)} />
      {groups.length > 0 ? groups : <p className="empty search-empty">{t(query.trim() === '' ? 'searchHint' : 'noMatches')}</p>}
    </>
  )
}
