// Builds release/ColorLab (ready to run) and release/ColorLab.zip (ready to send).
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { build } from 'esbuild'
import { build as buildWeb } from 'vite'
import { licenseNotices } from './licenses.mjs'

const NODE_VERSION = 'v26.15.1'
const release = path.resolve('release')
const folder = path.join(release, 'ColorLab')
const app = path.join(folder, 'app')

/** Downloads a file. A server can be busy for a moment, so it tries a few times before giving up. */
async function download(url) {
  let problem
  for (const pause of [0, 2, 5, 15]) {
    await new Promise((resolve) => setTimeout(resolve, pause * 1000))
    try {
      const response = await fetch(url)
      if (response.ok) return Buffer.from(await response.arrayBuffer())
      problem = response.status
    } catch (error) {
      problem = error.cause?.code ?? error.message
    }
  }
  throw new Error(`Could not download ${url}: ${problem}`)
}

/** Returns the path of a node.exe whose checksum matches the one published by nodejs.org. */
async function getNode() {
  const cache = path.resolve('.cache', NODE_VERSION)
  await mkdir(cache, { recursive: true })
  const cached = async (file, name) => {
    const target = path.join(cache, file)
    try {
      return await readFile(target)
    } catch {
      const content = await download(`https://nodejs.org/dist/${NODE_VERSION}/${name}`)
      await writeFile(target, content)
      return content
    }
  }
  const [sums, license, program] = await Promise.all([
    cached('SHASUMS256.txt', 'SHASUMS256.txt'),
    download(`https://raw.githubusercontent.com/nodejs/node/${NODE_VERSION}/LICENSE`).then((content) => content.toString()),
    cached('node.exe', 'win-x64/node.exe'),
  ])
  const expected = sums.toString().split('\n').find((line) => line.trim().endsWith(' win-x64/node.exe'))?.split(/\s+/)[0]
  if (!expected || createHash('sha256').update(program).digest('hex') !== expected) {
    await rm(cache, { recursive: true, force: true })
    throw new Error('The downloaded node.exe does not match its published checksum. Run this again.')
  }
  return { program: path.join(cache, 'node.exe'), license }
}

const node = await getNode()

const bundled = []
await buildWeb({
  plugins: [{
    name: 'list-bundled-files',
    generateBundle(options, bundle) {
      for (const item of Object.values(bundle)) {
        bundled.push(...(item.moduleIds ?? []), ...(item.originalFileNames ?? []).map((name) => path.resolve('web', name)))
      }
    },
  }],
})
const server = await build({
  entryPoints: ['server/main.ts'],
  outfile: path.join(app, 'server.cjs'),
  bundle: true,
  platform: 'node',
  format: 'cjs',
  target: 'node26',
  legalComments: 'eof',
  metafile: true,
  write: false,
})
for (const { inputs } of Object.values(server.metafile.outputs)) {
  bundled.push(...Object.keys(inputs).filter((name) => inputs[name].bytesInOutput > 0))
}
const notices = await licenseNotices(bundled)

// Only the program is replaced. A data folder left by trying the release is never touched.
await mkdir(app, { recursive: true })
// Windows locks node.exe while ColorLab is open, so an identical one is left in place.
const program = path.join(app, 'node.exe')
const isSame = await Promise.all([readFile(node.program), readFile(program)]).then(([a, b]) => a.equals(b), () => false)
if (!isSame) {
  // First, so that a locked file stops the build before anything else is removed.
  await rm(program, { force: true }).catch(() => {
    throw new Error('ColorLab is open from the release folder. Close it, then run this again.')
  })
  await cp(node.program, program)
}
await Promise.all((await readdir(app)).filter((name) => name !== 'node.exe').map((name) => rm(path.join(app, name), { recursive: true, force: true })))
await Promise.all([
  cp('dist/web', path.join(app, 'web'), { recursive: true }),
  writeFile(path.join(app, 'NODE-LICENSE.txt'), node.license),
  cp('launcher/Start ColorLab.cmd', path.join(folder, 'Start ColorLab.cmd')),
  cp('launcher/READ ME FIRST.txt', path.join(folder, 'READ ME FIRST.txt')),
  writeFile(path.join(app, 'server.cjs'), server.outputFiles[0].contents),
  writeFile(path.join(app, 'THIRD-PARTY-LICENSES.txt'), notices),
])

const zip = path.join(release, 'ColorLab.zip')
await rm(zip, { force: true })
execFileSync(
  path.join(process.env.SystemRoot, 'System32', 'tar.exe'),
  ['-a', '-cf', zip, 'ColorLab/app', 'ColorLab/Start ColorLab.cmd', 'ColorLab/READ ME FIRST.txt'],
  { cwd: release },
)
console.log(`Ready:\n  ${folder}\n  ${zip}`)
