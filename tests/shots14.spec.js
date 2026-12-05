import { test } from '@playwright/test'
import { fakeSupabase, signIn } from './fake.js'
test.skip(!process.env.SHOTS, 'screenshots only')
test.use({ viewport: { width: 1600, height: 1100 } })
test('news', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop')
  await page.route('**/api/calendar', r => r.fulfill({ json: { events: [
    { t: 'Unemployment Claims', c: 'USD', at: new Date(Date.now() - 3 * 36e5).toISOString(), i: 'High', f: '220K', p: '218K' },
    { t: 'ISM Services PMI', c: 'USD', at: new Date(Date.now() + 18 * 6e4).toISOString(), i: 'High', f: '52.1', p: '51.8' },
    { t: 'Crude Oil Inventories', c: 'USD', at: new Date(Date.now() + 2 * 36e5).toISOString(), i: 'Medium', f: '', p: '-1.2M' }] } }))
  await fakeSupabase(page); await page.goto('/'); await signIn(page); await page.locator('aside button', { hasText: 'Data' }).click(); await page.getByRole('button', { name: 'Load demo' }).click(); await page.locator('aside button', { hasText: 'Dashboard' }).click(); await page.waitForTimeout(1500)
  await page.locator('.vcard', { hasText: 'Today' }).first().screenshot({ path: '/tmp/n-news.png' })
})
