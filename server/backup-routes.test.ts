import { cp, mkdtemp, readdir, rename, writeFile } from 'node:fs/promises'
import { get as httpGet, type IncomingMessage } from 'node:http'
import { connect, type AddressInfo, type Socket } from 'node:net'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import type { FastifyInstance } from 'fastify'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { buildApp } from './app.ts'
import { backupFolder } from './backup.ts'
import { prepareData } from './data-folder.ts'
import { RecordStore } from './records.ts'
import { snapshot } from './snapshot.ts'

// Lets a test make chosen folder moves fail or wait, and hold a save just before it is written.
const disk = vi.hoisted(() => ({
  beforeMove: async (_from: string): Promise<void> => {},
  beforeWrite: async (_file: string): Promise<void> => {},
}))
vi.mock('./files.ts', async (importOriginal) => {
  const files = await importOriginal<typeof import('./files.ts')>()
  return {
    ...files,
    moveFolder: async (from: string, to: string) => {
      await disk.beforeMove(from)
      return files.moveFolder(from, to)
    },
    writeJsonAtomic: async (file: string, value: unknown) => {
      await disk.beforeWrite(file)
      return files.writeJsonAtomic(file, value)
    },
  }
})

// Windows sometimes takes over 5 seconds to move a folder that has just received a large file.
vi.setConfig({ testTimeout: 30_000 })

const sample = path.join(import.meta.dirname, 'fixtures', 'data-v1')
const host = '127.0.0.1:1'
const supplier = { name: 'مورد', contact: '', notes: '' }

let parent: string
let dataDir: string
let app: FastifyInstance
beforeEach(async () => {
  disk.beforeMove = disk.beforeWrite = async () => {}
  parent = await mkdtemp(path.join(tmpdir(), 'colorlab backup routes '))
  dataDir = path.join(parent, 'data')
  await cp(sample, dataDir, { recursive: true })
  app = buildApp({ dataDir })
})
afterEach(async () => {
  vi.restoreAllMocks()
  await app.close()
})

async function send(method: 'GET' | 'HEAD' | 'POST' | 'PUT', url: string, payload?: object, headers = {}) {
  const response = await app.inject({ method, url: `/api/${url}`, payload, headers: { host, ...headers } })
  return { status: response.statusCode, body: response.body ? response.json() : null, headers: response.headers }
}
const makeBackup = async (): Promise<string> => (await send('POST', 'backups')).body.name
const restore = (name: string) => send('POST', `backups/${encodeURIComponent(name)}/restore`)
const setLanguage = async (language: string) => {
  const { settings } = (await send('GET', 'settings')).body
  return send('PUT', 'settings', { revision: settings.revision, language })
}
const language = async () => (await send('GET', 'settings')).body.settings.language

const restored = { status: 200, body: { ok: true } }
const pending = (promise: Promise<unknown>) => Promise.race([promise, delay(200, 'pending')])
const fail = () => { throw Object.assign(new Error('held by another program'), { code: 'EPERM' }) }

/** Stops a restore just before it moves the data folder. */
function holdMove() {
  const reached = Promise.withResolvers<void>()
  const go = Promise.withResolvers<void>()
  disk.beforeMove = async (from) => {
    if (from !== dataDir) return
    reached.resolve()
    await go.promise
  }
  return { reached: reached.promise, go: go.resolve }
}

async function listen(): Promise<number> {
  await app.listen({ host: '127.0.0.1', port: 0 })
  return (app.server.address() as AddressInfo).port
}

/** Sends the start of a request, or all of it, on a connection the test can cut. */
function sendRaw(port: number, method: string, url: string, body: string, headers = '', length = Buffer.byteLength(body)) {
  const socket = connect(port, '127.0.0.1')
  socket.on('error', () => {})
  socket.write(`${method} /api/${url} HTTP/1.1\r\nHost: 127.0.0.1:${port}\r\nContent-Length: ${length}\r\n${headers}\r\n${body}`)
  return socket
}
const json = 'Content-Type: application/json\r\n'

/** Sends several requests at once on one connection, without waiting for the answers. */
function sendTogether(port: number, requests: { method: string; url: string; body?: string }[]) {
  const socket = connect(port, '127.0.0.1')
  socket.on('error', () => {})
  socket.write(requests.map(({ method, url, body = '' }) =>
    `${method} /api/${url} HTTP/1.1\r\nHost: 127.0.0.1:${port}\r\nContent-Length: ${Buffer.byteLength(body)}\r\n${body && json}\r\n${body}`).join(''))
  return socket
}

/** Uploads 20 MB and returns the address of the file. */
async function uploadLarge(): Promise<string> {
  const { body } = await app.inject({
    method: 'POST', url: '/api/documents', payload: Buffer.alloc(20 * 1024 * 1024, 7),
    headers: { host, 'content-type': 'application/octet-stream', 'x-file-name': 'large.pdf' },
  })
  return `documents/${JSON.parse(body).id}/files/1`
}

/** Uploads 20 MB and reads only the first part of it. */
async function startReading() {
  const file = await uploadLarge()
  const url = `http://127.0.0.1:${await listen()}/api/${file}`
  const response = await new Promise<IncomingMessage>((resolve, reject) => httpGet(url, resolve).on('error', reject))
  response.on('error', () => {})
  await new Promise<void>((resolve) => response.once('data', () => { response.pause(); resolve() }))
  return response
}

test('a backup is made, listed and restored', async () => {
  const made = await send('POST', 'backups')
  expect(made).toMatchObject({ status: 201, body: { reason: 'manual', formatVersion: 1 } })
  expect((await send('GET', 'backups')).body).toEqual({ backups: [made.body], damaged: [], folder: backupFolder(dataDir) })
  await setLanguage('ar')
  expect(await language()).toBe('ar')
  expect(await restore(made.body.name)).toMatchObject(restored)
  expect(await language()).toBe('en')
})

test('a backup that the user renamed to a long Arabic name can be restored', async () => {
  const name = 'نسخة قبل تجربة الأحمر على القطن '.repeat(6).trim()
  await rename(path.join(backupFolder(dataDir), await makeBackup()), path.join(backupFolder(dataDir), name))
  expect(await restore(name)).toMatchObject(restored)
})

test('a damaged backup is refused', async () => {
  const name = await makeBackup()
  await writeFile(path.join(backupFolder(dataDir), name, 'data', 'settings.json'), '{}')
  expect(await restore(name)).toMatchObject({ status: 409, body: { error: 'backup-damaged' } })
  expect((await setLanguage('ar')).status).toBe(200)
})

test('a backup from a newer version is refused', async () => {
  await writeFile(path.join(dataDir, 'format.json'), '{ "version": 3 }')
  expect(await restore(await makeBackup())).toMatchObject({ status: 409, body: { error: 'backup-newer' } })
})

test('a name outside the backup folder is not found', async () => {
  await makeBackup()
  expect(await send('POST', 'backups/..%2Fdata/restore')).toMatchObject({ status: 404, body: { error: 'not-found' } })
})

test('another website cannot back up, restore or export', async () => {
  const name = encodeURIComponent(await makeBackup())
  const before = await snapshot(parent)
  const evil = { origin: 'https://evil.example' }
  expect((await send('POST', 'backups', undefined, evil)).status).toBe(403)
  expect((await send('POST', `backups/${name}/restore`, undefined, evil)).status).toBe(403)
  expect((await send('GET', 'export', undefined, evil)).status).toBe(403)
  expect(await snapshot(parent)).toEqual(before)
})

test('a restore waits for a document that is still being read', async () => {
  const name = await makeBackup()
  const reading = await startReading()
  const result = restore(name)
  expect(await pending(result)).toBe('pending')
  reading.resume()
  expect(await result).toMatchObject(restored)
  expect(reading.complete).toBe(true)
})

test('a cancelled download lets a restore go on', async () => {
  const name = await makeBackup()
  const reading = await startReading()
  const result = restore(name)
  expect(await pending(result)).toBe('pending')
  reading.destroy()
  expect(await result).toMatchObject(restored)
})

test('a download held open too long stops a backup or restore from starting, and saving goes on', async () => {
  await app.close()
  app = buildApp({ dataDir, waitLimit: 1000 })
  const name = await makeBackup()
  const reading = await startReading()
  const before = await snapshot(parent)
  const busy = { status: 503, body: { error: 'busy' } }
  expect(await restore(name)).toMatchObject(busy)
  expect(await send('POST', 'backups')).toMatchObject(busy)
  expect(await snapshot(parent)).toEqual(before)
  expect((await setLanguage('ar')).status).toBe(200)
  reading.destroy()
  expect(await restore(name)).toMatchObject(restored)
})

test('a cancelled upload lets a restore go on', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  const name = await makeBackup()
  const port = await listen()
  const uploading = sendRaw(port, 'POST', 'documents', 'half', 'Content-Type: application/octet-stream\r\nX-File-Name: a.pdf\r\n', 1000)
  const documents = () => readdir(path.join(dataDir, 'documents'))
  await expect.poll(async () => (await documents()).length).toBe(2)
  const result = restore(name)
  expect(await pending(result)).toBe('pending')
  uploading.destroy()
  expect(await result).toMatchObject(restored)
  expect(await documents()).toHaveLength(1)
})

test.each(['recipes', 'file'])('answers (%s) still queued behind another one do not hold up a backup after the connection is cut', async (kind) => {
  await app.close()
  app = buildApp({ dataDir, waitLimit: 2000 })
  const file = await uploadLarge()
  const get = (url: string) => ({ method: 'GET', url })
  const queued = get(kind === 'file' ? file : 'recipes')
  // Nobody reads the large file, so the two answers after it never get their turn.
  const connection = sendTogether(await listen(), [get(file), queued, queued])
  await delay(200)
  expect(await pending(send('POST', 'backups'))).toBe('pending')
  connection.destroy()
  expect((await send('POST', 'backups')).status).toBe(201)
})

test('requests sent together and abandoned while a restore runs are not carried out', async () => {
  const name = await makeBackup()
  const port = await listen()
  const moving = holdMove()
  const result = restore(name)
  await moving.reached
  const create = { method: 'POST', url: 'suppliers', body: JSON.stringify(supplier) }
  const connection = sendTogether(port, [create, create, create])
  await delay(50)
  connection.destroy()
  await delay(50)
  moving.go()
  expect(await result).toMatchObject(restored)
  expect((await send('POST', 'backups')).status).toBe(201)
  expect((await send('GET', 'suppliers')).body.records).toHaveLength(1)
})

test('many requests on one connection do not collect listeners', async () => {
  const warnings: Error[] = []
  const collect = (warning: Error) => warnings.push(warning)
  process.on('warning', collect)
  try {
    const port = await listen()
    const accepted = new Promise<Socket>((resolve) => app.server.once('connection', resolve))
    const connection = sendTogether(port, Array(30).fill({ method: 'GET', url: 'settings' }))
    const socket = await accepted
    let answers = ''
    connection.on('data', (part) => { answers += part })
    const count = () => answers.split('HTTP/1.1 200').length - 1
    await expect.poll(count).toBe(30)
    const listeners = socket.listenerCount('close')
    for (let sent = 31; sent <= 60; sent++) {
      connection.write(`GET /api/settings HTTP/1.1\r\nHost: 127.0.0.1:${port}\r\n\r\n`)
      await expect.poll(count, { interval: 2 }).toBe(sent)
    }
    expect(socket.listenerCount('close')).toBe(listeners)
    expect(warnings).toEqual([])
    connection.destroy()
  } finally {
    process.off('warning', collect)
  }
})

test('a request cut off in the middle of its text lets a restore go on', async () => {
  const name = await makeBackup()
  const cut = sendRaw(await listen(), 'POST', 'suppliers', '{"name":', json, 1000)
  const result = restore(name)
  await delay(50)
  cut.destroy()
  expect(await result).toMatchObject(restored)
})

test('a restore waits for a save to finish even when its browser has gone', async () => {
  const name = await makeBackup()
  const reached = Promise.withResolvers<void>()
  const go = Promise.withResolvers<void>()
  disk.beforeWrite = async (file) => {
    if (!file.includes('suppliers')) return
    reached.resolve()
    await go.promise
  }
  const saving = sendRaw(await listen(), 'POST', 'suppliers', JSON.stringify(supplier), json)
  await reached.promise
  saving.destroy()
  const result = restore(name)
  expect(await pending(result)).toBe('pending')
  go.resolve()
  expect(await result).toMatchObject(restored)
  expect((await send('GET', 'suppliers')).body.records).toHaveLength(1)
})

test('requests wait while a restore runs, and one that was abandoned is never carried out', async () => {
  const name = await makeBackup()
  const port = await listen()
  const moving = holdMove()
  const result = restore(name)
  await moving.reached
  const abandoned = sendRaw(port, 'POST', 'suppliers', JSON.stringify(supplier), json)
  const waiting = send('GET', 'suppliers')
  expect(await pending(waiting)).toBe('pending')
  expect((await send('GET', 'health')).status).toBe(200)
  abandoned.destroy()
  await delay(50)
  moving.go()
  expect(await result).toMatchObject(restored)
  expect((await waiting).body.records).toHaveLength(1)
  expect(await restore(name)).toMatchObject(restored)
  expect((await send('GET', 'suppliers')).body.records).toHaveLength(1)
})

test('refused, unknown, failed and HEAD requests do not hold up a restore', async () => {
  const name = await makeBackup()
  const document = (await send('GET', 'documents')).body.records[0].id
  const answers = [
    await send('GET', 'settings', undefined, { host: 'evil.example' }),
    await send('GET', 'nothing'),
    await send('POST', 'suppliers', {}),
    await send('GET', 'documents/nothing/files/1'),
    await send('HEAD', `documents/${document}/files/1`),
  ]
  expect(answers.map((answer) => answer.status)).toEqual([403, 404, 400, 404, 200])
  expect(await restore(name)).toMatchObject(restored)
})

test.each<[string, (file: string) => boolean]>([
  ['the work cannot be moved back', (from) => /\.(restoring|replaced)$/.test(from)],
  ['the restored work cannot be prepared', (file) => path.basename(file) === 'format.json'],
])('when %s, nothing is saved until ColorLab restarts', async (_fault, isHeld) => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  const name = await makeBackup()
  await prepareData(dataDir)
  const moving = holdMove()
  const first = restore(name)
  await moving.reached
  const waiting = send('POST', 'suppliers', supplier)
  expect(await pending(waiting)).toBe('pending')
  disk.beforeMove = disk.beforeWrite = async (file) => { if (isHeld(file)) fail() }
  moving.go()
  expect(await first).toMatchObject({ status: 500, body: { error: 'restart-needed' } })
  expect(log).toHaveBeenCalledOnce()
  const before = await snapshot(parent)
  const answers = [
    await waiting,
    await send('POST', 'suppliers', supplier),
    await send('PUT', 'settings', { revision: 1, language: 'ar' }),
    await send('GET', 'recipes'),
    await send('GET', 'backups'),
    await send('POST', 'backups'),
    await restore(name),
  ]
  for (const answer of answers) expect(answer).toMatchObject({ status: 503, body: { error: 'restart-needed' } })
  expect((await send('GET', 'health')).status).toBe(200)
  expect(await snapshot(parent)).toEqual(before)

  disk.beforeMove = disk.beforeWrite = async () => {}
  await prepareData(dataDir)
  const restarted = buildApp({ dataDir })
  expect((await restarted.inject({ url: '/api/suppliers', headers: { host } })).json().records).toHaveLength(1)
  await restarted.close()
})

test('a restore that fails before anything is moved leaves ColorLab working', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  const name = await makeBackup()
  disk.beforeMove = async (from) => { if (from === dataDir) fail() }
  expect(await restore(name)).toMatchObject({ status: 500, body: { error: 'failed' } })
  expect((await setLanguage('ar')).status).toBe(200)
})

test('ColorLab closes while a restore is waiting, and the restore does not run afterwards', async () => {
  const name = await makeBackup()
  await startReading()
  const { port } = app.server.address() as AddressInfo
  const before = await snapshot(parent)
  const url = `http://127.0.0.1:${port}/api`
  const cutOff = [
    fetch(`${url}/backups/${encodeURIComponent(name)}/restore`, { method: 'POST' }), fetch(`${url}/settings`),
  ].map((request) => request.catch(() => {}))
  await delay(50)
  expect(await Promise.race([app.close().then(() => 'closed'), delay(1000, 'still open')])).toBe('closed')
  await Promise.all(cutOff)
  await delay(100)
  expect(await snapshot(parent)).toEqual(before)
})

test('the export holds every record and version', async () => {
  vi.useFakeTimers({ now: new Date(2026, 11, 26, 0, 30), toFake: ['Date'] })
  try {
    const { status, body, headers } = await send('GET', 'export')
    expect(status).toBe(200)
    expect(headers['content-type']).toMatch('application/json')
    expect(headers['content-disposition']).toBe('attachment; filename="ColorLab export 2026-12-26.json"')
    expect(body).toMatchObject({
      app: 'ColorLab', formatVersion: 2, exportedAt: new Date(2026, 11, 26, 0, 30).toISOString(), damagedFiles: [],
    })
    const counts = Object.entries(body.collections).map(([name, records]) => [name, (records as unknown[]).length])
    expect(Object.fromEntries(counts)).toEqual({ recipes: 2, materials: 2, suppliers: 1, references: 1, fabrics: 1, documents: 1 })
    const recipe = body.collections.recipes.find((item: { name: string }) => item.name === 'Orange transparent')
    expect(recipe.versions.map((version: { revision: number }) => version.revision)).toEqual([2, 1])
    expect(body.collections.materials.map((material: { name: string }) => material.name)).toContain('أحمر 021')
  } finally {
    vi.useRealTimers()
  }
})

test('the export names files it could not read and includes the rest', async () => {
  const folder = path.join(dataDir, 'recipes', '0ad3baaf-3681-465b-8b48-cf71380a8939', 'versions')
  await writeFile(path.join(folder, '0001.json'), '{')
  await writeFile(path.join(dataDir, 'materials', '22ba4063-d7dd-4f21-bf22-807cfdf7b6cd.json'), '{')
  const { body } = await send('GET', 'export')
  expect(body.damagedFiles.toSorted()).toEqual([
    'materials/22ba4063-d7dd-4f21-bf22-807cfdf7b6cd.json',
    'recipes/0ad3baaf-3681-465b-8b48-cf71380a8939/versions/0001.json',
  ])
  expect(body.collections.recipes).toHaveLength(2)
  expect(body.collections.materials).toHaveLength(1)
})

test('the export stays consistent when another tab saves or deletes a recipe meanwhile', async () => {
  const listVersions = RecordStore.prototype.listVersions
  vi.spyOn(RecordStore.prototype, 'listVersions').mockImplementation(async function (this: RecordStore<'recipes'>, id) {
    const recipe = await this.get(id)
    if (recipe.name === 'Orange transparent') await this.update(id, recipe.revision, { ...recipe, name: 'Later' })
    else await this.remove(id)
    return listVersions.call(this, id)
  })
  const { status, body } = await send('GET', 'export')
  expect(status).toBe(200)
  expect(body.collections.recipes).toMatchObject([
    { name: 'Orange transparent', revision: 2, versions: [{ revision: 2 }, { revision: 1 }] },
  ])
})
