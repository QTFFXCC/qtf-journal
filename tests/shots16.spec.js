import { test } from '@playwright/test'
import { fakeSupabase, signIn } from './fake.js'
test.skip(!process.env.SHOTS, 'screenshots only')
test.use({ viewport: { width: 1600, height: 1000 } })
test('ru', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop'); test.setTimeout(200000)
  const errs = []; page.on('pageerror', e => errs.push(e.message))
  await fakeSupabase(page); await page.goto('/'); await signIn(page)
  await page.locator('aside button', { hasText: 'Data' }).click(); await page.getByRole('button', { name: 'Load demo' }).click()
  await page.getByRole('button', { name: 'Русский' }).click(); await page.waitForTimeout(500)
  const go = async (sp, l) => { await page.locator('.spaces button:visible', { hasText: sp }).click(); await page.locator('aside button', { hasText: l }).first().click(); await page.waitForTimeout(1500) }
  await go('Трейдинг', 'Дашборд'); await page.screenshot({ path: '/tmp/ru-dash.png' })
  await go('Трейдинг', 'Аналитика'); await page.screenshot({ path: '/tmp/ru-an.png' })
  await go('Трейдинг', 'Аккаунты'); await page.screenshot({ path: '/tmp/ru-acc.png' })
  await go('Жизнь', 'Деньги'); await page.locator('.qamt').fill('20'); await page.locator('.qamt').press('Enter'); await page.waitForTimeout(500); await page.screenshot({ path: '/tmp/ru-money.png', fullPage: true })
  await go('Жизнь', 'Планер'); await page.screenshot({ path: '/tmp/ru-plan.png' })
  console.log('ERRS', JSON.stringify(errs))
})
