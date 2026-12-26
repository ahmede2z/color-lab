import { searchKey } from './search.ts'

export type Link = { id: string | null; name: string }

/** Colors are known by their code, documents by their title and everything else by its name. */
export const recordTitle = (record: { code?: string; name?: string; title?: string } & object): string =>
  record.title !== undefined ? record.title : 'system' in record ? record.code ?? '' : record.name ?? record.code ?? ''

/** Finds the saved record a recipe points to: by its link, or by the typed text when it was never linked. */
export function findLinked<T extends { id: string; code?: string; name?: string }>(link: Link, records: T[]): T | undefined {
  if (link.id) return records.find((record) => record.id === link.id)
  const key = searchKey(link.name)
  return key === '' ? undefined : records.find((record) => searchKey(recordTitle(record)) === key)
}
