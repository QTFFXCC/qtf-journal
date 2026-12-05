import { test } from '@playwright/test'
import { fakeSupabase, signIn } from './fake.js'
test.skip(!process.env.SHOTS, 'x')
test('dbg', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile')
  await fakeSupabase(page); await page.goto('/'); await signIn(page)
  await page.locator('.spaces button:visible', { hasText: 'Life' }).click()
  await page.locator('aside button', { has: page.locator('em.short', { hasText: /^Money$/ }) }).click(); await page.waitForTimeout(800)
  await page.screenshot({ path: '/tmp/dbg-money.png' })
  const r = await page.evaluate(() => { const b = document.querySelector('aside').getBoundingClientRect(); const el = document.elementFromPoint(b.left + 30, b.top + 20); return [b.top, b.height, el?.outerHTML.slice(0, 200), getComputedStyle(document.querySelector('aside')).zIndex] })
  console.log('R', JSON.stringify(r))
})
