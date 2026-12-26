import type { Socket } from 'node:net'
import { Readable } from 'node:stream'
import type { FastifyInstance, FastifyRequest } from 'fastify'

export class GateShutError extends Error {}

/** Someone stayed inside too long, so the exclusive work was not started. */
export class BusyError extends Error {}

/** Lets normal visits in together, and exclusive work in only alone. */
export class Gate {
  readonly #waitLimit: number
  #inside = 0
  /** Exclusive work that is waiting or running. */
  #exclusive = 0
  #queue: Promise<unknown> = Promise.resolve()
  #emptied = Promise.withResolvers<void>()
  #reopened = Promise.withResolvers<void>()
  #isShut = false

  /** `waitLimit` is how many milliseconds exclusive work waits for those inside. */
  constructor(waitLimit = 30_000) {
    this.#waitLimit = waitLimit
  }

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

  /** Waits for everyone inside to leave, and gives up after the limit. Never call it from inside, because it would wait for itself. */
  exclusive<T>(work: () => Promise<T>): Promise<T> {
    if (this.#exclusive++ === 0) this.#reopened = Promise.withResolvers()
    const deadline = performance.now() + this.#waitLimit
    const result = this.#queue.then(async () => {
      try {
        if (this.#inside) await this.#untilEmpty(deadline)
        if (this.#isShut) throw new GateShutError()
        if (this.#inside) throw new BusyError()
        return await work()
      } finally {
        if (--this.#exclusive === 0) this.#reopened.resolve()
      }
    })
    this.#queue = result.catch(() => {})
    return result
  }

  async #untilEmpty(deadline: number) {
    const { promise, resolve } = this.#emptied = Promise.withResolvers<void>()
    const timer = setTimeout(resolve, Math.max(0, deadline - performance.now()))
    await promise
    clearTimeout(timer)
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
  /** The visits of each connection. One listener serves them all, because a connection carries many requests. */
  const connections = new WeakMap<Socket, Set<Visit>>()

  function leaveWhenDone(visit: Visit) {
    if (visit.isAnswered && !visit.isWorking && !visit.sending.size) visit.leave()
  }
  /** An answer queued behind another one on its connection never hears that the connection closed. */
  function followConnection(socket: Socket, visit: Visit): Set<Visit> {
    let open = connections.get(socket)
    if (!open) {
      const added = open = new Set()
      connections.set(socket, added)
      socket.once('close', () => {
        for (const cutOff of added) {
          cutOff.isAnswered = true
          for (const file of cutOff.sending) file.destroy()
          leaveWhenDone(cutOff)
        }
      })
    }
    return open.add(visit)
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
    const { socket } = request.raw
    if (reply.raw.destroyed || socket.destroyed) {
      // The browser went away while this waited, so it is not carried out.
      leave()
      return reply.hijack()
    }
    const visit: Visit = {
      leave: () => {
        open.delete(visit)
        leave()
      },
      isWorking: true, isAnswered: false, sending: new Set(),
    }
    const open = followConnection(socket, visit)
    visits.set(request, visit)
    reply.raw.once('close', () => answered(request))
  })

  // Every request that started gets here, also after an error or when the browser has gone.
  app.addHook('onSend', async (request, _reply, payload: unknown) => {
    const visit = visits.get(request)
    if (!visit) return
    visit.isWorking = false
    if (payload instanceof Readable && !payload.closed) {
      visit.sending.add(payload)
      payload.once('close', () => {
        visit.sending.delete(payload)
        leaveWhenDone(visit)
      })
      if (request.raw.socket.destroyed) {
        // Nobody is left to send it to, and a queued answer would never close the file.
        payload.destroy()
        return null
      }
    }
    leaveWhenDone(visit)
  })

  app.addHook('onResponse', async (request) => answered(request))

  // Otherwise a waiting restore would start once closing has cut off the requests it waits for.
  app.addHook('preClose', async () => gate.shut())
}
