import { test } from '@playwright/test'
import { fakeSupabase, signIn } from './fake.js'
test.skip(!process.env.SHOTS, 'screenshots only')
test.use({ viewport: { width: 1600, height: 1000 } })
test('new pages', async ({ page }, info) => {
  test.setTimeout(200000); const n = info.project.name
  await page.route('**/api/calendar', r => r.fulfill({ json: { events: [
    { t: 'Unemployment Claims', c: 'USD', at: new Date(Date.now() - 3 * 36e5).toISOString(), i: 'High', f: '220K', p: '218K' },
    { t: 'ISM Services PMI', c: 'USD', at: new Date(Date.now() + 18 * 6e4).toISOString(), i: 'High', f: '52.1', p: '51.8' },
    { t: 'Crude Oil Inventories', c: 'USD', at: new Date(Date.now() + 3 * 36e5).toISOString(), i: 'Medium', f: '', p: '-1.2M' }] } }))
  await fakeSupabase(page); await page.goto('/'); await signIn(page)
  const go = async l => { await page.locator('.spaces button:visible', { hasText: 'Trading' }).click(); await page.locator('aside button:visible', { hasText: l }).first().click(); await page.waitForTimeout(600) }
  await go('Data'); await page.getByRole('button', { name: 'Load demo' }).click()
  await go('Dashboard'); await page.waitForTimeout(1500); await page.screenshot({ path: `/tmp/n-dash-${n}.png` })
  await go('Playbook'); await page.getByRole('button', { name: '+ New play' }).first().click()
  await page.getByLabel('Play name').fill('Open drive'); await page.locator('.pb-pick').first().getByRole('button').first().click(); await page.locator('.pb-pick').nth(1).getByRole('button').nth(1).click()
  await page.getByLabel('Rule 1').fill('Wait for the first 5-minute candle to close'); await page.getByLabel('Rule 2').fill('Enter on the retest of the open'); await page.getByRole('button', { name: 'Save play' }).click()
  await page.waitForTimeout(1200); await page.screenshot({ path: `/tmp/n-play-${n}.png`, fullPage: true })
  await go('Recap'); await page.getByRole('button', { name: 'Month' }).click(); await page.getByRole('button', { name: 'Previous' }).click(); await page.waitForTimeout(1200); await page.screenshot({ path: `/tmp/n-recap-${n}.png`, fullPage: true })
  await page.getByRole('button', { name: 'Make a card for the channel' }).click(); await page.waitForTimeout(1000); await page.locator('.share-prev canvas').screenshot({ path: `/tmp/n-recapcard-${n}.png` })
  await go('Accounts'); await page.getByRole('button', { name: /Set payout rules/ }).first().click(); await page.locator('.pay').first().getByRole('button', { name: 'Winning days' }).click(); await page.waitForTimeout(300); await page.screenshot({ path: `/tmp/n-acc-${n}.png`, fullPage: true })
  await go('Trades'); await page.getByRole('button', { name: 'Import', exact: true }).click(); await page.locator('.imp input[type=file]').setInputFiles('tests/fixtures/tradovate.csv'); await page.waitForTimeout(400); await page.screenshot({ path: `/tmp/n-import-${n}.png` })
})
