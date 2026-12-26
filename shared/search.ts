import { westernDigits } from './numbers.ts'

/** Reduces text to a form in which common spelling differences disappear. Never store the result. */
export function searchKey(text: string): string {
  return westernDigits(text)
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '') // Arabic vowel marks and stretching
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

/** True when every word of the query appears somewhere in the fields. */
export function matches(query: string, fields: string[]): boolean {
  const text = fields.map(searchKey).join('\n')
  return searchKey(query).split(' ').every((word) => text.includes(word))
}
