import type { CollectionName, RecordData } from '../../shared/records.ts'
import { categoryLabel, documentLabel, pasteLabel } from './labels.ts'
import type { StringKey } from './strings.ts'

type Fields = { [K in CollectionName]: (record: RecordData[K]) => string[] }

/** The text each record can be found by. Every list and the search across everything use this. */
export function searchFields(t: (key: StringKey) => string, suppliers: { id: string; name: string }[] = []): Fields {
  const supplier = (id: string | null) => suppliers.find((item) => item.id === id)?.name ?? ''
  return {
    recipes: (record) => [
      record.name, record.reference, record.target.name, record.fabric.name, pasteLabel(t, record.pasteType), record.application,
      record.preparationNotes, record.origin?.name ?? '', record.adjustment?.change ?? '', record.adjustment?.reason ?? '',
      ...record.results.map((result) => result.text),
      ...record.ingredients.flatMap(({ material, note }) => [material.name, material.code, material.supplier, note]),
    ],
    materials: (record) => [record.name, record.code, categoryLabel(t, record.category), supplier(record.supplierId), record.characteristics, record.notes],
    suppliers: (record) => [record.name, record.contact, record.notes],
    references: (record) => [record.code, record.name, record.notes],
    fabrics: (record) => [
      record.name, record.composition, record.unprintedColor, record.reference, supplier(record.supplierId), record.characteristics, record.notes,
    ],
    documents: (record) => [
      record.title, documentLabel(t, record.category), supplier(record.supplierId), record.edition, record.description, record.notes,
      ...record.tags, ...record.links.map((link) => link.name), ...record.files.map((file) => file.name),
    ],
  }
}
