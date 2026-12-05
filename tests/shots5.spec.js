import { test } from '@playwright/test'
import { fakeSupabase, signIn } from './fake.js'
test.skip(!process.env.SHOTS, 'screenshots only')
test('ink look', async ({ page }, info) => {
  await fakeSupabase(page); await page.goto('/'); await page.waitForTimeout(800)
  await page.screenshot({ path: `/tmp/ink-auth-${info.project.name}.png` })
  await signIn(page)
  const go = async l => page.locator('aside button:visible', { hasText: l }).first().click()
  await go(/Settings|Data/); await page.getByRole('button', { name: 'Load demo' }).click(); await page.waitForTimeout(500)
  await go(/Dashboard|Home/); await page.waitForTimeout(900)
  await page.screenshot({ path: `/tmp/ink-dash-${info.project.name}.png`, fullPage: info.project.name === 'desktop' })
  await go(/Accounts/); await page.waitForTimeout(500)
  await page.screenshot({ path: `/tmp/ink-acc-${info.project.name}.png` })
  await go(/Trades/); await page.getByRole('button', { name: '+ Trade' }).click(); await page.waitForTimeout(600)
  await page.screenshot({ path: `/tmp/ink-trade-${info.project.name}.png` })
})
