import { X } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { recordTitle } from '../../../shared/links.ts'
import { linkableCollections, type DocumentData, type DocumentLink, type LinkableCollection, type Stored, type SupplierData } from '../../../shared/records.ts'
import { fileAddress, getRecord, listRecords, replaceFile } from '../api.ts'
import { useI18n } from '../i18n.tsx'
import { collectionTitles, documentChoices, formatDate, recordAddress } from '../labels.ts'
import { ChoiceField, Field, TextField } from '../ui/fields.tsx'
import { LoadStatus } from '../ui/Status.tsx'
import { useUpload } from '../ui/Upload.tsx'
import { RecordHeader, useRecordForm } from '../ui/useRecordForm.tsx'
import { useSupplierField } from '../ui/useSupplierField.ts'
import { useLoad } from '../useLoad.ts'
import { fileType } from './Documents.tsx'

type Choices = Record<LinkableCollection, { id: string; title: string }[]>

export function DocumentPage({ id }: { id: string }) {
  const load = useLoad(async () => {
    const [record, documents, suppliers, ...lists] = await Promise.all([
      getRecord('documents', id), listRecords('documents'), listRecords('suppliers'),
      ...linkableCollections.map(async (collection) => {
        const { records } = await listRecords(collection)
        const titled = records.map((item) => ({ id: item.id, title: recordTitle(item) }))
        return [collection, titled.toSorted((a, b) => a.title.localeCompare(b.title))] as const
      }),
    ])
    return { record, documents: documents.records, suppliers: suppliers.records, choices: Object.fromEntries(lists) as Choices }
  })
  return load.data ? <DocumentForm {...load.data} /> : <LoadStatus load={load} />
}

function DocumentForm({ record, documents, suppliers, choices }: {
  record: Stored<DocumentData>
  documents: Stored<DocumentData>[]
  suppliers: Stored<SupplierData>[]
  choices: Choices
}) {
  const { t } = useI18n()
  const [tried, setTried] = useState(false)
  const supplier = useSupplierField(suppliers, record.supplierId)
  const form = useRecordForm({
    collection: 'documents',
    address: '/documents',
    record,
    initial: {
      title: record.title, category: record.category, supplier: supplier.initialName, edition: record.edition,
      description: record.description, tags: record.tags.join(', '), notes: record.notes, links: record.links,
    },
    toData: async ({ supplier: name, tags, ...data }): Promise<DocumentData> => ({
      ...data,
      supplierId: await supplier.toId(name),
      tags: tags.split(/[,،]/).map((tag) => tag.trim()).filter(Boolean),
      files: record.files, // The helper keeps its own list; this only completes the record.
    }),
  })
  const { draft, change } = form
  const saved = form.saved!
  const titleMissing = draft.title.trim() === ''

  return (
    <>
      <RecordHeader
        form={form} title={record.title} errors={tried && titleMissing ? ['needTitle'] : []}
        onSave={() => { setTried(true); if (!titleMissing) void form.save() }}
      />
      <Files document={saved} onReplaced={form.adopt} />
      <section>
        <h2>{t('details')}</h2>
        <div className="fields">
          <TextField label={t('documentTitle')} value={draft.title} onChange={(title) => change({ title })} />
          <ChoiceField
            label={t('category')} value={draft.category} onChange={(category) => change({ category })}
            choices={documentChoices(t)} used={documents.map((document) => document.category)}
          />
          <TextField
            label={t('documentSupplier')} value={draft.supplier} onChange={(name) => change({ supplier: name })}
            suggestions={supplier.suggestions} hint={supplier.hint(draft.supplier)}
          />
          <TextField label={t('edition')} value={draft.edition} onChange={(edition) => change({ edition })} />
          <TextField label={t('tags')} value={draft.tags} onChange={(tags) => change({ tags })} hint={t('tagsHint')} />
          <TextField multiline label={t('description')} value={draft.description} onChange={(description) => change({ description })} />
          <TextField multiline label={t('notes')} value={draft.notes} onChange={(notes) => change({ notes })} />
        </div>
      </section>
      <Links links={draft.links} choices={choices} onChange={(links) => change({ links })} />
    </>
  )
}

function Files({ document, onReplaced }: { document: Stored<DocumentData>; onReplaced(document: Stored<DocumentData>): void }) {
  const { language, t } = useI18n()
  const [chosen, setChosen] = useState<number | null>(null)
  const upload = useUpload(async (file) => {
    onReplaced(await replaceFile(document.id, document.revision, file))
    setChosen(null)
  })
  const files = document.files.toReversed()
  const file = files.find((item) => item.number === chosen) ?? files[0]
  if (!file) return <p className="notice" role="alert">{t('fileMissing')}</p>
  const address = fileAddress(document.id, file.number)
  return (
    <>
      <div className="file-bar">
        <strong><bdi>{file.name}</bdi> <small className="muted" dir="ltr">{formatSize(file.size)}</small></strong>
        <a className="button small" href={`${address}?download=1`} download>{t('download')}</a>
        {upload.button('replaceFile')}
      </div>
      {upload.problems}
      <Viewer key={address} address={address} name={file.name} />
      {files.length > 1 && (
        <section>
          <h2>{t('earlierFiles')}</h2>
          <ul className="connected">
            {files.map((item) => (
              <li key={item.number}>
                <button className="text-button" aria-pressed={item === file} onClick={() => setChosen(item.number)}><bdi>{item.name}</bdi></button>
                <span className="muted">{formatDate(item.uploadedAt, language)}{item === files[0] && ` · ${t('latestFile')}`}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}

const formatSize = (bytes: number) =>
  bytes < 1024 ? `${bytes} B` : bytes < 1024 ** 2 ? `${(bytes / 1024).toFixed(0)} KB` : `${(bytes / 1024 ** 2).toFixed(1)} MB`

function Viewer({ address, name }: { address: string; name: string }) {
  const { t } = useI18n()
  // Ask first, so a missing file gives an explanation instead of a blank frame.
  const check = useLoad(async () => (await fetch(address, { method: 'HEAD' })).status, address)
  if (check.data === null) return <LoadStatus load={check} />
  if (check.data !== 200) return <p className="notice" role="alert">{t(check.data === 404 ? 'fileMissing' : 'loadFailed')}</p>
  const type = fileType(name)
  if (['PNG', 'JPG', 'JPEG', 'GIF', 'WEBP', 'BMP'].includes(type)) return <img className="viewer" src={address} alt={name} />
  if (type !== 'PDF' && type !== 'TXT') return <p className="empty">{t('otherProgram')}</p>
  return (
    <>
      <iframe className="viewer" src={address} title={name} />
      <p className="hint"><a href={address} target="_blank" rel="noreferrer">{t('openInTab')}</a></p>
    </>
  )
}

function Links({ links, choices, onChange }: { links: DocumentLink[]; choices: Choices; onChange(links: DocumentLink[]): void }) {
  const { t } = useI18n()
  const [collection, setCollection] = useState<LinkableCollection>('materials')
  const isLinked = (id: string) => links.some((link) => link.collection === collection && link.id === id)
  return (
    <section>
      <h2>{t('connectedTo')}</h2>
      <p className="hint">{links.length === 0 ? t('notConnected') : t('connectHint')}</p>
      {links.length > 0 && (
        <ul className="connected">
          {links.map((link) => {
            const current = choices[link.collection].find((choice) => choice.id === link.id)
            return (
              <li key={`${link.collection}/${link.id}`}>
                {/* A deleted record keeps its name here and works again when it is restored. */}
                {current ? <Link to={recordAddress(link.collection, link.id)}><bdi>{current.title}</bdi></Link> : <bdi className="muted">{link.name}</bdi>}
                <small className="muted">{t(collectionTitles[link.collection])}</small>
                <button className="icon-button" aria-label={`${t('disconnect')} ${link.name}`} onClick={() => onChange(links.filter((other) => other !== link))}><X size={18} aria-hidden="true" /></button>
              </li>
            )
          })}
        </ul>
      )}
      <div className="connect">
        <Field label={t('recordType')}>
          {(id) => (
            <select id={id} value={collection} onChange={(event) => setCollection(event.target.value as LinkableCollection)}>
              {linkableCollections.map((value) => <option key={value} value={value}>{t(collectionTitles[value])}</option>)}
            </select>
          )}
        </Field>
        <Field label={t('recordName')}>
          {(id) => (
            <select
              id={id} value=""
              onChange={(event) => {
                const choice = choices[collection].find((item) => item.id === event.target.value)!
                onChange([...links, { collection, id: choice.id, name: choice.title }])
              }}
            >
              <option value="">{t('choose')}</option>
              {choices[collection].filter((choice) => !isLinked(choice.id)).map((choice) => <option key={choice.id} value={choice.id}>{choice.title}</option>)}
            </select>
          )}
        </Field>
      </div>
    </section>
  )
}
