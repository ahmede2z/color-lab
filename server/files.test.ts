import { mkdtemp, readdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { beforeEach, expect, test } from 'vitest'
import { z } from 'zod'
import { DamagedFileError, readJson, writeJsonAtomic } from './files.ts'

const schema = z.object({ name: z.string() })
let dir: string
beforeEach(async () => { dir = await mkdtemp(path.join(tmpdir(), 'colorlab files ')) })

test('a written file reads back and leaves no temporary file', async () => {
  const file = path.join(dir, 'nested', 'record.json')
  await writeJsonAtomic(file, { name: 'أحمر 021' })
  expect(await readJson(file, schema)).toEqual({ name: 'أحمر 021' })
  expect(await readdir(path.dirname(file))).toEqual(['record.json'])
})

test('writing again replaces the file', async () => {
  const file = path.join(dir, 'record.json')
  await writeJsonAtomic(file, { name: 'one' })
  await writeJsonAtomic(file, { name: 'two' })
  expect(await readJson(file, schema)).toEqual({ name: 'two' })
})

test('a missing file reads as null', async () => {
  expect(await readJson(path.join(dir, 'none.json'), schema)).toBeNull()
})

test.each(['{"name": "cut o', '{"name": 5}', ''])('damaged content %j is reported by file name', async (content) => {
  const file = path.join(dir, 'broken.json')
  await writeFile(file, content)
  const error = await readJson(file, schema).catch((e) => e)
  expect(error).toBeInstanceOf(DamagedFileError)
  expect(error.fileName).toBe('broken.json')
})
