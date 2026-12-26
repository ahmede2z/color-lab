import { Upload as UploadIcon } from 'lucide-react'
import { useState } from 'react'
import { MAX_FILE_BYTES } from '../../../shared/records.ts'
import { ApiError } from '../api.ts'
import { useI18n } from '../i18n.tsx'
import type { StringKey } from '../strings.ts'

type Failure = { name: string; reason: StringKey }

function reasonFor(error: unknown): StringKey {
  const code = error instanceof ApiError ? error.code : ''
  return code === 'too-large' ? 'tooLarge' : code === 'conflict' ? 'uploadConflict' : 'uploadError'
}

/** Sends chosen files one at a time. One failure does not stop the rest. */
export function useUpload(send: (file: File) => Promise<void>, onFinished?: (chosen: number) => void) {
  const { t } = useI18n()
  const [busy, setBusy] = useState(false)
  const [failures, setFailures] = useState<Failure[]>([])

  async function upload(files: File[]) {
    setBusy(true)
    const failed: Failure[] = []
    for (const file of files) {
      try {
        if (file.size > MAX_FILE_BYTES) throw new ApiError('too-large')
        await send(file)
      } catch (error) {
        failed.push({ name: file.name, reason: reasonFor(error) })
      }
    }
    setFailures(failed)
    setBusy(false)
    onFinished?.(files.length)
  }

  return {
    button: (label: StringKey, options: { multiple?: boolean; primary?: boolean } = {}) => (
      <label className={`button upload ${options.primary ? 'primary' : 'small'}`}>
        <UploadIcon size={18} aria-hidden="true" />
        <span>{t(busy ? 'uploading' : label)}</span>
        <input
          type="file" multiple={options.multiple} disabled={busy}
          onChange={(event) => {
            const files = [...(event.target.files ?? [])]
            // Clearing the box lets the same file be chosen again after a failure.
            event.target.value = ''
            if (files.length > 0) void upload(files)
          }}
        />
      </label>
    ),
    problems: failures.length > 0 && (
      <div className="notice" role="alert">
        <p>{t('uploadFailed')}</p>
        <ul>{failures.map(({ name, reason }) => <li key={name}><bdi>{name}</bdi>: {t(reason)}</li>)}</ul>
      </div>
    ),
  }
}
