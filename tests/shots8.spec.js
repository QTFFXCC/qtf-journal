import { test } from '@playwright/test'
import { fakeSupabase, signIn } from './fake.js'
test.skip(!process.env.SHOTS, 'screenshots only')
test.use({ viewport: { width: 1600, height: 900 } })
test('readability', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop')
  await fakeSupabase(page); await page.goto('/'); await signIn(page)
  const go = async l => page.locator('aside button:visible', { hasText: l }).first().click()
  await go(/Settings|Data/); await page.getByRole('button', { name: 'Load demo' }).click(); await page.waitForTimeout(300)
  await page.locator('.lk-t', { hasText: 'Winter' }).first().click()
  for (const v of ['5', '90']) {
    await page.locator('.lk-range').nth(2).fill(v); await go(/Dashboard/); await page.waitForTimeout(1500)
    await page.screenshot({ path: `/tmp/read-${v}.png` }); await go(/Settings|Data/)
  }
})
