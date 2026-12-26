import { cp, mkdir, mkdtemp, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { beforeEach, expect, test, vi } from 'vitest'
import { backupFolder, BackupStore } from './backup.ts'
import { NewerDataError, prepareData, readFormat } from './data-folder.ts'
import { DamagedFileError } from './files.ts'
import { snapshot } from './snapshot.ts'

// These tests copy, check and move whole folders, which is slow on GitHub's computers.
vi.setConfig({ testTimeout: 30_000 })

const sample = path.join(import.meta.dirname, 'fixtures', 'data-v1')

let parent: string
let dataDir: string
let original: Record<string, string>
beforeEach(async () => {
  parent = await mkdtemp(path.join(tmpdir(), 'colorlab بيانات '))
  dataDir = path.join(parent, 'data')
  original = await snapshot(sample)
})
const useSample = () => cp(sample, dataDir, { recursive: true })
const names = async () => (await readdir(parent)).sort()
const marked = () => ({ ...original, 'format.json': expect.any(String) })

test('work from version 0.1.0 is backed up once, then marked', async () => {
  await useSample()
  expect(await readFormat(dataDir)).toBe(1)
  await prepareData(dataDir)
  await prepareData(dataDir)
  const { backups, damaged } = await new BackupStore(dataDir).list()
  expect(backups).toMatchObject([{ reason: 'before-update', formatVersion: 1 }])
  expect(damaged).toEqual([])
  expect(await snapshot(path.join(backupFolder(dataDir), backups[0]!.name, 'data'))).toEqual(original)
  expect(await readFormat(dataDir)).toBe(2)
  expect(await snapshot(dataDir)).toEqual(marked())
})

test('a backup before an update is announced once, and only when one is made', async () => {
  let announced = 0
  const prepare = () => prepareData(dataDir, () => { announced++ })
  await prepare()
  await prepare()
  expect(announced).toBe(0)
  await rm(dataDir, { recursive: true })
  await useSample()
  await prepare()
  expect(announced).toBe(1)
  await prepare()
  expect(announced).toBe(1)
})

test('work that a backup already holds is marked without another backup', async () => {
  await useSample()
  await new BackupStore(dataDir).create('manual')
  let announced = 0
  await prepareData(dataDir, () => { announced++ })
  expect((await new BackupStore(dataDir).list()).backups).toMatchObject([{ reason: 'manual' }])
  expect(await snapshot(dataDir)).toEqual(marked())
  expect(announced).toBe(0)
})

test('work that differs from every backup is still backed up', async () => {
  await useSample()
  await new BackupStore(dataDir).create('manual')
  await writeFile(path.join(dataDir, 'extra.json'), '{}')
  await prepareData(dataDir)
  expect((await new BackupStore(dataDir).list()).backups.map((backup) => backup.reason).toSorted()).toEqual(['before-update', 'manual'])
})

test('work that cannot be backed up is not marked', async () => {
  await useSample()
  await writeFile(backupFolder(dataDir), 'a file where the backups belong')
  await expect(prepareData(dataDir)).rejects.toThrow()
  expect(await snapshot(dataDir)).toEqual(original)
})

test.each(['missing', 'empty'])('a new folder is marked without a backup (%s)', async (state) => {
  if (state === 'empty') await mkdir(dataDir)
  await prepareData(dataDir)
  expect(await readFormat(dataDir)).toBe(2)
  expect(await names()).toEqual(['data'])
})

test('newer data is refused and left alone', async () => {
  await useSample()
  await writeFile(path.join(dataDir, 'format.json'), '{ "version": 3 }')
  await cp(sample, `${dataDir}.replaced`, { recursive: true })
  const before = await snapshot(parent)
  const error = await prepareData(dataDir).catch((e) => e)
  expect(error).toBeInstanceOf(NewerDataError)
  expect(error.message).toContain('newer version of ColorLab')
  expect(await snapshot(parent)).toEqual(before)
})

test.each(['{"version": 2', '{"version": "2"}', ''])('an unreadable format.json %j stops the start and is not overwritten', async (text) => {
  await useSample()
  await writeFile(path.join(dataDir, 'format.json'), text)
  await expect(prepareData(dataDir)).rejects.toThrow(DamagedFileError)
  expect(await readFile(path.join(dataDir, 'format.json'), 'utf8')).toBe(text)
  expect(await names()).toEqual(['data'])
})

// The states a power cut can leave, in the order a restore passes through them.
test.each(['before', 'between', 'after'])('an interrupted restore is put right (%s the two moves)', async (moment) => {
  await useSample()
  await prepareData(dataDir)
  await writeFile(path.join(dataDir, 'which.txt'), 'original')
  await cp(sample, `${dataDir}.restoring`, { recursive: true })
  await writeFile(path.join(`${dataDir}.restoring`, 'format.json'), '{ "version": 2 }')
  if (moment !== 'before') await rename(dataDir, `${dataDir}.replaced`)
  if (moment === 'after') await rename(`${dataDir}.restoring`, dataDir)
  await prepareData(dataDir)
  expect(await snapshot(dataDir)).toEqual(moment === 'after' ? marked() : { ...marked(), 'which.txt': expect.any(String) })
  expect(await names()).toEqual(['data', 'data-backups'])
})

test('with both folders and a leftover copy, the data in place is kept', async () => {
  await useSample()
  await prepareData(dataDir)
  await cp(sample, `${dataDir}.replaced`, { recursive: true })
  await cp(sample, `${dataDir}.restoring`, { recursive: true })
  const before = await snapshot(dataDir)
  await prepareData(dataDir)
  expect(await snapshot(dataDir)).toEqual(before)
  expect(await names()).toEqual(['data', 'data-backups'])
})

test('a restored version 0.1.0 backup that was not marked yet is recognized', async () => {
  await useSample()
  await new BackupStore(dataDir).create('manual')
  await cp(sample, `${dataDir}.replaced`, { recursive: true })
  await writeFile(path.join(`${dataDir}.replaced`, 'format.json'), '{ "version": 2 }')
  await prepareData(dataDir)
  expect(await snapshot(dataDir)).toEqual(marked())
  expect(await names()).toEqual(['data', 'data-backups'])
})

test('an empty data folder does not hide the work from before a restore', async () => {
  await cp(sample, `${dataDir}.replaced`, { recursive: true })
  await mkdir(dataDir)
  await prepareData(dataDir)
  expect(await snapshot(dataDir)).toEqual(marked())
})

test('unknown data beside the work from before a restore: both are kept and explained', async () => {
  await cp(sample, `${dataDir}.replaced`, { recursive: true })
  await mkdir(dataDir)
  await writeFile(path.join(dataDir, 'settings.json'), '{}')
  const before = await snapshot(parent)
  await expect(prepareData(dataDir)).rejects.toThrow(`${dataDir}.replaced`)
  expect(await snapshot(parent)).toEqual(before)
})

test('only an unfinished copy is left: it is kept and explained', async () => {
  await cp(sample, `${dataDir}.restoring`, { recursive: true })
  await rm(path.join(`${dataDir}.restoring`, 'settings.json'))
  const before = await snapshot(parent)
  await expect(prepareData(dataDir)).rejects.toThrow(`${dataDir}.restoring`)
  expect(await snapshot(parent)).toEqual(before)
})
