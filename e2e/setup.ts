import { mkdtemp } from 'node:fs/promises'
import { createServer, type AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { expect, test as base, type Page } from '@playwright/test'
import type { CollectionName } from '../shared/records.ts'
import { start } from '../server/start.ts'

const freePort = () => new Promise<number>((resolve) => {
  const server = createServer()
  server.listen(0, '127.0.0.1', () => {
    const { port } = server.address() as AddressInfo
    server.close(() => resolve(port))
  })
})

type Api = {
  english(): Promise<void>
  list(collection: CollectionName): Promise<any[]>
  add(collection: CollectionName, data: object): Promise<any>
  update(collection: CollectionName, record: any, change: object): Promise<any>
}

/** Every test gets its own ColorLab with an empty data folder. */
export const test = base.extend<{ dataDir: string; url: string; api: Api }>({
  dataDir: async ({}, use) => { await use(await mkdtemp(path.join(tmpdir(), 'colorlab e2e '))) },
  url: async ({ dataDir }, use) => {
    const running = await start({ dataDir, webDir: path.resolve('dist/web'), ports: [await freePort()] })
    await use(running.url)
    await running.close()
  },
  api: async ({ url }, use) => {
    const send = async (method: string, address: string, body?: object) => {
      const response = await fetch(`${url}/api/${address}`, {
        method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body),
      })
      if (!response.ok) throw new Error(`${method} ${address}: ${response.status}`)
      return response.json()
    }
    await use({
      english: async () => { await send('PUT', 'settings', { revision: 0, language: 'en' }) },
      list: async (collection) => (await send('GET', collection)).records,
      add: (collection, data) => send('POST', collection, data),
      update: (collection, record, change) =>
        send('PUT', `${collection}/${record.id}`, { revision: record.revision, data: { ...record, ...change } }),
    })
  },
})

export const heading = (page: Page) => page.getByRole('heading', { level: 1 })
export { expect }
