import { ApiError } from '../api.ts'
import { useI18n } from '../i18n.tsx'
import type { Loaded } from '../useLoad.ts'

/** Shown in place of a screen while it loads or when loading failed. */
export function LoadStatus({ load }: { load: Loaded<unknown> }) {
  const { t } = useI18n()
  if (!load.error) return <p className="lead">{t('loading')}</p>
  const code = load.error instanceof ApiError ? load.error.code : ''
  const problem = code === 'not-found' ? 'recordMissing' : code === 'damaged' ? 'recordDamaged' : code === 'restart-needed' ? 'restartNeeded' : 'loadFailed'
  return (
    <div className="notice" role="alert">
      <p>{t(problem)}</p>
      <button className="button small" onClick={load.reload}>{t('reload')}</button>
    </div>
  )
}

export function DamagedFiles({ files }: { files: string[] }) {
  const { t } = useI18n()
  if (files.length === 0) return null
  return (
    <div className="notice" role="alert">
      <p>{t('damagedFiles')}</p>
      <ul>{files.map((file) => <li key={file}><bdi dir="ltr">{file}</bdi></li>)}</ul>
    </div>
  )
}
