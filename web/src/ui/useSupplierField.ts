import { useState } from 'react'
import type { Stored, SupplierData } from '../../../shared/records.ts'
import { searchKey } from '../../../shared/search.ts'
import { createRecord } from '../api.ts'
import { useI18n } from '../i18n.tsx'

/** Lets a supplier be typed by name. A new name is added to the suppliers when the record is saved. */
export function useSupplierField(initial: Stored<SupplierData>[], supplierId: string | null) {
  const { t } = useI18n()
  const [suppliers, setSuppliers] = useState(initial)
  const current = suppliers.find((supplier) => supplier.id === supplierId)
  const named = (name: string) => suppliers.find((supplier) => searchKey(supplier.name) === searchKey(name))

  return {
    initialName: current?.name ?? '',
    suggestions: suppliers.map((supplier) => supplier.name),
    hint: (name: string) => name.trim() !== '' && !named(name) && t('newSupplierHint', { name: name.trim() }),
    async toId(name: string): Promise<string | null> {
      // A deleted supplier cannot be shown, but its link is kept in case it is restored.
      if (name.trim() === '') return current ? null : supplierId
      const known = current?.name === name ? current : named(name)
      if (known) return known.id
      const created = await createRecord('suppliers', { name, contact: '', notes: '' })
      setSuppliers((list) => [...list, created])
      return created.id
    },
  }
}
