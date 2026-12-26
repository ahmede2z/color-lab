import { createHash } from 'node:crypto'
import { createReadStream, createWriteStream, type Dirent } from 'node:fs'
import { access, lstat, mkdir, readdir } from 'node:fs/promises'
import path from 'node:path'
import { Transform } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { z } from 'zod'
import { backupReasons, type Backup, type BackupReason } from '../shared/backups.ts'
import {
  DATA_FORMAT, finishInterruptedRestore, NewerDataError, prepareData, readFormat, replacedFolder, restoringFolder,
} from './data-folder.ts'
import { errorCode, moveFolder, readJson, removeFolder, writeJsonAtomic } from './files.ts'
import { NotFoundError } from './records.ts'

const contentsSchema = z.array(z.object({ path: z.string(), size: z.number().int().nonnegative(), sha256: z.string() }))
const manifestSchema = z.object({
  createdAt: z.iso.datetime(),
  reason: z.enum(backupReasons),
  formatVersion: z.number().int().positive(),
  contents: contentsSchema,
})
type Contents = z.infer<typeof contentsSchema>
type Manifest = z.infer<typeof manifestSchema>

export class DamagedBackupError extends Error {
  constructor(name: string) {
    super(`The backup "${name}" was changed or is incomplete`)
  }
}

/** The restore stopped after the data folder was moved. Nothing may be saved until the next start has settled it. */
export class RestoreInterruptedError extends Error {}

export const backupFolder = (dataDir: string) => `${path.resolve(dataDir)}-backups`

/** The names ColorLab gives a file while saving it. A document the user named .tmp has a number in front instead. */
const isLeftover = (file: string) => /(^|\/|\.json\.)[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.tmp$/.test(file)

/** Node lists files and folders that OneDrive keeps in the cloud as links. Only lstat tells them from real links. */
const typeOf = async (folder: string, entry: Dirent) =>
  entry.isFile() || entry.isDirectory() ? entry : lstat(path.join(folder, entry.name))

/** The path of every file in a folder, written with "/". */
async function listFiles(root: string, folder = ''): Promise<string[]> {
  const files: string[] = []
  for (const entry of await readdir(path.join(root, folder), { withFileTypes: true })) {
    const name = folder ? `${folder}/${entry.name}` : entry.name
    const type = await typeOf(path.join(root, folder), entry)
    if (type.isDirectory()) files.push(...await listFiles(root, name))
    else if (type.isFile()) files.push(name)
    // Leaving it out silently would make an incomplete backup look complete.
    else throw new Error(`Cannot copy ${path.join(root, name)}: it is a link, not a file`)
  }
  return files
}

/** Reads a file, copying it on the way when there is a target. */
async function readContent(root: string, file: string, target?: string): Promise<Contents[number]> {
  const hash = createHash('sha256')
  let size = 0
  const measure = new Transform({
    transform(chunk: Buffer, _encoding, done) {
      hash.update(chunk)
      size += chunk.length
      done(null, target ? chunk : undefined)
    },
  })
  const source = createReadStream(path.join(root, file))
  if (target) {
    const copy = path.join(target, file)
    await mkdir(path.dirname(copy), { recursive: true })
    // Flushed, so that a copy that was checked is also complete after a power cut.
    await pipeline(source, measure, createWriteStream(copy, { flags: 'wx', flush: true }))
  } else {
    await pipeline(source, measure.resume())
  }
  return { path: file, size, sha256: hash.digest('hex') }
}

async function readContents(root: string, files: string[], target?: string): Promise<Contents> {
  const contents: Contents = []
  for (const file of files) contents.push(await readContent(root, file, target))
  return contents
}

/** Whether a folder holds exactly these files. A listed path that leads outside the folder never matches. */
function isSame(actual: Contents, listed: Contents): boolean {
  const expected = new Map(listed.map((file) => [file.path, file]))
  return actual.length === listed.length && actual.every((file) => {
    const match = expected.get(file.path)
    return match?.size === file.size && match.sha256 === file.sha256
  })
}

/** Copies files into a new folder and reads the copy again to check it. */
async function copyChecked(from: string, files: string[], to: string): Promise<Contents> {
  await mkdir(to)
  const contents = await readContents(from, files, to)
  if (!isSame(await readContents(to, await listFiles(to)), contents)) throw new Error(`The copy in ${to} is not correct`)
  return contents
}

const twoDigits = (value: number) => String(value).padStart(2, '0')

/** The user's own date, such as 2026-12-26. */
export const dateText = (now: Date) => [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(twoDigits).join('-')

function backupName(now: Date, reason: BackupReason): string {
  const time = [now.getHours(), now.getMinutes(), now.getSeconds()].map(twoDigits).join('-')
  return `${dateText(now)} ${time} ${reason}`
}

const describe = (name: string, { contents, createdAt, reason, formatVersion }: Manifest): Backup => ({
  name, createdAt, reason, formatVersion, files: contents.length, bytes: contents.reduce((sum, file) => sum + file.size, 0),
})

/** Complete copies of the data folder, kept beside it. */
export class BackupStore {
  readonly #dataDir: string
  readonly #folder: string

  constructor(dataDir: string) {
    this.#dataDir = path.resolve(dataDir)
    this.#folder = backupFolder(dataDir)
  }

  /** Reserves a name by making its unfinished folder. */
  async #reserve(wanted: string): Promise<string> {
    await mkdir(this.#folder, { recursive: true })
    for (let number = 1; ; number++) {
      const name = number === 1 ? wanted : `${wanted} ${number}`
      const target = path.join(this.#folder, name)
      try {
        await mkdir(`${target}.tmp`)
      } catch (error) {
        if (errorCode(error) !== 'EEXIST') throw error
        continue
      }
      if (await access(target).then(() => false, () => true)) return name
      await removeFolder(`${target}.tmp`)
    }
  }

  async create(reason: BackupReason): Promise<Backup> {
    const formatVersion = await readFormat(this.#dataDir)
    const files = (await listFiles(this.#dataDir)).filter((file) => !isLeftover(file))
    const now = new Date()
    const name = await this.#reserve(backupName(now, reason))
    const target = path.join(this.#folder, name)
    const unfinished = `${target}.tmp`
    try {
      const contents = await copyChecked(this.#dataDir, files, path.join(unfinished, 'data'))
      const manifest: Manifest = { createdAt: now.toISOString(), reason, formatVersion, contents }
      await writeJsonAtomic(path.join(unfinished, 'backup.json'), manifest)
      await moveFolder(unfinished, target)
      return describe(name, manifest)
    } catch (error) {
      await removeFolder(unfinished).catch(() => {})
      throw error
    }
  }

  async #readAll(): Promise<{ found: { name: string; manifest: Manifest }[]; damaged: string[] }> {
    const entries = await readdir(this.#folder, { withFileTypes: true }).catch((error) => {
      if (errorCode(error) === 'ENOENT') return []
      throw error
    })
    const found: { name: string; manifest: Manifest }[] = []
    const damaged: string[] = []
    for (const entry of entries) {
      const { name } = entry
      if (name.endsWith('.tmp') || !(await typeOf(this.#folder, entry)).isDirectory()) continue
      const manifest = await readJson(path.join(this.#folder, name, 'backup.json'), manifestSchema).catch(() => null)
      if (manifest) found.push({ name, manifest })
      else damaged.push(name)
    }
    return { found, damaged }
  }

  /** Every backup, newest first, and the folders that are not readable backups. */
  async list(): Promise<{ backups: Backup[]; damaged: string[] }> {
    const { found, damaged } = await this.#readAll()
    const backups = found.map(({ name, manifest }) => describe(name, manifest)).sort((a, b) =>
      Date.parse(b.createdAt) - Date.parse(a.createdAt) || b.name.localeCompare(a.name, 'en', { numeric: true }))
    return { backups, damaged }
  }

  /** Whether the data folder is exactly what one of the backups holds. */
  async holdsCurrentData(): Promise<boolean> {
    const { found } = await this.#readAll()
    // Reading all the work can take long, and on a first start after an update there is nothing to compare it with.
    if (!found.length) return false
    const current = await readContents(this.#dataDir, await listFiles(this.#dataDir))
    return found.some(({ manifest }) => isSame(current, manifest.contents))
  }

  /** Replaces all current work with a backup. The order of the steps decides what survives a power cut. */
  async restore(name: string): Promise<void> {
    // Only names found in the folder are accepted, so a name cannot lead outside it.
    const manifest = (await this.#readAll()).found.find((backup) => backup.name === name)?.manifest
    if (!manifest) throw new NotFoundError()
    const source = path.join(this.#folder, name, 'data')
    const files = await listFiles(source).catch((error) => {
      if (errorCode(error) === 'ENOENT') throw new DamagedBackupError(name)
      throw error
    })
    if (!isSame(await readContents(source, files), manifest.contents)) throw new DamagedBackupError(name)
    // The list may have been edited, so the backup's own data has the last word on its version.
    if (Math.max(manifest.formatVersion, await readFormat(source)) > DATA_FORMAT) throw new NewerDataError()

    const restoring = restoringFolder(this.#dataDir)
    const replaced = replacedFolder(this.#dataDir)
    await finishInterruptedRestore(this.#dataDir)
    await this.create('before-restore')

    // The data in place is complete here, so these can only be leftovers.
    await removeFolder(restoring)
    await removeFolder(replaced)
    try {
      if (!isSame(await copyChecked(source, files, restoring), manifest.contents)) throw new DamagedBackupError(name)
      await moveFolder(this.#dataDir, replaced)
    } catch (error) {
      await removeFolder(restoring).catch(() => {})
      throw error
    }
    try {
      await moveFolder(restoring, this.#dataDir)
    } catch (error) {
      await moveFolder(replaced, this.#dataDir).catch((cause) => {
        throw new RestoreInterruptedError('The restore was interrupted. Close ColorLab and start it again to get your work back.', { cause })
      })
      await removeFolder(restoring).catch(() => {})
      throw error
    }

    // The restored data is in place. If the earlier folder is held open, the next start removes it.
    await removeFolder(replaced).catch(() => {})
    await prepareData(this.#dataDir).catch((cause) => {
      throw new RestoreInterruptedError('The backup is in place but not ready to use. Close ColorLab and start it again.', { cause })
    })
  }
}
