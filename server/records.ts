import { randomUUID } from 'node:crypto'
import { access, mkdir, readdir } from 'node:fs/promises'
import path from 'node:path'
import { z } from 'zod'
import {
  collections, metaSchema,
  type CollectionName, type DeletedRecord, type RecordData, type RecordList, type Stored,
} from '../shared/records.ts'
import { recordTitle } from '../shared/links.ts'
import { DamagedFileError, errorCode, readJson, renameWithRetry, writeJsonAtomic } from './files.ts'
import { ConflictError } from './settings.ts'

export class NotFoundError extends Error {}

const isId = (text: string) => z.uuid().safeParse(text).success

/**
 * Saves one type of record under the data folder.
 * Recipes and documents are folders, because they hold more than one file. Other records are single files.
 */
export class RecordStore<K extends CollectionName> {
  readonly name: K
  readonly #dataDir: string
  /** The record's file name inside its folder, or null when the record is a single file. */
  readonly #inFolder: string | null
  readonly #keep: (current: RecordData[K]) => Partial<RecordData[K]>
  readonly #schema: z.ZodType<Stored<RecordData[K]>>
  #queue: Promise<unknown> = Promise.resolve()

  /** `keep` returns the parts of a saved record that an update must not change. */
  constructor(dataDir: string, name: K, keep: (current: RecordData[K]) => Partial<RecordData[K]> = () => ({})) {
    this.name = name
    this.#dataDir = dataDir
    this.#keep = keep
    this.#inFolder = name === 'recipes' ? 'current.json' : name === 'documents' ? 'record.json' : null
    this.#schema = collections[name].extend(metaSchema.shape) as unknown as z.ZodType<Stored<RecordData[K]>>
  }

  /** The file or folder that is this record. */
  #entry(folder: string, id: string) {
    return `${folder}/${id}${this.#inFolder ? '' : '.json'}`
  }

  /** The folder of a recipe or document. */
  folderOf(id: string) {
    return path.join(this.#dataDir, this.#entry(this.name, id))
  }

  #fileFor(folder: string, id: string) {
    return this.#entry(folder, id) + (this.#inFolder ? `/${this.#inFolder}` : '')
  }

  #readFile(file: string) {
    return readJson(path.join(this.#dataDir, file), this.#schema, file)
  }

  /** Reads what it can and names the files it cannot. */
  async #readFiles(files: string[]): Promise<RecordList<RecordData[K]>> {
    const damagedFiles: string[] = []
    const records = await Promise.all(files.map((file) => this.#readFile(file).catch((error) => {
      if (!(error instanceof DamagedFileError)) throw error
      damagedFiles.push(error.fileName)
      return null
    })))
    return { records: records.filter((record) => record !== null), damagedFiles }
  }

  async #write(record: Stored<RecordData[K]>) {
    // The version goes first: if this is interrupted, the current recipe is still the earlier, complete one.
    if (this.name === 'recipes') {
      await writeJsonAtomic(path.join(this.folderOf(record.id), 'versions', `${String(record.revision).padStart(4, '0')}.json`), record)
    }
    await writeJsonAtomic(path.join(this.#dataDir, this.#fileFor(this.name, record.id)), record)
  }

  async #readAll(folder: string): Promise<RecordList<RecordData[K]>> {
    const names = await readdir(path.join(this.#dataDir, folder)).catch((error) => {
      if (errorCode(error) === 'ENOENT') return []
      throw error
    })
    const ids = names.map((name) => (this.#inFolder ? name : name.replace(/\.json$/, ''))).filter(isId)
    return this.#readFiles(ids.map((id) => this.#fileFor(folder, id)))
  }

  /** Runs changes one after another, so each sees the result of the one before. */
  #change<T>(work: () => Promise<T>): Promise<T> {
    const result = this.#queue.then(work)
    this.#queue = result.catch(() => {})
    return result
  }

  async #move(id: string, from: string, to: string) {
    if (!isId(id)) throw new NotFoundError()
    const source = path.join(this.#dataDir, this.#entry(from, id))
    const target = path.join(this.#dataDir, this.#entry(to, id))
    await access(source).catch(() => { throw new NotFoundError() })
    if (await access(target).then(() => true, () => false)) throw new ConflictError()
    await mkdir(path.dirname(target), { recursive: true })
    await renameWithRetry(source, target)
  }

  list() {
    return this.#readAll(this.name)
  }

  async get(id: string): Promise<Stored<RecordData[K]>> {
    const record = isId(id) ? await this.#readFile(this.#fileFor(this.name, id)) : null
    if (!record) throw new NotFoundError()
    return record
  }

  /** Every saved version, newest first. */
  async listVersions(id: string): Promise<RecordList<RecordData[K]>> {
    const current = await this.get(id)
    const folder = `${this.#entry(this.name, id)}/versions`
    const names = await readdir(path.join(this.#dataDir, folder)).catch((error) => {
      if (errorCode(error) === 'ENOENT') return []
      throw error
    })
    // A number above the current one was left by an interrupted save and never became a version.
    const files = names.filter((name) => /^\d{4,}\.json$/.test(name) && parseInt(name) <= current.revision)
    const { records, damagedFiles } = await this.#readFiles(files.map((name) => `${folder}/${name}`))
    return { records: records.toSorted((a, b) => b.revision - a.revision), damagedFiles }
  }

  create(data: RecordData[K], id: string = randomUUID()) {
    return this.#change(async () => {
      const now = new Date().toISOString()
      const record = { ...data, id, revision: 1, createdAt: now, updatedAt: now }
      await this.#write(record)
      return record
    })
  }

  update(id: string, revision: number, data: RecordData[K]) {
    return this.revise(id, revision, (current) => ({ ...data, ...this.#keep(current) }))
  }

  /** Changes a record using what is saved now. Nothing else can change it in between. */
  revise(id: string, revision: number, next: (current: RecordData[K]) => RecordData[K] | Promise<RecordData[K]>) {
    return this.#change(async () => {
      const current = await this.get(id)
      if (current.revision !== revision) throw new ConflictError()
      const record = {
        ...(await next(current)), id, revision: revision + 1, createdAt: current.createdAt, updatedAt: new Date().toISOString(),
      }
      await this.#write(record)
      return record
    })
  }

  remove(id: string) {
    return this.#change(() => this.#move(id, this.name, `deleted/${this.name}`))
  }

  restore(id: string) {
    return this.#change(() => this.#move(id, `deleted/${this.name}`, this.name))
  }

  async listDeleted(): Promise<{ records: DeletedRecord[]; damagedFiles: string[] }> {
    const { records, damagedFiles } = await this.#readAll(`deleted/${this.name}`)
    return { records: records.map((record) => ({ collection: this.name, id: record.id, name: recordTitle(record) })), damagedFiles }
  }
}
