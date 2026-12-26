import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e',
  outputDir: 'test-results',
  fullyParallel: true,
  workers: 4,
  timeout: 15_000,
  // Uses the copy of Edge that comes with Windows, so no browser download is needed.
  use: { channel: 'msedge', viewport: { width: 1280, height: 800 } },
})
