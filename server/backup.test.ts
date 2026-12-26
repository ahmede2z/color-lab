import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { cp, mkdir, mkdtemp, readdir, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { beforeEach, expect, test, vi } from 'vitest'
import { backupFolder, BackupStore, DamagedBackupError, RestoreInterruptedError } from './backup.ts'
import { NewerDataError, prepareData, readFormat } from './data-folder.ts'
import { NotFoundError } from './records.ts'
import { snapshot } from './snapshot.ts'

// Lets a test make chosen folder moves and saves fail, as Windows does when another program holds a file, or act just before a move.
const held = vi.hoisted(() => ({
  isHeld: (_from: string): boolean => false,
  beforeMove: async (_from: string): Promise<void> => {},
}))
vi.mock('./files.ts', async (importOriginal) => {
  const files = await importOriginal<typeof import('./files.ts')>()
  return {
    ...files,
    moveFolder: async (from: string, to: string) => {
      if (held.isHeld(from)) throw Object.assign(new Error('held by another program'), { code: 'EPERM' })
      await held.beforeMove(from)
      return files.moveFolder(from, to)
    },
    writeJsonAtomic: async (file: string, value: unknown) => {
      if (held.isHeld(file)) throw Object.assign(new Error('held by another program'), { code: 'EPERM' })
      return files.writeJsonAtomic(file, value)
    },
  }
})

// Lets a test see files and folders the way Node lists the ones OneDrive keeps in the cloud: as links.
const oneDrive = vi.hoisted(() => ({ on: false }))
vi.mock('node:fs/promises', async (importOriginal) => {
  const fs = await importOriginal<typeof import('node:fs/promises')>()
  const readdir = async (...args: Parameters<typeof fs.readdir>) => {
    const entries: unknown[] = await fs.readdir(...args)
    if (oneDrive.on) {
      for (const entry of entries) {
        if (typeof entry === 'string') continue
        Object.assign(entry as object, { isFile: () => false, isDirectory: () => false, isSymbolicLink: () => true })
      }
    }
    return entries
  }
  return { ...fs, readdir }
})

// These tests copy, check and move whole folders, which is slow on GitHub's computers.
vi.setConfig({ testTimeout: 30_000 })

const sample = path.join(import.meta.dirname, 'fixtures', 'data-v1')
const id = '22ba4063-d7dd-4f21-bf22-807cfdf7b6cd'

let dataDir: string
let backups: BackupStore
beforeEach(async () => {
  held.isHeld = () => false
  held.beforeMove = async () => {}
  oneDrive.on = false
  dataDir = path.join(await mkdtemp(path.join(tmpdir(), 'colorlab نسخ ')), 'my data')
  await cp(sample, dataDir, { recursive: true })
  backups = new BackupStore(dataDir)
})

const inBackup = (name: string, ...parts: string[]) => path.join(backupFolder(dataDir), name, ...parts)
/** Another program opens a file, as a virus scanner does, and closes it 1.5 seconds later. */
async function openElsewhere(file: string) {
  const program = "fs.openSync(process.argv[1]); console.log('open'); setTimeout(() => process.exit(), 1500)"
  const child = spawn(process.execPath, ['-e', program, file], { stdio: ['ignore', 'pipe', 'inherit'] })
  await once(child.stdout, 'data')
}
const siblings = async () => (await readdir(path.dirname(dataDir))).sort()

async function editManifest(name: string, change: (manifest: any) => void) {
  const file = inBackup(name, 'backup.json')
  const manifest = JSON.parse(await readFile(file, 'utf8'))
  change(manifest)
  await writeFile(file, JSON.stringify(manifest))
}

test('a backup restores every file exactly', async () => {
  const before = await snapshot(dataDir)
  const { name } = await backups.create('manual')
  await rm(path.join(dataDir, 'documents'), { recursive: true })
  await writeFile(path.join(dataDir, 'extra.json'), '{}')
  await backups.restore(name)
  expect(await snapshot(dataDir)).toEqual({ ...before, 'format.json': expect.any(String) })
  expect((await backups.list()).backups.map((b) => b.reason)).toContain('before-restore')
  expect(await siblings()).toEqual(['my data', 'my data-backups'])
})

test('a restore can be undone', async () => {
  await prepareData(dataDir)
  const { name } = await backups.create('manual')
  await writeFile(path.join(dataDir, 'extra.json'), '{}')
  const later = await snapshot(dataDir)
  await backups.restore(name)
  const undo = (await backups.list()).backups.find((b) => b.reason === 'before-restore')!
  await backups.restore(undo.name)
  expect(await snapshot(dataDir)).toEqual(later)
})

test('restoring a version 0.1.0 backup again and again adds only the backups that undo it', async () => {
  await prepareData(dataDir)
  const [original] = (await backups.list()).backups
  for (let i = 0; i < 3; i++) await backups.restore(original!.name)
  const reasons = (await backups.list()).backups.map((backup) => backup.reason)
  expect(reasons.toSorted()).toEqual(['before-restore', 'before-restore', 'before-restore', 'before-update'])
  expect(await snapshot(dataDir)).toEqual({ ...(await snapshot(sample)), 'format.json': expect.any(String) })
})

test('a backup is described and repeated names are kept apart', async () => {
  vi.useFakeTimers({ now: new Date(2026, 11, 26, 19, 5, 12), toFake: ['Date'] })
  try {
    const first = await backups.create('manual')
    const second = await backups.create('manual')
    expect([first.name, second.name]).toEqual(['2026-12-26 19-05-12 manual', '2026-12-26 19-05-12 manual 2'])
    vi.setSystemTime(new Date(2026, 11, 26, 19, 5, 13))
    const third = await backups.create('manual')
    expect(await backups.list()).toEqual({ backups: [third, second, first], damaged: [] })

    const contents = await Promise.all(Object.keys(await snapshot(dataDir)).map((file) => readFile(path.join(dataDir, file))))
    expect(first).toEqual({
      name: first.name,
      createdAt: new Date(2026, 11, 26, 19, 5, 12).toISOString(),
      reason: 'manual',
      formatVersion: 1,
      files: contents.length,
      bytes: contents.reduce((sum, content) => sum + content.length, 0),
    })
  } finally {
    vi.useRealTimers()
  }
})

test('files left by an interrupted save are not copied, but a document the user named .tmp is', async () => {
  await writeFile(path.join(dataDir, 'materials', `${id}.json.0f0e7f4c-5d5c-4f0e-9f57-0f7f5a1f3a11.tmp`), 'half')
  await mkdir(path.join(dataDir, 'documents', id, 'files'), { recursive: true })
  await writeFile(path.join(dataDir, 'documents', id, 'files', '0f0e7f4c-5d5c-4f0e-9f57-0f7f5a1f3a11.tmp'), 'half')
  await writeFile(path.join(dataDir, 'documents', id, 'files', '0001-export.tmp'), 'work')
  const { name } = await backups.create('manual')
  const copied = Object.keys(await snapshot(inBackup(name, 'data')))
  expect(copied.filter((file) => file.endsWith('.tmp'))).toEqual([`documents/${id}/files/0001-export.tmp`])
})

test('a damaged record is backed up as it is', async () => {
  await writeFile(path.join(dataDir, 'materials', `${id}.json`), '{"name": "cut o')
  const { name } = await backups.create('manual')
  expect(await readFile(inBackup(name, 'data', 'materials', `${id}.json`), 'utf8')).toBe('{"name": "cut o')
})

test('unfinished and damaged backups are kept apart from good ones', async () => {
  expect(await backups.list()).toEqual({ backups: [], damaged: [] })
  const good = await backups.create('manual')
  await mkdir(inBackup('2026-01-01 10-00-00 manual.tmp'))
  await mkdir(inBackup('no manifest'))
  await mkdir(inBackup('bad manifest'))
  await writeFile(inBackup('bad manifest', 'backup.json'), '{"createdAt": "2026')
  await writeFile(inBackup('note.txt'), 'mine')
  const { damaged, ...list } = await backups.list()
  expect(list.backups).toEqual([good])
  expect(damaged.toSorted()).toEqual(['bad manifest', 'no manifest'])
})

test('a backup that cannot be finished leaves nothing behind', async () => {
  held.isHeld = (from) => from.endsWith('.tmp')
  await expect(backups.create('manual')).rejects.toThrow('held by another program')
  expect(await readdir(backupFolder(dataDir))).toEqual([])
})

test('a backup waits while another program has a new file open', { timeout: 30_000 }, async () => {
  held.beforeMove = (from) => openElsewhere(path.join(from, 'data', 'settings.json'))
  const { name } = await backups.create('manual')
  expect(await snapshot(inBackup(name, 'data'))).toEqual(await snapshot(dataDir))
  expect(await readdir(backupFolder(dataDir))).toEqual([name])
})

test('a restore waits at every step while another program has a file open', { timeout: 60_000 }, async () => {
  await prepareData(dataDir)
  const { name } = await backups.create('manual')
  const before = await snapshot(dataDir)
  await writeFile(path.join(dataDir, 'extra.json'), '{}')
  const moved: string[] = []
  held.beforeMove = async (from) => {
    const isBackup = from.endsWith('.tmp')
    moved.push(isBackup ? 'backup' : path.basename(from))
    await openElsewhere(path.join(from, isBackup ? 'data' : '', 'settings.json'))
  }
  await backups.restore(name)
  expect(moved).toEqual(['backup', 'my data', 'my data.restoring'])
  expect(await snapshot(dataDir)).toEqual(before)
})

test.each(['by the restore', 'at the next start'])('moving the work back (%s) waits while another program has a file open', { timeout: 30_000 }, async (when) => {
  await prepareData(dataDir)
  const { name } = await backups.create('manual')
  const before = await snapshot(dataDir)
  const isReplaced = (from: string) => from.endsWith('.replaced')
  const atNextStart = when === 'at the next start'
  held.isHeld = (from) => from.endsWith('.restoring') || (atNextStart && isReplaced(from))
  held.beforeMove = async (from) => { if (isReplaced(from)) await openElsewhere(path.join(from, 'settings.json')) }
  await expect(backups.restore(name)).rejects.toThrow()
  held.isHeld = () => false
  if (atNextStart) await prepareData(dataDir)
  expect(await snapshot(dataDir)).toEqual(before)
  expect(await siblings()).toEqual(['my data', 'my data-backups'])
})

test.each<[string, (name: string) => Promise<unknown>]>([
  ['changed', (name) => writeFile(inBackup(name, 'data', 'settings.json'), '{}')],
  ['missing', (name) => rm(inBackup(name, 'data', 'settings.json'))],
  ['added', (name) => writeFile(inBackup(name, 'data', 'added.json'), '{}')],
])('a backup with a %s file is refused and nothing changes', async (_fault, damage) => {
  const { name } = await backups.create('manual')
  await damage(name)
  const before = await snapshot(dataDir)
  await expect(backups.restore(name)).rejects.toThrow(DamagedBackupError)
  expect(await snapshot(dataDir)).toEqual(before)
  expect((await backups.list()).backups).toHaveLength(1)
})

test('a backup without its data folder is refused', async () => {
  const { name } = await backups.create('manual')
  await rm(inBackup(name, 'data'), { recursive: true })
  await expect(backups.restore(name)).rejects.toThrow(DamagedBackupError)
})

test.each(['../backup-note.json', '..\\backup-note.json', 'materials/../settings.json'])(
  'a list of files edited to name %s is refused', async (file) => {
    const { name } = await backups.create('manual')
    await writeFile(inBackup(name, 'backup-note.json'), await readFile(inBackup(name, 'data', 'settings.json')))
    await editManifest(name, ({ contents }) => {
      contents.find((item: { path: string }) => item.path === 'settings.json').path = file
    })
    const before = await snapshot(dataDir)
    await expect(backups.restore(name)).rejects.toThrow(DamagedBackupError)
    expect(await snapshot(dataDir)).toEqual(before)
  })

test('a name outside the backup folder is refused', async () => {
  await expect(backups.restore('../data')).rejects.toThrow(NotFoundError)
  await expect(backups.restore(`../${path.basename(dataDir)}`)).rejects.toThrow(NotFoundError)
})

test.each(['list', 'data'])('a backup from a newer version, according to its %s, is refused', async (where) => {
  if (where === 'data') await writeFile(path.join(dataDir, 'format.json'), '{ "version": 3 }')
  const { name } = await backups.create('manual')
  await editManifest(name, (manifest) => { manifest.formatVersion = where === 'list' ? 3 : 2 })
  const before = await snapshot(dataDir)
  await expect(backups.restore(name)).rejects.toThrow(NewerDataError)
  expect(await snapshot(dataDir)).toEqual(before)
})

test.each(['my data', 'my data.restoring'])('when "%s" cannot be moved, the current work stays', async (folder) => {
  const { name } = await backups.create('manual')
  await writeFile(path.join(dataDir, 'extra.json'), '{}')
  const before = await snapshot(dataDir)
  held.isHeld = (from) => path.basename(from) === folder
  const error = await backups.restore(name).catch((e) => e)
  expect(error).not.toBeInstanceOf(RestoreInterruptedError)
  expect(error.message).toBe('held by another program')
  expect(await snapshot(dataDir)).toEqual(before)
  expect(await siblings()).toEqual(['my data', 'my data-backups'])
})

test('when the work cannot even be moved back, the next start does it', async () => {
  await prepareData(dataDir)
  const { name } = await backups.create('manual')
  await writeFile(path.join(dataDir, 'extra.json'), '{}')
  const before = await snapshot(dataDir)
  held.isHeld = (from) => /\.(restoring|replaced)$/.test(from)
  const error = await backups.restore(name).catch((e) => e)
  expect(error).toBeInstanceOf(RestoreInterruptedError)
  expect(error.message).toMatch('start it again')
  expect(error.cause).toMatchObject({ code: 'EPERM' })
  expect(await siblings()).toEqual(['my data-backups', 'my data.replaced', 'my data.restoring'])

  held.isHeld = () => false
  await prepareData(dataDir)
  expect(await snapshot(dataDir)).toEqual(before)
  expect(await siblings()).toEqual(['my data', 'my data-backups'])
})

test('when the restored work cannot be prepared, it is already in place', async () => {
  const { name } = await backups.create('manual')
  await writeFile(path.join(dataDir, 'extra.json'), '{}')
  held.isHeld = (file) => path.basename(file) === 'format.json'
  const error = await backups.restore(name).catch((e) => e)
  expect(error).toBeInstanceOf(RestoreInterruptedError)
  expect(error.cause).toMatchObject({ code: 'EPERM' })
  expect(await snapshot(dataDir)).toEqual(await snapshot(sample))
})

test('a restore first settles one that was interrupted', async () => {
  const { name } = await backups.create('manual')
  await prepareData(dataDir)
  await mkdir(`${dataDir}.restoring`)
  await writeFile(path.join(`${dataDir}.restoring`, 'half.json'), '{')
  await cp(sample, `${dataDir}.replaced`, { recursive: true })
  await backups.restore(name)
  expect(await snapshot(dataDir)).toEqual({ ...(await snapshot(sample)), 'format.json': expect.any(String) })
  expect(await readFormat(dataDir)).toBe(2)
  expect(await siblings()).toEqual(['my data', 'my data-backups'])
})

test('a restore does not go ahead when the current work cannot be backed up', async () => {
  const { name } = await backups.create('manual')
  await writeFile(path.join(dataDir, 'extra.json'), '{}')
  const before = await snapshot(dataDir)
  held.isHeld = (from) => from.endsWith('before-restore.tmp')
  await expect(backups.restore(name)).rejects.toThrow('held by another program')
  expect(await snapshot(dataDir)).toEqual(before)
  expect(await siblings()).toEqual(['my data', 'my data-backups'])
})

test('work from version 0.1.0 kept in OneDrive is backed up and marked', async () => {
  const before = await snapshot(dataDir)
  oneDrive.on = true
  await prepareData(dataDir)
  const { backups: [backup] } = await backups.list()
  oneDrive.on = false
  expect(backup).toMatchObject({ reason: 'before-update' })
  expect(await snapshot(inBackup(backup!.name, 'data'))).toEqual(before)
  expect(await readFormat(dataDir)).toBe(2)
})

test('backups kept in OneDrive are listed and restored', async () => {
  await prepareData(dataDir)
  const before = await snapshot(dataDir)
  const backup = await backups.create('manual')
  await mkdir(inBackup('no manifest'))
  await writeFile(inBackup('note.txt'), 'mine')
  await writeFile(path.join(dataDir, 'extra.json'), '{}')
  oneDrive.on = true
  const list = await backups.list()
  await backups.restore(backup.name)
  oneDrive.on = false
  expect(list.backups).toContainEqual(backup)
  expect(list.damaged).toEqual(['no manifest'])
  expect(await snapshot(dataDir)).toEqual(before)
})

test('a real link inside the data folder is still refused', async () => {
  const outside = path.join(path.dirname(dataDir), 'outside')
  await mkdir(outside)
  await symlink(outside, path.join(dataDir, 'linked'), 'junction')
  await expect(backups.create('manual')).rejects.toThrow('it is a link, not a file')
})
