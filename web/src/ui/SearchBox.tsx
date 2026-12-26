import { Search } from 'lucide-react'
import { useSearchParams } from 'react-router'
import { useI18n } from '../i18n.tsx'

/** Keeps filters in the page address, so the Back button returns to the same list. */
export function useFilters() {
  const [params, setParams] = useSearchParams()
  return {
    get: (name: string) => params.get(name) ?? '',
    set: (name: string, value: string) => setParams((current) => {
      if (value) current.set(name, value)
      else current.delete(name)
      return current
    }, { replace: true }),
    clear: () => setParams({}, { replace: true }),
    active: params.size > 0,
  }
}

export function SearchBox({ value, onChange }: { value: string; onChange(value: string): void }) {
  const { t } = useI18n()
  return (
    <div className="search">
      <Search size={18} aria-hidden="true" />
      <input type="search" dir="auto" aria-label={t('search')} placeholder={t('search')} value={value} onChange={(event) => onChange(event.target.value)} />
    </div>
  )
}
