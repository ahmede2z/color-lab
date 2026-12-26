import { connect, type AddressInfo } from 'node:net'
import { Readable } from 'node:stream'
import { setTimeout as delay } from 'node:timers/promises'
import Fastify from 'fastify'
import { beforeEach, expect, test } from 'vitest'
import { BusyError, Gate, gateRequests, GateShutError } from './gate.ts'

let gate: Gate
let log: string[]
beforeEach(() => {
  gate = new Gate()
  log = []
})

const visit = async (name: string) => {
  const leave = await gate.enter()
  log.push(name)
  return leave
}
const work = (name: string, during: Promise<unknown> = Promise.resolve()) => gate.exclusive(async () => {
  log.push(`${name} starts`)
  await during
  log.push(`${name} ends`)
  return name
})

test('normal visits do not wait for each other', async () => {
  await visit('a')
  await visit('b')
  expect(log).toEqual(['a', 'b'])
})

test('exclusive work waits for everyone inside, and later visits wait for it', async () => {
  const leaveA = await visit('a')
  const leaveB = await visit('b')
  const result = work('restore')
  const late = visit('late')
  leaveA()
  await delay(10)
  expect(log).toEqual(['a', 'b'])
  leaveB()
  expect(await result).toBe('restore')
  await late
  expect(log).toEqual(['a', 'b', 'restore starts', 'restore ends', 'late'])
})

test('exclusive work runs one at a time', async () => {
  await Promise.all([work('first', delay(10)), work('second')])
  expect(log).toEqual(['first starts', 'first ends', 'second starts', 'second ends'])
})

test('work that throws reopens the gate', async () => {
  await expect(gate.exclusive(async () => { throw new Error('no') })).rejects.toThrow('no')
  await visit('a')
  expect(log).toEqual(['a'])
})

test('leaving twice counts once', async () => {
  const leaveA = await visit('a')
  const leaveB = await visit('b')
  leaveA()
  leaveA()
  const result = work('restore')
  await delay(10)
  expect(log).toEqual(['a', 'b'])
  leaveB()
  await result
})

test('exclusive work gives up when someone stays inside too long, and those waiting get in', async () => {
  gate = new Gate(50)
  const leave = await visit('reader')
  const first = expect(work('restore')).rejects.toThrow(BusyError)
  // It waits from the moment it was asked for, so a second request does not double the wait.
  const second = expect(work('backup')).rejects.toThrow(BusyError)
  const late = visit('late')
  await first
  await second
  const leaveLate = await late
  expect(log).toEqual(['reader', 'late'])
  leave()
  leaveLate()
  expect(await work('restore')).toBe('restore')
})

test('the limit does not count the time the work itself takes', async () => {
  gate = new Gate(20)
  expect(await Promise.all([work('first', delay(80)), work('second')])).toEqual(['first', 'second'])
})

test('a gate that is shut refuses visits and work, also those already waiting', async () => {
  const leave = await visit('a')
  const waiting = [work('restore'), visit('late')].map((promise) => expect(promise).rejects.toThrow(GateShutError))
  gate.shut()
  leave()
  await Promise.all(waiting)
  await expect(visit('b')).rejects.toThrow(GateShutError)
  await expect(work('backup')).rejects.toThrow(GateShutError)
  expect(log).toEqual(['a'])
})

test('a request stays inside until the file it sent is closed', async () => {
  const app = Fastify()
  gateRequests(app, gate)
  const closing = Promise.withResolvers<void>()
  app.get('/api/file', async () => new Readable({
    read() {
      this.push('content')
      this.push(null)
    },
    destroy: (error, done) => { void closing.promise.then(() => done(error)) },
  }))
  expect((await app.inject('/api/file')).body).toBe('content')
  const result = work('restore')
  await delay(20)
  expect(log).toEqual([])
  closing.resolve()
  await result
  await app.close()
})

test('files that are ready only after the connection was cut are closed', async () => {
  const app = Fastify()
  gateRequests(app, gate)
  const ready = Promise.withResolvers<void>()
  const files: Readable[] = []
  let asked = 0
  app.get('/api/file', async () => {
    asked++
    await ready.promise
    const file = new Readable({ read() {} })
    files.push(file)
    return file
  })
  await app.listen({ host: '127.0.0.1', port: 0 })
  const connection = connect((app.server.address() as AddressInfo).port, '127.0.0.1')
  const cut = new Promise((resolve) => app.server.once('connection', (socket) => socket.once('close', resolve)))
  connection.write('GET /api/file HTTP/1.1\r\nHost: localhost\r\n\r\n'.repeat(2))
  await expect.poll(() => asked).toBe(2)
  connection.destroy()
  await cut
  const result = work('restore')
  await delay(20)
  expect(log).toEqual([])
  ready.resolve()
  await result
  expect(files.map((file) => file.closed)).toEqual([true, true])
  await app.close()
})
