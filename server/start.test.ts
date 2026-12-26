import { cp, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { connect, createServer, type AddressInfo, type Server } from 'node:net'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, expect, test, vi } from 'vitest'
import { backupFolder, BackupStore } from './backup.ts'
import { NewerDataError, readFormat } from './data-folder.ts'
import { snapshot } from './snapshot.ts'
import { start } from './start.ts'

// Lets a test make every folder move fail, as Windows does when another program keeps a file open.
const held = vi.hoisted(() => ({ on: false }))
vi.mock('./files.ts', async (importOriginal) => {
  const files = await importOriginal<typeof import('./files.ts')>()
  return {
    ...files,
    moveFolder: async (from: string, to: string) => {
      if (held.on) throw new Error('held by another program')
      return files.moveFolder(from, to)
    },
  }
})

// These tests copy, check and move whole folders, which is slow on GitHub's computers.
vi.setConfig({ testTimeout: 30_000 })

const sample = path.join(import.meta.dirname, 'fixtures', 'data-v1')

const cleanup: (() => Promise<unknown>)[] = []
afterEach(async () => { held.on = false; for (const fn of cleanup.splice(0).reverse()) await fn() })

const dataDir = async () => path.join(await mkdtemp(path.join(tmpdir(), 'colorlab start ')), 'data')
const occupy = () => new Promise<Server>((resolve) => {
  const server = createServer((socket) => socket.destroy())
  server.listen(0, '127.0.0.1', () => {
    cleanup.push(() => new Promise((done) => server.close(done)))
    resolve(server)
  })
})
const portOf = (server: Server) => (server.address() as AddressInfo).port
async function freePorts(count: number) {
  const servers = await Promise.all(Array.from({ length: count }, occupy))
  const ports = servers.map(portOf)
  await Promise.all(cleanup.splice(-count).map((fn) => fn()))
  return ports
}
async function run(options: Parameters<typeof start>[0]) {
  const running = await start(options)
  cleanup.push(() => running.close())
  return running
}

test('uses the next port when the first is busy', async () => {
  const busy = portOf(await occupy())
  const [free] = await freePorts(1)
  const running = await run({ dataDir: await dataDir(), ports: [busy, free!] })
  expect(running).toMatchObject({ url: `http://127.0.0.1:${free}`, alreadyRunning: false })
})

test('a second start finds the running copy, even on a later port', async () => {
  const [first, second] = await freePorts(2)
  const dir = await dataDir()
  await run({ dataDir: dir, ports: [second!] })
  expect(await run({ dataDir: dir, ports: [first!, second!] }))
    .toMatchObject({ url: `http://127.0.0.1:${second}`, alreadyRunning: true })
})

test('a second start does not touch the data of the running copy', async () => {
  const [port] = await freePorts(1)
  const dir = await dataDir()
  await run({ dataDir: dir, ports: [port!] })
  // The running copy is in the middle of a restore, and its data is not marked yet.
  await cp(sample, dir, { recursive: true })
  await rm(path.join(dir, 'format.json'))
  await cp(sample, `${dir}.restoring`, { recursive: true })
  await cp(sample, `${dir}.replaced`, { recursive: true })
  const before = await snapshot(path.dirname(dir))
  expect(await run({ dataDir: dir, ports: [port!] })).toMatchObject({ alreadyRunning: true })
  expect(await snapshot(path.dirname(dir))).toEqual(before)
})

test('starting with work from version 0.1.0 backs it up first', async () => {
  const [port] = await freePorts(1)
  const dir = await dataDir()
  await cp(sample, dir, { recursive: true })
  await run({ dataDir: dir, ports: [port!] })
  expect((await new BackupStore(dir).list()).backups).toMatchObject([{ reason: 'before-update' }])
  expect(await readFormat(dir)).toBe(2)
})

test('does not start with work from a newer version', async () => {
  const [port] = await freePorts(1)
  const dir = await dataDir()
  await cp(sample, dir, { recursive: true })
  await writeFile(path.join(dir, 'format.json'), '{ "version": 3 }')
  await expect(start({ dataDir: dir, ports: [port!] })).rejects.toThrow(NewerDataError)
})

const failedStart = async (dataDir: string, onBackup?: () => void): Promise<Error> => {
  const error = await start({ dataDir, ports: await freePorts(1), onBackup }).catch((e) => e)
  expect(error).toBeInstanceOf(Error)
  return error
}
const advice = `What to do:
  - Free some disk space.
  - If the folder is in OneDrive, connect to the internet.
  - Close programs that use the folder.
  Then start ColorLab again.`

test.each(['a normal start', 'an interrupted restore'])('explains when the work cannot be backed up (after %s)', async (state) => {
  const dir = await dataDir()
  await cp(sample, dir, { recursive: true })
  const before = await snapshot(dir)
  await writeFile(backupFolder(dir), 'a file where the backups belong')
  if (state === 'an interrupted restore') {
    await rename(dir, `${dir}.replaced`)
    await cp(sample, `${dir}.restoring`, { recursive: true })
  }
  const { message, cause } = await failedStart(dir)
  expect(message).toBe(`ColorLab could not get your work ready. Your work was not changed.

  Data folder: ${dir}
  Reason: ${(cause as Error).message}

  ${advice}`)
  expect((cause as Error).message).toContain('EEXIST')
  expect(await snapshot(dir)).toEqual(before)
})

test('explains where the work is when an interrupted restore cannot be put right', async () => {
  const dir = await dataDir()
  await cp(sample, `${dir}.replaced`, { recursive: true })
  const before = await snapshot(path.dirname(dir))
  held.on = true
  expect((await failedStart(dir)).message).toBe(`ColorLab could not get your work ready. Your work was not changed.

  Data folder: ${dir}
  A restore was interrupted. Until ColorLab can move your work back there, it is in: ${dir}.replaced
  Reason: held by another program

  ${advice}`)
  expect(await snapshot(path.dirname(dir))).toEqual(before)
})

test('explains a damaged format.json', async () => {
  const dir = await dataDir()
  await cp(sample, dir, { recursive: true })
  const file = path.join(dir, 'format.json')
  await writeFile(file, '{')
  expect((await failedStart(dir)).message).toBe(`ColorLab could not get your work ready. Your work was not changed.

  This file is damaged: ${file}

  What to do:
  - A backup of the data folder may hold a good copy of this file.
    If you have one, copy it over the damaged file, then start ColorLab again.`)
  expect(await readFile(file, 'utf8')).toBe('{')
})

test('problems that explain themselves keep their own text', async () => {
  const newer = await dataDir()
  await cp(sample, newer, { recursive: true })
  await writeFile(path.join(newer, 'format.json'), '{ "version": 3 }')
  expect((await failedStart(newer)).message)
    .toBe('This work was saved by a newer version of ColorLab. Use that version to open it. Nothing was changed.')

  const unclear = await dataDir()
  await cp(sample, unclear, { recursive: true })
  await cp(sample, `${unclear}.replaced`, { recursive: true })
  const unfinished = await dataDir()
  await cp(sample, `${unfinished}.restoring`, { recursive: true })
  for (const dir of [unclear, unfinished]) {
    const { message } = await failedStart(dir)
    expect(message).toContain('Nothing was deleted.')
    expect(message).not.toContain('What to do')
  }
})

test('announces a backup before an update', async () => {
  const dir = await dataDir()
  await cp(sample, dir, { recursive: true })
  const onBackup = vi.fn()
  const options = { dataDir: dir, ports: await freePorts(1), onBackup }
  await (await start(options)).close()
  await (await start(options)).close()
  expect(onBackup).toHaveBeenCalledOnce()
})

test('a different data folder starts its own copy', async () => {
  const [first, second] = await freePorts(2)
  await run({ dataDir: await dataDir(), ports: [first!, second!] })
  expect(await run({ dataDir: await dataDir(), ports: [first!, second!] }))
    .toMatchObject({ url: `http://127.0.0.1:${second}`, alreadyRunning: false })
})

test('explains when every port is busy', async () => {
  const busy = portOf(await occupy())
  await expect(start({ dataDir: await dataDir(), ports: [busy] })).rejects.toThrow(/no free port/i)
})

test('closes at once even when a browser holds an unused connection open', async () => {
  const [port] = await freePorts(1)
  const running = await start({ dataDir: await dataDir(), ports: [port!] })
  const socket = connect(port!, '127.0.0.1')
  cleanup.push(async () => socket.destroy())
  await new Promise((resolve) => socket.once('connect', resolve))
  await fetch(`${running.url}/api/health`)
  const closed = running.close().then(() => 'closed')
  expect(await Promise.race([closed, new Promise((resolve) => setTimeout(resolve, 1000, 'still open'))])).toBe('closed')
})
