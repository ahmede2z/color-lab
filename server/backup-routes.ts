import type { FastifyInstance } from 'fastify'
import type { BackupList } from '../shared/backups.ts'
import type { CollectionName } from '../shared/records.ts'
import { backupFolder, BackupStore, dateText, RestoreInterruptedError } from './backup.ts'
import { DATA_FORMAT } from './data-folder.ts'
import type { Gate } from './gate.ts'
import { NotFoundError, type RecordStore } from './records.ts'

/** Every record with the names of the files that could not be read. docs/data-format.md describes it. */
async function exportRecords(stores: RecordStore<CollectionName>[], now: Date) {
  const collections: Record<string, unknown[]> = {}
  const damagedFiles: string[] = []
  for (const store of stores) {
    const list = await store.list()
    damagedFiles.push(...list.damagedFiles)
    collections[store.name] = list.records
    if (store.name !== 'recipes') continue
    const recipes: unknown[] = []
    for (const recipe of list.records) {
      const versions = await store.listVersions(recipe.id).catch((error) => {
        if (error instanceof NotFoundError) return null
        throw error
      })
      // Another tab may have deleted the recipe a moment ago.
      if (!versions) continue
      damagedFiles.push(...versions.damagedFiles)
      // Or saved it again. The export keeps to the version it read first.
      recipes.push({ ...recipe, versions: versions.records.filter(({ revision }) => revision <= recipe.revision) })
    }
    collections[store.name] = recipes
  }
  return { app: 'ColorLab', formatVersion: DATA_FORMAT, exportedAt: now.toISOString(), collections, damagedFiles }
}

export function addBackupRoutes(app: FastifyInstance, dataDir: string, gate: Gate, stores: RecordStore<CollectionName>[]) {
  const backups = new BackupStore(dataDir)

  app.get('/api/backups', async (): Promise<BackupList> => ({ ...(await backups.list()), folder: backupFolder(dataDir) }))

  app.post('/api/backups', async (_request, reply) =>
    reply.code(201).send(await gate.exclusive(() => backups.create('manual'))))

  app.post<{ Params: { name: string } }>('/api/backups/:name/restore', async (request) => {
    await gate.exclusive(() => backups.restore(request.params.name).catch((error) => {
      // Shut before anyone waiting gets in: a save now could be lost, or start a new data folder.
      if (error instanceof RestoreInterruptedError) gate.shut()
      throw error
    }))
    return { ok: true }
  })

  app.get('/api/export', async (_request, reply) => {
    const now = new Date()
    const content = await exportRecords(stores, now)
    return reply.header('content-disposition', `attachment; filename="ColorLab export ${dateText(now)}.json"`).send(content)
  })
}
