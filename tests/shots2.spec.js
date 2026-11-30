import { test } from '@playwright/test'
import { fakeSupabase, signIn } from './fake.js'
test.skip(!process.env.SHOTS, 'screenshots only')
test('quick buy screenshot', async ({ page }, info) => {
  await fakeSupabase(page); await page.goto('/'); await signIn(page)
  await page.locator('aside button:visible', { hasText: /Accounts/ }).first().click()
  await page.getByRole('button', { name: '+ Buy accounts' }).click()
  const d = page.locator('.drawer')
  await d.getByRole('button', { name: 'TopStep', exact: true }).click(); await d.getByRole('button', { name: '50K', exact: true }).click()
  await d.locator('.stepper button', { hasText: '+' }).click(); await d.getByPlaceholder('e.g. 49').fill('49')
  await d.getByRole('button', { name: /Add 2 accounts/ }).click()
  await page.getByRole('button', { name: '+ Buy accounts' }).click(); await page.waitForTimeout(600)
  await page.screenshot({ path: `/tmp/qbuy-${info.project.name}.png` })
  await d.getByRole('button', { name: 'Cancel' }).click(); await page.waitForTimeout(500)
  await page.screenshot({ path: `/tmp/qcards-${info.project.name}.png` })
})
