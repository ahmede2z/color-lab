import { useState } from 'react'
import type { CollectionName, DeletedRecord } from '../../../shared/records.ts'
import type { Language } from '../../../shared/settings.ts'
import { listDeleted, restoreRecord } from '../api.ts'
import { useI18n } from '../i18n.tsx'
import type { StringKey } from '../strings.ts'
import { DamagedFiles, LoadStatus } from '../ui/Status.tsx'
import { useLoad } from '../useLoad.ts'
import { Backups } from './Backups.tsx'

const languages: { code: Language; name: string }[] = [
  { code: 'ar', name: 'العربية' },
  { code: 'en', name: 'English' },
]

export function Settings() {
  const { dataDir, language, setLanguage, t } = useI18n()
  return (
    <>
      <h1>{t('settings')}</h1>
      <section>
        <h2 id="language-heading">{t('language')}</h2>
        <div className="choices" role="radiogroup" aria-labelledby="language-heading">
          {languages.map(({ code, name }) => (
            <label key={code} lang={code}>
              <input type="radio" name="language" checked={language === code} onChange={() => setLanguage(code)} />
              {name}
            </label>
          ))}
        </div>
        <p className="hint">{t('languageHint')}</p>
      </section>
      {dataDir && (
        <section>
          <h2>{t('savedWork')}</h2>
          <p>{t('dataFolder')}</p>
          <p className="file-path"><bdi dir="ltr">{dataDir}</bdi></p>
          <p className="hint">{t('dataFolderHint')}</p>
        </section>
      )}
      <Backups />
      <DeletedItems />
    </>
  )
}

const collectionNames: Record<CollectionName, StringKey> = {
  recipes: 'kindRecipe', materials: 'kindMaterial', suppliers: 'kindSupplier',
  references: 'kindReference', fabrics: 'kindFabric', documents: 'kindDocument',
}

function DeletedItems() {
  const { t } = useI18n()
  const load = useLoad(listDeleted)
  const [failed, setFailed] = useState(false)

  async function restore({ collection, id }: DeletedRecord) {
    setFailed(false)
    await restoreRecord(collection, id).catch(() => setFailed(true))
    load.reload()
  }

  return (
    <section>
      <h2>{t('deletedItems')}</h2>
      {failed && <p className="notice" role="alert">{t('restoreFailed')}</p>}
      {!load.data ? <LoadStatus load={load} /> : (
        <>
          <DamagedFiles files={load.data.damagedFiles} />
          {load.data.records.length === 0 ? <p className="hint">{t('nothingDeleted')}</p> : (
            <ul className="deleted">
              {load.data.records.map((record) => (
                <li key={record.id}>
                  <span><bdi>{record.name}</bdi> <small>{t(collectionNames[record.collection])}</small></span>
                  <button className="button small" onClick={() => restore(record)}>{t('restore')}</button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  )
}
