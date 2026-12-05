import { expect, test } from '@playwright/test'

const SHORT = { Dashboard: 'Dash', Trades: 'Trades', Journal: 'Journal', Playbook: 'Playbook', Services: 'Services', Analytics: 'Stats', Simulator: 'Sim', Accounts: 'Accounts', Achievements: 'Wins', Mentoring: 'Learn', Mentor: 'Mentor', 'Data & settings': 'Settings', Money: 'Money', Habits: 'Habits', Planner: 'Plan', Share: 'Share', Guide: 'Guide' }
// desktop shows full labels, the phone's bottom bar short ones
const LIFE = ['Planner', 'Money', 'Habits'], BOTH = ['Data & settings', 'Guide']
const nav = async (page, label) => {
  if (!BOTH.includes(label)) await page.locator('.spaces button:visible', { hasText: LIFE.includes(label) ? 'Life' : 'Trading' }).click()
  const full = page.locator('aside button', { has: page.locator('em.full', { hasText: new RegExp(`^${label.replace(/[&]/g, '\\$&')}$`) }) })
  if (await full.locator('em.full').isVisible()) return full.click()
  return page.locator('aside button', { has: page.locator('em.short', { hasText: new RegExp(`^${SHORT[label]}$`) }) }).click()
}

import { fakeSupabase, signIn } from './fake.js'

test.beforeEach(async ({ page }, info) => {
  info.errors = []
  page.on('pageerror', e => info.errors.push(e.message))
  page.on('console', m => { if (m.type() === 'error' && !/supabase|fetch|ERR_/i.test(m.text())) info.errors.push(m.text()) })
  page.on('dialog', d => d.accept())
  info.db = await fakeSupabase(page)
  await page.goto('/')
  await signIn(page)
})
test.afterEach(async ({}, info) => { expect(info.errors, 'no runtime errors').toEqual([]) })

test('every tab opens with demo data', async ({ page }) => {
  await nav(page, 'Data & settings')
  await page.getByRole('button', { name: 'Load demo' }).click()
  for (const tab of ['Dashboard', 'Trades', 'Journal', 'Playbook', 'Analytics', 'Accounts', 'Services', 'Achievements', 'Mentoring']) {
    await nav(page, tab)
    await expect(page.locator('h1')).toHaveText(tab)
  }
  await nav(page, 'Dashboard')
  await expect(page.getByText('Your edge vs break-even')).toBeVisible()
})

test('number fields accept decimals and clearing', async ({ page }) => {
  await nav(page, 'Accounts'); await page.getByRole('tab', { name: 'Simulator' }).click()
  await page.getByRole('button', { name: 'Trading', exact: true }).click()
  const rr = page.locator('label:text-is("Avg win / avg loss") + input').first()
  await rr.fill(''); await rr.pressSequentially('1.5')
  await expect(rr).toHaveValue('1.5')
  await rr.fill(''); await rr.blur()
  await expect(rr).toHaveValue('0')
})

test('simulator runs, explains the math and saves to the leaderboard', async ({ page }) => {
  await nav(page, 'Accounts'); await page.getByRole('tab', { name: 'Simulator' }).click()
  await page.getByRole('button', { name: '▶ Run simulation' }).click()
  await expect(page.getByText('How it adds up:')).toBeVisible({ timeout: 20_000 })
  await expect(page.getByText(/Alpha — what to change/)).toBeVisible({ timeout: 20_000 })
  await page.getByPlaceholder(/Name this account type/).fill('Smoke 50K')
  await page.getByRole('button', { name: 'Save to leaderboard' }).click()
  await page.getByRole('button', { name: /^Leaderboard/ }).click()
  const row = page.locator('table.board tbody tr', { hasText: 'Smoke 50K' })
  await expect(row).toBeVisible()
  const box = await row.getByRole('button', { name: 'Load' }).boundingBox()
  expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize().width)
})

test('trade with setup code is parsed and listed', async ({ page }) => {
  await nav(page, 'Trades')
  await page.getByRole('button', { name: '+ Trade' }).click()
  const code = page.getByPlaceholder(/Paste code/)
  await code.fill('T1+M2+I1+0.5+1:1/NQ 9:50'); await code.press('Enter')
  await page.locator('.drawer').getByRole('button', { name: 'Save' }).click()
  await expect(page.locator('tbody')).toContainText('T1+M2+I1+0.5+1:1/NQ 9:50')
})

test('no sideways scroll on the main tabs', async ({ page }) => {
  await nav(page, 'Data & settings')
  await page.getByRole('button', { name: 'Load demo' }).click()
  for (const tab of ['Dashboard', 'Trades', 'Journal', 'Playbook', 'Analytics', 'Accounts', 'Services', 'Data & settings', 'Planner', 'Money', 'Habits']) {
    await nav(page, tab)
    const [sw, vw] = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth])
    expect(sw, `${tab} fits the viewport`).toBeLessThanOrEqual(vw)
  }
})

test('screenshot can be pasted from the clipboard', async ({ page }) => {
  await nav(page, 'Trades')
  await page.getByRole('button', { name: '+ Trade' }).click()
  await expect(page.getByText(/Paste a screenshot/)).toBeVisible()
  await page.evaluate(async () => {
    const c = document.createElement('canvas'); c.width = 300; c.height = 200
    const x = c.getContext('2d'); x.fillStyle = '#4ade80'; x.fillRect(0, 0, 300, 200)
    const blob = await new Promise(r => c.toBlob(r, 'image/png'))
    const dt = new DataTransfer(); dt.items.add(new File([blob], 'shot.png', { type: 'image/png' }))
    window.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true }))
  })
  await expect(page.locator('.drawer img.shot')).toBeVisible()
  await expect(page.locator('.drawer img.shot')).toHaveAttribute('src', /^data:image\/jpeg/)
})

test('buy accounts fast, then payout / passed / blown from the card', async ({ page }) => {
  await nav(page, 'Accounts')
  await page.getByRole('button', { name: '+ Buy accounts' }).click()
  const d = page.locator('.drawer')
  await d.getByRole('button', { name: 'TopStep', exact: true }).click()
  await d.getByRole('button', { name: '50K', exact: true }).click()
  await d.locator('.stepper button', { hasText: '+' }).click(); await d.locator('.stepper button', { hasText: '+' }).click()
  await d.getByPlaceholder('e.g. 49').fill('49')
  await expect(d.locator('.qb-names')).toContainText('TopStep 50K #1, TopStep 50K #2, TopStep 50K #3')
  await d.getByRole('button', { name: 'Add 3 accounts · $147' }).click()
  await expect(page.locator('.kpis .tile', { hasText: 'Spent' }).locator('b')).toHaveText('$147')
  const card = page.locator('.card', { hasText: 'TopStep 50K #1' }).first()
  await card.getByRole('button', { name: '✓ Passed → funded' }).click()
  await expect(card.getByText('Activation fee to get funded?')).toBeVisible()
  await card.getByPlaceholder('Fee $').fill('130'); await card.getByPlaceholder('Fee $').press('Enter')
  const fc = page.locator('.card', { hasText: 'TopStep 50K #1 Funded' }).first()          // new funded account
  await expect(fc).toContainText('Funded balance')
  await fc.getByRole('button', { name: '+ Payout' }).click()
  await fc.getByPlaceholder('Payout $').fill('1200'); await fc.getByPlaceholder('Payout $').press('Enter')
  await fc.getByRole('button', { name: 'Blown' }).click()
  await expect(page.locator('.kpis .tile', { hasText: 'Net' }).locator('b')).toHaveText('+$923')
  await expect(page.locator('.kpis .tile', { hasText: 'Pass rate' }).locator('b')).toHaveText('100%')
  await page.getByRole('button', { name: /History · 2/ }).click()
  await expect(page.locator('table').last()).toContainText('TopStep 50K #1')
  // second purchase remembers price and rules
  await page.getByRole('button', { name: '+ Buy accounts' }).click()
  await expect(d.getByPlaceholder('e.g. 49')).toHaveValue('49')
  await expect(d.locator('.qb-names')).toContainText('TopStep 50K #4')
  await d.getByRole('button', { name: 'Cancel' }).click()
  await page.getByRole('button', { name: /Active · 2/ }).click()
  const c2 = page.locator('.card', { hasText: 'TopStep 50K #2' }).first()
  await c2.getByRole('button', { name: '✓ Passed → funded' }).click()
  await expect(c2.getByPlaceholder('Fee $')).toHaveValue('130')                  // remembered for this firm & size
  await c2.getByRole('button', { name: 'No fee' }).click()
  await expect(page.locator('.card', { hasText: 'TopStep 50K #2 Funded' }).first().getByRole('button', { name: '+ Payout' })).toBeVisible()
  await expect(page.locator('.kpis .tile', { hasText: 'Spent' }).locator('b')).toHaveText('$277')
})

test('achievements: paste certificates and see all-time payouts', async ({ page }) => {
  await nav(page, 'Achievements')
  await expect(page.getByText('Drop your payout certificates here')).toBeVisible()
  const paste = () => page.evaluate(async () => {
    const c = document.createElement('canvas'); c.width = 400; c.height = 280
    const x = c.getContext('2d'); x.fillStyle = '#222'; x.fillRect(0, 0, 400, 280); x.fillStyle = '#4ade80'; x.font = '40px sans-serif'; x.fillText('$1,500', 120, 150)
    const blob = await new Promise(r => c.toBlob(r, 'image/png'))
    const dt = new DataTransfer(); dt.items.add(new File([blob], 'cert.png', { type: 'image/png' }))
    window.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true }))
  })
  await paste()
  const d = page.locator('.drawer')
  await expect(d.locator('img.cert-full')).toBeVisible()
  await d.locator('label:text-is("Amount received $") + input').fill('1500')
  await d.locator('label:text-is("Firm") + input').fill('TopStep')
  await d.getByRole('button', { name: 'Save' }).click()
  await expect(page.locator('.payhero .big')).toHaveText('$1,500')
  await expect(page.locator('.cert')).toHaveCount(1)
  await expect(page.locator('.ach.on', { hasText: 'First payout' })).toBeVisible()
})

test('login gate: nothing renders before sign-in, and accounts never share data', async ({ page }) => {
  await nav(page, 'Trades')
  await page.getByRole('button', { name: '+ Trade' }).click()
  await page.locator('.drawer').getByPlaceholder('e.g. 250').fill('250')
  await page.locator('.drawer').getByRole('button', { name: 'Save' }).click()
  await expect(page.locator('tbody tr')).toHaveCount(1)
  await page.waitForTimeout(1500)                                   // autosave
  await nav(page, 'Data & settings'); await page.getByRole('button', { name: 'Sign out' }).click()
  await expect(page.getByRole('heading', { name: 'Sign in to your journal' })).toBeVisible()
  await expect(page.locator('aside')).toHaveCount(0)
  await signIn(page, 'other@test.dev')                               // second user: empty journal
  await nav(page, 'Trades')
  await expect(page.locator('tbody tr')).toHaveCount(0)
  await nav(page, 'Data & settings'); await page.getByRole('button', { name: 'Sign out' }).click()
  await signIn(page, 'trader@test.dev')                              // first user: data comes back from the cloud
  await nav(page, 'Trades')
  await expect(page.locator('tbody tr')).toHaveCount(1)
  const local = await page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('qtf-')))
  expect(local).toEqual([])
  await nav(page, 'Dashboard')                                       // a 100% win rate must not push the page sideways
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true)
})

test('mentor mode: admin reviews a student read-only and leaves feedback the student sees', async ({ page }) => {
  await expect(page.locator('aside em.full', { hasText: /^Mentor$/ })).toHaveCount(0)       // students have no Mentor tab
  await nav(page, 'Trades')
  await page.getByRole('button', { name: '+ Trade' }).click()
  await page.locator('.drawer').getByPlaceholder('e.g. 250').fill('420')
  await page.locator('.drawer').getByRole('button', { name: 'Save' }).click()
  await page.waitForTimeout(1500)
  await nav(page, 'Data & settings'); await page.getByRole('button', { name: 'Sign out' }).click()

  await signIn(page, 'coach@test.dev')
  await nav(page, 'Mentor')
  const card = page.locator('.stu', { hasText: 'trader@test.dev' })
  await expect(card).toContainText('+$420')
  await page.getByRole('button', { name: 'Users & roles' }).click()
  await expect(page.locator('table')).toContainText('trader@test.dev')
  await page.getByRole('button', { name: 'Students', exact: true }).click()
  await page.locator('.stu', { hasText: 'trader@test.dev' }).click()
  await page.locator('.stutabs').getByRole('button', { name: 'Trades' }).click()
  await expect(page.getByRole('button', { name: '+ Trade' })).toHaveCount(0)               // read-only
  await page.locator('tbody tr').first().click()
  const d = page.locator('.drawer')
  await expect(d.getByPlaceholder('e.g. 250')).toBeDisabled()
  await expect(d.getByRole('button', { name: 'Save' })).toHaveCount(0)
  await d.locator('.composer textarea').fill('Great patience on this entry — size up next time.')
  await d.getByRole('button', { name: 'Send' }).click()
  await expect(d.locator('.msg')).toContainText('Great patience')
  await d.getByRole('button', { name: 'Close' }).click()
  await page.getByRole('button', { name: '← Students' }).click()
  await nav(page, 'Data & settings'); await page.getByRole('button', { name: 'Sign out' }).click()

  await signIn(page, 'trader@test.dev')
  await expect(page.locator('.navbadge').first()).toHaveText('1')
  await nav(page, 'Mentoring')
  await page.getByRole('button', { name: /^Chat/ }).click()
  await expect(page.locator('.msg')).toContainText('Great patience')
  await nav(page, 'Trades'); await page.locator('tbody tr').first().click()
  await expect(page.locator('.drawer .msg')).toContainText('Great patience')
  await page.locator('.drawer .composer textarea').fill('Thanks, will do')
  await page.locator('.drawer').getByRole('button', { name: 'Send' }).click()
  await expect(page.locator('.drawer .msg')).toHaveCount(2)
})

const pasteImage = page => page.evaluate(async () => {
  const c = document.createElement('canvas'); c.width = 320; c.height = 200; const x = c.getContext('2d'); x.fillStyle = '#4ade80'; x.fillRect(0, 0, 320, 200)
  const blob = await new Promise(r => c.toBlob(r, 'image/png')); const dt = new DataTransfer(); dt.items.add(new File([blob], 's.png', { type: 'image/png' }))
  window.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true }))
})

test('homework & lessons: assign, submit, send back, resubmit, approve with grade', async ({ page }) => {
  await nav(page, 'Data & settings'); await page.getByRole('button', { name: 'Sign out' }).click()
  await signIn(page, 'coach@test.dev')                                   // student "trader" exists from beforeEach
  await nav(page, 'Mentor')
  await page.getByRole('button', { name: /^Lessons/ }).click()
  await page.getByRole('button', { name: '+ Lesson' }).click()
  await page.getByPlaceholder('Module — e.g. 1. Foundations').fill('1. Risk')
  await page.getByPlaceholder('Title', { exact: true }).fill('Position sizing')
  await page.getByPlaceholder('Google Drive link').fill('https://drive.google.com/file/d/abc')
  await page.getByRole('button', { name: 'Save lesson' }).click()
  await expect(page.locator('.lesson')).toContainText('Position sizing')
  await page.getByRole('button', { name: /^Homework/ }).click()
  await page.getByRole('button', { name: '+ New homework' }).click()
  await page.getByPlaceholder(/^Title/).fill('Backtest 20 ORB setups')
  await page.getByPlaceholder(/What exactly to do/).fill('Log each one with a screenshot')
  await page.getByRole('button', { name: '+3d' }).click()
  await pasteImage(page)
  await expect(page.locator('.imgpaste .thumb img')).toHaveCount(1)
  await page.getByRole('button', { name: /Assign to 1 student/ }).click()
  await page.getByRole('button', { name: /^All/ }).click()
  await expect(page.locator('.hw')).toContainText('Backtest 20 ORB setups')
  await nav(page, 'Data & settings'); await page.getByRole('button', { name: 'Sign out' }).click()

  await signIn(page, 'trader@test.dev')
  await expect(page.locator('.navbadge').first()).toHaveText('1')
  await nav(page, 'Mentoring')
  await expect(page.locator('.hw')).toContainText('due in 3d')
  await expect(page.locator('.hw .hwimgs img')).toHaveCount(1)                  // mentor's pasted chart
  await page.getByRole('button', { name: 'Submit homework' }).click()
  await page.getByPlaceholder(/Your answer/).fill('Done: 14 wins, 6 losses')
  await pasteImage(page); await pasteImage(page)
  await expect(page.locator('.imgpaste .thumb img')).toHaveCount(2)
  await page.getByRole('button', { name: 'Submit', exact: true }).click()
  await expect(page.locator('.hw .badge')).toHaveText('Submitted')
  await page.getByRole('button', { name: /^Lessons/ }).click()
  await page.locator('.lesson .check').click()
  await expect(page.locator('.lesson.done')).toHaveCount(1)
  await nav(page, 'Data & settings'); await page.getByRole('button', { name: 'Sign out' }).click()

  await signIn(page, 'coach@test.dev')
  await expect(page.locator('aside .navbadge')).toHaveText('1')                // one submission to check
  await nav(page, 'Mentor')
  await expect(page.locator('.stu')).toContainText('1 HW to check')
  await expect(page.locator('.stu')).toContainText('Lessons 100%')
  await page.getByRole('button', { name: /^Homework/ }).click()
  await expect(page.locator('.sub')).toContainText('14 wins')
  await expect(page.locator('.sub .hwimgs img')).toHaveCount(2)
  await page.locator('.sub .grades button', { hasText: /^4$/ }).click()
  await page.getByPlaceholder('Feedback for the student…').fill('Add screenshots please')
  await page.getByRole('button', { name: '↺ Needs revision' }).click()
  await nav(page, 'Data & settings'); await page.getByRole('button', { name: 'Sign out' }).click()

  await signIn(page, 'trader@test.dev')
  await nav(page, 'Mentoring')
  await expect(page.locator('.hw-review')).toContainText('Add screenshots please')
  await page.getByPlaceholder(/Links/).fill('https://drive.google.com/folder/xyz')
  await page.getByRole('button', { name: 'Submit', exact: true }).click()
  await nav(page, 'Data & settings'); await page.getByRole('button', { name: 'Sign out' }).click()

  await signIn(page, 'coach@test.dev'); await nav(page, 'Mentor')
  await page.getByRole('button', { name: /^Homework/ }).click()
  await page.locator('.sub .grades button', { hasText: /^9$/ }).click()
  await page.getByRole('button', { name: /Approve · 9\/10/ }).click()
  await nav(page, 'Data & settings'); await page.getByRole('button', { name: 'Sign out' }).click()
  await signIn(page, 'trader@test.dev'); await nav(page, 'Mentoring')
  await expect(page.locator('.hw .badge')).toHaveText('Reviewed')
  await expect(page.locator('.hw-grade')).toContainText('9/10')
  await expect(page.locator('.learn-k')).toContainText('9.0')
})

test('mentor sees a student\'s achievements read-only', async ({ page }) => {
  await nav(page, 'Achievements')
  await page.getByRole('button', { name: '+ Payout without image' }).click()
  const d = page.locator('.drawer')
  await d.locator('label:text-is("Amount received $") + input').fill('2500')
  await d.locator('label:text-is("Firm") + input').fill('TopStep')
  await d.getByRole('button', { name: 'Save' }).click()
  await expect(page.locator('.payhero .big')).toHaveText('$2,500')
  await page.waitForTimeout(1500)
  await nav(page, 'Data & settings'); await page.getByRole('button', { name: 'Sign out' }).click()

  await signIn(page, 'coach@test.dev'); await nav(page, 'Mentor')
  await expect(page.locator('.stu', { hasText: 'trader@test.dev' })).toContainText('$2,500')
  await page.locator('.stu', { hasText: 'trader@test.dev' }).click()
  await expect(page.locator('.stuhead')).toContainText('$2,500')
  await page.locator('.stutabs').getByRole('button', { name: 'Achievements' }).click()
  await expect(page.locator('.payhero .big')).toHaveText('$2,500')
  await expect(page.getByRole('button', { name: '+ Upload certificates' })).toHaveCount(0)
  await page.locator('.cert').first().click()
  await expect(page.locator('.drawer')).toContainText('TopStep')
  await expect(page.locator('.drawer').getByRole('button', { name: 'Save' })).toHaveCount(0)
})

test('trade form: two theories and fast time entry', async ({ page }) => {
  await nav(page, 'Trades')
  await page.getByRole('button', { name: '+ Trade' }).click()
  const d = page.locator('.drawer')
  const time = d.getByPlaceholder('e.g. 950 or 9:50')
  await time.fill('950'); await time.press('Enter'); await expect(time).toHaveValue('9:50')
  await time.fill('2:05pm'); await time.press('Enter'); await expect(time).toHaveValue('14:05')
  await d.getByRole('button', { name: '+5m' }).click(); await expect(time).toHaveValue('14:10')
  await d.getByRole('button', { name: 'Yesterday' }).click()
  await d.getByRole('button', { name: 'T1', exact: true }).click()
  await d.getByRole('button', { name: 'T3', exact: true }).click()
  await d.getByRole('button', { name: 'M2', exact: true }).click()
  await expect(d.locator('b', { hasText: 'T1+T3+M2' }).first()).toBeVisible()
  await d.getByRole('button', { name: 'T2', exact: true }).click()                 // a third pick replaces the older one
  await expect(d.locator('b', { hasText: /^T2\+T3\+M2/ }).first()).toBeVisible()
  await d.getByPlaceholder(/Paste code/).fill('T1+T2+M1+I1+0.5+1:1/NQ 9:35'); await d.getByPlaceholder(/Paste code/).press('Enter')
  await expect(d.locator('b', { hasText: 'T1+T2+M1+I1+0.5+1:1/NQ 9:35' }).first()).toBeVisible()
  await expect(time).toHaveValue('9:35')
})

test('passing a challenge archives it and opens a separate funded account', async ({ page }) => {
  await nav(page, 'Accounts')
  await page.getByRole('button', { name: '+ Buy accounts' }).click()
  const d = page.locator('.drawer')
  await d.getByRole('button', { name: 'TopStep', exact: true }).click(); await d.getByRole('button', { name: '50K', exact: true }).click()
  await d.getByPlaceholder('e.g. 49').fill('49'); await d.getByRole('button', { name: /Add 1 account/ }).click()
  const addTrade = async (pnl, account) => {
    await nav(page, 'Trades'); await page.getByRole('button', { name: '+ Trade' }).click()
    if (account) await d.locator('label:text-is("Account") + select').selectOption({ label: account })
    await d.getByPlaceholder('e.g. 250').fill(String(pnl)); await d.getByRole('button', { name: 'Save' }).click()
  }
  await addTrade(1800); await addTrade(1400)
  await nav(page, 'Accounts')
  const card = page.locator('.card', { hasText: 'TopStep 50K #1' }).first()
  await expect(card).toContainText('$53,200')
  await card.getByRole('button', { name: '✓ Passed → funded' }).click(); await card.getByRole('button', { name: 'No fee' }).click()
  const fc = page.locator('.card', { hasText: 'TopStep 50K #1 Funded' }).first()
  await expect(fc).toContainText('$50,000')                                       // fresh balance, same rules
  await expect(fc.locator('.chline')).toContainText('From challenge TopStep 50K #1')
  await addTrade(-300)                                                             // defaults to the open (funded) account
  await nav(page, 'Accounts')
  await expect(page.locator('.card', { hasText: 'TopStep 50K #1 Funded' }).first()).toContainText('$49,700')
  await page.getByRole('button', { name: /History · 1/ }).click()
  await expect(page.locator('table').last()).toContainText('Challenge')
  await expect(page.locator('table').last()).toContainText('+$3,200')
  await nav(page, 'Trades')
  await expect(page.locator('tbody .ph.funded')).toHaveCount(1)
})

test('quick trade form: lite by default, details on demand and remembered', async ({ page }) => {
  await nav(page, 'Trades')
  await page.getByRole('button', { name: '+ Trade' }).click()
  const d = page.locator('.drawer')
  await expect(d.locator('label:text-is("Entry")')).toHaveCount(0)               // no entry/exit/MAE in quick mode
  await expect(d.locator('label:text-is("MFE $ (max favorable)")')).toHaveCount(0)
  await expect(d.locator('.stars button')).toHaveCount(5)                        // rating stays in quick mode
  await d.getByPlaceholder('e.g. 250').fill('300')
  await d.getByRole('button', { name: 'Loss', exact: true }).click()
  await expect(d.getByPlaceholder('e.g. 250')).toHaveValue('-300')
  await d.getByRole('button', { name: 'Save' }).click()
  await expect(page.locator('tbody tr').first()).toContainText('-$300')
  await page.getByRole('button', { name: '+ Trade' }).click()
  await d.getByRole('button', { name: /\+ More details/ }).click()
  await expect(d.locator('label:text-is("MFE $ (max favorable)")')).toHaveCount(1)
  await d.getByRole('button', { name: 'Cancel' }).click()
  await page.getByRole('button', { name: '+ Trade' }).click()                     // remembered
  await expect(d.locator('label:text-is("MFE $ (max favorable)")')).toHaveCount(1)
})

for (const missing of [false, true]) test(`money & habits are saved and come back${missing ? ' (tables not created yet → stored with settings)' : ''}`, async ({ page }, info) => {
  if (missing) { info.db.missing = ['expenses', 'habits']; await nav(page, 'Data & settings'); await page.getByRole('button', { name: 'Sign out' }).click(); await signIn(page) }
  await nav(page, 'Money')
  await page.locator('.qamt').fill('42.5'); await page.locator('.qcats button', { hasText: 'Transport' }).click(); await page.locator('.qamt').press('Enter')
  await expect(page.locator('.erow')).toHaveCount(1)
  await nav(page, 'Habits'); await page.locator('.hsug button', { hasText: 'Workout' }).click()
  await page.locator('.hdot').last().click(); await expect(page.locator('.hdot.on')).toHaveCount(1)
  await page.waitForTimeout(1500)
  await nav(page, 'Data & settings'); await page.getByRole('button', { name: 'Sign out' }).click(); await signIn(page)
  await nav(page, 'Money'); await expect(page.locator('.erow')).toHaveCount(1); await expect(page.locator('.erow')).toContainText('Transport')
  await nav(page, 'Habits'); await expect(page.locator('.hname')).toHaveText(['Workout']); await expect(page.locator('.hdot.on')).toHaveCount(1)
  if (missing) { expect(JSON.stringify(info.db.tables.settings)).toContain('"life"'); info.errors = info.errors.filter(e => !/404|Failed to load resource/.test(e)) }
})

test('share card renders and info hints open', async ({ page }) => {
  await nav(page, 'Data & settings'); await page.getByRole('button', { name: 'Load demo' }).click()
  await nav(page, 'Share'); await expect(page.locator('.share-prev canvas')).toBeVisible()
  const blank = await page.locator('.share-prev canvas').evaluate(c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let lit = 0; for (let i = 0; i < d.length; i += 400) if (d[i] > 200) lit++; return lit })
  expect(blank).toBeGreaterThan(50)
  await nav(page, 'Analytics'); await page.locator('button.vi').first().click(); await expect(page.locator('.tip')).toBeVisible()
})

test('planner: quick add with date and priority, matrix, goal, countdown, focus timer', async ({ page }) => {
  await nav(page, 'Planner')
  await page.getByLabel('New task').first().fill('Call broker tomorrow !!'); await page.getByLabel('New task').first().press('Enter')
  await page.getByLabel('New task').first().fill('Read trading book'); await page.getByLabel('New task').first().press('Enter')
  await expect(page.locator('.trow')).toHaveCount(2)
  await expect(page.locator('.trow', { hasText: 'Call broker' })).toContainText('Tomorrow')
  await page.getByRole('tab', { name: 'Matrix' }).click()
  await expect(page.locator('.q-do .trow')).toHaveCount(1); await expect(page.locator('.q-drop .trow')).toHaveCount(1)
  await page.getByLabel('Move Read trading book').selectOption('plan'); await expect(page.locator('.q-plan .trow')).toHaveCount(1)
  await page.getByRole('tab', { name: 'Goals' }).click()
  await page.getByLabel('Goal', { exact: true }).fill('10k payouts'); await page.getByLabel('Target').fill('10000'); await page.getByRole('button', { name: 'Add goal' }).click()
  await page.getByLabel('Progress for 10k payouts').fill('2500'); await page.getByLabel('Progress for 10k payouts').press('Enter')
  await expect(page.locator('.goal')).toContainText('25%')
  await page.getByRole('tab', { name: 'Countdown' }).click()
  await page.getByLabel('Event', { exact: true }).fill('Flight home'); await page.getByLabel('Event date').fill('2030-01-01'); await page.getByRole('button', { name: 'Add countdown' }).click()
  await expect(page.locator('.cbig')).toContainText('Flight home')
  await page.getByRole('tab', { name: 'Focus' }).click(); await page.getByRole('button', { name: 'Start' }).click()
  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible()
  await nav(page, 'Money'); await nav(page, 'Planner'); await page.getByRole('tab', { name: 'Focus' }).click()
  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible()            // timer survives page switches
  await page.getByRole('button', { name: 'Pause' }).click()
  await page.getByRole('tab', { name: 'Calendar' }).click(); await expect(page.locator('.pc .pce').first()).toBeVisible()
})

test('money: custom expense type and insights', async ({ page }) => {
  await nav(page, 'Money')
  await page.getByRole('button', { name: '+ Edit types' }).click(); await page.getByLabel('New category').fill('Coffee'); await page.getByLabel('New category').press('Enter')
  await page.getByRole('button', { name: 'Done' }).click()
  await page.locator('.qamt').fill('5'); await page.locator('.qamt').press('Enter')
  await expect(page.locator('.erow').first()).toContainText('Coffee')
  await expect(page.locator('.insights')).toContainText('Coffee is your biggest category')
  // capital: set what you have now, then a new expense lowers it
  await page.getByRole('button', { name: 'Set how much you have' }).click()
  await page.getByLabel('How much money you have now').fill('1000'); await page.getByLabel('How much money you have now').press('Enter')
  await expect(page.locator('.cap-v')).toHaveText('$1,000')
  await page.locator('.qamt').fill('50'); await page.locator('.qamt').press('Enter')
  await expect(page.locator('.cap-v')).toHaveText('$950')
})

test('import trades from Tradovate, NinjaTrader, TopstepX and raw fills; duplicates skipped', async ({ page }) => {
  await nav(page, 'Trades')
  const up = async (f, expectNew, total) => {
    await page.getByRole('button', { name: 'Import', exact: true }).click()
    await page.locator('.imp input[type=file]').setInputFiles('tests/fixtures/' + f)
    await expect(page.locator('.imp-sum')).toContainText(`${expectNew} new`)
    if (total) await expect(page.locator('.imp-tot')).toHaveText(total)
    if (expectNew) await page.getByRole('button', { name: /^Import \d+ trade/ }).click(); else await page.locator('.imp-card').getByRole('button', { name: 'Cancel' }).click()
  }
  await up('tradovate.csv', 3, '+$317')          // gross 42+400−125 = 317 (no commissions set)
  await up('ninja.csv', 2, '+$183')              // (250−4.5) + (−60−2.1)
  await up('topstepx.csv', 1, '+$19')            // 20 − 1.48, 14:35 UTC → 09:35 New York
  await up('fills.csv', 2, '+$100')              // GC: +2pt×100 −1pt×100, cancelled fill ignored
  await expect(page.locator('tbody tr')).toHaveCount(8)
  await up('tradovate.csv', 0)                   // same file again → nothing new
  await expect(page.locator('tbody tr')).toHaveCount(8)
})

test('playbook play matches trades; analytics has setups; payout planner; recap makes a card', async ({ page }) => {
  await nav(page, 'Data & settings'); await page.getByRole('button', { name: 'Load demo' }).click()
  await nav(page, 'Analytics'); await page.getByRole('tab', { name: 'Setups' }).click(); await expect(page.locator('.card').first()).toBeVisible()
  await nav(page, 'Playbook'); await page.getByRole('button', { name: '+ New play' }).first().click()
  await page.getByLabel('Play name').fill('Open drive'); await page.locator('.pb-pick').first().getByRole('button').first().click()
  await page.getByLabel('Rule 1').fill('Wait for the first 5-minute candle'); await page.getByRole('button', { name: 'Save play' }).click()
  await expect(page.locator('.pb-card')).toContainText('Open drive'); await expect(page.locator('.pb-card')).toContainText('Wait for the first 5-minute candle')
  expect(+(await page.locator('.pb-stats b').first().innerText())).toBeGreaterThan(0)
  await page.getByRole('tab', { name: 'Building blocks' }).click(); await expect(page.locator('.pb-brow').first()).toBeVisible()
  await nav(page, 'Accounts'); await page.getByRole('button', { name: /Set payout rules/ }).first().click()
  await page.locator('.pay').first().getByRole('button', { name: 'Winning days' }).click()
  await expect(page.locator('.pay-list li').first()).toContainText('days of')
  await nav(page, 'Analytics'); await page.getByRole('tab', { name: 'Recap' }).click(); await page.getByRole('button', { name: 'Month' }).click(); await page.getByRole('button', { name: 'Previous' }).click()
  await expect(page.locator('.insights li').first()).toBeVisible()
  await page.getByRole('button', { name: 'Make a card for the channel' }).click()
  await expect(page.locator('.share-prev canvas')).toBeVisible(); await expect(page.locator('.share-opts')).toContainText('change it on the Recap page')
})

test('services: economic calendar with filters, reminder into planner', async ({ page }) => {
  const at = (h) => new Date(Date.now() + h * 36e5).toISOString()
  await page.route('**/api/calendar', r => r.fulfill({ json: { events: [
    { t: 'CPI m/m', c: 'USD', at: at(2), i: 'High', f: '0.3%', p: '0.2%' }, { t: 'ECB Press Conference', c: 'EUR', at: at(3), i: 'High', f: '', p: '' },
    { t: 'Crude Oil Inventories', c: 'USD', at: at(4), i: 'Medium', f: '', p: '-1.2M' }, { t: 'Treasury Currency Report', c: 'USD', at: at(5), i: 'Low', f: '', p: '' }] } }))
  await nav(page, 'Services')
  await expect(page.locator('.svc-next')).toHaveText('CPI m/m')
  await expect(page.locator('.svc-row:not(.svc-hd)')).toHaveCount(2)                       // USD high + medium by default
  await page.locator('.svc-filters').getByRole('button', { name: 'EUR' }).click(); await expect(page.locator('.svc-row:not(.svc-hd)')).toHaveCount(3)
  await page.getByLabel('Search events').fill('cpi'); await expect(page.locator('.svc-row:not(.svc-hd)')).toHaveCount(1)
  await page.getByLabel('Remind me: CPI m/m').click()
  await nav(page, 'Planner'); await page.getByRole('tab', { name: 'Countdown' }).click(); await expect(page.locator('.crow')).toContainText('USD CPI m/m')
})

test('money pulls payouts and prop fees from accounts; russian interface', async ({ page }) => {
  await nav(page, 'Data & settings'); await page.getByRole('button', { name: 'Load demo' }).click()
  await nav(page, 'Accounts'); await page.getByRole('button', { name: '+ Payout' }).first().click()
  await page.locator('.qa-pop input, .pop input, input[inputmode=decimal]').last().fill('1500').catch(() => {})
  await nav(page, 'Money')
  await expect(page.locator('.mlink input')).toBeChecked()
  await nav(page, 'Data & settings'); await page.getByRole('button', { name: 'Русский' }).click()
  await expect(page.locator('aside')).toContainText('Данные и настройки')
  await page.locator('.spaces button:visible', { hasText: 'Жизнь' }).click()
  await expect(page.locator('aside')).toContainText('Деньги')
  await page.locator('aside button:visible', { hasText: 'Данные и настройки' }).first().click()
  await page.getByRole('button', { name: 'English' }).click()                       // and back again, without reloading
  await expect(page.locator('aside')).toContainText('Money'); await expect(page.locator('.head h1')).toHaveText('Data & settings')
  await nav(page, 'Journal'); await page.getByRole('tab', { name: 'Rules' }).click(); await expect(page.locator('.card').filter({ hasText: 'Risk rules' })).toBeVisible()
  await nav(page, 'Trades'); await page.getByRole('button', { name: '⚙ Commissions' }).click(); await expect(page.locator('.comm-card')).toBeVisible()
})
