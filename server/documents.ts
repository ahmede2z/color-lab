import { randomUUID } from 'node:crypto'
import { createWriteStream } from 'node:fs'
import { mkdir, open, rm, type FileHandle } from 'node:fs/promises'
import path from 'node:path'
import { Transform, type Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import type { FastifyInstance, FastifyRequest } from 'fastify'
import { z } from 'zod'
import { MAX_FILE_BYTES, type DocumentData } from '../shared/records.ts'
import { errorCode, renameWithRetry } from './files.ts'
import { RecordStore } from './records.ts'

export class TooLargeError extends Error {}
export class FileMissingError extends Error {}

type StoredFile = DocumentData['files'][number]

/** File types the browser can show safely. Anything else, web pages and SVG included, is only downloaded. */
const viewable: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.bmp': 'image/bmp',
  '.txt': 'text/plain',
}

export const documentStore = (dataDir: string) =>
  new RecordStore(dataDir, 'documents', (current) => ({ files: current.files }))

/** The name on disk: the original name without anything Windows refuses. The number keeps it unique. */
function storedName({ number, name }: Pick<StoredFile, 'number' | 'name'>): string {
  const clean = name.replace(/[\u0000-\u001f<>:"/\\|?*]/g, '_').replace(/[. ]+$/, '')
  const extension = path.extname(clean).slice(0, 20)
  const base = clean.slice(0, clean.length - path.extname(clean).length).slice(0, 100)
  return `${String(number).padStart(4, '0')}-${base}${extension}`
}

/** Saves the request's file under a temporary name and returns its size. */
async function receive(request: FastifyRequest, target: string): Promise<number> {
  let size = 0
  const count = new Transform({
    transform(chunk: Buffer, _encoding, done) {
      size += chunk.length
      done(size > MAX_FILE_BYTES ? new TooLargeError() : null, chunk)
    },
  })
  await mkdir(path.dirname(target), { recursive: true })
  await pipeline(request.body as Readable, count, createWriteStream(target, { flags: 'wx', flush: true }))
  return size
}

function readUploadHeaders(request: FastifyRequest): string {
  if (Number(request.headers['content-length']) > MAX_FILE_BYTES) throw new TooLargeError()
  const name = z.string().min(1).parse(request.headers['x-file-name'])
  try {
    return decodeURIComponent(name)
  } catch {
    return z.never().parse(name)
  }
}

/** Old Arabic text files are often not UTF-8, so check before telling the browser how to read them. */
async function charsetOf(file: FileHandle): Promise<string> {
  const { buffer, bytesRead } = await file.read(Buffer.alloc(65536), 0, 65536, 0)
  const start = buffer.subarray(0, bytesRead)
  if (start[0] === 0xff && start[1] === 0xfe) return 'utf-16le'
  try {
    new TextDecoder('utf-8', { fatal: true }).decode(start, { stream: true })
    return 'utf-8'
  } catch {
    return 'windows-1256'
  }
}

export function addDocumentFiles(app: FastifyInstance, store: RecordStore<'documents'>) {
  // The file is passed on as it arrives instead of being held in memory.
  app.addContentTypeParser('application/octet-stream', (_request, payload, done) => done(null, payload))
  const filesFolder = (id: string) => path.join(store.folderOf(id), 'files')

  app.post('/api/documents', async (request, reply) => {
    const name = readUploadHeaders(request)
    const id = randomUUID()
    const temporary = path.join(filesFolder(id), `${randomUUID()}.tmp`)
    try {
      const size = await receive(request, temporary)
      const file = { number: 1, name, size, uploadedAt: new Date().toISOString() }
      await renameWithRetry(temporary, path.join(filesFolder(id), storedName(file)))
      const title = name.slice(0, name.length - path.extname(name).length).trim() || name.trim() || '1'
      const document = await store.create({
        title, category: '', supplierId: null, edition: '', description: '', tags: [], notes: '', links: [], files: [file],
      }, id)
      return reply.code(201).send(document)
    } catch (error) {
      // This folder was made a moment ago for this upload and holds nothing else.
      await rm(store.folderOf(id), { recursive: true, force: true, maxRetries: 5 })
      throw error
    }
  })

  app.post<{ Params: { id: string } }>('/api/documents/:id/files', async (request) => {
    const { id } = request.params
    const name = readUploadHeaders(request)
    const revision = z.coerce.number().int().positive().parse(request.headers['x-revision'])
    await store.get(id)
    const temporary = path.join(filesFolder(id), `${randomUUID()}.tmp`)
    try {
      const size = await receive(request, temporary)
      return await store.revise(id, revision, async (current) => {
        const number = Math.max(0, ...current.files.map((file) => file.number)) + 1
        const file = { number, name, size, uploadedAt: new Date().toISOString() }
        await renameWithRetry(temporary, path.join(filesFolder(id), storedName(file)))
        return { ...current, files: [...current.files, file] }
      })
    } finally {
      await rm(temporary, { force: true })
    }
  })

  type FileRequest = { Params: { id: string; number: string }; Querystring: { download?: string } }
  app.get<FileRequest>('/api/documents/:id/files/:number', async (request, reply) => {
    const { id, number } = request.params
    const document = await store.get(id)
    const file = document.files.find((item) => String(item.number) === number)
    if (!file) throw new FileMissingError()
    const handle = await open(path.join(filesFolder(id), storedName(file))).catch((error) => {
      if (errorCode(error) === 'ENOENT') throw new FileMissingError()
      throw error
    })
    try {
      const { size } = await handle.stat()
      const type = viewable[path.extname(file.name).toLowerCase()]
      const show = type !== undefined && request.query.download === undefined
      const charset = type === 'text/plain' ? `; charset=${await charsetOf(handle)}` : ''
      // encodeURIComponent leaves a few characters that this header does not allow.
      const encoded = encodeURIComponent(file.name).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)
      return reply
        .type(type ? type + charset : 'application/octet-stream')
        .header('content-length', size)
        .header('content-disposition', `${show ? 'inline' : 'attachment'}; filename*=UTF-8''${encoded}`)
        .header('x-content-type-options', 'nosniff')
        .send(handle.createReadStream({ start: 0 }))
    } catch (error) {
      await handle.close()
      throw error
    }
  })
}
