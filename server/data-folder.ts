import { mkdir, readdir, rmdir } from 'node:fs/promises'
import path from 'node:path'
import { z } from 'zod'
import { BackupStore } from './backup.ts'
import { errorCode, moveFolder, readJson, removeFolder, writeJsonAtomic } from './files.ts'

/** The version of the data folder that this ColorLab writes. Version 1 had no format.json. */
export const DATA_FORMAT = 2

const formatSchema = z.object({ version: z.number().int().positive() })
const formatFile = (dataDir: string) => path.join(dataDir, 'format.json')

/** While a restore runs: the checked copy of the backup, and the work it replaces. */
export const restoringFolder = (dataDir: string) => `${path.resolve(dataDir)}.restoring`
export const replacedFolder = (dataDir: string) => `${path.resolve(dataDir)}.replaced`

/** Its text already says what happened and what to do. */
export class ExplainedError extends Error {}

export class NewerDataError extends ExplainedError {
  constructor() {
    super('This work was saved by a newer version of ColorLab. Use that version to open it. Nothing was changed.')
  }
}

export async function readFormat(dataDir: string): Promise<number> {
  return (await readJson(formatFile(dataDir), formatSchema))?.version ?? 1
}

export async function folderState(folder: string): Promise<'missing' | 'empty' | 'used'> {
  try {
    return (await readdir(folder)).length ? 'used' : 'empty'
  } catch (error) {
    if (errorCode(error) === 'ENOENT') return 'missing'
    throw error
  }
}

/** Restored data is complete: it was either marked already, or is still exactly what a backup holds. */
async function isComplete(dataDir: string): Promise<boolean> {
  return (await readJson(formatFile(dataDir), formatSchema)) !== null || new BackupStore(dataDir).holdsCurrentData()
}

/**
 * Leaves one complete data folder after a restore that was interrupted, and removes what the restore left.
 * When it cannot tell which folder is the user's work, it keeps everything and explains.
 */
export async function finishInterruptedRestore(dataDir: string): Promise<void> {
  const data = path.resolve(dataDir)
  const restoring = restoringFolder(data)
  const replaced = replacedFolder(data)
  const hasRestoring = await folderState(restoring) !== 'missing'
  const hasReplaced = await folderState(replaced) !== 'missing'
  if (!hasRestoring && !hasReplaced) return

  const state = await folderState(data)
  if (state === 'used') {
    if (await readFormat(data) > DATA_FORMAT) throw new NewerDataError()
    if (hasReplaced && !await isComplete(data)) {
      throw new ExplainedError(`A restore was interrupted, and ColorLab cannot tell which folder holds your work. Nothing was deleted.
  The work from before the restore is in: ${replaced}
  To use it, rename "${path.basename(data)}" to another name, then start ColorLab again.`)
    }
  } else if (hasReplaced) {
    // Power was lost between the two moves, so the work from before the restore goes back.
    if (state === 'empty') await rmdir(data)
    await moveFolder(replaced, data)
  } else {
    throw new ExplainedError(`The data folder is missing, and only an unfinished copy of a backup was found. Nothing was deleted.
  The unfinished copy is in: ${restoring}
  To start without it, rename that folder, then start ColorLab again. Your backups are not affected.`)
  }
  // Harmless if they stay: the next start tries again.
  await removeFolder(restoring).catch(() => {})
  await removeFolder(replaced).catch(() => {})
}

/**
 * Makes the data folder ready for this version. Older work is backed up before it is marked, unless a backup
 * already holds exactly the same. `onBackup` is called just before a backup is made.
 */
export async function prepareData(dataDir: string, onBackup?: () => void): Promise<void> {
  await finishInterruptedRestore(dataDir)
  if (await folderState(dataDir) === 'used') {
    const version = await readFormat(dataDir)
    if (version > DATA_FORMAT) throw new NewerDataError()
    if (version === DATA_FORMAT) return
    const backups = new BackupStore(dataDir)
    // When this cannot be told, one backup too many is the safe answer.
    if (!await backups.holdsCurrentData().catch(() => false)) {
      onBackup?.()
      await backups.create('before-update')
    }
  } else {
    await mkdir(dataDir, { recursive: true })
  }
  await writeJsonAtomic(formatFile(dataDir), { version: DATA_FORMAT })
}
