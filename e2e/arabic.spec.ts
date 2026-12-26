import { expect, heading, test } from './setup.ts'

test('PRD workflows A to E, entirely in Arabic', async ({ page, url, api }) => {
  test.slow()
  const main = page.getByRole('main')
  const nav = (name: string) => page.getByRole('navigation').getByRole('link', { name, exact: true }).click()
  const save = async () => {
    await main.getByRole('button', { name: 'حفظ', exact: true }).click()
    await expect(page.getByRole('status')).toHaveText('تم الحفظ')
  }
  const row = (n: number) => main.getByRole('row').nth(n)
  const field = (name: string) => main.getByLabel(name, { exact: true })

  await page.goto(url)
  // D: a data sheet connected to a material.
  await nav('الخامات والملونات')
  await main.getByRole('link', { name: 'خامة جديدة' }).click()
  await field('الاسم').fill('قاعدة شفافة')
  await field('الفئة').fill('قاعدة')
  await field('المورّد').fill('دلتا')
  await save()
  await main.getByLabel('رفع ملفات', { exact: true }).setInputFiles({ name: 'نشرة القاعدة.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF') })
  await expect(main.getByRole('link', { name: 'نشرة القاعدة' })).toBeVisible()

  // A and B: a paste recipe for a Pantone color.
  await nav('مراجع الألوان')
  await main.getByRole('link', { name: 'مرجع لون جديد' }).click()
  await field('كود اللون').fill('PANTONE Orange 021 C')
  await save()
  await main.getByRole('link', { name: 'وصفة عجينة طباعة جديدة' }).click()
  await expect(field('اللون المستهدف')).toHaveValue('PANTONE Orange 021 C')
  await field('الاسم').fill('برتقالي')
  await field('القماش أو الخامة المطبوعة (Substrate)').fill('قطن')
  await field('كمية الخلطة (Batch)').fill('١٠٠٠')
  await row(1).getByLabel('المكوّن', { exact: true }).fill('قاعدة شفافة')
  await row(1).getByLabel('الوزن').fill('٩٤٠')
  await main.getByRole('button', { name: 'إضافة مكوّن' }).click()
  await row(2).getByLabel('المكوّن', { exact: true }).fill('بيجمنت برتقالي')
  await row(2).getByLabel('الوزن').fill('٦٠')
  await expect(main.getByText('الإجمالي مطابق.')).toBeVisible()
  await save()
  await expect(main.getByRole('link', { name: 'نشرة القاعدة' })).toBeVisible()

  // C: adjusted for another fabric.
  await main.getByRole('button', { name: 'تعديل لقماش آخر' }).click()
  await expect(main.getByText('معدّلة من')).toBeVisible()
  await field('القماش أو الخامة المطبوعة (Substrate)').fill('بوليستر')
  await main.getByRole('button', { name: 'إضافة إلى الأقمشة' }).click()
  await expect(main.getByRole('button', { name: 'إضافة إلى الأقمشة' })).toHaveCount(0)
  await field('ما الذي غيّرته؟').fill('زيادة المادة الرابطة')
  await save()
  await nav('الأقمشة')
  await main.getByRole('link', { name: 'بوليستر' }).click()
  await expect(main.getByText('زيادة المادة الرابطة')).toBeVisible()

  // E: found, duplicated and changed.
  await nav('مكتبة الوصفات')
  await main.getByRole('searchbox').fill('برتقالي قطن')
  await expect(main.locator('tbody th')).toHaveText(['برتقالي'])
  await main.getByRole('link', { name: 'برتقالي', exact: true }).click()
  await main.getByRole('button', { name: 'نسخ كوصفة جديدة' }).click()
  await expect(field('الاسم')).toHaveValue('برتقالي (نسخة)')
  await field('كمية الخلطة (Batch)').fill('500')
  await main.getByRole('button', { name: 'ضبط الأوزان على الكمية', exact: true }).click()
  await save()

  const recipes = await api.list('recipes')
  expect(recipes).toHaveLength(3)
  expect(recipes.find((r) => !r.origin)).toMatchObject({ revision: 1, batch: 1000, ingredients: [{ quantity: 940 }, { quantity: 60 }] })
  expect(recipes.find((r) => r.origin && !r.adjustment)).toMatchObject({ batch: 500, ingredients: [{ quantity: 470 }, { quantity: 30 }] })
  await nav('سجل الأعمال')
  await expect(heading(page)).toHaveText('سجل الأعمال')
  await expect(main.locator('tbody th')).toHaveCount(3)
})
