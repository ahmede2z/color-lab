import { expect, test } from 'vitest'
import { emptyRecipe, recipeSchema, type RecipeData, type Stored } from '../../../shared/records.ts'
import { adjustmentOf, changeUnit, duplicateOf, evaluate, fromDraft, newLine, scaleToBatch, switchBlock, switchEntry, toDraft, type Draft } from './draft.ts'

function draft(quantities: string[], change: Partial<Draft> = {}): Draft {
  return {
    ...toDraft(emptyRecipe('paste')),
    name: 'Mix',
    ingredients: quantities.map((quantity, i) => ({ ...newLine('other'), key: `k${i}`, quantity, material: { id: null, name: `M${i}`, supplier: '', code: '' } })),
    ...change,
  }
}
const quantities = (d: Draft) => d.ingredients.map((line) => line.quantity)
const keys = (problems: { key: string }[]) => problems.map((problem) => problem.key)

test('a recipe survives becoming a draft and back, in both units', () => {
  for (const unit of ['g', 'kg'] as const) {
    const data = fromDraft(draft(['1.1', '٠٫٣'], { unit, batch: '1.4' }))
    expect(data.batch).toBe(unit === 'kg' ? 1400 : 1.4)
    expect(data.ingredients.map((i) => i.quantity)).toEqual(unit === 'kg' ? [1100, 300] : [1.1, 0.3])
    expect(fromDraft(toDraft(data))).toEqual(data)
    expect(recipeSchema.parse(data)).toEqual(data)
  }
})

test('changing the unit changes only how weights look', () => {
  const grams = draft(['940', '60'], { batch: '1000' })
  const kilos = changeUnit(grams, 'kg')
  expect([kilos.batch, ...quantities(kilos)]).toEqual(['1', '0.94', '0.06'])
  expect(fromDraft(kilos).ingredients).toEqual(fromDraft(grams).ingredients)
  expect(quantities(changeUnit(draft(['94'], { entry: 'percent', batch: '1000' }), 'kg'))).toEqual(['94'])
  expect(quantities(changeUnit(draft(['1,5']), 'kg'))).toEqual(['1,5'])
})

test('weights become percentages and return unchanged', () => {
  const start = draft(['100', '200', '400', ''])
  const percent = switchEntry(start, 'percent')
  expect(percent).toMatchObject({ entry: 'percent', batch: '700' })
  expect(evaluate(percent).calculation.status).toBe('match')
  expect(quantities(switchEntry(percent, 'weight'))).toEqual(['100', '200', '400', ''])
})

test('a filling ingredient becomes a typed weight', () => {
  const percent = draft(['', '6'], { entry: 'percent', batch: '500', fillKey: 'k0' })
  const weight = switchEntry(percent, 'weight')
  expect(quantities(weight)).toEqual(['470', '30'])
  expect(weight.fillKey).toBeNull()
})

test('switching is stopped when it would change the recipe', () => {
  expect(switchBlock(draft(['90'], { batch: '100' }), 'percent')).toBe('switchNeedsMatch')
  expect(switchBlock(draft(['abc']), 'percent')).toBe('switchNeedsFix')
  expect(switchBlock(draft(['90'], { entry: 'percent' }), 'weight')).toBe('switchNeedsBatch')
  expect(switchBlock(draft(['', '120'], { entry: 'percent', batch: '10', fillKey: 'k0' }), 'weight')).toBe('switchNeedsFix')
  expect(switchBlock(draft([]), 'percent')).toBeNull()
})

test('scaling keeps the proportions and reaches the batch', () => {
  const scaled = scaleToBatch(draft(['47', '3', ''], { batch: '1000' }))
  expect(quantities(scaled)).toEqual(['940', '60', ''])
  expect(evaluate(scaled).calculation.status).toBe('match')
})

test('problems that stop saving', () => {
  expect(keys(evaluate(draft(['1'], { name: ' ' })).errors)).toEqual(['needName'])
  const bad = evaluate(draft(['1,500', '-1', '5']))
  expect(keys(bad.errors)).toEqual(['fixQuantities'])
  expect([...bad.badLines]).toEqual(['k0', 'k1'])
  for (const batch of ['0', '-5', 'x']) expect(keys(evaluate(draft(['1'], { batch })).errors)).toEqual(['fixBatch'])
  expect(keys(evaluate(draft(['', '101'], { entry: 'percent', batch: '10', fillKey: 'k0' })).errors)).toEqual(['overfilled'])
})

test('problems that only warn', () => {
  expect(evaluate(draft(['940', '60'], { batch: '1000' }))).toMatchObject({ errors: [], warnings: [] })
  expect(keys(evaluate(draft([])).warnings)).toEqual(['noIngredients'])
  expect(keys(evaluate(draft(['90', ''], { batch: '100' })).warnings)).toEqual(['missingQuantity', 'totalMismatch'])
  expect(keys(evaluate(draft(['100'], { entry: 'percent' })).warnings)).toEqual(['missingBatch'])
  const unnamed = draft(['5'])
  unnamed.ingredients[0]!.material.name = ''
  expect(keys(evaluate(unnamed).warnings)).toEqual(['missingIngredientName'])
})

test('blank rows are not saved', () => {
  const start = draft(['5'])
  start.ingredients.push(newLine('other'))
  expect(evaluate(start).warnings).toEqual([])
  expect(fromDraft(start).ingredients).toHaveLength(1)
})

test('a duplicate points to its original and leaves its reference and results behind', () => {
  const original: Stored<RecipeData> = {
    ...fromDraft(draft(['5'], { reference: 'R-1', results: [{ key: 'r', date: '2026-12-26', text: 'Good' }] })),
    id: '6f1c1e0e-7d5c-4d39-9a51-0b8f3c1a2b3c', revision: 4, createdAt: '2026-12-26T10:00:00.000Z', updatedAt: '2026-12-26T10:00:00.000Z',
  }
  const copy = duplicateOf(original, 'Mix (copy)')
  expect(copy).toMatchObject({ name: 'Mix (copy)', reference: '', results: [], origin: { id: original.id, revision: 4, name: 'Mix' } })
  expect(recipeSchema.strict().safeParse(fromDraft(copy)).success).toBe(true)
  expect(original.reference).toBe('R-1')
})

test('adjusting for another fabric keeps the original fabric on record', () => {
  const original: Stored<RecipeData> = {
    ...fromDraft(draft(['5'], { fabric: { id: null, name: 'Cotton' } })),
    id: '6f1c1e0e-7d5c-4d39-9a51-0b8f3c1a2b3c', revision: 2, createdAt: '2026-12-26T10:00:00.000Z', updatedAt: '2026-12-26T10:00:00.000Z',
  }
  const adjusted = adjustmentOf(original, 'Mix 2')
  expect(adjusted).toMatchObject({ fabric: { id: null, name: '' }, origin: { revision: 2 }, adjustment: { fromFabric: 'Cotton', change: '', reason: '' } })
  expect(keys(evaluate(adjusted).warnings)).toEqual(['adjustmentFabric', 'adjustmentChange'])
  const saved = { ...original, ...fromDraft(adjusted) }
  expect(duplicateOf(saved, 'x').adjustment).toBeNull()
})

test('a small dose survives scaling and switching', () => {
  expect(quantities(scaleToBatch(draft(['1000', '0.01'], { batch: '1' })))).toEqual(['0.99999', '0.0000099999'])
  expect(quantities(switchEntry(draft(['99.9999', '0.0001'], { entry: 'percent', batch: '10' }), 'weight'))).toEqual(['9.99999', '0.00001'])
  expect(quantities(scaleToBatch(draft(['47', '3'], { batch: '1000' })))).toEqual(['940', '60'])
})

test('a very small saved share opens with all its digits', () => {
  const data = fromDraft(draft(['0.00000123456'], { entry: 'percent', batch: '10' }))
  expect(quantities(toDraft(data))).toEqual(['0.00000123456'])
})
