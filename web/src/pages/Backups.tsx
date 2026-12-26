import { useEffect, useRef, useState } from 'react'
import { useBlocker, useSearchParams } from 'react-router'
import type { Backup, BackupReason } from '../../../shared/backups.ts'
import { ApiError, createBackup, exportAddress, listBackups, restoreBackup } from '../api.ts'
import { formatSize } from '../format.ts'
import { tellOtherTabs, useI18n } from '../i18n.tsx'
import { formatDateTime } from '../labels.ts'
import type { StringKey } from '../strings.ts'
import { Dialog } from '../ui/Dialog.tsx'
import { Help } from '../ui/Help.tsx'
import { LoadStatus } from '../ui/Status.tsx'
import { useLoad } from '../useLoad.ts'

const reasonNames: Record<BackupReason, StringKey> = {
  manual: 'backupManual', 'before-update': 'backupBeforeUpdate', 'before-restore': 'backupBeforeRestore',
}

const problems: Record<string, StringKey> = {
  busy: 'backupBusy', 'restart-needed': 'restartNeeded', 'backup-damaged': 'backupDamaged', 'backup-newer': 'backupNewer',
}

/** Without an answer the work may still have been done, so only an answer can say that it failed. */
const problemFor = (error: unknown, failed: StringKey): StringKey =>
  error instanceof ApiError ? problems[error.code] ?? failed : 'backupNoAnswer'

type Outcome = { key: StringKey; isProblem: boolean }

export function Backups() {
  const { language, t } = useI18n()
  const load = useLoad(listBackups)
  const [params, setParams] = useSearchParams()
  const [outcome, setOutcome] = useState<Outcome | null>(params.has('restored') ? { key: 'restoreDone', isProblem: false } : null)
  const [chosen, setChosen] = useState<Backup | null>(null)
  const [running, setRunning] = useState<'backup' | 'restore' | null>(null)
  const status = useRef<HTMLDivElement>(null)

  // Leaving would let the user start work that the end of the restore then interrupts.
  useBlocker(running === 'restore')
  // Removed from the address, so reloading the page does not show the message again.
  useEffect(() => { if (params.has('restored')) setParams({}, { replace: true }) }, [params, setParams])
  // The backup that was chosen can be far down the list.
  useEffect(() => { if (outcome) status.current!.scrollIntoView({ block: 'center' }) }, [outcome])

  function showProblem(error: unknown, failed: StringKey) {
    const key = problemFor(error, failed)
    setOutcome({ key, isProblem: true })
    // After these two the list cannot load either, and a second message would only repeat the first.
    if (key !== 'restartNeeded' && key !== 'backupNoAnswer') load.reload()
  }

  async function make() {
    setOutcome(null)
    setRunning('backup')
    try {
      await createBackup()
      setOutcome({ key: 'backupMade', isProblem: false })
      load.reload()
    } catch (error) {
      showProblem(error, 'backupFailed')
    }
    setRunning(null)
  }

  async function restore(backup: Backup) {
    setOutcome(null)
    setRunning('restore')
    try {
      await restoreBackup(backup.name)
      tellOtherTabs('restored')
      // A new page reads the language and every record again. `running` stays on until it opens.
      location.replace('/settings?restored=1')
      return
    } catch (error) {
      showProblem(error, 'backupRestoreFailed')
    }
    setRunning(null)
    setChosen(null)
  }

  return (
    <section>
      <h2>{t('backups')} <Help of="backup" /></h2>
      <button className="button" disabled={running !== null} onClick={make}>{t('backupNow')}</button>
      <div ref={status} className="backup-status" role="status">
        {running === 'backup' && <p>{t('backupWorking')}</p>}
        {outcome && <p className={outcome.isProblem ? 'notice' : 'success'}>{t(outcome.key)}</p>}
      </div>
      {!load.data ? <LoadStatus load={load} /> : (
        <>
          <p className="hint">{t('backupHint')}</p>
          <p className="file-path"><bdi dir="ltr">{load.data.folder}</bdi></p>
          {load.data.damaged.length > 0 && (
            <div className="unusable">
              <p>{t('unusableBackups')}</p>
              <ul>{load.data.damaged.map((name) => <li key={name}><bdi>{name}</bdi></li>)}</ul>
            </div>
          )}
          {load.data.backups.length === 0 ? <p className="hint">{t('noBackups')}</p> : (
            <ul className="deleted">
              {load.data.backups.map((backup) => {
                const time = formatDateTime(backup.createdAt, language)
                return (
                  <li key={backup.name}>
                    <span className="backup-about">
                      <bdi>{time}</bdi>
                      <small>{t(reasonNames[backup.reason])}</small>
                      <small><bdi dir="ltr">{formatSize(backup.bytes)}</bdi></small>
                    </span>
                    <button
                      className="button small" aria-label={`${t('restore')} ${time}`} disabled={running !== null}
                      onClick={() => setChosen(backup)}
                    >{t('restore')}</button>
                  </li>
                )
              })}
            </ul>
          )}
        </>
      )}
      <div className="export">
        <a className="button small" href={exportAddress} download>{t('exportWork')}</a>
        <p className="hint">{t('exportHint')}</p>
      </div>
      {chosen && (
        <Dialog
          title={t('restoreQuestion')} confirm={t('restore')} cancel={t('cancel')} danger
          working={running === 'restore' ? t('restoreWorking') : undefined}
          onConfirm={() => restore(chosen)} onCancel={() => setChosen(null)}
        >
          <p><strong><bdi>{formatDateTime(chosen.createdAt, language)}</bdi></strong></p>
          <p>{t('restoreDetail')}</p>
        </Dialog>
      )}
    </section>
  )
}
