import path from 'node:path'
import { buildApp, instanceId, type AppOptions } from './app.ts'
import { ExplainedError, folderState, prepareData, replacedFolder } from './data-folder.ts'
import { DamagedFileError } from './files.ts'

export type Running = { url: string; alreadyRunning: boolean; close(): Promise<void> }

const urlFor = (port: number) => `http://127.0.0.1:${port}`

async function isRunningCopy(url: string, instance: string): Promise<boolean> {
  try {
    const response = await fetch(`${url}/api/health`, { signal: AbortSignal.timeout(1000) })
    const health = (await response.json()) as { app?: string; instance?: string }
    return health.app === 'ColorLab' && health.instance === instance
  } catch {
    return false
  }
}

/** What the ColorLab window says when the data folder could not be made ready. */
async function explain(error: unknown, dataDir: string): Promise<unknown> {
  if (error instanceof ExplainedError) return error
  const data = path.resolve(dataDir)
  const replaced = replacedFolder(data)
  const isUsed = (folder: string) => folderState(folder).then((state) => state === 'used', () => false)
  const lines = ['ColorLab could not get your work ready. Your work was not changed.', '']
  if (error instanceof DamagedFileError) {
    lines.push(
      `This file is damaged: ${path.join(data, error.fileName)}`,
      '',
      'What to do:',
      '- A backup of the data folder may hold a good copy of this file.',
      '  If you have one, copy it over the damaged file, then start ColorLab again.',
    )
  } else {
    lines.push(`Data folder: ${data}`)
    if (!await isUsed(data) && await isUsed(replaced)) {
      lines.push(`A restore was interrupted. Until ColorLab can move your work back there, it is in: ${replaced}`)
    }
    lines.push(
      `Reason: ${error instanceof Error ? error.message : String(error)}`,
      '',
      'What to do:',
      '- Free some disk space.',
      '- If the folder is in OneDrive, connect to the internet.',
      '- Close programs that use the folder.',
      'Then start ColorLab again.',
    )
  }
  // The window indents the first line itself.
  return new Error(lines.map((line) => line && `  ${line}`).join('\n').trimStart(), { cause: error })
}

type StartOptions = AppOptions & {
  ports: number[]
  /** Called just before older work is backed up, which can take a while. */
  onBackup?: () => void
}

export async function start({ ports, onBackup, ...options }: StartOptions): Promise<Running> {
  const instance = instanceId(options.dataDir)
  const urls = ports.map(urlFor)
  const matches = await Promise.all(urls.map((url) => isRunningCopy(url, instance)))
  const existing = urls[matches.indexOf(true)]
  if (existing) return { url: existing, alreadyRunning: true, close: async () => {} }

  await prepareData(options.dataDir, onBackup).catch(async (error) => { throw await explain(error, options.dataDir) })
  for (const port of ports) {
    const app = buildApp(options)
    try {
      await app.listen({ host: '127.0.0.1', port })
      return { url: urlFor(port), alreadyRunning: false, close: () => app.close() }
    } catch (error) {
      await app.close()
      const code = (error as NodeJS.ErrnoException).code
      if (code !== 'EADDRINUSE' && code !== 'EACCES') throw error
      // Another double-click may have started the same copy a moment ago.
      if (await isRunningCopy(urlFor(port), instance)) {
        return { url: urlFor(port), alreadyRunning: true, close: async () => {} }
      }
    }
  }
  throw new Error(`ColorLab found no free port (tried ${ports[0]} to ${ports.at(-1)})`)
}
