import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { findLinked, recordTitle, type Link as RecordLink } from '../../../shared/links.ts'
import type { HelpKey } from '../help.ts'
import { useI18n } from '../i18n.tsx'
import { TextField } from './fields.tsx'

type Linkable = { id: string; code?: string; name?: string }

/** A text box that connects to a saved record when the text matches one, and offers to save it when it does not. */
export function LinkField<T extends Linkable>({ label, help, value, onChange, records, address, suggestions, hint, addLabel, onAdd, show }: {
  label: string
  help?: HelpKey
  value: RecordLink
  onChange(value: RecordLink): void
  records: T[]
  address: string
  suggestions: string[]
  hint?: string
  addLabel: string
  /** Saves the typed text as a new record. */
  onAdd(text: string): Promise<T>
  show?(record: T): ReactNode
}) {
  const { t } = useI18n()
  const [problem, setProblem] = useState(false)
  const [adding, setAdding] = useState(false)
  const linked = findLinked(value, records)

  async function add() {
    setAdding(true)
    setProblem(false)
    try {
      onChange({ id: (await onAdd(value.name)).id, name: value.name })
    } catch {
      setProblem(true)
    }
    setAdding(false)
  }

  return (
    <TextField
      label={label} help={help} value={value.name} suggestions={[...records.map(recordTitle), ...suggestions]}
      onChange={(name) => onChange({ id: findLinked({ id: null, name }, records)?.id ?? null, name })}
      hint={linked ? <span className="linked">{show?.(linked)}<Link to={`${address}/${linked.id}`}>{t('open')}</Link></span>
        : value.name.trim() !== '' && !value.id ? (
          <>
            <button className="text-button" disabled={adding} onClick={add}>{addLabel}</button>
            {problem && <span role="alert"> {t('addFailed')}</span>}
          </>
        ) : hint}
    />
  )
}
