import { expect, test } from 'vitest'
import { calculate, type CalculationInput } from './calculate.ts'

const run = (entry: 'weight' | 'percent', batch: number | null, quantities: (number | null)[], fill?: number) => {
  const input: CalculationInput = {
    entry, batch, fillKey: fill === undefined ? null : String(fill),
    lines: quantities.map((quantity, index) => ({ key: String(index), quantity })),
  }
  const result = calculate(input)
  return { ...result, weights: result.lines.map((l) => l.weight), shares: result.lines.map((l) => l.share) }
}

test('weights give shares and a total', () => {
  expect(run('weight', 1000, [940, 60])).toMatchObject({ shares: [94, 6], totalWeight: 1000, totalShare: 100, status: 'match' })
})
test('weights without a batch are fine', () => {
  expect(run('weight', null, [30, 10])).toMatchObject({ shares: [75, 25], totalWeight: 40, difference: null, status: 'open' })
})
test('a different batch is a mismatch and changes no weight', () => {
  expect(run('weight', 1000, [900, 60])).toMatchObject({ weights: [900, 60], difference: -40, status: 'mismatch' })
})
test('0.01 g still matches and 0.02 g does not', () => {
  expect(run('weight', 100, [50, 49.99]).status).toBe('match')
  expect(run('weight', 100, [50, 49.98]).status).toBe('mismatch')
})
test('no total means no shares', () => {
  expect(run('weight', 100, [0, null])).toMatchObject({ shares: [null, null], totalWeight: 0, totalShare: null, status: 'empty' })
  expect(run('percent', 100, [])).toMatchObject({ status: 'empty' })
})
test('percentages give weights', () => {
  expect(run('percent', 2500, [94, 6])).toMatchObject({ weights: [2350, 150], totalWeight: 2500, totalShare: 100, status: 'match' })
})
test('percentages without a batch give no weights', () => {
  expect(run('percent', null, [94, 6])).toMatchObject({ weights: [null, null], totalWeight: null, status: 'match' })
})
test('percentages that miss 100 show the difference', () => {
  const result = run('percent', 1000, [90, 6])
  expect(result.status).toBe('mismatch')
  expect(result.difference).toBeCloseTo(-4)
  expect(run('percent', 1000, [33.33, 33.33, 33.33]).status).toBe('match')
})
test('one ingredient fills the rest', () => {
  expect(run('percent', 1000, [null, 6, 1.5], 0)).toMatchObject({ shares: [92.5, 6, 1.5], weights: [925, 60, 15], status: 'match' })
})
test('too much for the filling ingredient is an error', () => {
  expect(run('percent', 1000, [null, 80, 30], 0)).toMatchObject({ status: 'overfilled', shares: [null, 80, 30] })
})
test('filling is ignored when entering weights', () => {
  expect(run('weight', null, [5, 5], 0)).toMatchObject({ weights: [5, 5], shares: [50, 50] })
})

test('a missing small dose is noticed in a small batch', () => {
  const small = (quantity: number) => calculate({ entry: 'weight', batch: 1, fillKey: null, lines: [{ key: 'a', quantity }] }).status
  expect(small(0.995)).toBe('mismatch')
  expect(small(0.99995)).toBe('match')
})
