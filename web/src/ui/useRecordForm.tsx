import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useBlocker, useLocation, useNavigate } from 'react-router'
import { recordTitle } from '../../../shared/links.ts'
import type { CollectionName, RecordData, Stored } from '../../../shared/records.ts'
import { ApiError, createRecord, deleteRecord, updateRecord } from '../api.ts'
import { useI18n } from '../i18n.tsx'
import type { StringKey } from '../strings.ts'
import { Dialog } from './Dialog.tsx'

type Options<K extends CollectionName, Draft> = {
  collection: K
  /** Screen address of the collection, such as `/materials`. */
  address: string
  record: Stored<RecordData[K]> | null
  initial: Draft
  /** Turns what was typed into a record. It may save related records first. */
  toData(draft: Draft): RecordData[K] | Promise<RecordData[K]>
  /** True when the form opens with content that has never been saved, such as a duplicate. */
  startsUnsaved?: boolean
}

function saveProblem(error: unknown): StringKey {
  const code = error instanceof ApiError ? error.code : ''
  if (code === 'conflict') return 'recordConflict'
  if (code === 'not-found') return 'recordMissing'
  return code === 'damaged' ? 'recordDamaged' : 'recordNotSaved'
}

/** Editing, saving, deleting and protecting unsaved work, shared by every record screen. */
export function useRecordForm<K extends CollectionName, Draft extends object>(options: Options<K, Draft>) {
  const { collection, address, record, initial, toData, startsUnsaved } = options
  const { t } = useI18n()
  const navigate = useNavigate()
  const location = useLocation()
  const [draft, setDraft] = useState(initial)
  const [savedText, setSavedText] = useState(() => (startsUnsaved ? '' : JSON.stringify(initial)))
  const [saved, setSaved] = useState(record)
  const [justSaved, setJustSaved] = useState(location.state?.justSaved === true)
  const [problem, setProblem] = useState<StringKey | null>(null)
  const [askDelete, setAskDelete] = useState(false)
  const busy = useRef(false)

  const dirty = JSON.stringify(draft) !== savedText
  const protect = useRef(dirty)
  useEffect(() => { protect.current = dirty }, [dirty])
  const blocker = useBlocker(({ currentLocation, nextLocation }) =>
    protect.current && currentLocation.pathname !== nextLocation.pathname)
  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    addEventListener('beforeunload', warn)
    return () => removeEventListener('beforeunload', warn)
  }, [dirty])

  async function save() {
    if (busy.current) return
    busy.current = true
    setProblem(null)
    const text = JSON.stringify(draft)
    try {
      const data = await toData(draft)
      if (saved) {
        setSaved(await updateRecord(collection, saved.id, saved.revision, data))
        setSavedText(text)
        setJustSaved(true)
      } else {
        const created = await createRecord(collection, data)
        protect.current = false
        // `busy` stays on: this form is about to be replaced by the saved record's own screen.
        await navigate(`${address}/${created.id}`, { replace: true, state: { justSaved: true } })
        return
      }
    } catch (error) {
      setProblem(saveProblem(error))
    }
    busy.current = false
  }

  async function remove() {
    setAskDelete(false)
    try {
      await deleteRecord(collection, saved!.id)
      protect.current = false
      await navigate(address, { replace: true })
    } catch {
      setProblem('deleteFailed')
    }
  }

  const change = (part: Partial<Draft>) => setDraft((current) => ({ ...current, ...part }))

  const dialogs: ReactNode = (
    <>
      {askDelete && (
        <Dialog
          title={t('deleteQuestion', { name: saved ? recordTitle(saved) : '' })} confirm={t('delete')} cancel={t('cancel')} danger
          onConfirm={remove} onCancel={() => setAskDelete(false)}
        ><p>{t('deleteDetail')}</p></Dialog>
      )}
      {blocker.state === 'blocked' && (
        <Dialog
          title={t('leaveQuestion')} confirm={t('leave')} cancel={t('stay')} danger
          onConfirm={blocker.proceed} onCancel={blocker.reset}
        ><p>{t('leaveDetail')}</p></Dialog>
      )}
    </>
  )

  /** Takes over a newer saved record without touching what is being typed. */
  const adopt = (record: Stored<RecordData[K]>) => setSaved(record)

  return { adopt, draft, setDraft, change, dirty, save, saved, justSaved, problem, dialogs, askToDelete: () => setAskDelete(true) }
}

type Form = Pick<ReturnType<typeof useRecordForm>, 'dirty' | 'saved' | 'justSaved' | 'problem' | 'dialogs' | 'askToDelete'>

/** Title, save state, actions and problems at the top of every record screen. */
export function RecordHeader({ form, title, onSave, errors = [], children }: {
  form: Form
  title: string
  onSave(): void
  errors?: StringKey[]
  children?: ReactNode
}) {
  const { t } = useI18n()
  return (
    <>
      <div className="record-header">
        <h1 dir="auto">{form.saved ? recordTitle(form.saved) : title}</h1>
        <span className="save-state" role="status">
          {form.dirty ? t('unsaved') : form.justSaved ? t('saved') : ''}
        </span>
        <div className="record-actions">
          {form.saved && <button className="button quiet" onClick={form.askToDelete}>{t('delete')}</button>}
          {children}
          <button className="button primary" onClick={onSave}>{t('save')}</button>
        </div>
      </div>
      {(form.problem || errors.length > 0) && (
        <div className="notice" role="alert">
          {form.problem && <p>{t(form.problem)}</p>}
          {errors.map((error) => <p key={error}>{t(error)}</p>)}
        </div>
      )}
      {form.dialogs}
    </>
  )
}
