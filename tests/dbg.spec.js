import { test } from '@playwright/test'
import { fakeSupabase, signIn } from './fake.js'
test.skip(!process.env.SHOTS, 'x')
test('dbg', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop')
  page.on('pageerror', e => console.log('PE', e.message))
  await fakeSupabase(page); await page.goto('/'); await signIn(page)
  await page.locator('aside button:visible', { hasText: 'Money' }).first().click(); await page.waitForTimeout(800)
  await page.locator('.qamt').fill('12', { timeout: 5000 }).then(() => console.log('FILLED')).catch(e => console.log('FILLERR', e.message.slice(0, 200)))
  await page.locator('.qamt').press('Enter', { timeout: 5000 }).then(() => console.log('ENTER')).catch(e => console.log('ENTERR', e.message.slice(0, 200)))
  const r = await Promise.race([page.evaluate(() => document.querySelectorAll('.erow').length), new Promise(r => setTimeout(() => r('HUNG'), 5000))])
  console.log('ROWS', r)
})
