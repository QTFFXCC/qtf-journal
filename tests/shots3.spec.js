import { test } from '@playwright/test'
import { fakeSupabase, signIn } from './fake.js'
test.skip(!process.env.SHOTS, 'screenshots only')
test('mentoring screenshots', async ({ page }, info) => {
  const db = await fakeSupabase(page)
  const now = new Date().toISOString(), day = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10) }
  const coach = 'u-coachtestdev', me = 'u-tradertestdev'
  db.profiles[coach] = { user_id: coach, email: 'coach@test.dev', role: 'admin', created_at: now }
  const L = [['1. Foundations', 'How prop firms make money', 'Business model and why rules exist'], ['1. Foundations', 'Risk per trade & daily stop', ''], ['1. Foundations', 'Trailing drawdown explained', 'EOD vs intraday'],
    ['2. Setups', 'T1–T3 probability theories', 'The three contexts we trade'], ['2. Setups', 'Entry models M1–M3', ''], ['2. Setups', 'Tools I1–I4', ''], ['3. Execution', 'NQ open: first 30 minutes', ''], ['3. Execution', 'Journaling that actually helps', '']]
  L.forEach(([m, t, b], i) => db.lessons.push({ id: 'l' + i, author_id: coach, module: m, title: t, body: b, url: 'https://drive.google.com/file/d/' + i, position: i, created_at: now }))
  ;[0, 1, 2, 3].forEach(i => db.progress.push({ user_id: me, lesson_id: 'l' + i, done_at: now }))
  const A = [['Backtest 20 NQ opening-range setups', 'Log each setup with a screenshot and the T/M/I code. Note which ones you would skip live.', 3, 'assigned'],
    ['Write your daily stop rule', 'One paragraph: max loss, what you do after hitting it.', -1, 'revision'],
    ['Review last week trades', 'Pick your 3 worst trades and explain what broke the plan.', -5, 'reviewed']]
  A.forEach(([t, b, d, st], i) => { db.assignments.push({ id: 'a' + i, author_id: coach, title: t, body: b, url: i === 0 ? 'https://drive.google.com/folder/x' : '', due: day(d), created_at: now })
    db.submissions.push({ assignment_id: 'a' + i, student_id: me, status: st, answer: st === 'assigned' ? '' : 'My answer…', links: '', grade: st === 'reviewed' ? 8 : st === 'revision' ? 5 : null, review: st === 'reviewed' ? 'Solid — your #2 trade was the real lesson.' : st === 'revision' ? 'Make the number concrete: $ or R.' : '', submitted_at: st !== 'assigned' ? now : null }) })
  await page.goto('/'); await signIn(page, 'trader@test.dev')
  await page.locator('aside button:visible', { hasText: /Mentoring|Learn/ }).first().click(); await page.waitForTimeout(800)
  await page.screenshot({ path: `/tmp/learn-hw-${info.project.name}.png`, fullPage: info.project.name === 'desktop' })
  await page.getByRole('button', { name: /^Lessons/ }).click(); await page.waitForTimeout(300)
  await page.screenshot({ path: `/tmp/learn-lessons-${info.project.name}.png` })
})
