import { X } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { recordTitle } from '../../../shared/links.ts'
import type { DocumentData, LinkableCollection, Stored } from '../../../shared/records.ts'
import { listRecords, updateRecord, uploadDocument } from '../api.ts'
import { useI18n } from '../i18n.tsx'
import { documentLabel } from '../labels.ts'
import { useLoad } from '../useLoad.ts'
import { Field } from './fields.tsx'
import { LoadStatus } from './Status.tsx'
import { useUpload } from './Upload.tsx'

type Props = {
  collection: LinkableCollection
  record: { id: string; name: string; code?: string }
  /** For a recipe: its materials, whose documents are shown too. */
  materials?: { id: string | null; name: string }[]
}

/** The documents connected to a record. Changes here are saved at once, apart from the record's own form. */
export function DocumentPanel({ collection, record, materials = [] }: Props) {
  const { t } = useI18n()
  const load = useLoad(() => listRecords('documents'))
  const [failed, setFailed] = useState(false)
  const isThis = (link: DocumentData['links'][number]) => link.collection === collection && link.id === record.id

  const saveLinks = (document: Stored<DocumentData>, connect: boolean) => updateRecord('documents', document.id, document.revision, {
    ...document,
    links: [...document.links.filter((link) => !isThis(link)), ...(connect ? [{ collection, id: record.id, name: recordTitle(record) }] : [])],
  })
  async function change(document: Stored<DocumentData>, connect: boolean) {
    setFailed(false)
    await saveLinks(document, connect).catch(() => setFailed(true))
    load.reload()
  }
  const upload = useUpload(async (file) => { await saveLinks(await uploadDocument(file), true) }, () => load.reload())

  const documents = (load.data?.records ?? []).toSorted((a, b) => a.title.localeCompare(b.title))
  const connected = documents.filter((document) => document.links.some(isThis))
  const bySupplier = documents.filter((document) =>
    collection === 'suppliers' && document.supplierId === record.id && !connected.includes(document))
  const byMaterial = documents.filter((document) => !connected.includes(document)).flatMap((document) => {
    const source = materials.find((material) => document.links.some((link) => link.collection === 'materials' && link.id === material.id))
    return source ? [{ document, source: source.name }] : []
  })
  const others = documents.filter((document) => !connected.includes(document))
  const title = (document: Stored<DocumentData>) => (
    <>
      <Link to={`/documents/${document.id}`}><bdi>{document.title}</bdi></Link>
      {document.category && <small className="muted"><bdi>{documentLabel(t, document.category)}</bdi></small>}
    </>
  )

  return (
    <section>
      <h2>{t('documents')}</h2>
      {failed && <p className="notice" role="alert">{t('connectFailed')}</p>}
      {upload.problems}
      {!load.data ? <LoadStatus load={load} /> : (
        <>
          {connected.length + bySupplier.length + byMaterial.length === 0 ? <p className="hint connect-empty">{t('noConnectedDocuments')}</p> : (
            <ul className="connected">
              {connected.map((document) => (
                <li key={document.id}>
                  {title(document)}
                  <button className="icon-button" aria-label={`${t('disconnect')} ${document.title}`} onClick={() => change(document, false)}><X size={18} aria-hidden="true" /></button>
                </li>
              ))}
              {bySupplier.map((document) => <li key={document.id}>{title(document)}</li>)}
              {byMaterial.map(({ document, source }) => (
                <li key={document.id}>{title(document)}<small className="muted">{t('fromMaterial', { name: `\u2068${source}\u2069` })}</small></li>
              ))}
            </ul>
          )}
          <div className="connect">
            {others.length > 0 && (
              <Field label={t('connectDocument')}>
                {(id) => (
                  <select id={id} value="" onChange={(event) => void change(others.find((document) => document.id === event.target.value)!, true)}>
                    <option value="">{t('choose')}</option>
                    {others.map((document) => <option key={document.id} value={document.id}>{document.title}</option>)}
                  </select>
                )}
              </Field>
            )}
            {upload.button('uploadFiles', { multiple: true })}
          </div>
        </>
      )}
    </section>
  )
}
