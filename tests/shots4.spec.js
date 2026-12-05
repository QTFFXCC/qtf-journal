import { test } from '@playwright/test'
import { fakeSupabase, signIn } from './fake.js'
test.skip(!process.env.SHOTS, 'screenshots only')
test('lite form', async ({ page }, info) => {
  await fakeSupabase(page); await page.goto('/'); await signIn(page)
  await page.locator('aside button:visible', { hasText: /Trades/ }).first().click()
  await page.getByRole('button', { name: '+ Trade' }).click(); await page.waitForTimeout(600)
  await page.locator('.drawer').screenshot({ path: `/tmp/lite-${info.project.name}.png` })
})
