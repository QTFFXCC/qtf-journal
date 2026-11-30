import { test } from '@playwright/test'
import { fakeSupabase, signIn } from './fake.js'
test.skip(!process.env.SHOTS, 'screenshots only')
test('mentor screenshots', async ({ page }, info) => {
  const db = await fakeSupabase(page)
  const names = ['alex.nq', 'maria.gold', 'timur', 'dilnoza', 'sardor.fx', 'kate.es']
  const r = (a, b) => a + Math.random() * (b - a)
  names.forEach((n, k) => {
    const id = 'u-' + n.replace(/\W/g, '') + 'testdev'
    db.profiles[id] = { user_id: id, email: n + '@test.dev', role: 'student', mentor_id: null, created_at: '2026-10-0' + (k + 1), last_seen: new Date(Date.now() - k * 9e6).toISOString() }
    const t = db.tables.trades ||= {}, dd = db.tables.days ||= {}
    const edge = r(-.15, .3)
    for (let i = 0; i < 40 + k * 6; i++) { const d = new Date(); d.setDate(d.getDate() - Math.floor(i / 2)); const date = d.toISOString().slice(0, 10)
      const win = Math.random() < .5 + edge; const tid = id + i
      t[id + ':' + tid] = { user_id: id, id: tid, deleted: false, updated_at: '', data: { id: tid, date, time: '09:' + (30 + i % 30), instr: 'NQ', side: i % 2 ? 'Long' : 'Short', qty: 1, pnl: Math.round(win ? r(150, 520) : -r(120, 300)), r: '', tags: [], onPlan: Math.random() < .75 + edge ? 'yes' : 'no', rating: 3, note: '' } }
      if (i % 3 === 0) dd[id + ':' + date] = { user_id: id, id: date, deleted: false, data: { id: date, date, plan: 'levels', review: 'ok', rules: {} } } }
  })
  db.comments.push({ id: 'c1', student_id: 'u-timurtestdev', author_id: 'u-timurtestdev', author_email: 'timur@test.dev', author_role: 'student', target_type: 'general', target_id: '', body: 'Can you check my NQ entries this week?', created_at: new Date().toISOString(), read_at: null })
  await page.goto('/'); await signIn(page, 'coach@test.dev')
  await page.locator('aside button:visible', { hasText: /Mentor/ }).first().click(); await page.waitForTimeout(800)
  await page.screenshot({ path: `/tmp/mentor-${info.project.name}.png`, fullPage: true })
  await page.getByRole('button', { name: 'Users & roles' }).click(); await page.waitForTimeout(300)
  await page.screenshot({ path: `/tmp/users-${info.project.name}.png` })
  await page.getByRole('button', { name: 'Students', exact: true }).click()
  await page.locator('.stu', { hasText: 'timur@' }).click(); await page.waitForTimeout(800)
  await page.locator('.stutabs').getByRole('button', { name: /Feedback/ }).click(); await page.waitForTimeout(300)
  await page.screenshot({ path: `/tmp/student-${info.project.name}.png` })
})
