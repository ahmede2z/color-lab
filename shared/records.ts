import { z } from 'zod'

const requiredText = z.string().refine((text) => text.trim() !== '', 'required')
const quantity = z.number().nonnegative().nullable()

export const supplierSchema = z.object({ name: requiredText, contact: z.string(), notes: z.string() })
export type SupplierData = z.infer<typeof supplierSchema>

/** Suggested categories. Anything else in the field is the user's own wording. */
export const materialCategories = ['colorant', 'base', 'paste', 'auxiliary'] as const

export const materialSchema = z.object({
  name: requiredText,
  category: z.string(),
  supplierId: z.uuid().nullable(),
  code: z.string(),
  characteristics: z.string(),
  notes: z.string(),
})
export type MaterialData = z.infer<typeof materialSchema>

export const colorSystems = ['pantone', 'standard', 'own'] as const
export type ColorSystem = (typeof colorSystems)[number]

export const referenceSchema = z.object({
  /** Exactly as typed. */
  code: requiredText,
  system: z.enum(colorSystems),
  name: z.string(),
  /** An approximate on-screen color, never a measured one. */
  color: z.string().regex(/^#[0-9a-f]{6}$/).nullable(),
  notes: z.string(),
})
export type ReferenceData = z.infer<typeof referenceSchema>

export const fabricSchema = z.object({
  name: requiredText,
  composition: z.string(),
  unprintedColor: z.string(),
  characteristics: z.string(),
  supplierId: z.uuid().nullable(),
  reference: z.string(),
  notes: z.string(),
})
export type FabricData = z.infer<typeof fabricSchema>

export const recipeKinds = ['color', 'paste'] as const
export type RecipeKind = (typeof recipeKinds)[number]

export const roles = ['base', 'colorant', 'auxiliary', 'other'] as const
export type Role = (typeof roles)[number]

export const pasteTypes = ['transparent-water-based'] as const

/** A link that keeps the name as it was, so later edits or deletion do not rewrite old recipes. */
const linkSchema = z.object({ id: z.uuid().nullable(), name: z.string() })

export const ingredientSchema = z.object({
  key: z.string().min(1),
  material: linkSchema.extend({ supplier: z.string(), code: z.string() }),
  role: z.enum(roles),
  /** Grams or percentages, depending on the recipe's `entry`. */
  quantity,
  note: z.string(),
})
export type Ingredient = z.infer<typeof ingredientSchema>

export const recipeSchema = z.object({
  kind: z.enum(recipeKinds),
  name: requiredText,
  reference: z.string(),
  target: linkSchema,
  fabric: linkSchema,
  pasteType: z.string(),
  linkedPaste: linkSchema,
  entry: z.enum(['weight', 'percent']),
  /** How weights are shown. They are always stored in grams. */
  unit: z.enum(['g', 'kg']),
  batch: z.number().positive().nullable(),
  fillKey: z.string().nullable(),
  ingredients: z.array(ingredientSchema),
  application: z.string(),
  preparationNotes: z.string(),
  results: z.array(z.object({ key: z.string().min(1), date: z.string(), text: z.string() })),
  /** The exact saved version this recipe was duplicated from. */
  origin: z.object({ id: z.uuid(), revision: z.number().int().positive(), name: z.string() }).nullable(),
  /** Set when this recipe was made from `origin` to suit another fabric. Older files do not have it. */
  adjustment: z.object({ fromFabric: z.string(), change: z.string(), reason: z.string() }).nullable().default(null),
})
export type RecipeData = z.infer<typeof recipeSchema>

/** Suggested categories. Anything else in the field is the user's own wording. */
export const documentCategories = ['colorant', 'paste', 'chemical', 'supplier', 'specification', 'color-standard', 'notes'] as const

/** The record types a document can be connected to. */
export const linkableCollections = ['materials', 'suppliers', 'recipes', 'references', 'fabrics'] as const
export type LinkableCollection = (typeof linkableCollections)[number]

export const MAX_FILE_BYTES = 100 * 1024 * 1024

export const documentSchema = z.object({
  title: requiredText,
  category: z.string(),
  supplierId: z.uuid().nullable(),
  /** The document's own date or version, as printed on it. */
  edition: z.string(),
  description: z.string(),
  tags: z.array(z.string()),
  notes: z.string(),
  links: z.array(z.object({ collection: z.enum(linkableCollections), id: z.uuid(), name: z.string() })),
  /** Every file this document has had, oldest first. Only the helper changes this. */
  files: z.array(z.object({
    number: z.number().int().positive(),
    name: z.string(),
    size: z.number().int().nonnegative(),
    uploadedAt: z.iso.datetime(),
  })),
})
export type DocumentData = z.infer<typeof documentSchema>
export type DocumentLink = DocumentData['links'][number]

export const collections = {
  recipes: recipeSchema,
  materials: materialSchema,
  suppliers: supplierSchema,
  references: referenceSchema,
  fabrics: fabricSchema,
  documents: documentSchema,
}
export type CollectionName = keyof typeof collections
export type RecordData = { [K in CollectionName]: z.infer<(typeof collections)[K]> }

export const metaSchema = z.object({
  id: z.uuid(),
  revision: z.number().int().positive(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
})
export type Meta = z.infer<typeof metaSchema>
export type Stored<T> = T & Meta

export type RecordList<T> = { records: Stored<T>[]; damagedFiles: string[] }
export type DeletedRecord = { collection: CollectionName; id: string; name: string }
export type DeletedList = { records: DeletedRecord[]; damagedFiles: string[] }

const noLink = { id: null, name: '' }

export function emptyRecipe(kind: RecipeKind): RecipeData {
  return {
    kind,
    name: '',
    reference: '',
    target: noLink,
    fabric: noLink,
    pasteType: kind === 'paste' ? pasteTypes[0] : '',
    linkedPaste: noLink,
    entry: 'weight',
    unit: 'g',
    batch: null,
    fillKey: null,
    ingredients: [],
    application: '',
    preparationNotes: '',
    results: [],
    origin: null,
    adjustment: null,
  }
}
