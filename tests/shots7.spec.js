import { test } from '@playwright/test'
import { fakeSupabase, signIn } from './fake.js'
test.skip(!process.env.SHOTS, 'screenshots only')
test.use({ viewport: { width: 2560, height: 1300 } })
test('look + wide', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop')
  const errs = []; page.on('pageerror', e => errs.push(e.message))
  await fakeSupabase(page); await page.goto('/'); await signIn(page)
  const go = async l => page.locator('aside button:visible', { hasText: l }).first().click()
  await go(/Settings|Data/); await page.getByRole('button', { name: 'Load demo' }).click(); await page.waitForTimeout(400)
  await page.locator('.look').scrollIntoViewIfNeeded(); await page.locator('.lk-t', { hasText: 'Winter' }).first().click(); await page.waitForTimeout(800)
  await page.locator('.look').screenshot({ path: '/tmp/look.png' })
  for (const b of ['Winter', 'Spring', 'Summer', 'Autumn']) {
    await page.locator('.lk-t', { hasText: b }).first().click(); await go(/Dashboard/); await page.waitForTimeout(1400)
    await page.screenshot({ path: `/tmp/bg-${b}.png` })
    await page.addStyleTag({ content: '.main,.side,.mnav,.grain{visibility:hidden}' }); await page.waitForTimeout(300)
    await page.screenshot({ path: `/tmp/raw-${b}.png` }); await page.addStyleTag({ content: '.main,.side,.mnav,.grain{visibility:visible}' }); await go(/Settings|Data/)
  }
  console.log('ERRS', JSON.stringify(errs))
})
