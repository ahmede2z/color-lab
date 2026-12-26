import { emptyRecipe } from '../shared/records.ts'
import { expect, heading, test } from './setup.ts'

const material = (name: string, change = {}) =>
  ({ name, category: 'colorant', supplierId: null, code: '', characteristics: '', notes: '', ...change })

test.beforeEach(({ api }) => api.english())

test('add a material with a new supplier, then find and edit it', async ({ page, url, api }) => {
  await page.goto(`${url}/materials`)
  await page.getByRole('link', { name: 'New material' }).click()
  await page.getByLabel('Name', { exact: true }).fill('Orange pigment')
  await page.getByLabel('Category').fill('Colorant')
  await page.getByLabel('Supplier').fill('Delta Chemicals')
  await page.getByLabel('Product code').fill(' OR-21 ')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('status')).toHaveText('Saved')
  await expect(heading(page)).toHaveText('Orange pigment')

  const [supplier] = await api.list('suppliers')
  expect(supplier.name).toBe('Delta Chemicals')
  expect((await api.list('materials'))[0]).toMatchObject({ category: 'colorant', supplierId: supplier.id, code: ' OR-21 ' })

  await page.getByLabel('Notes').fill('Good on cotton')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect.poll(async () => (await api.list('materials'))[0]).toMatchObject({ notes: 'Good on cotton', revision: 2 })
  expect(await api.list('suppliers')).toHaveLength(1)

  await page.getByRole('navigation').getByRole('link', { name: 'Materials' }).click()
  const search = page.getByRole('main').getByRole('searchbox')
  await search.fill('delta')
  await expect(page.getByRole('link', { name: 'Orange pigment' })).toBeVisible()
  await search.fill('blue')
  await expect(page.getByText('Nothing matches your search.')).toBeVisible()
  await search.fill('')
  await page.getByRole('link', { name: 'Suppliers' }).click()
  await page.getByRole('link', { name: 'Delta Chemicals' }).click()
  await expect(page.getByRole('link', { name: 'Orange pigment' })).toBeVisible()
})

test('delete a material and restore it from settings', async ({ page, url, api }) => {
  const { id } = await api.add('materials', material('Binder'))
  await page.goto(`${url}/materials/${id}`)
  await page.getByRole('button', { name: 'Delete' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click()
  await expect(page).toHaveURL(/\/materials$/)
  await expect(page.getByText('No materials yet.')).toBeVisible()
  await page.goto(`${url}/settings`)
  await page.getByRole('listitem').filter({ hasText: 'Binder' }).getByRole('button', { name: 'Restore' }).click()
  await expect(page.getByText('Nothing has been deleted.')).toBeVisible()
  expect(await api.list('materials')).toHaveLength(1)
})

test('a repeated name or code gives a warning with a link', async ({ page, url, api }) => {
  const { id } = await api.add('materials', material('Red', { code: 'R1' }))
  await page.goto(`${url}/materials/new`)
  await page.getByLabel('Name', { exact: true }).fill(' red')
  await expect(page.locator(`main a[href="/materials/${id}"]`)).toBeVisible()
  await page.getByLabel('Name', { exact: true }).fill('Crimson')
  await expect(page.locator(`main a[href="/materials/${id}"]`)).toHaveCount(0)
  await page.getByLabel('Product code').fill('r1')
  await expect(page.locator(`main a[href="/materials/${id}"]`)).toBeVisible()
})

test('a failed save keeps the typed text', async ({ page, url }) => {
  await page.goto(`${url}/materials/new`)
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByText('Enter a name.')).toBeVisible()
  await page.getByLabel('Name', { exact: true }).fill('Thickener')
  await page.route('**/api/materials', (route) => route.abort())
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('alert')).toContainText('was not saved')
  await expect(page.getByLabel('Name', { exact: true })).toHaveValue('Thickener')
})

test('a material shows the recipes that use it', async ({ page, url, api }) => {
  const { id } = await api.add('materials', material('Blue'))
  await api.add('recipes', {
    ...emptyRecipe('color'), name: 'Navy',
    ingredients: [{ key: 'a', material: { id, name: 'Blue', supplier: '', code: '' }, role: 'colorant', quantity: 5, note: '' }],
  })
  await page.goto(`${url}/materials/${id}`)
  await page.getByRole('link', { name: 'Navy' }).click()
  await expect(heading(page)).toHaveText('Navy')
})
