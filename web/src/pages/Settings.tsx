import type { Language } from '../../../shared/settings.ts'
import { useI18n } from '../i18n.tsx'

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
    </>
  )
}
