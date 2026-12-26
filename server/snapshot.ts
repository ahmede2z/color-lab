import { createHash } from 'node:crypto'
import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'

/** For tests: the path and hash of every file in a folder. */
export async function snapshot(dir: string): Promise<Record<string, string>> {
  const files = (await readdir(dir, { recursive: true, withFileTypes: true })).filter((entry) => entry.isFile())
  return Object.fromEntries(await Promise.all(files.map(async (entry) => {
    const file = path.join(entry.parentPath, entry.name)
    const hash = createHash('sha256').update(await readFile(file)).digest('hex')
    return [path.relative(dir, file).replaceAll('\\', '/'), hash]
  })))
}
