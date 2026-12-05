import { test } from '@playwright/test'
import { fakeSupabase, signIn } from './fake.js'
test.skip(!process.env.SHOTS, 'screenshots only')
test.use({ viewport: { width: 1600, height: 1000 } })
test('services shot', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop')
  const at = (h) => new Date(Date.now() + h * 36e5).toISOString()
  await page.route('**/api/calendar', r => r.fulfill({ json: { events: [
    { t: 'Unemployment Claims', c: 'USD', at: at(-3), i: 'High', f: '220K', p: '218K' }, { t: 'ISM Services PMI', c: 'USD', at: at(.4), i: 'High', f: '52.1', p: '51.8' },
    { t: 'Crude Oil Inventories', c: 'USD', at: at(2), i: 'Medium', f: '', p: '-1.2M' }, { t: 'CPI m/m', c: 'USD', at: at(26), i: 'High', f: '0.3%', p: '0.2%' },
    { t: 'Retail Sales m/m', c: 'USD', at: at(27), i: 'High', f: '0.4%', p: '0.1%' }, { t: 'FOMC Member Speaks', c: 'USD', at: at(50), i: 'Medium', f: '', p: '' }] } }))
  await fakeSupabase(page); await page.goto('/'); await signIn(page)
  await page.locator('aside button', { hasText: 'Services' }).click(); await page.waitForTimeout(1200)
  await page.screenshot({ path: '/tmp/svc.png', fullPage: true })
  await page.locator('aside button', { hasText: 'Accounts' }).click(); await page.waitForTimeout(500); await page.screenshot({ path: '/tmp/accsim.png' })
})
