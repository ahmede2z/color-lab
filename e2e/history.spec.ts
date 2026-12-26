import { emptyRecipe } from '../shared/records.ts'
import { expect, heading, test } from './setup.ts'

const line = (key: string, name: string, quantity: number) => ({ key, material: { id: null, name, supplier: '', code: '' }, role: 'other', quantity, note: '' })
const recipe = (name: string, orange: number, change = {}) =>
  ({ ...emptyRecipe('paste'), name, ingredients: [line('a', 'Base', 1000 - orange), line('b', 'Orange', orange)], ...change })

test('open an earlier version and start a new recipe from it', async ({ page, url, api }) => {
  await api.english()
  const first = await api.add('recipes', recipe('Orange', 60))
  await api.update('recipes', first, { name: 'Orange strong', ingredients: [line('a', 'Base', 900), line('b', 'Orange', 100)] })
  await page.goto(`${url}/recipes/${first.id}`)
  await page.getByRole('link', { name: 'Version 1' }).click()
  await expect(heading(page)).toHaveText('Orange')
  await expect(page.getByText('It cannot be changed')).toBeVisible()
  await expect(page.getByRole('row').nth(2)).toContainText('60.00 g')
  await page.getByRole('link', { name: 'Start a new recipe from this version' }).click()
  await expect(page.getByLabel('Name', { exact: true })).toHaveValue('Orange (copy)')
  await expect(page.getByRole('row').nth(2).getByLabel('Weight')).toHaveValue('60')
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(page.getByRole('status')).toHaveText('Saved')
  const recipes = await api.list('recipes')
  expect(recipes.find((r) => r.id === first.id)).toMatchObject({ name: 'Orange strong', revision: 2 })
  expect(recipes.find((r) => r.id !== first.id).origin).toEqual({ id: first.id, revision: 1, name: 'Orange' })
})

test('compare versions, then any two recipes', async ({ page, url, api }) => {
  await api.english()
  const first = await api.add('recipes', recipe('Orange', 60))
  await api.update('recipes', first, { ingredients: [line('a', 'Base', 930), line('b', 'Orange', 70)] })
  await api.add('recipes', { ...recipe('Blue', 5), ingredients: [line('a', 'Base', 500), line('b', 'Blue', 20)] })
  await page.goto(`${url}/recipes/${first.id}`)
  await page.getByRole('link', { name: 'Compare with current' }).click()
  const orange = page.getByRole('row').filter({ has: page.getByRole('rowheader', { name: 'Orange', exact: true }) })
  await expect(orange).toContainText('+10.00 g')
  await expect(orange).toContainText('+1.000 %')
  await page.getByLabel('Second recipe').selectOption({ label: 'Blue' })
  await expect(orange).toContainText('not used')
  await expect(page.getByText('The batches differ')).toBeVisible()
  await page.reload()
  await expect(orange).toContainText('not used')
})

test('history shows what each recipe came from, even after the original is deleted', async ({ page, url, api }) => {
  await api.english()
  const first = await api.add('recipes', recipe('First', 60))
  const origin = { id: first.id, revision: 1, name: 'First' }
  await api.add('recipes', recipe('Copy', 60, { origin }))
  const adjusted = await api.add('recipes', recipe('Adjusted', 60, { origin, adjustment: { fromFabric: 'Cotton', change: 'x', reason: '' } }))
  await page.goto(`${url}/history`)
  const names = page.locator('tbody th')
  await expect(names).toHaveCount(3)
  await expect(page.getByRole('row').filter({ hasText: /Copied from\W*First/ })).toBeVisible()
  await page.getByLabel('Show').selectOption('Fabric adjustments')
  await expect(names).toHaveText(['Adjusted'])
  await fetch(`${url}/api/recipes/${first.id}`, { method: 'DELETE' })
  await names.getByRole('link').click()
  await expect(page.getByText('Adjusted from')).toContainText(/First\W*, version 1/)
  await page.getByRole('link', { name: /First\W*, version 1/ }).click()
  await expect(page.getByRole('alert')).toContainText('restore it from Settings')
  expect(adjusted.origin.name).toBe('First')
})

test('the new screens work in Arabic and in a narrow window', async ({ page, url, api }) => {
  const { id } = await api.add('recipes', recipe('برتقالي طويل الاسم على قطن أبيض', 60))
  const color = await api.add('references', { code: 'PANTONE Orange 021 C', system: 'pantone', name: '', color: '#fe5000', notes: '' })
  const fabric = await api.add('fabrics', { name: 'قطن', composition: '', unprintedColor: '', characteristics: '', supplierId: null, reference: '', notes: '' })
  const query = `a=${id}&av=1&b=${id}&bv=1`
  await page.setViewportSize({ width: 390, height: 800 })
  for (const address of ['/references', `/references/${color.id}`, '/fabrics', `/fabrics/${fabric.id}`, '/history', `/compare?${query}`, `/recipes/${id}/versions/1`]) {
    await page.goto(url + address)
    await expect(heading(page)).toBeVisible()
    await expect(page.getByText('جارٍ التحميل')).toHaveCount(0)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), address).toBe(true)
    expect(await page.locator('main').innerText(), address).not.toMatch(/undefined|NaN|\{\w+\}/)
  }
})

test('Arabic comparison keeps names, versions and numbers in order', async ({ page, url, api }) => {
  const { id } = await api.add('recipes', recipe('Orange', 60))
  await page.goto(`${url}/compare?a=${id}&av=1&b=${id}&bv=1`)
  const title = page.locator('thead a').first()
  await expect(title).toContainText('الإصدار 1')
  // Reading right to left, the name comes first, so it must sit to the right of the version number.
  const place = (text: string) => title.evaluate((element, part) => {
    const node = document.createTreeWalker(element, NodeFilter.SHOW_TEXT).nextNode()!
    const at = node.textContent!.lastIndexOf(part), range = document.createRange()
    range.setStart(node, at)
    range.setEnd(node, at + part.length)
    return range.getBoundingClientRect().x
  }, text)
  expect(await place('Orange')).toBeGreaterThan(await place('1'))
  const cell = page.locator('tbody td bdi').first()
  const edges = await cell.evaluate((element) => {
    const right = (node: Node) => { const r = document.createRange(); r.selectNodeContents(node); return r.getBoundingClientRect().right }
    return [right(element.firstChild!), right(element.querySelector('small')!)]
  })
  expect(Math.abs(edges[0]! - edges[1]!)).toBeLessThan(2)
})
