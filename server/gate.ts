import { Readable } from 'node:stream'
import type { FastifyInstance, FastifyRequest } from 'fastify'

export class GateShutError extends Error {}

/** Lets normal visits in together, and exclusive work in only alone. */
export class Gate {
  #inside = 0
  /** Exclusive work that is waiting or running. */
  #exclusive = 0
  #queue: Promise<unknown> = Promise.resolve()
  #emptied = Promise.withResolvers<void>()
  #reopened = Promise.withResolvers<void>()
  #isShut = false

  /** Waits while exclusive work is waiting or running. Returns the function that leaves. */
  async enter(): Promise<() => void> {
    // More work may have arrived by the time this continues, so it checks again.
    while (this.#exclusive) await this.#reopened.promise
    if (this.#isShut) throw new GateShutError()
    this.#inside++
    let isInside = true
    return () => {
      if (!isInside) return
      isInside = false
      if (--this.#inside === 0) this.#emptied.resolve()
    }
  }

  /** Waits for everyone inside to leave. Never call it from inside, because it would wait for itself. */
  exclusive<T>(work: () => Promise<T>): Promise<T> {
    if (this.#exclusive++ === 0) this.#reopened = Promise.withResolvers()
    const result = this.#queue.then(async () => {
      try {
        if (this.#inside) {
          this.#emptied = Promise.withResolvers()
          await this.#emptied.promise
        }
        if (this.#isShut) throw new GateShutError()
        return await work()
      } finally {
        if (--this.#exclusive === 0) this.#reopened.resolve()
      }
    })
    this.#queue = result.catch(() => {})
    return result
  }

  /** Refuses everyone from now on, also those already waiting. */
  shut() {
    this.#isShut = true
  }
}

/** Health touches no files. The other two run as exclusive work, so they would wait for themselves. */
const outside = new Set(['GET /api/health', 'HEAD /api/health', 'POST /api/backups', 'POST /api/backups/:name/restore'])

/** Uses the route that was found, because the same address can be written in more than one way. */
function isGated({ method, routeOptions: { url } }: FastifyRequest): boolean {
  return url !== undefined && url.startsWith('/api/') && !outside.has(`${method} ${url}`)
}

/**
 * Keeps each API request inside the gate until its answer has ended.
 * A browser can go away in the middle of a save, so the request's own work and the file it sends must have ended too.
 */
export function gateRequests(app: FastifyInstance, gate: Gate) {
  type Visit = { leave: () => void; isWorking: boolean; isAnswered: boolean; sending: Set<Readable> }
  const visits = new WeakMap<FastifyRequest, Visit>()

  function leaveWhenDone(visit: Visit) {
    if (visit.isAnswered && !visit.isWorking && !visit.sending.size) visit.leave()
  }
  function answered(request: FastifyRequest) {
    const visit = visits.get(request)
    if (!visit) return
    visit.isAnswered = true
    leaveWhenDone(visit)
  }

  app.addHook('onRequest', async (request, reply) => {
    if (!isGated(request)) return
    const leave = await gate.enter()
    if (reply.raw.destroyed) {
      // The browser went away while this waited, so it is not carried out.
      leave()
      return reply.hijack()
    }
    visits.set(request, { leave, isWorking: true, isAnswered: false, sending: new Set() })
    reply.raw.once('close', () => answered(request))
  })

  // Every request that started gets here, also after an error or when the browser has gone.
  app.addHook('onSend', async (request, _reply, payload) => {
    const visit = visits.get(request)
    if (!visit) return
    visit.isWorking = false
    if (payload instanceof Readable && !payload.closed) {
      visit.sending.add(payload)
      payload.once('close', () => {
        visit.sending.delete(payload)
        leaveWhenDone(visit)
      })
    }
    leaveWhenDone(visit)
  })

  app.addHook('onResponse', async (request) => answered(request))

  // Otherwise a waiting restore would start once closing has cut off the requests it waits for.
  app.addHook('preClose', async () => gate.shut())
}
