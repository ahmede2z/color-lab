import { expect, test } from 'vitest'
import { formatChange, formatShare, formatWeight } from './format.ts'

test.each([
  [0.004, 'g', '0.004 g'], [0.125, 'g', '0.125 g'], [0.05, 'g', '0.05 g'], [0.00001234, 'g', '0.0000123 g'],
  [940, 'g', '940.00 g'], [1.234, 'g', '1.23 g'], [0, 'g', '0.00 g'],
  [0.004, 'kg', '0.000004 kg'], [75, 'kg', '0.075 kg'], [1000, 'kg', '1.000 kg'],
] as const)('%d grams in %s reads %s', (grams, unit, text) => expect(formatWeight(grams, unit)).toBe(text))

test('small shares are visible', () => {
  expect(formatShare(0.0004)).toBe('0.0004 %')
  expect(formatShare(6)).toBe('6.000 %')
})
test('calculation noise still reads as no change', () => {
  expect(formatChange(1e-13, (value) => formatWeight(value, 'g'))).toBe('0.00 g')
  expect(formatChange(-0.004, (value) => formatWeight(value, 'g'))).toBe('−0.004 g')
})
