import { useI18n } from '../i18n.tsx'
import { Field } from './fields.tsx'

/** Returns `#rrggbb`, null when blank, or undefined when the text is not a color. */
export function readColor(text: string): string | null | undefined {
  const typed = text.trim().replace(/^#/, '').toLowerCase()
  return typed === '' ? null : /^[0-9a-f]{6}$/.test(typed) ? `#${typed}` : undefined
}

export function Swatch({ color, large }: { color: string | null; large?: boolean }) {
  return <span className={`swatch ${large ? 'large' : ''} ${color ? '' : 'blank'}`} style={color ? { backgroundColor: color } : undefined} aria-hidden="true" />
}

export function ColorField({ value, onChange }: { value: string; onChange(value: string): void }) {
  const { t } = useI18n()
  const color = readColor(value)
  return (
    <Field label={t('screenColor')} help="screenColor" hint={t('screenColorHint')}>
      {(id) => (
        <div className="color-field">
          <Swatch large color={color ?? null} />
          <input
            id={id} type="text" dir="ltr" autoComplete="off" placeholder="#RRGGBB" value={value}
            aria-invalid={color === undefined} onChange={(event) => onChange(event.target.value)}
          />
          <label className="button small color-picker">
            {t('chooseColor')}
            <input type="color" value={color ?? '#ffffff'} onChange={(event) => onChange(event.target.value.toUpperCase())} />
          </label>
          {value !== '' && <button className="button small" onClick={() => onChange('')}>{t('clearColor')}</button>}
        </div>
      )}
    </Field>
  )
}
