import { randomUUID } from 'node:crypto'
import { mkdir, open, readFile, rename, rm } from 'node:fs/promises'
import path from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import type { z } from 'zod'

export class DamagedFileError extends Error {
  readonly fileName: string
  constructor(fileName: string, cause: unknown) {
    super(`Cannot read ${fileName}: the file is damaged`, { cause })
    this.fileName = fileName
  }
}

export function errorCode(error: unknown): string | undefined {
  return (error as NodeJS.ErrnoException | null)?.code
}

// Virus scanners and OneDrive can hold a file open for a moment on Windows.
export async function renameWithRetry(from: string, to: string) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await rename(from, to)
    } catch (error) {
      const busy = ['EPERM', 'EACCES', 'EBUSY'].includes(errorCode(error) ?? '')
      if (!busy || attempt === 6) throw error
      await delay(attempt * 40)
    }
  }
}

export const removeFolder = (folder: string) => rm(folder, { recursive: true, force: true, maxRetries: 5 })

export async function writeJsonAtomic(filePath: string, value: unknown): Promise<void> {
  await mkdir(path.dirname(filePath), { recursive: true })
  const temporary = `${filePath}.${randomUUID()}.tmp`
  try {
    const handle = await open(temporary, 'wx')
    try {
      await handle.writeFile(`${JSON.stringify(value, null, 2)}\n`, 'utf8')
      await handle.sync()
    } finally {
      await handle.close()
    }
    await renameWithRetry(temporary, filePath)
  } catch (error) {
    await rm(temporary, { force: true })
    throw error
  }
}

export async function readJson<T>(
  filePath: string,
  schema: z.ZodType<T>,
  displayName = path.basename(filePath),
): Promise<T | null> {
  let text: string
  try {
    text = await readFile(filePath, 'utf8')
  } catch (error) {
    if (errorCode(error) === 'ENOENT') return null
    throw error
  }
  try {
    return schema.parse(JSON.parse(text))
  } catch (error) {
    throw new DamagedFileError(displayName, error)
  }
}
