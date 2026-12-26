import { documentCategories, materialCategories, pasteTypes, type ColorSystem, type LinkableCollection, type RecipeKind, type Role } from '../../shared/records.ts'
import type { Language } from '../../shared/settings.ts'
import type { StringKey } from './strings.ts'

type Translate = (key: StringKey) => string

const categoryNames: Record<(typeof materialCategories)[number], StringKey> = {
  colorant: 'categoryColorant', base: 'categoryBase', paste: 'categoryPaste', auxiliary: 'categoryAuxiliary',
}
const pasteNames: Record<(typeof pasteTypes)[number], StringKey> = { 'transparent-water-based': 'pasteTransparent' }

const documentNames: Record<(typeof documentCategories)[number], StringKey> = {
  colorant: 'documentColorant', paste: 'documentPaste', chemical: 'documentChemical', supplier: 'documentFromSupplier',
  specification: 'documentSpecification', 'color-standard': 'documentStandard', notes: 'documentNotes',
}

export const collectionTitles: Record<LinkableCollection, StringKey> = {
  materials: 'materials', suppliers: 'suppliers', recipes: 'recipes', references: 'references', fabrics: 'fabrics',
}
export const recordAddress = (collection: LinkableCollection, id: string) =>
  collection === 'suppliers' ? `/materials/suppliers/${id}` : `/${collection}/${id}`

export const roleNames: Record<Role, StringKey> = {
  base: 'categoryBase', colorant: 'categoryColorant', auxiliary: 'categoryAuxiliary', other: 'roleOther',
}
export const kindNames: Record<RecipeKind, StringKey> = { color: 'kindColor', paste: 'kindPaste' }

export const systemNames: Record<ColorSystem, StringKey> = {
  pantone: 'systemPantone', standard: 'systemStandard', own: 'systemOwn',
}

export const categoryChoices = (t: Translate) => materialCategories.map((value) => ({ value, label: t(categoryNames[value]) }))
export const pasteChoices = (t: Translate) => pasteTypes.map((value) => ({ value, label: t(pasteNames[value]) }))

const labelIn = (choices: { value: string; label: string }[], value: string) =>
  choices.find((choice) => choice.value === value)?.label ?? value
export const categoryLabel = (t: Translate, value: string) => labelIn(categoryChoices(t), value)
export const documentChoices = (t: Translate) => documentCategories.map((value) => ({ value, label: t(documentNames[value]) }))
export const documentLabel = (t: Translate, value: string) => labelIn(documentChoices(t), value)
export const pasteLabel = (t: Translate, value: string) => labelIn(pasteChoices(t), value)

/** The role a material normally has in a recipe. */
export const roleFor = (category: string): Role =>
  category === 'paste' ? 'base' : category === 'base' || category === 'colorant' || category === 'auxiliary' ? category : 'other'

export const formatDate = (iso: string, language: Language) =>
  new Intl.DateTimeFormat(language === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { dateStyle: 'medium' }).format(new Date(iso))

export const formatDateTime = (iso: string, language: Language) =>
  new Intl.DateTimeFormat(language === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso))
