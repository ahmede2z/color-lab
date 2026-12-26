import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import type { FastifyInstance } from 'fastify'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { buildApp } from './app.ts'

let dir: string
let app: FastifyInstance
beforeEach(async () => {
  dir = await mkdtemp(path.join(tmpdir(), 'colorlab app '))
  await mkdir(path.join(dir, 'web'))
  await writeFile(path.join(dir, 'web', 'index.html'), '<title>ColorLab</title>')
  app = buildApp({ dataDir: path.join(dir, 'data'), webDir: path.join(dir, 'web') })
})
afterEach(() => app.close())

const put = (payload: object, headers = {}) =>
  app.inject({ method: 'PUT', url: '/api/settings', payload, headers: { host: '127.0.0.1:4785', ...headers } })
const get = (url: string, headers = {}) =>
  app.inject({ url, headers: { host: '127.0.0.1:4785', ...headers } })

test('settings are saved and read back', async () => {
  expect((await put({ revision: 0, language: 'en' })).json()).toMatchObject({ revision: 1, language: 'en' })
  expect((await get('/api/settings')).json()).toEqual({
    settings: { formatVersion: 1, revision: 1, language: 'en' },
    damagedFile: null,
    dataDir: path.join(dir, 'data'),
  })
})

test('an unknown language is refused', async () => {
  expect((await put({ revision: 0, language: 'fr' })).statusCode).toBe(400)
})

test('a stale save is a conflict', async () => {
  await put({ revision: 0, language: 'en' })
  const response = await put({ revision: 0, language: 'ar' })
  expect(response.statusCode).toBe(409)
  expect(response.json()).toEqual({ error: 'conflict' })
})

test('a damaged file is named', async () => {
  await mkdir(path.join(dir, 'data'))
  await writeFile(path.join(dir, 'data', 'settings.json'), 'nope')
  const response = await put({ revision: 0, language: 'en' })
  expect(response.statusCode).toBe(409)
  expect(response.json()).toEqual({ error: 'damaged', fileName: 'settings.json' })
})

test('other websites are refused', async () => {
  expect((await get('/api/settings', { host: 'evil.example' })).statusCode).toBe(403)
  expect((await put({ revision: 0, language: 'en' }, { origin: 'https://evil.example' })).statusCode).toBe(403)
  expect((await put({ revision: 0, language: 'en' }, { origin: 'http://127.0.0.1:4785' })).statusCode).toBe(200)
})

test('screen addresses open the app and unknown API addresses do not', async () => {
  const screen = await get('/recipes')
  expect(screen.statusCode).toBe(200)
  expect(screen.body).toContain('ColorLab')
  const api = await get('/api/nothing')
  expect(api.statusCode).toBe(404)
  expect(api.json()).toEqual({ error: 'not-found' })
})
