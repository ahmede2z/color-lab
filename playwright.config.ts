import { defineConfig } from '@playwright/test'

// GitHub's computers are slower, and starting several browsers there can freeze a page for some seconds.
const isGitHub = Boolean(process.env.CI)

export default defineConfig({
  testDir: 'e2e',
  outputDir: 'test-results',
  fullyParallel: true,
  workers: isGitHub ? 2 : 4,
  timeout: isGitHub ? 60_000 : 15_000,
  expect: { timeout: isGitHub ? 15_000 : 3000 },
  // Uses the copy of Edge that comes with Windows, so no browser download is needed.
  use: { actionTimeout: isGitHub ? 15_000 : 3000, channel: 'msedge', viewport: { width: 1280, height: 800 } },
})
