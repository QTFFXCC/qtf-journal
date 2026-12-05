import { test } from '@playwright/test'
import { fakeSupabase, signIn } from './fake.js'
test.skip(!process.env.SHOTS, 'screenshots only')
test('dash v2', async ({ page }, info) => {
  const errs = []; page.on('pageerror', e => errs.push(e.message))
  await fakeSupabase(page); await page.goto('/'); await signIn(page)
  const go = async l => page.locator('aside button:visible', { hasText: l }).first().click()
  await go(/Settings|Data/); await page.getByRole('button', { name: 'Load demo' }).click(); await page.waitForTimeout(500)
  await go(/Dashboard|Home/); await page.waitForTimeout(380)
  await page.screenshot({ path: `/tmp/d2-mid-${info.project.name}.png` })
  await page.waitForTimeout(1500)
  await page.screenshot({ path: `/tmp/d2-${info.project.name}.png`, fullPage: true })
  console.log('ERRS', JSON.stringify(errs))
})
