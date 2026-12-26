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
  const document: Stored<DocumentData> = (await get('/api/documents')).json().records[0]

  const versions: Stored<RecipeData>[] = (await get(`/api/recipes/${original.id}/versions`)).json().records
  expect(versions.map((r) => r.revision)).toEqual([2, 1])
  expect(original).toMatchObject({ pasteType: 'transparent-water-based', ingredients: [{ quantity: 940 }, { quantity: 60 }] })
  expect((await get('/api/deleted')).json().records).toMatchObject([{ name: 'Old blue' }])
  expect((await get(`/api/documents/${document.id}/files/2`)).statusCode).toBe(200)
})
