import { useState } from 'react'

// Guide: a getting-started checklist built from your real data, then short how-tos per section.
const SECTIONS = [
  ['Log a trade', [
    'Trades → + Trade. The quick form asks only for what matters: instrument, Win/Loss and amount, time, account and setup.',
    'Time: type 950 → 09:50, or 2:05pm. Tap Today / Yesterday for the date.',
    'Setup codes like T1+M2 are your building blocks (theory + model). Pick up to two theories when they combine.',
    'Paste a chart screenshot with Ctrl/⌘+V anywhere in the form. “+ More details” opens R, MAE/MFE, mistakes and notes — the form remembers which view you prefer.',
  ]],
  ['Prop accounts', [
    'Accounts → + Buy accounts: pick firm and size, set how many, done. Prices are remembered per firm/size.',
    'On a card: “Passed → funded” archives the challenge and opens a separate funded account with the same rules (you’ll be asked about an activation fee).',
    'Log every payout, reset and blown account from the card — Net, pass rate and cost per funded update by themselves.',
    'Each trade belongs to one account, so challenge and funded P&L never mix.',
  ]],
  ['Dashboard', [
    'Customize (top right) lets you add, remove, move and resize blocks. The layout is saved to your account.',
    'Equity · next 50 replayed: your curve plus 300 possible futures made by reshuffling your own trades. Drag to turn it.',
    'Today checks your daily limits live once you set them in Journal → Rules.',
    'Every (i) explains what a number means — hover on desktop, tap on phone.',
  ]],
  ['Journal & rules', [
    'Journal: write the plan before the session, tick your rules after it. Analytics then compares P&L on days you kept vs broke them.',
    'Journal → Rules: “My rules” is your daily checklist; risk rules are hard limits (trades/day, daily loss, loss streak) that warn you live. Commissions live in Trades → ⚙ Commissions.',
    'Journal: tick a 10-second check-in before the session (sleep, money pressure, news). “Check-in vs results” then shows how your state lines up with P&L and R.',
    'Journal → Protocol: when you break your system (tilt, euphoria, buying accounts off-plan, trading when you shouldn’t…) pick the problem — cause, how it unfolds and what to do now, after and for good. “+ to rules” sends a fix into your checklist; log each case to see which outside factor costs you most.',
  ]],
  ['Services · economic calendar', [
    'Trading → Services: the full week of economic news with forecast and previous values, filtered by currency and impact, in New York time or yours.',
    'The next event counts down at the top. ◷ next to an event puts it into Planner → Countdown. The dashboard’s Today panel shows today’s USD news and warns 30 minutes before high impact.',
  ]],
  ['Analytics, Recap & Simulator', [
    'Analytics: Sharpe, SQN, MAE/MFE and per-argument stats. Tag trades with entry arguments to see which ones carry your edge.',
    'Analytics → Recap: your week or month vs the one before, setups, rules, mistakes and auto takeaways — plus a share card for the channel.',
    'Accounts → Simulator: enter a firm’s rules and it replays your real trades thousands of times — pass odds, EV per attempt, risk of ruin. Save results to the leaderboard to compare firms.',
  ]],
  ['Share cards', [
    'Share: choose P&L, Stats or All-time payouts, the period, the format (post, story, wide) and a background.',
    '“Hide dollar amounts” swaps money for R, win rate and counts — good for public channels.',
    'Share sends it straight to apps on your phone; on desktop use Download or Copy image and paste into Telegram/X/Discord.',
  ]],
  ['Planner', [
    'Life → Planner holds tasks, a calendar, the Eisenhower matrix, goals, a focus timer and countdowns in one place.',
    'Quick add understands shortcuts: “!” important, “!!” important + urgent, “today”, “tomorrow”, a weekday like “fri”, or a date like “12/20”.',
    'Times: write “tomorrow 8:00”, “at 14:30” or “9pm” and the task gets that time plus a reminder (15 min before by default). ⋯ on a task changes date, time and reminder. Reminders pop up while the journal is open and come by email when it’s closed.',
    'Matrix: drag tasks between quadrants (or use the small menu on phone). Spend most of your time in “Schedule” — important, not urgent.',
    'Goals: give a target (e.g. 10000 $) and update the number, or leave it empty and link tasks — progress comes from tasks done.',
    'Focus: 25/5 by default, every 4th break is long. Pick a task first so its time adds up. The timer keeps running while you use the rest of the app.',
  ]],
  ['Money', [
    'Type an amount, tap a category, press Enter — that’s one expense. Switch to Income for payouts and salary. “+ Edit types” adds or removes your own categories.',
    'Insights compares the month with the last one: what grew, your biggest category and expense, weekends vs weekdays, and a 6-month trend.',
    'Budgets: set a monthly limit per category; Month pace tells you where you’ll land at today’s spending rate.',
    'Recurring bills: add rent and subscriptions once, tick them off each month.',
    'Money and Habits are private — mentors never see them.',
  ]],
  ['Habits', [
    'Add a habit and choose which weekdays it’s due. Tap the dots to check days in or out.',
    'Streaks count only scheduled days. “Trading on kept days” compares your P&L on days you kept every habit vs days you didn’t.',
  ]],
  ['Look', [
    'Data & settings → Look: background scenes (incl. seasons) or your own picture, Dim, Grain, Readability (card transparency) and card style.',
  ]],
]

export default function Guide({ trades = [], accounts = [], days = [], settings = {}, expenses = [], habits = [], plans = [], go }) {
  const R = settings.risk || {}
  const steps = [
    ['Add a prop account', accounts.length > 0, 'acc'],
    ['Log your first trade', trades.length > 0, 'trades'],
    ['Set daily risk limits', !!(R.maxTrades || R.dailyLoss || R.maxLossStreak || settings.maxTrades || settings.dailyLoss), 'data'],
    ['Write a day in the Journal', days.length > 0, 'journal'],
    ['Make a share card', !!settings.share, 'share'],
    ['Log an expense', expenses.length > 0, 'money'],
    ['Add a habit', habits.length > 0, 'habits'],
    ['Plan a task', plans.some(p => p.kind === 'task'), 'plan'],
  ]
  const done = steps.filter(s => s[1]).length
  const [open, setOpen] = useState(0)
  return <div className="guide">
    <div className="card"><div className="g-top"><b>Getting started</b><span className="note">{done} of {steps.length} done</span></div>
      <i className="kbar"><i style={{ width: done / steps.length * 100 + '%' }} /></i>
      <div className="g-steps">{steps.map(([l, ok, tab]) => <button key={l} className={'g-step' + (ok ? ' ok' : '')} onClick={() => go?.(tab)}><i>{ok ? '✓' : ''}</i>{l}<span>→</span></button>)}</div></div>
    <div className="g-acc">{SECTIONS.map(([t, items], i) => <div key={t} className={'card g-sec' + (open === i ? ' open' : '')}>
      <button className="g-h" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}><b>{t}</b><span>{open === i ? '−' : '+'}</span></button>
      {open === i && <ol>{items.map((x, k) => <li key={k}>{x}</li>)}</ol>}</div>)}</div>
  </div>
}
