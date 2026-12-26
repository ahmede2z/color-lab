import { mkdir, mkdtemp, readFile, readdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import type { FastifyInstance } from 'fastify'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { emptyRecipe, type RecipeData } from '../shared/records.ts'
import { buildApp } from './app.ts'

let dir: string
let app: FastifyInstance
beforeEach(async () => {
  dir = await mkdtemp(path.join(tmpdir(), 'colorlab records '))
  app = buildApp({ dataDir: dir })
})
afterEach(() => app.close())

const call = async (method: 'GET' | 'POST' | 'PUT' | 'DELETE', url: string, payload?: object) => {
  const response = await app.inject({ method, url: `/api/${url}`, payload, headers: { host: '127.0.0.1:1' } })
  return { status: response.statusCode, body: response.body ? response.json() : null }
}
const material = { name: 'أحمر  Pigment', category: 'colorant', supplierId: null, code: ' R-01 ', characteristics: '', notes: '' }
const recipe = (change: Partial<RecipeData> = {}): RecipeData => ({ ...emptyRecipe('paste'), name: 'Base mix', ...change })

test('a record is saved exactly as typed and read back', async () => {
  const created = await call('POST', 'materials', material)
  expect(created.status).toBe(201)
  expect(created.body).toMatchObject({ ...material, revision: 1 })
  expect(created.body.createdAt).toBe(created.body.updatedAt)
  expect((await call('GET', `materials/${created.body.id}`)).body).toEqual(created.body)
  expect((await call('GET', 'materials')).body).toEqual({ records: [created.body], damagedFiles: [] })
  expect(await readdir(path.join(dir, 'materials'))).toEqual([`${created.body.id}.json`])
})

test('each recipe save keeps the earlier version', async () => {
  const { body: first } = await call('POST', 'recipes', recipe())
  const { body: second } = await call('PUT', `recipes/${first.id}`, { revision: 1, data: recipe({ name: 'Changed' }) })
  expect(second).toMatchObject({ name: 'Changed', revision: 2, createdAt: first.createdAt })
  const folder = path.join(dir, 'recipes', first.id)
  expect(await readdir(path.join(folder, 'versions'))).toEqual(['0001.json', '0002.json'])
  expect(JSON.parse(await readFile(path.join(folder, 'versions', '0001.json'), 'utf8'))).toEqual(first)
  expect(JSON.parse(await readFile(path.join(folder, 'current.json'), 'utf8'))).toEqual(second)
})

test('two saves of one revision: only one wins', async () => {
  const { body } = await call('POST', 'recipes', recipe())
  const results = await Promise.all(['A', 'B'].map((name) =>
    call('PUT', `recipes/${body.id}`, { revision: 1, data: recipe({ name }) })))
  expect(results.map((r) => r.status).sort()).toEqual([200, 409])
})

test.each([
  ['materials', { ...material, name: '   ' }],
  ['recipes', recipe({ name: '' })],
  ['recipes', recipe({ batch: 0 })],
  ['recipes', recipe({ ingredients: [{ key: 'a', material: { id: null, name: 'x', supplier: '', code: '' }, role: 'base', quantity: -1, note: '' }] })],
])('refuses unusable %s', async (collection, data) => {
  expect((await call('POST', collection, data)).status).toBe(400)
  expect((await call('GET', collection)).body.records).toEqual([])
})

test('unknown records, unknown types and unsafe ids are not found', async () => {
  for (const url of ['materials/00000000-0000-4000-8000-000000000000', 'nothing', 'materials/..%2Fsettings', 'recipes/current']) {
    expect((await call('GET', url)).status).toBe(404)
  }
})

test('deleted records leave the list, stay on disk and can be restored', async () => {
  for (const [collection, data] of [['recipes', recipe()], ['materials', material]] as const) {
    const { body } = await call('POST', collection, data)
    expect((await call('DELETE', `${collection}/${body.id}`)).status).toBe(200)
    expect((await call('GET', collection)).body.records).toEqual([])
    expect((await call('PUT', `${collection}/${body.id}`, { revision: 1, data })).status).toBe(404)
    expect((await call('GET', 'deleted')).body.records).toEqual([{ collection, id: body.id, name: body.name }])
    expect((await call('POST', `deleted/${collection}/${body.id}/restore`)).status).toBe(200)
    expect((await call('GET', `${collection}/${body.id}`)).body).toEqual(body)
    expect((await call('GET', 'deleted')).body.records).toEqual([])
  }
})

test('one damaged file is named while the others still work', async () => {
  const { body: good } = await call('POST', 'recipes', recipe())
  const { body: bad } = await call('POST', 'recipes', recipe())
  const file = path.join(dir, 'recipes', bad.id, 'current.json')
  await writeFile(file, '{ cut')
  const fileName = `recipes/${bad.id}/current.json`
  expect((await call('GET', 'recipes')).body).toEqual({ records: [good], damagedFiles: [fileName] })
  const save = await call('PUT', `recipes/${bad.id}`, { revision: 1, data: recipe() })
  expect(save).toEqual({ status: 409, body: { error: 'damaged', fileName } })
  expect(await readFile(file, 'utf8')).toBe('{ cut')
})

test('unrelated files in the data folder are ignored', async () => {
  await mkdir(path.join(dir, 'recipes', 'my notes'), { recursive: true })
  await mkdir(path.join(dir, 'materials'), { recursive: true })
  await writeFile(path.join(dir, 'materials', 'desktop.ini'), '')
  expect((await call('GET', 'recipes')).body).toEqual({ records: [], damagedFiles: [] })
  expect((await call('GET', 'materials')).body).toEqual({ records: [], damagedFiles: [] })
})
