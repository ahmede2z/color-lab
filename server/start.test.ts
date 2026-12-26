import { cp, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { connect, createServer, type AddressInfo, type Server } from 'node:net'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, expect, test } from 'vitest'
import { BackupStore } from './backup.ts'
import { NewerDataError, readFormat } from './data-folder.ts'
import { snapshot } from './snapshot.ts'
import { start } from './start.ts'

const sample = path.join(import.meta.dirname, 'fixtures', 'data-v1')

const cleanup: (() => Promise<unknown>)[] = []
afterEach(async () => { for (const fn of cleanup.splice(0).reverse()) await fn() })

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
