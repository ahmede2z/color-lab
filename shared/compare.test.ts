import { expect, test } from 'vitest'
import { compareRecipes } from './compare.ts'
import { emptyRecipe, type RecipeData } from './records.ts'

const A = '11111111-1111-4111-8111-111111111111', B = '22222222-2222-4222-8222-222222222222'
const recipe = (lines: [string, number | null, string?][], change: Partial<RecipeData> = {}): RecipeData => ({
  ...emptyRecipe('paste'), name: 'R',
  ingredients: lines.map(([name, quantity, id], i) => ({ key: String(i), material: { id: id ?? null, name, supplier: '', code: '' }, role: 'other', quantity, note: '' })),
  ...change,
})
const summary = (a: RecipeData, b: RecipeData) => compareRecipes(a, b).rows.map((r) => [r.name, r.a?.weight ?? null, r.b?.weight ?? null])

test('shows differences in weight and share', () => {
  const { rows, totals } = compareRecipes(recipe([['Base', 940], ['Orange', 60]]), recipe([['Base', 930], ['Orange', 70]]))
  expect(rows[1]).toMatchObject({ name: 'Orange', weightChange: 10 })
  expect(rows[1]!.shareChange).toBeCloseTo(1)
  expect(totals).toEqual({ a: 1000, b: 1000, change: 0 })
})
test('ingredients in only one recipe stay visible', () => {
  expect(summary(recipe([['Base', 1], ['Red', 2]]), recipe([['Blue', 3], ['Base', 1]])))
    .toEqual([['Base', 1, 1], ['Red', 2, null], ['Blue', null, 3]])
})
test('a renamed material still matches; spelling differences match too', () => {
  expect(summary(recipe([['Red old', 1, A]]), recipe([['Red new', 2, A]]))).toEqual([['Red old', 1, 2]])
  expect(summary(recipe([['أحمر ', 1]]), recipe([['احمر', 2, A]]))).toEqual([['أحمر ', 1, 2]])
})
test('different materials with one name do not match', () => {
  expect(summary(recipe([['Red', 1, A]]), recipe([['Red', 2, B]]))).toEqual([['Red', 1, null], ['Red', null, 2]])
})
test('a repeated ingredient keeps both rows', () => {
  expect(summary(recipe([['Base', 1], ['Base', 2]]), recipe([['Base', 3]]))).toEqual([['Base', 1, 3], ['Base', 2, null]])
})
test('compares percentages with weights', () => {
  const percent = recipe([['Base', null], ['Red', 10]], { entry: 'percent', batch: 500, fillKey: '0' })
  expect(summary(percent, recipe([['Base', 450], ['Red', 50]]))).toEqual([['Base', 450, 450], ['Red', 50, 50]])
})
test('unknown weights give no invented difference', () => {
  const { rows } = compareRecipes(recipe([['Red', null]]), recipe([['Red', 5]]))
  expect(rows[0]).toMatchObject({ weightChange: null, shareChange: null })
})
