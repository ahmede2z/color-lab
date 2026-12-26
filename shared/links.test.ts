import { expect, test } from 'vitest'
import { findLinked } from './links.ts'
const records = [{ id: 'a', code: 'PANTONE 021 C' }, { id: 'b', code: 'X' }]
test('finds by link first, then by the typed text', () => {
  expect(findLinked({ id: 'b', name: 'PANTONE 021 C' }, records)?.id).toBe('b')
  expect(findLinked({ id: null, name: ' pantone  021 c' }, records)?.id).toBe('a')
  expect(findLinked({ id: 'gone', name: 'X' }, records)).toBeUndefined()
  expect(findLinked({ id: null, name: ' ' }, records)).toBeUndefined()
})
