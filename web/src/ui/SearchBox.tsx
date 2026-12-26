import { Search } from 'lucide-react'
import { useSearchParams } from 'react-router'
import { useI18n } from '../i18n.tsx'
import { useAddressValue } from './useAddressValue.ts'

/** Keeps filters in the page address, so the Back button returns to the same list. */
export function useFilters() {
  const [params, setParams] = useSearchParams()
  const { shown, send } = useAddressValue(params.toString())
  const current = new URLSearchParams(shown)

  function show(next: URLSearchParams) {
    send(next.toString())
    setParams(next, { replace: true })
  }
  /** Changes several filters together. An empty text removes a filter. */
  function change(part: Record<string, string>) {
    const next = new URLSearchParams(shown)
    for (const [name, value] of Object.entries(part)) {
      if (value) next.set(name, value)
      else next.delete(name)
    }
    show(next)
  }
  return {
    get: (name: string) => current.get(name) ?? '',
    set: (name: string, value: string) => change({ [name]: value }),
    change,
    clear: () => show(new URLSearchParams()),
    active: current.size > 0,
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
