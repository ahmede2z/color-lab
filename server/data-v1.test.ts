import { cp, mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import type { FastifyInstance } from 'fastify'
import { afterEach, beforeEach, expect, test } from 'vitest'
import type { DocumentData, RecipeData, Stored } from '../shared/records.ts'
import { buildApp } from './app.ts'

// Made by version 0.1.0. Never edit it: it stands for the work users already have.
const sample = path.join(import.meta.dirname, 'fixtures', 'data-v1')

let app: FastifyInstance
beforeEach(async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'colorlab data v1 '))
  await cp(sample, dir, { recursive: true })
  app = buildApp({ dataDir: dir })
})
afterEach(() => app.close())

const get = (url: string) => app.inject({ url, headers: { host: '127.0.0.1:1' } })

test('work saved by version 0.1.0 opens completely', async () => {
  const counts = { recipes: 2, materials: 2, suppliers: 1, references: 1, fabrics: 1, documents: 1 }
  for (const [name, count] of Object.entries(counts)) {
    const list = (await get(`/api/${name}`)).json()
    expect(list.damagedFiles).toEqual([])
    expect(list.records).toHaveLength(count)
  }
  const recipes: Stored<RecipeData>[] = (await get('/api/recipes')).json().records
  const original = recipes.find((recipe) => recipe.name === 'Orange transparent')!
  const adjusted = recipes.find((recipe) => recipe.id !== original.id)!
  const document: Stored<DocumentData> = (await get('/api/documents')).json().records[0]

  const versions: Stored<RecipeData>[] = (await get(`/api/recipes/${original.id}/versions`)).json().records
  expect(versions.map((r) => r.revision)).toEqual([2, 1])
  expect(original).toMatchObject({ pasteType: 'transparent-water-based', ingredients: [{ quantity: 940 }, { quantity: 60 }] })
  expect((await get('/api/deleted')).json().records).toMatchObject([{ name: 'Old blue' }])
  expect((await get('/api/settings')).json()).toMatchObject({ settings: { language: 'en' }, damagedFile: null })

  expect(adjusted.origin).toEqual({ id: original.id, revision: 2, name: 'Orange transparent' })
  expect(adjusted.adjustment).toEqual({
    fromFabric: 'Cotton jersey', change: 'More colorant', reason: 'Polyester takes the color less',
  })

  const red = (await get('/api/materials')).json().records.find((material: { name: string }) => material.name === 'أحمر 021')
  expect(document.links).toEqual([{ collection: 'materials', id: red.id, name: 'أحمر 021' }])
  const files = await Promise.all([1, 2].map((number) => get(`/api/documents/${document.id}/files/${number}`)))
  expect(files.map((file) => file.body)).toEqual(['أحمر 021\nالنسخة الأولى\n', 'أحمر 021\nالنسخة الثانية\n'])
})
