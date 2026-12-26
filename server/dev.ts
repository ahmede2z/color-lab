import path from 'node:path'
import { start } from './start.ts'

const { url } = await start({
  dataDir: path.resolve('data'),
  ports: [4795],
  allowedOrigins: ['http://127.0.0.1:5173'],
})
console.log(`Development helper: ${url}. Open http://127.0.0.1:5173/?launch=1`)
