import { test } from '@playwright/test'
import { fakeSupabase, signIn } from './fake.js'
test.skip(!process.env.SHOTS, 'screenshots only')
test.use({ viewport: { width: 1600, height: 1000 } })
test('planner shots', async ({ page }, info) => {
  test.setTimeout(200000); const n = info.project.name
  await fakeSupabase(page); await page.goto('/'); await signIn(page)
  await page.locator('.spaces button:visible', { hasText: 'Life' }).click(); await page.waitForTimeout(400)
  const t = page.getByLabel('New task').first()
  for (const x of ['Review last week trades today !', 'Write channel post tomorrow', 'Pay rent fri !!', 'Learn order flow !', 'Reply to students today !!', 'Clean desktop']) { await t.fill(x); await t.press('Enter') }
  await page.locator('.tchk').nth(1).click()
  await page.screenshot({ path: `/tmp/p-tasks-${n}.png`, fullPage: true })
  for (const v of ['Calendar', 'Matrix', 'Focus']) { await page.getByRole('tab', { name: v }).click(); await page.waitForTimeout(500); await page.screenshot({ path: `/tmp/p-${v}-${n}.png`, fullPage: true }) }
  await page.getByRole('tab', { name: 'Countdown' }).click(); await page.getByLabel('Event', { exact: true }).fill('Flight to Tashkent'); await page.getByLabel('Event date').fill('2026-12-20'); await page.getByLabel('Event time').fill('09:30'); await page.getByRole('button', { name: 'Add countdown' }).click()
  await page.waitForTimeout(400); await page.screenshot({ path: `/tmp/p-Countdown-${n}.png`, fullPage: true })
  await page.getByRole('tab', { name: 'Goals' }).click(); await page.getByLabel('Goal', { exact: true }).fill('$10k in payouts'); await page.getByLabel('Target').fill('10000'); await page.getByLabel('Unit ($, books, kg)').fill('$'); await page.getByRole('button', { name: 'Add goal' }).click()
  await page.getByLabel('Progress for $10k in payouts').fill('3400'); await page.getByLabel('Progress for $10k in payouts').press('Enter'); await page.screenshot({ path: `/tmp/p-Goals-${n}.png`, fullPage: true })
  await page.locator('aside button:visible, nav button:visible', { hasText: /Money/ }).first().click(); await page.waitForTimeout(400)
  for (const [a, c] of [['14', 'Food'], ['60', 'Transport'], ['220', 'Shopping'], ['9', 'Food']]) { await page.locator('.qamt').fill(a); await page.locator('.qcats button', { hasText: c }).first().click(); await page.locator('.qamt').press('Enter') }
  await page.getByRole('button', { name: 'Income', exact: true }).click(); await page.locator('.qamt').fill('2500'); await page.locator('.qamt').press('Enter')
  await page.waitForTimeout(800); await page.screenshot({ path: `/tmp/p-money-${n}.png`, fullPage: true })
})
