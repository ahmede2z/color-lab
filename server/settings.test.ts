import { mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { beforeEach, expect, test } from 'vitest'
import { DamagedFileError } from './files.ts'
import { ConflictError, SettingsStore } from './settings.ts'

let dir: string
let store: SettingsStore
beforeEach(async () => {
  dir = await mkdtemp(path.join(tmpdir(), 'colorlab settings '))
  store = new SettingsStore(dir)
})

test('starts in Arabic', async () => {
  expect(await store.read()).toEqual({
    settings: { formatVersion: 1, revision: 0, language: 'ar' },
    damagedFile: null,
  })
})

test('an update is remembered and raises the revision', async () => {
  await store.update({ revision: 0, language: 'en' })
  expect((await new SettingsStore(dir).read()).settings).toEqual({ formatVersion: 1, revision: 1, language: 'en' })
})

test('a stale revision is refused', async () => {
  await store.update({ revision: 0, language: 'en' })
  await expect(store.update({ revision: 0, language: 'ar' })).rejects.toBeInstanceOf(ConflictError)
  expect((await store.read()).settings.language).toBe('en')
})

test('two updates at once cannot both win', async () => {
  const results = await Promise.allSettled([
    store.update({ revision: 0, language: 'en' }),
    store.update({ revision: 0, language: 'ar' }),
  ])
  expect(results.map((r) => r.status).sort()).toEqual(['fulfilled', 'rejected'])
})

test('a damaged file is reported and never overwritten', async () => {
  const file = path.join(dir, 'settings.json')
  await writeFile(file, '{"language":')
  const result = await store.read()
  expect(result.damagedFile).toBe('settings.json')
  expect(result.settings.language).toBe('ar')
  await expect(store.update({ revision: 0, language: 'en' })).rejects.toBeInstanceOf(DamagedFileError)
  expect(await readFile(file, 'utf8')).toBe('{"language":')
})
