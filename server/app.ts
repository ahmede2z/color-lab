import { createHash } from 'node:crypto'
import path from 'node:path'
import fastifyStatic from '@fastify/static'
import Fastify, { type FastifyInstance } from 'fastify'
import { ZodError } from 'zod'
import { settingsChangeSchema, type SettingsResponse } from '../shared/settings.ts'
import { addBackupRoutes } from './backup-routes.ts'
import { DamagedBackupError, RestoreInterruptedError } from './backup.ts'
import { NewerDataError } from './data-folder.ts'
import { FileMissingError, TooLargeError } from './documents.ts'
import { DamagedFileError } from './files.ts'
import { BusyError, Gate, gateRequests, GateShutError } from './gate.ts'
import { addRecordRoutes } from './record-routes.ts'
import { NotFoundError } from './records.ts'
import { ConflictError, SettingsStore } from './settings.ts'

export type AppOptions = {
  dataDir: string
  webDir?: string
  allowedOrigins?: string[]
  /** How many milliseconds a backup or restore waits for other requests to end. */
  waitLimit?: number
}

/** Identifies a data folder without revealing its path. */
export function instanceId(dataDir: string): string {
  return createHash('sha256').update(path.resolve(dataDir).toLowerCase()).digest('hex').slice(0, 16)
}

export function buildApp({ dataDir, webDir, allowedOrigins = [], waitLimit }: AppOptions): FastifyInstance {
  const app = Fastify({
    // Without this, a connection the browser opened but never used would keep the helper from closing.
    forceCloseConnections: true,
    // The user can give a backup folder a long name, and Arabic letters are longer in an address.
    routerOptions: { maxParamLength: 3000 },
  })
  const gate = new Gate(waitLimit)
  const settings = new SettingsStore(dataDir)

  // Checking Host as well as Origin stops a website from reaching the helper through its own domain name.
  app.addHook('onRequest', async (request, reply) => {
    const { host = '', origin } = request.headers
    const localHost = /^(127\.0\.0\.1|localhost)(:\d+)?$/.test(host)
    const localOrigin = !origin || origin === `http://${host}` || allowedOrigins.includes(origin)
    if (!localHost || !localOrigin) return reply.code(403).send({ error: 'forbidden' })
  })
  gateRequests(app, gate)

  app.setErrorHandler((error, _request, reply) => {
    if (error instanceof ZodError) return reply.code(400).send({ error: 'invalid' })
    if (error instanceof TooLargeError) return reply.code(413).send({ error: 'too-large' })
    if (error instanceof FileMissingError) return reply.code(404).send({ error: 'file-missing' })
    if (error instanceof NotFoundError) return reply.code(404).send({ error: 'not-found' })
    if (error instanceof ConflictError) return reply.code(409).send({ error: 'conflict' })
    if (error instanceof DamagedFileError) {
      return reply.code(409).send({ error: 'damaged', fileName: error.fileName })
    }
    if (error instanceof DamagedBackupError) return reply.code(409).send({ error: 'backup-damaged' })
    if (error instanceof NewerDataError) return reply.code(409).send({ error: 'backup-newer' })
    if (error instanceof BusyError) return reply.code(503).send({ error: 'busy' })
    if (error instanceof GateShutError) return reply.code(503).send({ error: 'restart-needed' })
    const status = (error as { statusCode?: number }).statusCode ?? 500
    if (status < 500) return reply.code(status).send({ error: 'invalid' })
    console.error(error)
    return reply.code(500).send({ error: error instanceof RestoreInterruptedError ? 'restart-needed' : 'failed' })
  })

  app.get('/api/health', async () => ({ app: 'ColorLab', instance: instanceId(dataDir) }))

  app.get('/api/settings', async (): Promise<SettingsResponse> => ({ ...(await settings.read()), dataDir }))

  app.put('/api/settings', async (request) => settings.update(settingsChangeSchema.parse(request.body)))

  const stores = addRecordRoutes(app, dataDir)
  addBackupRoutes(app, dataDir, gate, stores)

  if (webDir) app.register(fastifyStatic, { root: webDir })

  app.setNotFoundHandler((request, reply) => {
    const isScreen = request.method === 'GET' && !/^\/(api|assets)(\/|$)/.test(request.url)
    if (webDir && isScreen) return reply.sendFile('index.html')
    return reply.code(404).send({ error: 'not-found' })
  })

  return app
}
