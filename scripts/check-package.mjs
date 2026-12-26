// Tests the finished folder the way the user gets it: from the zip, in an awkward path, with no Node.js installed.
import assert from 'node:assert/strict'
import { execFileSync, spawn, spawnSync } from 'node:child_process'
import { cp, mkdir, mkdtemp, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { snapshot } from '../server/snapshot.ts'

const system = path.join(process.env.SystemRoot, 'System32')
const root = await mkdtemp(path.join(tmpdir(), 'colorlab-check-'))
const home = path.join(root, 'مجلد عبد الرحمن (1) & work')
const folder = path.join(home, 'ColorLab')
const data = path.join(folder, 'data')
// Made by version 0.1.0. It is only ever copied.
const sample = path.resolve('server/fixtures/data-v1')
const starter = 'Start ColorLab.cmd'
const env = { SystemRoot: process.env.SystemRoot, TEMP: process.env.TEMP, PATH: system, COLORLAB_NO_BROWSER: '1' }
const running = []

function launch(cwd) {
  const child = spawn(path.join(system, 'cmd.exe'), ['/d', '/c', starter], { cwd, env, stdio: ['pipe', 'pipe', 'pipe'] })
  const result = { child, output: '', exited: new Promise((resolve) => child.on('exit', resolve)) }
  child.stdout.on('data', (data) => { result.output += data })
  child.stderr.on('data', (data) => { result.output += data })
  child.stdin.end('\r\n')
  running.push(result)
  return result
}
async function waitForUrl(result) {
  // A program that holds a new file open can delay the first start by 20 seconds.
  for (let i = 0; i < 300; i++) {
    const url = result.output.match(/http:\/\/127\.0\.0\.1:\d+/)?.[0]
    if (url) return url
    await new Promise((resolve) => setTimeout(resolve, 100))
  }
  throw new Error(`The starter did not start ColorLab:\n${result.output}`)
}
const limit = (promise, what) => Promise.race([
  promise,
  new Promise((_, reject) => setTimeout(() => reject(new Error(`Timed out: ${what}`)), 10_000).unref()),
])

/** Starts ColorLab from a folder, checks that it serves the app, and returns how to talk to it and what its window says. */
async function open(cwd) {
  const result = launch(cwd)
  const url = await waitForUrl(result)
  assert.equal((await (await fetch(`${url}/api/health`)).json()).app, 'ColorLab')
  const page = await (await fetch(url)).text()
  const script = page.match(/src="(\/assets\/[^"]+\.js)"/)[1]
  assert.equal((await fetch(url + script)).status, 200)

  const get = async (route) => {
    const response = await fetch(url + route)
    assert.equal(response.status, 200, route)
    return response.json()
  }
  const put = (route, body) => fetch(url + route, {
    method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
  })
  return { url, get, put, window: result.output }
}

/** A language change and a document with an Arabic name reach the files in `data`. */
async function checkSaving({ url, put }, data, revision, language) {
  const saved = await put('/api/settings', { revision, language })
  assert.equal(saved.status, 200)
  assert.match(await readFile(path.join(data, 'settings.json'), 'utf8'), new RegExp(`"language": "${language}"`))

  const uploaded = await fetch(`${url}/api/documents`, {
    method: 'POST',
    headers: { 'content-type': 'application/octet-stream', 'x-file-name': encodeURIComponent('نشرة فنية.pdf') },
    body: 'sheet',
  })
  assert.equal(uploaded.status, 201)
  const { id } = await uploaded.json()
  assert.equal(await (await fetch(`${url}/api/documents/${id}/files/1`)).text(), 'sheet')
  assert.equal(await readFile(path.join(data, 'documents', id, 'files', '0001-نشرة فنية.pdf'), 'utf8'), 'sheet')
}

try {
  await mkdir(home)
  execFileSync(path.join(system, 'tar.exe'), ['-xf', path.resolve('release/ColorLab.zip')], { cwd: home })
  assert.deepEqual((await readdir(folder)).sort(), ['READ ME FIRST.txt', starter, 'app'].sort())

  const notices = await readFile(path.join(folder, 'app', 'THIRD-PARTY-LICENSES.txt'), 'utf8')
  for (const name of ['react', 'react-router', 'lucide-react', '@fontsource/ibm-plex-sans', '@fontsource/ibm-plex-sans-arabic', 'fastify', 'glob', 'minimatch', 'zod']) {
    assert.ok(notices.includes(`\n${name} `), `the license notice for ${name} is missing`)
  }

  // A new user: a folder with no data yet.
  const freshFolder = path.join(home, 'New ColorLab')
  const freshData = path.join(freshFolder, 'data')
  await cp(folder, freshFolder, { recursive: true })
  const fresh = await open(freshFolder)
  assert.deepEqual(JSON.parse(await readFile(path.join(freshData, 'format.json'), 'utf8')), { version: 2 })
  assert.doesNotMatch(fresh.window, /Backing up/)
  await checkSaving(fresh, freshData, 0, 'en')
  assert.deepEqual((await readdir(freshFolder)).sort(), ['READ ME FIRST.txt', starter, 'app', 'data'].sort())

  // The user's real update: work saved by version 0.1.0 is already there when this version first starts.
  const original = await snapshot(sample)
  await cp(sample, data, { recursive: true })
  const updated = await open(folder)
  const { url, get, put } = updated
  assert.match(updated.window, /Backing up your work before the first use of this version\. Keep this window open\./)

  const recipes = await get('/api/recipes')
  assert.deepEqual(recipes.damagedFiles, [])
  assert.equal(recipes.records.length, 2)
  for (const { id, revision } of recipes.records) {
    const versions = await get(`/api/recipes/${id}/versions`)
    assert.deepEqual(versions.damagedFiles, [])
    assert.equal(versions.records.length, revision)
  }
  assert.deepEqual((await get('/api/deleted')).records.map((record) => record.name), ['Old blue'])

  // One backup of the work as it was, and nothing in the work changed except that its version is now recorded.
  const { backups, damaged } = await get('/api/backups')
  assert.deepEqual(backups.map((backup) => backup.reason), ['before-update'])
  assert.deepEqual(damaged, [])
  assert.deepEqual(await snapshot(path.join(`${data}-backups`, backups[0].name, 'data')), original)
  const { 'format.json': marked, ...work } = await snapshot(data)
  assert.ok(marked, 'format.json was not written')
  assert.deepEqual(work, original)

  await checkSaving(updated, data, 1, 'ar')

  const second = launch(folder)
  assert.equal(await limit(second.exited, 'second start'), 0, 'a second start should finish without an error')
  assert.equal((await fetch(`${url}/api/health`)).status, 200)
  assert.equal((await get('/api/backups')).backups.length, 1, 'a second start should not back up again')
  assert.doesNotMatch(second.output, /Backing up/)

  // The packaged helper is bundled differently from the tested source, so it backs up and restores here too.
  const made = await fetch(`${url}/api/backups`, { method: 'POST' })
  assert.equal(made.status, 201)
  const backup = await made.json()
  const [material] = (await get('/api/materials')).records
  const changed = await put(`/api/materials/${material.id}`, {
    revision: material.revision, data: { ...material, name: 'Changed after the backup' },
  })
  assert.equal(changed.status, 200)
  const restored = await fetch(`${url}/api/backups/${encodeURIComponent(backup.name)}/restore`, { method: 'POST' })
  assert.equal(restored.status, 200)
  assert.equal((await get(`/api/materials/${material.id}`)).name, material.name)
  assert.deepEqual(await snapshot(path.join(data, 'recipes')), await snapshot(path.join(sample, 'recipes')))

  const zipView = path.join(root, 'only the starter')
  await mkdir(zipView)
  await cp(path.join(folder, starter), path.join(zipView, starter))
  const alone = launch(zipView)
  await limit(alone.exited, 'starter without the app folder')
  assert.match(alone.output, /Extract All/)
  console.log('Package check passed.')
} finally {
  // spawnSync does not throw, so a helper that has just ended cannot leave another one running.
  for (const { child } of running) {
    if (child.exitCode === null) spawnSync(path.join(system, 'taskkill.exe'), ['/pid', String(child.pid), '/t', '/f'])
  }
  await rm(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 })
}
