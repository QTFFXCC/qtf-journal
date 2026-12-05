import { test } from '@playwright/test'
import { fakeSupabase, signIn } from './fake.js'
test.skip(!process.env.SHOTS, 'screenshots only')
test.use({ viewport: { width: 1600, height: 1000 } })
test('board', async ({ page }, info) => {
  const errs = []; page.on('pageerror', e => errs.push(e.message))
  await fakeSupabase(page); await page.goto('/'); await signIn(page)
  const go = async l => page.locator('aside button:visible, nav button:visible', { hasText: l }).first().click()
  await go(/Settings|Data/); await page.getByRole('button', { name: 'Load demo' }).click(); await page.waitForTimeout(300)
  await go(/Dashboard|Home/); await page.waitForTimeout(1500)
  await page.screenshot({ path: `/tmp/board-${info.project.name}.png`, fullPage: true })
  await page.getByRole('button', { name: 'Customize' }).click(); await page.getByRole('button', { name: 'Remove By weekday' }).click()
  await page.waitForTimeout(300); await page.screenshot({ path: `/tmp/board-edit-${info.project.name}.png` })
  console.log('ERRS', JSON.stringify(errs))
})
