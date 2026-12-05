import { test } from '@playwright/test'
import { fakeSupabase, signIn } from './fake.js'
test.skip(!process.env.SHOTS, 'screenshots only')
test.use({ viewport: { width: 1600, height: 1000 } })
test('pages', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop')
  const errs = []; page.on('pageerror', e => errs.push(e.message))
  await fakeSupabase(page); await page.goto('/'); await signIn(page)
  const go = async l => page.locator('aside button:visible', { hasText: l }).first().click()
  await go(/Settings|Data/); await page.getByRole('button', { name: 'Load demo' }).click(); await page.waitForTimeout(300)
  for (const p of ['Analytics', 'Simulator']) { await go(new RegExp(p)); await page.waitForTimeout(2500); if (p === 'Simulator') { await page.getByRole('button', { name: /Run simulation/ }).click(); await page.waitForTimeout(4000) } await page.screenshot({ path: `/tmp/pg-${p}.png`, fullPage: true }) }
  console.log('ERRS', JSON.stringify(errs))
})
