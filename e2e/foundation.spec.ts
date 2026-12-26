import { mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { createServer, type AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { expect, test as base } from '@playwright/test'
import { start } from '../server/start.ts'

const freePort = () => new Promise<number>((resolve) => {
  const server = createServer()
  server.listen(0, '127.0.0.1', () => {
    const { port } = server.address() as AddressInfo
    server.close(() => resolve(port))
  })
})

const test = base.extend<{ dataDir: string; url: string }>({
  dataDir: async ({}, use) => { await use(await mkdtemp(path.join(tmpdir(), 'colorlab e2e '))) },
  url: async ({ dataDir }, use) => {
    const running = await start({ dataDir, webDir: path.resolve('dist/web'), ports: [await freePort()] })
    await use(running.url)
    await running.close()
  },
})

test('starts in Arabic, switches to English and remembers it', async ({ page, url, dataDir }) => {
  await page.goto(url)
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('الرئيسية')
  await page.getByRole('button', { name: 'English' }).click()
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Home')
  await expect.poll(() => readFile(path.join(dataDir, 'settings.json'), 'utf8').catch(() => '')).toContain('"en"')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr')
})

test('quick repeated switching keeps the last choice', async ({ page, url, dataDir }) => {
  await page.goto(url)
  await page.getByRole('button', { name: 'English' }).click()
  await page.getByRole('button', { name: 'العربية' }).click()
  await page.getByRole('button', { name: 'English' }).click()
  await expect.poll(() => readFile(path.join(dataDir, 'settings.json'), 'utf8').catch(() => '')).toContain('"revision": 3')
  expect(await readFile(path.join(dataDir, 'settings.json'), 'utf8')).toContain('"en"')
})

test('the welcome lasts four seconds, then shows Home', async ({ page, url }) => {
  await page.addInitScript(() => {
    const times: { shown?: number; gone?: number } = {}
    Object.assign(window, { welcomeTimes: times })
    new MutationObserver(() => {
      const present = document.querySelector('.welcome') !== null
      if (present) times.shown ??= performance.now()
      else if (times.shown !== undefined) times.gone ??= performance.now()
    }).observe(document, { childList: true, subtree: true })
  })
  await page.goto(`${url}/?launch=1`)
  await expect(page.getByText('Welcome to ColorLab', { exact: true })).toBeVisible()
  await expect(page.getByText('Eng Abdelrahman Sayed', { exact: true })).toBeVisible()
  await expect(page.locator('.welcome')).toHaveCount(0, { timeout: 6000 })
  const times = await page.evaluate(() => (window as unknown as { welcomeTimes: { shown: number; gone: number } }).welcomeTimes)
  expect(Math.abs(times.gone - times.shown - 4000)).toBeLessThan(150)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.locator('.welcome')).toHaveCount(0)
})

test('every menu item opens its own page', async ({ page, url }) => {
  await page.goto(url)
  const links = page.getByRole('navigation').getByRole('link')
  await expect(links).toHaveCount(10)
  for (const link of await links.all()) {
    const name = (await link.innerText()).trim()
    await link.click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(name)
    await expect(link).toHaveAttribute('aria-current', 'page')
  }
})

test('a damaged settings file is named and left alone', async ({ page, url, dataDir }) => {
  const file = path.join(dataDir, 'settings.json')
  await writeFile(file, '{"language":')
  await page.goto(url)
  await expect(page.getByRole('alert')).toContainText('settings.json')
  await page.getByRole('button', { name: 'English' }).click()
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr')
  await expect(page.getByRole('alert')).toContainText('settings.json')
  expect(await readFile(file, 'utf8')).toBe('{"language":')
})

test('a failed save keeps the choice on screen and says so', async ({ page, url }) => {
  await page.goto(url)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await page.route('**/api/settings', (route) => route.abort())
  await page.getByRole('button', { name: 'English' }).click()
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr')
  await expect(page.getByRole('alert')).toContainText('not saved')
})

test('says how to restart when ColorLab is not running', async ({ page, url }) => {
  await page.route('**/api/settings', (route) => route.abort())
  await page.goto(url)
  await expect(page.getByRole('alert')).toContainText('Start ColorLab')
})

test('nothing is requested from the internet', async ({ page, url }) => {
  const outside: string[] = []
  page.on('request', (request) => {
    if (!request.url().startsWith(url) && !request.url().startsWith('data:')) outside.push(request.url())
  })
  await page.goto(`${url}/?launch=1`)
  await expect(page.locator('.welcome')).toBeVisible()
  await expect(page.locator('.welcome')).toHaveCount(0, { timeout: 6000 })
  expect(outside).toEqual([])
})

for (const width of [1280, 390]) {
  test(`fits a ${width} pixel wide window`, async ({ page, url }) => {
    await page.setViewportSize({ width, height: 800 })
    for (const address of ['/', '/settings', '/recipes']) {
      await page.goto(url + address)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    }
    if (width === 390) {
      await page.getByRole('button', { name: 'القائمة' }).click()
      await page.getByRole('navigation').getByRole('link', { name: 'الإعدادات' }).click()
      await expect(page).toHaveURL(/\/settings$/)
      await expect(page.getByRole('navigation')).toBeHidden()
    }
  })
}
