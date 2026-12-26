import { rm } from 'node:fs/promises'
import path from 'node:path'
import type { Page } from '@playwright/test'
import { emptyRecipe } from '../shared/records.ts'
import { expect, heading, test } from './setup.ts'

const file = (name: string, content = 'x', mimeType = 'application/octet-stream') => ({ name, mimeType, buffer: Buffer.from(content) })
const save = async (page: Page) => {
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(page.getByRole('status')).toHaveText('Saved')
}
const choose = async (page: Page, button: string, files: ReturnType<typeof file>[]) => {
  const chooser = page.waitForEvent('filechooser')
  await page.getByLabel(button, { exact: true }).click()
  await (await chooser).setFiles(files)
}
const material = (name: string) => ({ name, category: '', supplierId: null, code: '', characteristics: '', notes: '' })
const upload = async (url: string, name: string, content = 'x') => (await fetch(`${url}/api/documents`, {
  method: 'POST', body: content, headers: { 'content-type': 'application/octet-stream', 'x-file-name': encodeURIComponent(name) },
})).json()

test('workflow D: upload a data sheet, connect it and reach it from a recipe', async ({ page, url, api }) => {
  await api.english()
  const base = await api.add('materials', material('Transparent base'))
  const recipe = await api.add('recipes', {
    ...emptyRecipe('paste'), name: 'Mix', ingredients: [{ key: 'a', material: { id: base.id, name: base.name, supplier: '', code: '' }, role: 'base', quantity: 1, note: '' }],
  })
  await page.goto(`${url}/documents`)
  await choose(page, 'Upload files', [file('TB-10 sheet.pdf', '%PDF-1.4')])
  await expect(heading(page)).toHaveText('TB-10 sheet')
  await page.getByLabel('Title').fill('Transparent base data sheet')
  await page.getByLabel('Category').fill('Printing-paste and base data sheet')
  await page.getByLabel('Supplier or manufacturer').fill('Delta')
  await page.getByLabel('Document date or version').fill('Rev. 3')
  await page.getByLabel('Tags').fill('binder,  شفافة ، wash')
  await page.getByLabel('Record type').selectOption('Materials')
  await page.getByLabel('Record', { exact: true }).selectOption('Transparent base')
  await save(page)
  const [supplier] = await api.list('suppliers')
  expect((await api.list('documents'))[0]).toMatchObject({
    title: 'Transparent base data sheet', category: 'paste', supplierId: supplier.id, edition: 'Rev. 3',
    tags: ['binder', 'شفافة', 'wash'], links: [{ collection: 'materials', id: base.id, name: 'Transparent base' }], files: [{ name: 'TB-10 sheet.pdf' }],
  })
  await page.goto(`${url}/recipes/${recipe.id}`)
  await expect(page.getByText(/from\W+Transparent base/)).toBeVisible()
  await page.getByRole('link', { name: 'Transparent base data sheet' }).click()
  await expect(page.locator('iframe')).toHaveAttribute('src', /\/files\/1/)
  await page.goto(`${url}/materials/suppliers/${supplier.id}`)
  await expect(page.getByRole('link', { name: 'Transparent base data sheet' })).toBeVisible()
})

test('several files upload together and are found by their details', async ({ page, url, api }) => {
  await api.english()
  await page.goto(`${url}/documents`)
  await choose(page, 'Upload files', [file('one.pdf'), file('نشرة.txt'), file('prices.xlsx')])
  await expect(page.locator('tbody th')).toHaveCount(3)
  await page.getByRole('link', { name: 'prices' }).click()
  await expect(page.getByText('opens in its own program')).toBeVisible()
  await page.getByLabel('Description').fill('Blue pigments')
  await save(page)
  await page.goto(`${url}/documents`)
  for (const [query, title] of [['blue', 'prices'], ['نشره', 'نشرة'], ['xlsx', 'prices']]) {
    await page.getByRole('main').getByRole('searchbox').fill(query!)
    await expect(page.locator('tbody th')).toHaveText([title!])
  }
})

test('text and images open inside ColorLab', async ({ page, url, api }) => {
  await api.english()
  const text = await upload(url, 'notes.txt', 'Cure at the supplier temperature')
  await page.goto(`${url}/documents/${text.id}`)
  await expect(page.frameLocator('iframe').getByText('Cure at')).toBeVisible()
  const image = await upload(url, 'swatch.png')
  await page.goto(`${url}/documents/${image.id}`)
  await expect(page.locator('main img')).toHaveAttribute('src', /files\/1$/)
})

test('replacing a file while editing keeps the typed details and the earlier file', async ({ page, url, api }) => {
  await api.english()
  const { id } = await upload(url, 'v1.txt', 'first')
  await page.goto(`${url}/documents/${id}`)
  await page.getByLabel('Notes').fill('Typed before replacing')
  await choose(page, 'Replace file', [file('v2.txt', 'second')])
  await expect(page.frameLocator('iframe').getByText('second')).toBeVisible()
  await expect(page.getByLabel('Notes')).toHaveValue('Typed before replacing')
  await save(page)
  expect((await api.list('documents'))[0]).toMatchObject({ notes: 'Typed before replacing', files: [{ number: 1 }, { number: 2 }], revision: 3 })
  await page.getByRole('button', { name: 'v1.txt' }).click()
  await expect(page.frameLocator('iframe').getByText('first')).toBeVisible()
})

test('a failed upload names the file and keeps the others', async ({ page, url, api }) => {
  await api.english()
  await page.route('**/api/documents', (route) =>
    route.request().headers()['x-file-name'] === 'bad.pdf' ? route.abort() : route.continue())
  await page.goto(`${url}/documents`)
  await choose(page, 'Upload files', [file('good.pdf'), file('bad.pdf')])
  await expect(page.getByRole('alert')).toContainText('bad.pdf')
  await expect(page.locator('tbody th')).toHaveText(['good'])
})

test('a file removed from the folder is explained', async ({ page, url, api, dataDir }) => {
  await api.english()
  const { id } = await upload(url, 'gone.pdf')
  await rm(path.join(dataDir, 'documents', id, 'files', '0001-gone.pdf'))
  await page.goto(`${url}/documents/${id}`)
  await expect(page.getByRole('alert')).toContainText('not in the data folder')
})

test('attach, upload and remove documents from a material', async ({ page, url, api }) => {
  await api.english()
  const { id } = await api.add('materials', material('Binder'))
  await upload(url, 'existing.pdf')
  await page.goto(`${url}/materials/${id}`)
  await page.getByLabel('Connect a saved document').selectOption('existing')
  await expect(page.getByRole('link', { name: 'existing' })).toBeVisible()
  await choose(page, 'Upload files', [file('fresh.pdf')])
  await expect(page.getByRole('link', { name: 'fresh' })).toBeVisible()
  await page.getByRole('button', { name: 'Disconnect existing' }).click()
  await expect(page.getByRole('link', { name: 'existing' })).toHaveCount(0)
  const documents = await api.list('documents')
  expect(documents.find((d) => d.title === 'existing').links).toEqual([])
  expect(documents.find((d) => d.title === 'fresh').links).toMatchObject([{ collection: 'materials', id }])
})

test('document screens work in Arabic and in a narrow window', async ({ page, url, api }) => {
  const { id } = await upload(url, `${'نشرة فنية طويلة '.repeat(6)}.pdf`)
  const { id: materialId } = await api.add('materials', material('قاعدة'))
  await page.setViewportSize({ width: 390, height: 800 })
  for (const address of ['/documents', `/documents/${id}`, `/materials/${materialId}`]) {
    await page.goto(url + address)
    await expect(heading(page)).toBeVisible()
    await expect(page.getByText('جارٍ التحميل')).toHaveCount(0)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), address).toBe(true)
  }
})
