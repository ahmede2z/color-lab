// Tests the finished folder the way the user gets it: from the zip, in an awkward path, with no Node.js installed.
import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { cp, mkdir, mkdtemp, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

const system = path.join(process.env.SystemRoot, 'System32')
const root = await mkdtemp(path.join(tmpdir(), 'colorlab-check-'))
const home = path.join(root, 'مجلد عبد الرحمن (1) & work')
const folder = path.join(home, 'ColorLab')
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
  for (let i = 0; i < 100; i++) {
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

try {
  await mkdir(home)
  execFileSync(path.join(system, 'tar.exe'), ['-xf', path.resolve('release/ColorLab.zip')], { cwd: home })
  assert.deepEqual((await readdir(folder)).sort(), ['READ ME FIRST.txt', starter, 'app'].sort())

  const notices = await readFile(path.join(folder, 'app', 'THIRD-PARTY-LICENSES.txt'), 'utf8')
  for (const name of ['react', 'react-router', 'lucide-react', '@fontsource/ibm-plex-sans', '@fontsource/ibm-plex-sans-arabic', 'fastify', 'glob', 'minimatch', 'zod']) {
    assert.ok(notices.includes(`\n${name} `), `the license notice for ${name} is missing`)
  }

  const first = launch(folder)
  const url = await waitForUrl(first)
  assert.equal((await (await fetch(`${url}/api/health`)).json()).app, 'ColorLab')
  const page = await (await fetch(url)).text()
  const script = page.match(/src="(\/assets\/[^"]+\.js)"/)[1]
  assert.equal((await fetch(url + script)).status, 200)

  const saved = await fetch(`${url}/api/settings`, {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ revision: 0, language: 'en' }),
  })
  assert.equal(saved.status, 200)
  assert.match(await readFile(path.join(folder, 'data', 'settings.json'), 'utf8'), /"language": "en"/)

  const uploaded = await fetch(`${url}/api/documents`, {
    method: 'POST',
    headers: { 'content-type': 'application/octet-stream', 'x-file-name': encodeURIComponent('نشرة فنية.pdf') },
    body: 'sheet',
  })
  assert.equal(uploaded.status, 201)
  const { id } = await uploaded.json()
  assert.equal(await (await fetch(`${url}/api/documents/${id}/files/1`)).text(), 'sheet')
  assert.equal(await readFile(path.join(folder, 'data', 'documents', id, 'files', '0001-نشرة فنية.pdf'), 'utf8'), 'sheet')

  const second = launch(folder)
  assert.equal(await limit(second.exited, 'second start'), 0, 'a second start should finish without an error')
  assert.equal((await fetch(`${url}/api/health`)).status, 200)

  const zipView = path.join(root, 'only the starter')
  await mkdir(zipView)
  await cp(path.join(folder, starter), path.join(zipView, starter))
  const alone = launch(zipView)
  await limit(alone.exited, 'starter without the app folder')
  assert.match(alone.output, /Extract All/)
  console.log('Package check passed.')
} finally {
  for (const { child } of running) {
    if (child.exitCode === null) {
      execFileSync(path.join(system, 'taskkill.exe'), ['/pid', String(child.pid), '/t', '/f'], { stdio: 'ignore' })
    }
  }
  await rm(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 })
}
