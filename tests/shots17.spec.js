import { test } from '@playwright/test'
import { fakeSupabase, signIn } from './fake.js'
test.skip(!process.env.SHOTS, 'screenshots only')
test.use({ viewport: { width: 1600, height: 1000 } })
test('money capital', async ({ page }, info) => {
  test.setTimeout(120000); const errs = []; page.on('pageerror', e => errs.push(e.message))
  await fakeSupabase(page); await page.goto('/'); await signIn(page)
  const n = info.project.name, go = async l => page.locator('aside button:visible, .spaces button:visible', { hasText: l }).first().click()
  await go(/Settings|Data/); await page.getByRole('button', { name: 'Load demo' }).click(); await page.waitForTimeout(300)
  await go(/^Life$/).catch(() => {}); await go(/Money/); await page.waitForTimeout(600)
  const amt = page.locator('.qamt')
  for (const [a, c] of [['12.5', 'Food'], ['40', 'Transport'], ['120', 'Shopping']]) { await amt.fill(a); await page.locator('.qcats button', { hasText: c }).click(); await amt.press('Enter') }
  await page.getByRole('button', { name: 'Income', exact: true }).click()
  for (const [a, d] of [['2500', '2026-08-10'], ['1800', '2026-09-12'], ['3200', '2026-10-05'], ['2100', '2026-11-08']]) { await page.locator('.qdate').fill(d); await amt.fill(a); await amt.press('Enter') }
  await page.getByRole('button', { name: 'Set how much you have' }).click(); await page.getByLabel('How much money you have now').fill('8400'); await page.getByLabel('How much money you have now').press('Enter')
  await page.waitForTimeout(1200); await page.screenshot({ path: `/tmp/cap-${n}.png` })
  console.log('ERRS', JSON.stringify(errs))
})
