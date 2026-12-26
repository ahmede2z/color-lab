import { calculate, type Calculation, type Entry } from '../../../shared/calculate.ts'
import { decimalsFor, plainNumber, readNumber } from '../../../shared/numbers.ts'
import { recipeSchema, type Ingredient, type RecipeData, type Role, type Stored } from '../../../shared/records.ts'
import type { StringKey } from '../strings.ts'

/** An ingredient while it is being edited. Its quantity stays exactly as typed. */
export type DraftLine = Omit<Ingredient, 'quantity'> & { quantity: string }
export type Draft = Omit<RecipeData, 'ingredients' | 'batch'> & { ingredients: DraftLine[]; batch: string }
export type Unit = RecipeData['unit']

export type Evaluation = {
  calculation: Calculation
  badLines: Set<string>
  badBatch: boolean
  /** Problems that stop saving. */
  errors: { key: StringKey }[]
  /** Problems the user may accept. */
  warnings: { key: StringKey }[]
}

const gramsPer = (unit: Unit) => (unit === 'kg' ? 1000 : 1)
/** Writes a calculated or saved quantity with at least `least` decimals, and more if a small dose needs them. */
const quantityText = (value: number, least: number) => plainNumber(value, decimalsFor(value, least, 6))
const weightText = (grams: number, unit: Unit, decimals = 4) =>
  quantityText(grams / gramsPer(unit), unit === 'kg' ? decimals + 3 : decimals)
/** Removes binary noise such as 1100.0000000000002. */
const tidy = (value: number) => Number(value.toFixed(9))

export const newLine = (role: Role): DraftLine => ({
  key: crypto.randomUUID(),
  material: { id: null, name: '', supplier: '', code: '' },
  role,
  quantity: '',
  note: '',
})

export function toDraft(recipe: RecipeData): Draft {
  const { unit, entry } = recipe
  // Parsing drops the stored id and dates.
  const data = recipeSchema.extend({ name: recipeSchema.shape.reference }).parse(recipe)
  return {
    ...data,
    batch: recipe.batch === null ? '' : weightText(recipe.batch, unit, 9),
    ingredients: recipe.ingredients.map((line) => ({
      ...line,
      quantity: line.quantity === null ? '' : entry === 'weight' ? weightText(line.quantity, unit, 9) : quantityText(line.quantity, 10),
    })),
  }
}

const readWeight = (text: string, unit: Unit) => {
  const value = readNumber(text)
  return value === null ? null : tidy(value * gramsPer(unit))
}
const readQuantity = (draft: Draft, line: DraftLine) =>
  draft.entry === 'weight' ? readWeight(line.quantity, draft.unit) : readNumber(line.quantity)

const isBlank = (draft: Draft, line: DraftLine) =>
  line.key !== draft.fillKey && [line.material.name, line.quantity, line.note].every((text) => text.trim() === '')
const isUsable = (value: number | null) => value === null || value >= 0 // false for NaN

export function fromDraft(draft: Draft): RecipeData {
  return {
    ...draft,
    batch: readWeight(draft.batch, draft.unit),
    ingredients: draft.ingredients
      .filter((line) => !isBlank(draft, line))
      .map((line) => ({ ...line, quantity: line.key === draft.fillKey ? null : readQuantity(draft, line) })),
  }
}

export function evaluate(draft: Draft): Evaluation {
  const { entry, fillKey } = draft
  const lines = draft.ingredients.map((line) => ({
    key: line.key,
    quantity: line.key === fillKey ? null : readQuantity(draft, line),
  }))
  const badLines = new Set(lines.filter((line) => !isUsable(line.quantity)).map((line) => line.key))
  const batch = readWeight(draft.batch, draft.unit)
  const badBatch = batch !== null && !(batch > 0)
  const calculation = calculate({
    entry,
    fillKey,
    batch: badBatch ? null : batch,
    lines: lines.map((line) => (badLines.has(line.key) ? { ...line, quantity: null } : line)),
  })

  const used = draft.ingredients.filter((line) => !isBlank(draft, line))
  const problems = (checks: [boolean, StringKey][]) => checks.filter(([found]) => found).map(([, key]) => ({ key }))
  return {
    calculation,
    badLines,
    badBatch,
    errors: problems([
      [draft.name.trim() === '', 'needName'],
      [badLines.size > 0, 'fixQuantities'],
      [badBatch, 'fixBatch'],
      [calculation.status === 'overfilled', 'overfilled'],
    ]),
    warnings: problems([
      [used.length === 0, 'noIngredients'],
      [used.some((line) => line.material.name.trim() === ''), 'missingIngredientName'],
      [used.some((line) => line.key !== fillKey && line.quantity.trim() === ''), 'missingQuantity'],
      [entry === 'percent' && used.length > 0 && batch === null, 'missingBatch'],
      [calculation.status === 'mismatch', 'totalMismatch'],
      [draft.adjustment !== null && draft.fabric.name.trim() === '', 'adjustmentFabric'],
      [draft.adjustment?.change.trim() === '', 'adjustmentChange'],
    ]),
  }
}

const withQuantities = (draft: Draft, write: (line: DraftLine, index: number) => string): DraftLine[] =>
  draft.ingredients.map((line, index) => ({ ...line, quantity: write(line, index) }))

/** Says why the entry mode cannot change right now without changing the recipe. */
export function switchBlock(draft: Draft, entry: Entry): StringKey | null {
  if (entry === draft.entry) return null
  const { badBatch, badLines, calculation } = evaluate(draft)
  if (badBatch || badLines.size > 0 || calculation.status === 'overfilled') return 'switchNeedsFix'
  if (calculation.status === 'empty') return null
  if (entry === 'percent') return calculation.status === 'mismatch' ? 'switchNeedsMatch' : null
  return draft.batch.trim() === '' ? 'switchNeedsBatch' : null
}

export function switchEntry(draft: Draft, entry: Entry): Draft {
  if (entry === draft.entry || switchBlock(draft, entry)) return draft
  const { lines, status, totalWeight } = evaluate(draft).calculation
  if (status === 'empty') return { ...draft, entry, fillKey: null }
  if (entry === 'percent') {
    return {
      ...draft,
      entry,
      batch: draft.batch.trim() === '' ? weightText(totalWeight!, draft.unit) : draft.batch,
      ingredients: withQuantities(draft, (_, i) => (lines[i]!.share === null ? '' : quantityText(lines[i]!.share!, 8))),
    }
  }
  return {
    ...draft,
    entry,
    fillKey: null,
    ingredients: withQuantities(draft, (_, i) => (lines[i]!.weight === null ? '' : weightText(lines[i]!.weight!, draft.unit))),
  }
}

export function changeUnit(draft: Draft, unit: Unit): Draft {
  const convert = (text: string) => {
    const grams = readWeight(text, draft.unit)
    return grams === null || Number.isNaN(grams) ? text : weightText(grams, unit, 9)
  }
  return {
    ...draft,
    unit,
    batch: convert(draft.batch),
    ingredients: draft.entry === 'weight' ? withQuantities(draft, (line) => convert(line.quantity)) : draft.ingredients,
  }
}

/** Multiplies every typed weight so the total becomes the desired batch. */
export function scaleToBatch(draft: Draft): Draft {
  const batch = readWeight(draft.batch, draft.unit)
  const { lines, totalWeight } = evaluate(draft).calculation
  if (draft.entry !== 'weight' || !batch || !totalWeight) return draft
  return {
    ...draft,
    ingredients: withQuantities(draft, (line, i) =>
      lines[i]!.weight === null ? line.quantity : weightText((lines[i]!.weight! * batch) / totalWeight, draft.unit)),
  }
}

/** A new, unsaved recipe based on a saved one. The reference number and results belong to the original. */
export function duplicateOf(original: Stored<RecipeData>, name: string): Draft {
  const { id, revision } = original
  return { ...toDraft(original), name, reference: '', results: [], origin: { id, revision, name: original.name }, adjustment: null }
}

/** A new, unsaved recipe that adapts a saved one to another fabric. The new fabric is left for the user to choose. */
export function adjustmentOf(original: Stored<RecipeData>, name: string): Draft {
  return {
    ...duplicateOf(original, name),
    fabric: { id: null, name: '' },
    adjustment: { fromFabric: original.fabric.name, change: '', reason: '' },
  }
}
