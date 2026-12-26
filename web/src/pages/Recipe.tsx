import { ExternalLink, Plus, X } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import type { Calculation } from '../../../shared/calculate.ts'
import { emptyRecipe, roles, type MaterialData, type RecipeData, type RecipeKind, type Role, type Stored } from '../../../shared/records.ts'
import { getRecord, listRecords } from '../api.ts'
import { useI18n } from '../i18n.tsx'
import { pasteChoices, roleFor, roleNames } from '../labels.ts'
import { changeUnit, duplicateOf, evaluate, fromDraft, newLine, scaleToBatch, switchBlock, switchEntry, toDraft, type Draft, type DraftLine, type Unit } from '../recipe/draft.ts'
import { Dialog } from '../ui/Dialog.tsx'
import { ChoiceField, Field, SuggestInput, TextField } from '../ui/fields.tsx'
import { LoadStatus } from '../ui/Status.tsx'
import { RecordHeader, useRecordForm } from '../ui/useRecordForm.tsx'
import { useLoad } from '../useLoad.ts'

type MaterialChoice = { label: string; record: Stored<MaterialData>; supplier: string }

export function RecipePage({ id, kind = 'color' }: { id: string | null; kind?: RecipeKind }) {
  const [params] = useSearchParams()
  const from = id ? null : params.get('from')
  const load = useLoad(() => Promise.all([
    id ? getRecord('recipes', id) : null,
    from ? getRecord('recipes', from) : null,
    listRecords('recipes'), listRecords('materials'), listRecords('suppliers'),
  ]), from ?? '')
  if (!load.data) return <LoadStatus load={load} />
  const [record, original, recipes, materials, suppliers] = load.data

  const nameCount = Map.groupBy(materials.records, (material) => material.name)
  const choices = materials.records.map((material): MaterialChoice => ({
    record: material,
    supplier: suppliers.records.find((supplier) => supplier.id === material.supplierId)?.name ?? '',
    // Two materials may share a name, so the code tells them apart.
    label: nameCount.get(material.name)!.length > 1 && material.code ? `${material.name} (${material.code})` : material.name,
  }))
  return <RecipeForm key={from} kind={kind} record={record} original={original} recipes={recipes.records} choices={choices} />
}

type Props = {
  kind: RecipeKind
  record: Stored<RecipeData> | null
  original: Stored<RecipeData> | null
  recipes: Stored<RecipeData>[]
  choices: MaterialChoice[]
}

function RecipeForm({ kind, record, original, recipes, choices }: Props) {
  const { t } = useI18n()
  const navigate = useNavigate()
  const [tried, setTried] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [initial] = useState((): Draft => {
    if (record) return toDraft(record)
    if (original) return duplicateOf(original, t('copyName', { name: original.name }))
    return { ...toDraft(emptyRecipe(kind)), ingredients: [newLine(kind === 'paste' ? 'base' : 'colorant')] }
  })
  const form = useRecordForm({
    collection: 'recipes', address: '/recipes', record, initial, toData: fromDraft, startsUnsaved: original !== null,
  })
  const { draft, change, setDraft } = form
  const { badBatch, badLines, calculation, errors, warnings } = evaluate(draft)
  const isPaste = draft.kind === 'paste'

  function trySave() {
    setTried(true)
    if (errors.length > 0) return
    if (warnings.length > 0) setConfirming(true)
    else void form.save()
  }

  const usedNames = (read: (recipe: RecipeData) => string) => recipes.map(read)
  const link = (name: string) => ({ id: null, name })
  const pasteRecipes = recipes.filter((recipe) => recipe.kind === 'paste')
  const pasteStillExists = pasteRecipes.some((recipe) => recipe.id === draft.linkedPaste.id)

  return (
    <>
      <RecordHeader
        form={form} title={t(isPaste ? 'newPaste' : 'newFormulation')} onSave={trySave}
        errors={tried ? errors.map((error) => error.key) : []}
      >
        {form.saved && (
          <button className="button" onClick={() => navigate(`/${isPaste ? 'paste' : 'formulation'}/new?from=${form.saved!.id}`)}>
            {t('duplicate')}
          </button>
        )}
      </RecordHeader>
      {form.saved && <p className="lead">{t(isPaste ? 'kindPaste' : 'kindColor')} · {t('version', { revision: form.saved.revision })}</p>}
      {draft.origin && (
        <p className="lead">
          {t('copiedFrom')}{' '}
          <Link to={`/recipes/${draft.origin.id}`}><bdi>{t('originVersion', draft.origin)}</bdi></Link>
        </p>
      )}

      <div className="fields">
        <TextField label={t('name')} value={draft.name} onChange={(name) => change({ name })} />
        <TextField label={t('reference')} value={draft.reference} onChange={(reference) => change({ reference })} />
        <TextField
          label={t('target')} value={draft.target.name} onChange={(name) => change({ target: link(name) })}
          suggestions={usedNames((recipe) => recipe.target.name)} hint={t('targetHint')}
        />
        <TextField
          label={t('fabric')} value={draft.fabric.name} onChange={(name) => change({ fabric: link(name) })}
          suggestions={usedNames((recipe) => recipe.fabric.name)}
        />
        <ChoiceField
          label={t('pasteType')} value={draft.pasteType} onChange={(pasteType) => change({ pasteType })}
          choices={pasteChoices(t)} used={usedNames((recipe) => recipe.pasteType)}
        />
        {!isPaste && (
          <Field
            label={t('linkedPaste')}
            hint={pasteStillExists && <Link to={`/recipes/${draft.linkedPaste.id}`}>{t('open')}</Link>}
          >
            {(id) => (
              <select
                id={id} value={draft.linkedPaste.id ?? ''}
                onChange={(event) => {
                  const chosen = pasteRecipes.find((recipe) => recipe.id === event.target.value)
                  change({ linkedPaste: { id: chosen?.id ?? null, name: chosen?.name ?? '' } })
                }}
              >
                <option value="">{t('none')}</option>
                {draft.linkedPaste.id && !pasteStillExists && <option value={draft.linkedPaste.id}>{draft.linkedPaste.name}</option>}
                {pasteRecipes.map((recipe) => <option key={recipe.id} value={recipe.id}>{recipe.name}</option>)}
              </select>
            )}
          </Field>
        )}
        <TextField label={t('application')} value={draft.application} onChange={(application) => change({ application })} />
      </div>

      <section>
        <h2>{t('ingredients')}</h2>
        <EntrySettings draft={draft} badBatch={badBatch} onChange={setDraft} />
        <Ingredients draft={draft} calculation={calculation} badLines={badLines} choices={choices} onChange={setDraft} />
      </section>

      <section>
        <div className="fields">
          <TextField multiline label={t('preparationNotes')} value={draft.preparationNotes} onChange={(preparationNotes) => change({ preparationNotes })} />
        </div>
      </section>

      <Results draft={draft} onChange={change} />

      {confirming && (
        <Dialog
          title={t('checkBeforeSaving')} confirm={t('saveAnyway')} cancel={t('goBack')}
          onCancel={() => setConfirming(false)}
          onConfirm={() => { setConfirming(false); void form.save() }}
        >
          <ul>{warnings.map(({ key }) => <li key={key}>{t(key)}</li>)}</ul>
        </Dialog>
      )}
    </>
  )
}

function EntrySettings({ draft, badBatch, onChange }: { draft: Draft; badBatch: boolean; onChange(draft: Draft): void }) {
  const { t } = useI18n()
  const other = draft.entry === 'weight' ? 'percent' : 'weight'
  const blocked = switchBlock(draft, other)
  return (
    <>
      <div className="entry-settings">
        <fieldset>
          <legend>{t('enterAs')}</legend>
          {(['weight', 'percent'] as const).map((entry) => (
            <label key={entry}>
              <input
                type="radio" name="entry" checked={draft.entry === entry} disabled={entry === other && blocked !== null}
                onChange={() => onChange(switchEntry(draft, entry))}
              />
              {t(entry === 'weight' ? 'weight' : 'percentage')}
            </label>
          ))}
        </fieldset>
        <Field label={t('batch')}>
          {(id) => (
            <input
              id={id} className="number" type="text" inputMode="decimal" autoComplete="off" dir="ltr"
              value={draft.batch} aria-invalid={badBatch} onChange={(event) => onChange({ ...draft, batch: event.target.value })}
            />
          )}
        </Field>
        <Field label={t('unit')}>
          {(id) => (
            <select id={id} value={draft.unit} onChange={(event) => onChange(changeUnit(draft, event.target.value as Unit))}>
              <option value="g">{t('gram')}</option>
              <option value="kg">{t('kilogram')}</option>
            </select>
          )}
        </Field>
      </div>
      {blocked && <p className="hint">{t(blocked)}</p>}
    </>
  )
}

/** Weights to 0.01 g and shares to 0.001%. A true minus sign is not needed: differences are worded. */
const formatWeight = (grams: number, unit: Unit) =>
  unit === 'g'
    ? `${grams.toFixed(2)} g`
    : `${(grams / 1000).toLocaleString('en-US', { useGrouping: false, minimumFractionDigits: 3, maximumFractionDigits: 5 })} kg`
const formatShare = (share: number) => `${share.toFixed(3)} %`

function Ingredients({ draft, calculation, badLines, choices, onChange }: {
  draft: Draft
  calculation: Calculation
  badLines: Set<string>
  choices: MaterialChoice[]
  onChange(draft: Draft): void
}) {
  const { t } = useI18n()
  const byWeight = draft.entry === 'weight'
  const changeLine = (key: string, part: Partial<DraftLine>) =>
    onChange({ ...draft, ingredients: draft.ingredients.map((line) => (line.key === key ? { ...line, ...part } : line)) })

  function chooseMaterial(line: DraftLine, text: string) {
    const choice = choices.find(({ label }) => label === text)
    if (!choice) return changeLine(line.key, { material: { id: null, name: text, supplier: '', code: '' } })
    const { id, name, code, category } = choice.record
    changeLine(line.key, {
      material: { id, name, code, supplier: choice.supplier },
      role: category ? roleFor(category) : line.role,
    })
  }

  const calculated = (value: string) => <span className="calculated" dir="ltr">{value}</span>
  const quantityInput = (line: DraftLine) => (
    <input
      className="number" type="text" inputMode="decimal" autoComplete="off" dir="ltr"
      aria-label={t(byWeight ? 'weight' : 'share')} aria-invalid={badLines.has(line.key)}
      value={line.quantity} onChange={(event) => changeLine(line.key, { quantity: event.target.value })}
    />
  )
  const columnTitle = (name: 'weight' | 'share', isTyped: boolean, unit: string) => (
    <th>{t(name)} (<bdi>{unit}</bdi>){!isTyped && <small>{t('calculated')}</small>}</th>
  )

  return (
    <>
      <table className="ingredients">
        <thead>
          <tr>
            <th>{t('ingredient')}</th><th>{t('role')}</th>
            {columnTitle('weight', byWeight, draft.unit)}
            {columnTitle('share', !byWeight, '%')}
            <th>{t('note')}</th><th />
          </tr>
        </thead>
        <tbody>
          {draft.ingredients.map((line, index) => {
            const result = calculation.lines[index]!
            const fills = !byWeight && line.key === draft.fillKey
            return (
              <tr key={line.key}>
                <td data-label={t('ingredient')}>
                  <div className="with-link">
                    <SuggestInput
                      aria-label={t('ingredient')} value={line.material.name} options={choices.map((choice) => choice.label)}
                      onChange={(text) => chooseMaterial(line, text)}
                    />
                    {choices.some(({ record }) => record.id === line.material.id) && (
                      <Link to={`/materials/${line.material.id}`} aria-label={`${t('open')} ${line.material.name}`}><ExternalLink size={16} aria-hidden="true" /></Link>
                    )}
                  </div>
                  {(line.material.code || line.material.supplier) && (
                    <small><bdi>{[line.material.code, line.material.supplier].filter(Boolean).join(' · ')}</bdi></small>
                  )}
                </td>
                <td data-label={t('role')}>
                  <select aria-label={t('role')} value={line.role} onChange={(event) => changeLine(line.key, { role: event.target.value as Role })}>
                    {roles.map((role) => <option key={role} value={role}>{t(roleNames[role])}</option>)}
                  </select>
                </td>
                <td data-label={t('weight')}>
                  {byWeight ? quantityInput(line) : calculated(result.weight === null ? '–' : formatWeight(result.weight, draft.unit))}
                </td>
                <td data-label={t('share')}>
                  {byWeight || fills ? calculated(result.share === null ? '–' : formatShare(result.share)) : quantityInput(line)}
                  {!byWeight && (
                    <button
                      className="text-button" aria-pressed={fills}
                      onClick={() => onChange({ ...draft, fillKey: fills ? null : line.key })}
                    >{t(fills ? 'fillsRest' : 'fillRest')}</button>
                  )}
                </td>
                <td data-label={t('note')}>
                  <input type="text" dir="auto" aria-label={t('note')} value={line.note} onChange={(event) => changeLine(line.key, { note: event.target.value })} />
                </td>
                <td>
                  <button
                    className="icon-button" aria-label={`${t('removeIngredient')} ${line.material.name}`.trim()}
                    onClick={() => onChange({
                      ...draft,
                      fillKey: draft.fillKey === line.key ? null : draft.fillKey,
                      ingredients: draft.ingredients.filter((other) => other.key !== line.key),
                    })}
                  ><X size={18} aria-hidden="true" /></button>
                </td>
              </tr>
            )
          })}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row" colSpan={2}>{t('total')}</th>
            <td data-label={t('weight')}>{calculated(calculation.totalWeight ? formatWeight(calculation.totalWeight, draft.unit) : '–')}</td>
            <td data-label={t('share')}>{calculated(calculation.totalShare === null ? '–' : formatShare(calculation.totalShare))}</td>
            <td colSpan={2} />
          </tr>
        </tfoot>
      </table>
      <div className="ingredient-actions">
        <button className="button small" onClick={() => onChange({ ...draft, ingredients: [...draft.ingredients, newLine('colorant')] })}>
          <Plus size={18} aria-hidden="true" />{t('addIngredient')}
        </button>
        <TotalCheck draft={draft} calculation={calculation} />
        {byWeight && calculation.status === 'mismatch' && (
          <button className="button small" onClick={() => onChange(scaleToBatch(draft))}>{t('scale')}</button>
        )}
      </div>
    </>
  )
}

function TotalCheck({ draft, calculation: { status, difference } }: { draft: Draft; calculation: Calculation }) {
  const { t } = useI18n()
  const text = () => {
    if (status === 'match') return t('totalMatch')
    if (status === 'open') return t('totalOpen')
    if (status === 'empty') return t('totalEmpty')
    if (status === 'overfilled') return t('overfilled')
    const size = Math.abs(difference!)
    const amount = draft.entry === 'weight' ? formatWeight(size, draft.unit) : formatShare(size)
    // Isolating the amount keeps "10.00 g" in the right order inside Arabic text.
    return t(difference! < 0 ? 'totalLess' : 'totalMore', { amount: `\u2068${amount}\u2069` })
  }
  const tone = status === 'match' ? 'good' : status === 'mismatch' || status === 'overfilled' ? 'attention' : ''
  return <p data-testid="total-check" className={`total-check ${tone}`}>{text()}</p>
}

function Results({ draft, onChange }: { draft: Draft; onChange(part: Partial<Draft>): void }) {
  const { t } = useI18n()
  const changeResult = (key: string, part: { date?: string; text?: string }) =>
    onChange({ results: draft.results.map((result) => (result.key === key ? { ...result, ...part } : result)) })
  // The Swedish date format is the one date boxes use: 2026-12-26, in local time.
  const today = () => new Date().toLocaleDateString('sv-SE')
  return (
    <section>
      <h2>{t('results')}</h2>
      <p className="hint">{t('resultsHint')}</p>
      {draft.results.map((result) => (
        <div className="result" key={result.key}>
          <Field label={t('date')}>
            {(id) => <input id={id} type="date" value={result.date} onChange={(event) => changeResult(result.key, { date: event.target.value })} />}
          </Field>
          <TextField multiline label={t('result')} value={result.text} onChange={(text) => changeResult(result.key, { text })} />
          <button
            className="icon-button" aria-label={t('removeResult')}
            onClick={() => onChange({ results: draft.results.filter((other) => other.key !== result.key) })}
          ><X size={18} aria-hidden="true" /></button>
        </div>
      ))}
      <button
        className="button small"
        onClick={() => onChange({ results: [...draft.results, { key: crypto.randomUUID(), date: today(), text: '' }] })}
      ><Plus size={18} aria-hidden="true" />{t('addResult')}</button>
    </section>
  )
}
