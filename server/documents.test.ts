import { mkdtemp, readdir, rm } from 'node:fs/promises'
import { connect, type AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import path from 'node:path'
import type { FastifyInstance } from 'fastify'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { buildApp } from './app.ts'

let dir: string
let app: FastifyInstance
beforeEach(async () => {
  dir = await mkdtemp(path.join(tmpdir(), 'colorlab documents '))
  app = buildApp({ dataDir: dir })
})
afterEach(() => app.close())

const host = '127.0.0.1:1'
const upload = async (name: string, content: Buffer | string, url = 'documents', headers = {}) => {
  const response = await app.inject({
    method: 'POST', url: `/api/${url}`, payload: content,
    headers: { host, 'content-type': 'application/octet-stream', 'x-file-name': encodeURIComponent(name), ...headers },
  })
  return { status: response.statusCode, body: response.json() }
}
const get = (url: string) => app.inject({ url: `/api/${url}`, headers: { host } })
const put = async (id: string, revision: number, data: object) => {
  const response = await app.inject({ method: 'PUT', url: `/api/documents/${id}`, payload: { revision, data }, headers: { host } })
  return { status: response.statusCode, body: response.json() }
}
const filesOf = (id: string) => readdir(path.join(dir, 'documents', id, 'files'))

test('an uploaded file is stored unchanged and opens with its own name', async () => {
  const content = Buffer.from([0x25, 0x50, 0x44, 0x46, 0, 255, 10, 13])
  const { status, body } = await upload('نشرة فنية 1.pdf', content)
  expect(status).toBe(201)
  expect(body).toMatchObject({ title: 'نشرة فنية 1', revision: 1, files: [{ number: 1, name: 'نشرة فنية 1.pdf', size: 8 }], links: [] })
  expect(await filesOf(body.id)).toEqual(['0001-نشرة فنية 1.pdf'])
  const file = await get(`documents/${body.id}/files/1`)
  expect(file.rawPayload.equals(content)).toBe(true)
  expect(file.headers).toMatchObject({ 'content-type': 'application/pdf', 'content-length': '8', 'x-content-type-options': 'nosniff' })
  expect(file.headers['content-disposition']).toBe(`inline; filename*=UTF-8''${encodeURIComponent('نشرة فنية 1.pdf')}`)
  expect((await get(`documents/${body.id}/files/1?download=1`)).headers['content-disposition']).toMatch(/^attachment/)
})

test.each([
  ['..\\..\\evil: a?.pdf', /^0001-[^\\/:*?"<>|]+\.pdf$/], ['../../../x.txt', /^0001-[^\\/]+\.txt$/], ['CON', /^0001-CON$/],
  [`${'ن'.repeat(400)}.pdf`, /^0001-ن{50,150}\.pdf$/], ['ends with dot. ', /^0001-ends with dot$/],
])('the name %j is made safe on disk and kept in the record', async (name, stored) => {
  const { body } = await upload(name, 'x')
  expect(body.files[0].name).toBe(name)
  const names = await filesOf(body.id)
  expect(names).toHaveLength(1)
  expect(names[0]).toMatch(stored)
  expect((await get(`documents/${body.id}/files/1`)).body).toBe('x')
  expect(await readdir(dir)).toEqual(['documents'])
})

test.each([['page.html'], ['drawing.svg'], ['sheet.xlsx'], ['no extension']])('%s is only downloaded', async (name) => {
  const { body } = await upload(name, '<script>alert(1)</script>')
  const { headers } = await get(`documents/${body.id}/files/1`)
  expect(headers['content-type']).toBe('application/octet-stream')
  expect(headers['content-disposition']).toMatch(/^attachment/)
})

test('plain text opens in UTF-8 or Windows Arabic', async () => {
  const utf = await upload('a.txt', 'أحمر')
  expect((await get(`documents/${utf.body.id}/files/1`)).headers['content-type']).toBe('text/plain; charset=utf-8')
  const windows = await upload('b.txt', Buffer.from([0xc3, 0xcd, 0xe3, 0xd1]))
  expect((await get(`documents/${windows.body.id}/files/1`)).headers['content-type']).toBe('text/plain; charset=windows-1256')
})

test('two files with one name are two documents', async () => {
  const [a, b] = await Promise.all([upload('same.pdf', 'a'), upload('same.pdf', 'b')])
  expect(a.body.id).not.toBe(b.body.id)
  expect((await get(`documents/${b.body.id}/files/1`)).body).toBe('b')
})

test('replacing keeps the earlier file, the details and the links', async () => {
  const { body: first } = await upload('v1.pdf', 'one')
  const links = [{ collection: 'materials', id: first.id, name: 'Base' }]
  const { body: edited } = await put(first.id, 1, { ...first, title: 'Base sheet', links })
  const { body: replaced } = await upload('v2.pdf', 'two', `documents/${first.id}/files`, { 'x-revision': '2' })
  expect(edited.revision).toBe(2)
  expect(replaced).toMatchObject({ title: 'Base sheet', links, revision: 3, files: [{ number: 1, name: 'v1.pdf' }, { number: 2, name: 'v2.pdf' }] })
  expect((await get(`documents/${first.id}/files/1`)).body).toBe('one')
  expect((await get(`documents/${first.id}/files/2`)).body).toBe('two')
  const stale = await upload('v3.pdf', 'three', `documents/${first.id}/files`, { 'x-revision': '2' })
  expect(stale.status).toBe(409)
  expect(await filesOf(first.id)).toHaveLength(2)
})

test('saving details cannot change the file list', async () => {
  const { body } = await upload('a.pdf', 'a')
  const saved = await put(body.id, 1, { ...body, files: [{ number: 9, name: 'fake', size: 1, uploadedAt: body.createdAt }] })
  expect(saved.body.files).toEqual(body.files)
  expect((await put(body.id, 2, { ...body, title: ' ' })).status).toBe(400)
})

test('a file over 100 MB is refused before it is read', async () => {
  const response = await upload('big.pdf', 'x', 'documents', { 'content-length': String(100 * 1024 * 1024 + 1) })
  expect(response).toEqual({ status: 413, body: { error: 'too-large' } })
})

test('an upload that stops halfway leaves nothing behind', async () => {
  await app.listen({ host: '127.0.0.1', port: 0 })
  const { port } = app.server.address() as AddressInfo
  const socket = connect(port, '127.0.0.1')
  socket.write(`POST /api/documents HTTP/1.1\r\nHost: 127.0.0.1:${port}\r\nContent-Type: application/octet-stream\r\nX-File-Name: a.pdf\r\nContent-Length: 1000\r\n\r\nhalf`)
  const folder = () => readdir(path.join(dir, 'documents')).catch(() => [] as string[])
  await expect.poll(async () => (await folder()).length).toBe(1)
  socket.destroy()
  await expect.poll(folder).toEqual([])
  expect((await get('documents')).json()).toEqual({ records: [], damagedFiles: [] })
})

test('a file removed by hand is reported, and a deleted document can be restored with its file', async () => {
  const { body } = await upload('a.pdf', 'a')
  await app.inject({ method: 'DELETE', url: `/api/documents/${body.id}`, headers: { host } })
  expect((await get(`documents/${body.id}/files/1`)).statusCode).toBe(404)
  expect((await get('deleted')).json().records).toEqual([{ collection: 'documents', id: body.id, name: 'a' }])
  await app.inject({ method: 'POST', url: `/api/deleted/documents/${body.id}/restore`, headers: { host } })
  expect((await get(`documents/${body.id}/files/1`)).body).toBe('a')
  await rm(path.join(dir, 'documents', body.id, 'files', '0001-a.pdf'))
  const missing = await get(`documents/${body.id}/files/1`)
  expect([missing.statusCode, missing.json()]).toEqual([404, { error: 'file-missing' }])
})
