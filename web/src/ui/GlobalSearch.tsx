import { Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { useI18n } from '../i18n.tsx'

/** Searches everything. Enter opens the results, so typing here never interrupts unsaved work. */
export function GlobalSearch() {
  const { t } = useI18n()
  const navigate = useNavigate()
  const location = useLocation()
  const onResults = location.pathname === '/search'
  const query = onResults ? new URLSearchParams(location.search).get('q') ?? '' : ''
  const [text, setText] = useState(query)
  useEffect(() => { setText(query) }, [query, onResults])

  const show = (value: string) => navigate(`/search?q=${encodeURIComponent(value)}`, { replace: onResults })
  return (
    <form className="search global-search" role="search" onSubmit={(event) => { event.preventDefault(); void show(text) }}>
      <Search size={18} aria-hidden="true" />
      <input
        type="search" dir="auto" aria-label={t('searchAll')} placeholder={t('searchAll')} value={text}
        onChange={(event) => { setText(event.target.value); if (onResults) void show(event.target.value) }}
      />
    </form>
  )
}
