import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e',
  outputDir: 'test-results',
  fullyParallel: true,
  workers: 4,
  timeout: 15_000,
  expect: { timeout: 3000 },
  // Uses the copy of Edge that comes with Windows, so no browser download is needed.
  use: { actionTimeout: 3000, channel: 'msedge', viewport: { width: 1280, height: 800 } },
})
