import { buildApp, instanceId, type AppOptions } from './app.ts'
import { prepareData } from './data-folder.ts'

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

export async function start({ ports, ...options }: AppOptions & { ports: number[] }): Promise<Running> {
  const instance = instanceId(options.dataDir)
  const urls = ports.map(urlFor)
  const matches = await Promise.all(urls.map((url) => isRunningCopy(url, instance)))
  const existing = urls[matches.indexOf(true)]
  if (existing) return { url: existing, alreadyRunning: true, close: async () => {} }

  await prepareData(options.dataDir)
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
