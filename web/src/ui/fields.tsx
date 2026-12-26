import { useId, useState, type ReactNode } from 'react'
import { searchKey } from '../../../shared/search.ts'
import type { HelpKey } from '../help.ts'
import { Help } from './Help.tsx'

type FieldProps = { label: string; help?: HelpKey; hint?: ReactNode; wide?: boolean; children(id: string): ReactNode }

export function Field({ label, help, hint, wide, children }: FieldProps) {
  const id = useId()
  return (
    <div className={wide ? 'field wide' : 'field'}>
      <div className="field-label"><label htmlFor={id}>{label}</label>{help && <Help of={help} />}</div>
      {children(id)}
      {hint && <div className="hint">{hint}</div>}
    </div>
  )
}

type TextProps = {
  label: string
  help?: HelpKey
  value: string
  onChange(value: string): void
  hint?: ReactNode
  multiline?: boolean
  suggestions?: string[]
}

export function TextField({ label, help, value, onChange, hint, multiline, suggestions }: TextProps) {
  return (
    <Field label={label} help={help} hint={hint} wide={multiline}>
      {(id) => multiline
        ? <textarea id={id} dir="auto" rows={3} value={value} onChange={(event) => onChange(event.target.value)} />
        : <SuggestInput id={id} value={value} onChange={onChange} options={suggestions} />}
    </Field>
  )
}

/** A text box with suggestions. Anything may be typed. */
export function SuggestInput({ id, value, onChange, options = [], ...rest }: {
  id?: string
  value: string
  onChange(value: string): void
  options?: string[]
  'aria-label'?: string
}) {
  const listId = useId()
  const unique = [...new Set(options.filter((option) => option.trim() !== ''))]
  return (
    <>
      <input
        id={id} type="text" dir="auto" autoComplete="off" value={value}
        list={unique.length > 0 ? listId : undefined}
        onChange={(event) => onChange(event.target.value)} {...rest}
      />
      {unique.length > 0 && <datalist id={listId}>{unique.map((option) => <option key={option} value={option} />)}</datalist>}
    </>
  )
}

/**
 * A text box whose built-in choices are stored as fixed codes and shown in the current language.
 * The user's own wording is stored exactly as typed.
 */
export function ChoiceField({ label, help, value, onChange, choices, used }: {
  label: string
  help?: HelpKey
  value: string
  onChange(value: string): void
  choices: { value: string; label: string }[]
  used: string[]
}) {
  const [typed, setTyped] = useState('')
  const toValue = (text: string) => choices.find((choice) => searchKey(choice.label) === searchKey(text))?.value ?? text
  const toLabel = (stored: string) => choices.find((choice) => choice.value === stored)?.label ?? stored
  return (
    <TextField
      label={label} help={help}
      // While typing, keep the user's own spelling even when it already names a built-in choice.
      value={toValue(typed) === value ? typed : toLabel(value)}
      onChange={(text) => { setTyped(text); onChange(toValue(text)) }}
      suggestions={[...choices.map((choice) => choice.label), ...used.map(toLabel)]}
    />
  )
}
