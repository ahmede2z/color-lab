import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { collections, type CollectionName, type DeletedList, type RecordData } from '../shared/records.ts'
import { addDocumentFiles, documentStore } from './documents.ts'
import { RecordStore } from './records.ts'

const revisionSchema = z.object({ revision: z.number().int().positive(), data: z.unknown() })

type Params = { Params: { id: string } }

/** Returns the stores behind the routes. */
export function addRecordRoutes(app: FastifyInstance, dataDir: string): RecordStore<CollectionName>[] {
  const stores: RecordStore<CollectionName>[] = []

  function addCollection<K extends CollectionName>(name: K) {
    // Documents have their own store, because their file list must survive every edit.
    const store = (name === 'documents' ? documentStore(dataDir) : new RecordStore(dataDir, name)) as RecordStore<K>
    stores.push(store as unknown as RecordStore<CollectionName>)
    const parse = (data: unknown) => collections[name].parse(data) as RecordData[K]
    const url = `/api/${name}`

    app.get(url, () => store.list())
    app.get<Params>(`${url}/:id`, (request) => store.get(request.params.id))
    if (name === 'documents') addDocumentFiles(app, store as unknown as RecordStore<'documents'>)
    else app.post(url, async (request, reply) => reply.code(201).send(await store.create(parse(request.body))))
    app.put<Params>(`${url}/:id`, (request) => {
      const { revision, data } = revisionSchema.parse(request.body)
      return store.update(request.params.id, revision, parse(data))
    })
    if (name === 'recipes') app.get<Params>(`${url}/:id/versions`, (request) => store.listVersions(request.params.id))
    app.delete<Params>(`${url}/:id`, async (request) => {
      await store.remove(request.params.id)
      return { ok: true }
    })
    app.post<Params>(`/api/deleted/${name}/:id/restore`, async (request) => {
      await store.restore(request.params.id)
      return { ok: true }
    })
  }
  for (const name of Object.keys(collections) as CollectionName[]) addCollection(name)

  app.get('/api/deleted', async (): Promise<DeletedList> => {
    const lists = await Promise.all(stores.map((store) => store.listDeleted()))
    return {
      records: lists.flatMap((list) => list.records),
      damagedFiles: lists.flatMap((list) => list.damagedFiles),
    }
  })

  return stores
}

