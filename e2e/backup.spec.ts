import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import type { Page } from '@playwright/test'
import { expect, heading, test } from './setup.ts'

const material = (name: string) => ({ name, category: 'base', supplierId: null, code: '', characteristics: '', notes: '' })
const backupRow = (page: Page, reason: string) => page.getByRole('listitem').filter({ hasText: reason })
const makeBackup = async (page: Page) => {
  await page.getByRole('button', { name: 'Make a backup now' }).click()
  await expect(page.getByText('Backup made and checked.')).toBeVisible()
}
const restore = async (page: Page) => {
  await backupRow(page, 'Made by you').getByRole('button', { name: /^Restore/ }).click()
  const dialog = page.getByRole('dialog', { name: 'Replace all current work with this backup?' })
  await expect(dialog).toContainText('ColorLab first backs up your current work, so you can return to it.')
  await dialog.getByRole('button', { name: 'Restore', exact: true }).click()
}
/** Answers a request in place of the helper, which would need a full disk or a long wait to give these answers. */
const answer = (page: Page, address: string, status: number, error: string) =>
  page.route(address, (route) => route.fulfill({ status, json: { error } }))

test('a backup brings back changed and deleted work', async ({ page, url, api, dataDir }) => {
  await api.english()
  await api.add('materials', material('Clear base'))
  await page.goto(`${url}/settings`)
  await expect(page.getByText('No backups yet.')).toBeVisible()
  await makeBackup(page)
  await expect(backupRow(page, 'Made by you')).toContainText(/\d\d:\d\d.*\d (B|KB|MB)/)
  await expect(page.getByText(`${dataDir}-backups`, { exact: true })).toBeVisible()

  await page.goto(`${url}/materials`)
  await page.getByRole('link', { name: 'Clear base' }).click()
  await page.getByRole('button', { name: 'Delete' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click()
  await expect(page.getByText('No materials yet.')).toBeVisible()

  await page.goto(`${url}/settings`)
  await restore(page)
  await expect(page.getByText('The backup was restored.')).toBeVisible()
  await expect(backupRow(page, 'Before a restore')).toHaveCount(1)
  await expect(page.getByRole('alert')).toHaveCount(0)
  await page.reload()
  await expect(backupRow(page, 'Before a restore')).toHaveCount(1)
  await expect(page.getByText('The backup was restored.')).toHaveCount(0)
  await page.goto(`${url}/materials`)
  await expect(page.getByRole('link', { name: 'Clear base' })).toBeVisible()
})

test('a changed backup is refused', async ({ page, url, api, dataDir }) => {
  await api.english()
  const { id } = await api.add('materials', material('Clear base'))
  await page.goto(`${url}/settings`)
  await makeBackup(page)
  await api.add('materials', material('Added later'))
  const folder = `${dataDir}-backups`
  const [name] = await readdir(folder)
  await writeFile(path.join(folder, name!, 'data', 'materials', `${id}.json`), '{}')
  await restore(page)
  await expect(page.getByText('This backup is incomplete or was changed, so it was not used. Your current work is unchanged.')).toBeVisible()
  expect((await api.list('materials')).map((record) => record.name).toSorted()).toEqual(['Added later', 'Clear base'])

  await writeFile(path.join(folder, name!, 'backup.json'), '{')
  await page.reload()
  await expect(page.getByText('These folders in the backups folder are not usable backups, so they cannot be restored. Your current work is not affected:')).toBeVisible()
  await expect(page.getByRole('listitem').filter({ hasText: name! })).toBeVisible()
  await expect(page.getByRole('alert')).toHaveCount(0)
  await expect(page.getByText('Made by you')).toHaveCount(0)
})

test('another open tab is told that work was replaced', async ({ page, context, url, api }) => {
  await api.english()
  await page.goto(`${url}/settings`)
  await makeBackup(page)
  const other = await context.newPage()
  await other.goto(`${url}/paste/new`)
  await other.getByLabel('Name', { exact: true }).fill('Typed')
  await restore(page)
  await expect(page.getByText('The backup was restored.')).toBeVisible()
  const notice = other.getByText('Saved work was replaced by a backup in another tab. Reload this page before you continue.')
  await expect(notice).toBeVisible()
  await expect(page.getByText('Saved work was replaced')).toHaveCount(0)

  const saved = other.waitForResponse((response) => response.request().method() === 'PUT' && response.ok())
  await other.getByRole('button', { name: 'العربية' }).click()
  await saved
  await other.getByRole('button', { name: 'English' }).click()
  await expect(notice).toBeVisible()
  await expect(other.getByLabel('Name', { exact: true })).toHaveValue('Typed')
})

test('records can be exported', async ({ page, url, api }) => {
  await api.english()
  await api.add('materials', material('Clear base'))
  await page.goto(`${url}/settings`)
  const download = page.waitForEvent('download')
  await page.getByRole('link', { name: 'Export records' }).click()
  const file = await download
  expect(file.suggestedFilename()).toMatch(/^ColorLab export .*\.json$/)
  const content = JSON.parse(await readFile(await file.path(), 'utf8'))
  expect(content.collections.materials).toMatchObject([{ name: 'Clear base' }])
})

test('backups work in Arabic and fit a narrow window', async ({ page, url, dataDir }) => {
  await mkdir(`${dataDir}-backups/نسخة قديمة`, { recursive: true })
  await page.setViewportSize({ width: 390, height: 800 })
  await page.goto(`${url}/settings`)
  await expect(page.getByText('هذه المجلدات الموجودة في مجلد النسخ ليست نسخًا صالحة، لذلك لا يمكن استعادتها. أعمالك الحالية لم تتأثر:')).toBeVisible()
  await expect(page.getByRole('listitem').filter({ hasText: 'نسخة قديمة' })).toBeVisible()
  await page.getByRole('button', { name: 'إنشاء نسخة احتياطية الآن' }).click()
  await expect(page.getByText('تم إنشاء النسخة والتحقق منها.')).toBeVisible()
  await backupRow(page, 'أنشأتها أنت').getByRole('button', { name: /^استعادة/ }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'استعادة', exact: true }).click()
  await expect(page.getByText('تمت استعادة النسخة.')).toBeInViewport()
  await expect(backupRow(page, 'قبل الاستعادة')).toHaveCount(1)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

test('a running backup or restore is shown and cannot be started twice', async ({ page, url, api }) => {
  await api.english()
  await page.goto(`${url}/settings`)
  let held = Promise.withResolvers<void>()
  await page.route(/\/api\/backups($|\/.*restore$)/, async (route) => {
    if (route.request().method() === 'POST') await held.promise
    await route.continue()
  })
  const make = page.getByRole('button', { name: 'Make a backup now' })
  await make.click()
  await expect(page.getByText('Making and checking the backup…')).toBeVisible()
  await expect(make).toBeDisabled()
  held.resolve()
  await expect(page.getByText('Backup made and checked.')).toBeVisible()

  held = Promise.withResolvers()
  await restore(page)
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByRole('status')).toHaveText('Restoring. Keep ColorLab open…')
  for (const button of await dialog.getByRole('button').all()) await expect(button).toBeDisabled()
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  await expect(dialog).toBeVisible()
  held.resolve()
  await expect(page.getByText('The backup was restored.')).toBeVisible()
})

for (const [status, error, text] of [
  [503, 'busy', 'ColorLab is still busy with another file or save, so nothing was changed. Close any open documents, then try again.'],
  [409, 'backup-newer', 'This backup needs a newer version of ColorLab.'],
  [500, 'restart-needed', 'The restore did not finish. Close ColorLab and start it again before you continue. Your work is still on this computer.'],
  [500, 'failed', 'The backup was not restored. Check that there is free space and that no file from the data folder is open in another program, then try again.'],
] as const) {
  test(`a restore that ends with ${error} says what to do`, async ({ page, context, url, api }) => {
    await api.english()
    await page.goto(`${url}/settings`)
    await makeBackup(page)
    const other = await context.newPage()
    await other.goto(`${url}/materials`)
    await expect(heading(other)).toHaveText('Materials')
    await answer(page, '**/api/backups/*/restore', status, error)
    await restore(page)
    await expect(page.getByText(text)).toBeInViewport()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(other.getByRole('alert')).toHaveCount(0)
  })
}

test('a backup that was not made says why', async ({ page, url, api }) => {
  await api.english()
  await page.goto(`${url}/settings`)
  await expect(page.getByText('No backups yet.')).toBeVisible()
  const make = page.getByRole('button', { name: 'Make a backup now' })
  for (const [status, error, text] of [
    [500, 'failed', 'The backup was not made. Check that there is free space and that no file from the data folder is open in another program, then try again.'],
    [503, 'busy', 'ColorLab is still busy with another file or save, so nothing was changed.'],
  ] as const) {
    await page.route('**/api/backups', (route) =>
      route.request().method() === 'POST' ? route.fulfill({ status, json: { error } }) : route.continue())
    await make.click()
    await expect(page.getByText(text)).toBeVisible()
  }
})

test('without an answer, ColorLab does not claim to know the outcome', async ({ page, url, api }) => {
  await api.english()
  await page.goto(`${url}/settings`)
  await makeBackup(page)
  await page.route('**/api/backups/*/restore', (route) => route.abort())
  await restore(page)
  await expect(page.getByText('ColorLab did not answer, so it is not known whether this finished.')).toBeVisible()
  await expect(page.getByText(/was not restored|nothing was changed|is unchanged/)).toHaveCount(0)
})

test('after an unfinished restore, every screen asks for a restart', async ({ page, url, api }) => {
  await api.english()
  await answer(page, '**/api/materials', 503, 'restart-needed')
  await page.goto(`${url}/materials`)
  await expect(page.getByRole('alert')).toContainText('Close ColorLab and start it again')
  await answer(page, '**/api/settings', 503, 'restart-needed')
  await page.goto(`${url}/settings`)
  await expect(page.getByRole('alert').first()).toContainText('أغلق ColorLab ثم شغّله مرة أخرى')
})
