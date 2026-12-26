// Collects the license notices of every package that ends up inside the finished app.
import { existsSync } from 'node:fs'
import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'

/** The folder of the package a file belongs to, or null for ColorLab's own files. */
function packageOf(file) {
  const found = file.replaceAll('\\', '/').match(/^(.*node_modules\/(?:@[^/]+\/)?[^/]+)\//)
  return found && path.resolve(found[1])
}

/** Finds an installed dependency the way Node.js does: beside the package first, then further up. */
function dependencyOf(folder, name) {
  for (let at = folder; at !== path.dirname(at); at = path.dirname(at)) {
    const candidate = path.join(at, 'node_modules', name)
    if (existsSync(path.join(candidate, 'package.json'))) return candidate
  }
  throw new Error(`Could not find ${name}, which is used by ${folder}`)
}

const readInfo = async (folder) => JSON.parse(await readFile(path.join(folder, 'package.json'), 'utf8'))

async function noticeOf(folder, info) {
  const names = (await readdir(folder)).filter((name) => /^(licen[cs]e|copying|notice)/i.test(name)).sort()
  if (names.length > 0) return (await Promise.all(names.map((name) => readFile(path.join(folder, name), 'utf8')))).join('\n\n')
  const author = typeof info.author === 'string' ? info.author : info.author?.name
  if (info.license !== 'MIT' || !author) throw new Error(`${info.name} has no license file. Add its notice before sharing the app.`)
  return MIT.replace('{author}', author.replace(/\s*[<(].*$/, ''))
}

/** Returns one text with the notices for all packages behind these bundled files. */
export async function licenseNotices(files) {
  const folders = new Set()
  const add = async (folder, withDependencies) => {
    if (folders.has(folder)) return
    folders.add(folder)
    if (!withDependencies) return
    for (const name of Object.keys((await readInfo(folder)).dependencies ?? {})) await add(dependencyOf(folder, name), true)
  }
  // A minified file was bundled by its author, so it can contain the package's dependencies. These go first.
  for (const file of files.toSorted((a, b) => Number(b.endsWith('.min.js')) - Number(a.endsWith('.min.js')))) {
    const folder = packageOf(file)
    if (folder) await add(folder, file.endsWith('.min.js'))
  }

  const notices = new Map()
  for (const folder of folders) {
    const info = await readInfo(folder)
    notices.set(`${info.name} ${info.version} (${info.license})`, await noticeOf(folder, info))
  }
  const line = '='.repeat(78)
  return [
    'ColorLab includes the open-source software listed below. Each part keeps its own license.\nThe notice for Node.js is in NODE-LICENSE.txt.\n',
    ...[...notices].sort(([a], [b]) => a.localeCompare(b, 'en')).map(([title, text]) => `${line}\n${title}\n${line}\n\n${text.trim()}\n`),
  ].join('\n').replaceAll('\r\n', '\n')
}

const MIT = `MIT License

Copyright (c) {author}

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`
