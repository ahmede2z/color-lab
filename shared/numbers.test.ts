import { expect, test } from 'vitest'
import { plainNumber, readNumber } from './numbers.ts'

test.each([
  ['12.5', 12.5], [' 940 ', 940], ['.5', 0.5], ['5.', 5], ['٩٤٠', 940], ['١٢٫٥', 12.5], ['۱۲', 12], ['١٬٠٠٠', 1000], ['-3', -3], ['0', 0],
])('reads %j', (text, value) => expect(readNumber(text)).toBe(value))

test('blank is not zero', () => expect(readNumber('  ')).toBeNull())

test.each(['1,500', '1,5', '١،٥', 'abc', '12g', '1e5', '0x10', '1.2.3', '.', '-', 'Infinity', '١٬٠'])(
  'refuses %j', (text) => expect(readNumber(text)).toBeNaN())

test('writes plain numbers', () => {
  expect(plainNumber(0.1 + 0.2)).toBe('0.3')
  expect(plainNumber(1234567)).toBe('1234567')
  expect(plainNumber(0.0000001, 8)).toBe('0.0000001')
  expect(plainNumber(-0)).toBe('0')
})
