import { spawn } from 'node:child_process'
import path from 'node:path'
import { start } from './start.ts'

const programDir = path.dirname(path.resolve(process.argv[1]!))
const ports = Array.from({ length: 10 }, (_, index) => 4785 + index)

async function main() {
  const { url, alreadyRunning } = await start({
    dataDir: path.join(programDir, '..', 'data'),
    webDir: path.join(programDir, 'web'),
    ports,
    onBackup: () => console.log('\n  Backing up your work before the first use of this version. Keep this window open.'),
  })
  if (process.env.COLORLAB_NO_BROWSER !== '1') {
    spawn('rundll32.exe', ['url.dll,FileProtocolHandler', `${url}/?launch=1`], {
      detached: true,
      stdio: 'ignore',
    }).on('error', () => {}).unref()
  }
  if (alreadyRunning) return
  console.log(`
  ColorLab is running.

  If the browser did not open, go to:  ${url}

  Keep this window open while you work.
  Close this window to stop ColorLab.
`)
}

main().catch((error: unknown) => {
  console.error('\n  ColorLab could not start.\n')
  console.error(`  ${error instanceof Error ? error.message : String(error)}\n`)
  process.exitCode = 1
})
