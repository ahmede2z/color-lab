import { writeFile } from 'node:fs/promises'
import path from 'node:path'
import { emptyRecipe } from '../shared/records.ts'
import { expect, heading, test } from './setup.ts'

const ingredient = (key: string, name: string, quantity: number | null, code = '') =>
  ({ key, material: { id: null, name, supplier: '', code }, role: 'other', quantity, note: '' })
const recipe = (name: string, change = {}) =>
  ({ ...emptyRecipe('paste'), name, batch: 1000, ingredients: [ingredient('a', 'Base', 940, 'TB-10'), ingredient('b', 'Orange pigment', 60)], ...change })

test('one search finds every type of record', async ({ page, url, api }) => {
  await api.english()
  const { id: supplierId } = await api.add('suppliers', { name: 'Delta', contact: '', notes: '' })
  await api.add('materials', { name: 'Binder D', category: 'auxiliary', supplierId, code: '', characteristics: '', notes: '' })
  await api.add('fabrics', { name: 'Jersey', composition: '', unprintedColor: '', characteristics: '', supplierId, reference: '', notes: '' })
  await api.add('references', { code: 'DELTA 7', system: 'own', name: '', color: null, notes: '' })
  await api.add('recipes', recipe('Red', { preparationNotes: 'Use the delta thickener' }))
  await fetch(`${url}/api/documents`, { method: 'POST', body: 'x', headers: { 'content-type': 'application/octet-stream', 'x-file-name': 'delta-sheet.pdf' } })
  await page.goto(url)
  const box = page.getByRole('banner').getByRole('searchbox')
  await box.fill('delta')
  await box.press('Enter')
  await expect(heading(page)).toHaveText('Search results')
  for (const name of ['Delta', 'Binder D', 'Jersey', 'DELTA 7', 'Red', 'delta-sheet']) {
    await expect(page.getByRole('main').getByRole('link', { name, exact: true })).toBeVisible()
  }
  await box.fill('jersey')
  await expect(page.getByRole('main').getByRole('link')).toHaveText(['Jersey'])
  await box.fill('zzz')
  await expect(page.getByText('Nothing matches your search.')).toBeVisible()
})

test('search protects unsaved work and survives a damaged file', async ({ page, url, api, dataDir }) => {
  await api.english()
  await api.add('recipes', recipe('Good'))
  const bad = await api.add('recipes', recipe('Bad'))
  await writeFile(path.join(dataDir, 'recipes', bad.id, 'current.json'), '{')
  await page.goto(`${url}/paste/new`)
  await page.getByLabel('Name', { exact: true }).fill('Typed')
  const box = page.getByRole('banner').getByRole('searchbox')
  await box.fill('good')
  await box.press('Enter')
  await page.getByRole('dialog').getByRole('button', { name: 'Stay' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByLabel('Name', { exact: true })).toHaveValue('Typed')
  await box.press('Enter')
  await page.getByRole('dialog').getByRole('button', { name: 'Leave without saving' }).click()
  await expect(page.getByRole('main').getByRole('link', { name: 'Good' })).toBeVisible()
  await expect(page.getByRole('alert')).toContainText('current.json')
})

test('explanations are in Arabic, reachable by mouse and keyboard, and stay on screen', async ({ page, url, api }) => {
  await api.english()
  const terms: string[][] = []
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 800 })
    await page.goto(`${url}/paste/new`)
    await expect(heading(page)).toBeVisible()
    const buttons = page.locator('.help button:visible')
    terms.push((await buttons.evaluateAll((all) => all.map((button) => button.getAttribute('aria-label')!))).toSorted())
    for (const button of await buttons.all()) {
      await button.focus()
      const tip = page.getByRole('tooltip')
      await expect(tip).toContainText(/[\u0600-\u06FF]/)
      const box = (await tip.boundingBox())!
      expect(box.x).toBeGreaterThanOrEqual(0)
      expect(box.x + box.width).toBeLessThanOrEqual(width)
      expect(box.y).toBeGreaterThanOrEqual(0)
      expect(box.y + box.height).toBeLessThanOrEqual(800)
    }
    await page.keyboard.press('Escape')
    await expect(page.getByRole('tooltip')).toHaveCount(0)
  }
  expect(terms[0]!.length).toBeGreaterThan(6)
  expect(terms[1], 'a narrow window offers the same explanations').toEqual(terms[0])
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.locator('.help button:visible').first().hover()
  await expect(page.getByRole('tooltip')).toBeVisible()
  await page.mouse.move(5, 5)
  await expect(page.getByRole('tooltip')).toHaveCount(0)
})

test('the preparation sheet shows the saved recipe and prints without menus', async ({ page, url, api }) => {
  await api.english()
  const { id } = await api.add('recipes', recipe('Orange', { preparationNotes: 'Stir slowly' }))
  await page.goto(`${url}/recipes/${id}`)
  await page.getByRole('button', { name: 'Preparation sheet' }).click()
  // The recipe has the same heading, so wait for something only the sheet has.
  await expect(page.getByRole('button', { name: 'Print' })).toBeVisible()
  await expect(heading(page)).toHaveText('Orange')
  const base = page.getByRole('row').filter({ hasText: 'Base' })
  await expect(base).toContainText('940.00 g')
  await expect(base).toContainText('TB-10')
  await expect(page.getByText('Stir slowly')).toBeVisible()
  await base.getByRole('checkbox').check()
  await page.evaluate(() => { window.print = () => { document.title = 'printed' } })
  await page.getByRole('button', { name: 'Print' }).click()
  await expect(page).toHaveTitle('printed')
  await page.emulateMedia({ media: 'print' })
  await page.setViewportSize({ width: 700, height: 1000 })
  await expect(page.getByRole('navigation')).toBeHidden()
  await expect(page.getByRole('banner')).toBeHidden()
  await expect(page.getByRole('button', { name: 'Print' })).toBeHidden()
  expect(await base.evaluate((row) => getComputedStyle(row).display)).toBe('table-row')
})

test('the preparation sheet warns when a recipe is not ready', async ({ page, url, api }) => {
  await api.english()
  const mismatch = await api.add('recipes', recipe('Short', { batch: 2000 }))
  await page.goto(`${url}/recipes/${mismatch.id}/versions/1/prepare`)
  await expect(page.getByRole('alert')).toContainText('does not match')
  const noBatch = await api.add('recipes', recipe('Shares', { entry: 'percent', batch: null, ingredients: [ingredient('a', 'Base', 100)] }))
  await page.goto(`${url}/recipes/${noBatch.id}/versions/1/prepare`)
  await expect(page.getByRole('alert')).toContainText('no weight')
})

test('values in the other language stay beside their labels', async ({ page, url, api }) => {
  const { id } = await api.add('recipes', recipe('برتقالي', { target: { id: null, name: 'PANTONE 021 C' } }))
  for (const address of [`/recipes/${id}/versions/1/prepare`, `/recipes/${id}/versions/1`]) {
    await page.goto(url + address)
    const pair = page.locator('.details > div').filter({ hasText: 'PANTONE' })
    await expect(pair).toBeVisible()
    const [label, value] = await pair.evaluate((element) => [...element.children].map((child) => {
      const range = document.createRange()
      range.selectNodeContents(child)
      return range.getBoundingClientRect().right
    }))
    expect(Math.abs(label! - value!), address).toBeLessThan(3)
  }
})

test('fast typing in a search box loses nothing on a slow computer', async ({ page, url, api }) => {
  test.slow()
  await api.english()
  await Promise.all(Array.from({ length: 60 }, (_, i) => api.add('recipes', recipe(`Orange pigment ${i}`))))
  const browser = await page.context().newCDPSession(page)
  for (const [address, area] of [['/recipes', 'main'], ['/search?q=', 'banner']] as const) {
    await page.goto(url + address)
    const box = page.getByRole(area).getByRole('searchbox')
    await box.click()
    await browser.send('Emulation.setCPUThrottlingRate', { rate: 8 })
    // A typist does not wait for the page. Each key is a single message, so a busy computer cannot mix up their order.
    const keys: Promise<unknown>[] = []
    for (const key of 'orange pigment 14') {
      keys.push(browser.send('Input.dispatchKeyEvent', { type: 'keyDown', key, text: key }))
      keys.push(browser.send('Input.dispatchKeyEvent', { type: 'keyUp', key }))
      await new Promise((resolve) => setTimeout(resolve, 80))
    }
    await Promise.all(keys)
    await browser.send('Emulation.setCPUThrottlingRate', { rate: 1 })
    await expect(box).toHaveValue('orange pigment 14')
    await expect(page.getByRole('main').getByRole('link', { name: /^Orange pigment/ })).toHaveText(['Orange pigment 14'])
  }
})

test('a letter typed just as the address changes is not lost', async ({ page, url, api }) => {
  await api.english()
  await api.add('recipes', recipe('abcdef'))
  // "<" is Backspace.
  for (const [keys, text] of [['abcdef', 'abcdef'], ['a<abc', 'abc']] as const) {
    for (const [address, area] of [['/recipes', 'main'], ['/search?q=', 'banner']] as const) {
      await page.goto(url + address)
      const box = page.getByRole(area).getByRole('searchbox')
      await box.focus()
      await box.evaluate((input: HTMLInputElement, keys) => new Promise<void>((resolve) => {
        const waiting = [...keys]
        const press = () => {
          const key = waiting.shift()
          if (!key) return resolve()
          if (key === '<') document.execCommand('delete')
          else document.execCommand('insertText', false, key)
        }
        // React writes the box's attributes again when the new address arrives. Unlike after a key, its value is the same.
        // This runs right after that, before the effects React leaves for later.
        new MutationObserver((changes) => {
          if (!changes.some((change) => change.attributeName === 'value')) press()
        }).observe(input, { attributes: true })
        press()
      }), keys)
      await expect(box, `${address} ${keys}`).toHaveValue(text)
      await expect(page).toHaveURL(`${url}${address.split('?')[0]}?q=${text}`)
      await expect(box).toHaveValue(text)
    }
  }
})
