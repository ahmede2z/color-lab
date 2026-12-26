import { createContext, use, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { defaultSettings, type Language } from '../../shared/settings.ts'
import { ApiError, getSettings, putSettings } from './api.ts'
import { strings, type StringKey } from './strings.ts'

type Notice = { key: StringKey; values?: Record<string, string> }

type I18n = {
  ready: boolean
  language: Language
  dataDir: string
  notice: Notice | null
  setLanguage(language: Language): Promise<void>
  t(key: StringKey, values?: Record<string, string | number>): string
}

/** Reaches the other open tabs, never the one that sends. */
const otherTabs = new BroadcastChannel('colorlab')
export const tellOtherTabs = (message: 'restored') => otherTabs.postMessage(message)

const I18nContext = createContext<I18n | null>(null)

export function useI18n(): I18n {
  const value = use(I18nContext)
  if (!value) throw new Error('useI18n must be used inside I18nProvider')
  return value
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, showLanguage] = useState<Language>(defaultSettings.language)
  const [ready, setReady] = useState(false)
  const [dataDir, setDataDir] = useState('')
  const [notice, setNotice] = useState<Notice | null>(null)
  // Kept apart from `notice`, so saving the language cannot clear it. Only a reload does.
  const [workReplaced, setWorkReplaced] = useState(false)
  const revision = useRef(0)
  const saves = useRef<Promise<void>>(Promise.resolve())

  useEffect(() => {
    getSettings()
      .then((response) => {
        revision.current = response.settings.revision
        showLanguage(response.settings.language)
        setDataDir(response.dataDir)
        if (response.damagedFile) setNotice({ key: 'damagedFile', values: { file: response.damagedFile } })
      })
      .catch((error) => setNotice({ key: error instanceof ApiError && error.code === 'restart-needed' ? 'restartNeeded' : 'notRunning' }))
      .finally(() => setReady(true))
  }, [])

  useEffect(() => {
    const listen = ({ data }: MessageEvent) => { if (data === 'restored') setWorkReplaced(true) }
    otherTabs.addEventListener('message', listen)
    return () => otherTabs.removeEventListener('message', listen)
  }, [])

  useLayoutEffect(() => {
    document.documentElement.lang = language
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr'
  }, [language])

  const setLanguage = useCallback((next: Language) => {
    showLanguage(next)
    // Saves run one after another so quick switching always ends on the last choice.
    saves.current = saves.current.then(async () => {
      const save = async () => {
        revision.current = (await putSettings({ revision: revision.current, language: next })).revision
      }
      try {
        try {
          await save()
        } catch (error) {
          if (!(error instanceof ApiError && error.code === 'conflict')) throw error
          revision.current = (await getSettings()).settings.revision
          await save()
        }
        setNotice(null)
      } catch (error) {
        if (error instanceof ApiError && error.code === 'damaged') {
          setNotice({ key: 'damagedFile', values: { file: 'settings.json' } })
        } else {
          setNotice({ key: 'saveFailed' })
        }
      }
    })
    return saves.current
  }, [])

  const value = useMemo<I18n>(() => ({
    ready,
    language,
    dataDir,
    notice: workReplaced ? { key: 'workReplaced' } : notice,
    setLanguage,
    t: (key, values = {}) =>
      strings[language][key].replace(/\{(\w+)\}/g, (match, name: string) => String(values[name] ?? match)),
  }), [ready, language, dataDir, notice, workReplaced, setLanguage])

  return <I18nContext value={value}>{children}</I18nContext>
}
