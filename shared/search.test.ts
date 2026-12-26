import { expect, test } from 'vitest'
import { matches } from './search.ts'

test.each([
  ['orange', ['ORANGE 021 C']], ['021  orange', ['Orange 021']], ['احمر', ['أحمر']], ['عجينه', ['عَجينة']],
  ['٠٢١', ['021 C']], ['cotton orange', ['Orange', 'White cotton']], ['', ['anything']], ['ي', ['ى']],
])('%j finds %j', (query, fields) => expect(matches(query, fields)).toBe(true))
test('every word must be found', () => expect(matches('orange wool', ['Orange', 'cotton'])).toBe(false))
