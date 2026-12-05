import { INSTRUMENTS } from './config'
import { accOf, currentState, todayStr } from './utils'

export const DEFAULT_RISK = { maxRisk: 0, dailyLoss: 0, maxTrades: 0, maxLossStreak: 0, liqWarn: 30 }
export const DEFAULT_RULES = [
  { id: 'r1', text: 'Risk per trade within my limit' },
  { id: 'r2', text: 'Respected daily loss limit' },
  { id: 'r3', text: 'Stayed within max trades per day' },
  { id: 'r4', text: 'Only setups from my playbook' },
  { id: 'r5', text: 'No impulsive trades — closed the platform when tilted' },
  { id: 'r6', text: 'Locked in profit near payout threshold' },
]

// $ risked on a trade: distance to stop × point value × contracts; falls back to |P&L / R|
export function tradeRisk(t) {
  const pv = INSTRUMENTS[t.instr]?.pv ?? 1
  if (t.entry !== '' && t.stop !== '' && t.entry != null && t.stop != null && isFinite(+t.entry) && isFinite(+t.stop) && +t.entry !== +t.stop)
    return Math.abs(+t.entry - +t.stop) * pv * (+t.qty || 1)
  if (+t.r && +t.pnl) return Math.abs(+t.pnl / +t.r)
  return 0
}

export function dayStatus(trades, accounts, settings, date = todayStr()) {
  const R = { ...DEFAULT_RISK, ...(settings?.risk || {}) }
  const ts = trades.filter(t => t.date === date).sort((a, b) => (a.time || '').localeCompare(b.time || ''))
  const pnl = ts.reduce((a, t) => a + (+t.pnl || 0), 0)
  let streak = 0; for (let i = ts.length - 1; i >= 0 && +ts[i].pnl < 0; i--) streak++
  const overRisk = R.maxRisk ? ts.filter(t => tradeRisk(t) > R.maxRisk * 1.001) : []
  const items = [], acc = []
  const lvl = (v, lim) => !lim ? 'off' : v >= lim ? 'stop' : v >= lim * .7 ? 'warn' : 'ok'
  if (R.maxTrades) items.push({ k: 'trades', label: 'Trades today', value: `${ts.length} / ${R.maxTrades}`, pct: ts.length / R.maxTrades, level: lvl(ts.length, R.maxTrades) })
  if (R.dailyLoss) { const loss = Math.max(0, -pnl); items.push({ k: 'loss', label: 'Day loss vs limit', value: `${pnl < 0 ? '-' : '+'}$${Math.abs(pnl).toFixed(0)} / -$${R.dailyLoss}`, pct: loss / R.dailyLoss, level: lvl(loss, R.dailyLoss) }) }
  if (R.maxLossStreak) items.push({ k: 'streak', label: 'Losses in a row', value: `${streak} / ${R.maxLossStreak}`, pct: streak / R.maxLossStreak, level: lvl(streak, R.maxLossStreak) })
  if (R.maxRisk) items.push({ k: 'risk', label: 'Oversized trades today', value: overRisk.length ? `${overRisk.length} above $${R.maxRisk}` : `none · max $${R.maxRisk}`, pct: overRisk.length ? 1 : 0, level: overRisk.length ? 'warn' : 'ok' })
  accounts.filter(a => !['Failed', 'Passed', 'Blown'].includes(a.status)).forEach(a => {
    const st = currentState(a, trades.filter(t => accOf(accounts, t)?.id === a.id))
    const room = +a.maxDD ? st.buffer / +a.maxDD : 1
    if (st.breached) acc.push({ name: a.name, level: 'stop', text: 'liquidation level breached' })
    else if (room * 100 <= R.liqWarn) acc.push({ name: a.name, level: 'warn', text: `$${Math.max(0, st.buffer).toFixed(0)} left to liquidation (${(room * 100).toFixed(0)}%)` })
  })
  const all = [...items.map(i => i.level), ...acc.map(a => a.level)]
  const level = all.includes('stop') ? 'stop' : all.includes('warn') ? 'warn' : 'ok'
  const dayStop = items.some(i => i.level === 'stop' && i.k !== 'risk')
  const configured = !!(R.maxTrades || R.dailyLoss || R.maxLossStreak || R.maxRisk)
  return { date, n: ts.length, pnl, streak, items, acc, level, dayStop, configured, R }
}

// warnings for a trade about to be saved
export function tradeWarnings(t, trades, settings, isNew) {
  const R = { ...DEFAULT_RISK, ...(settings?.risk || {}) }, w = []
  const risk = tradeRisk(t)
  if (R.maxRisk && risk > R.maxRisk * 1.001) w.push(`Risk on this trade is $${risk.toFixed(0)} — above your $${R.maxRisk} limit.`)
  const day = trades.filter(x => x.date === t.date && x.id !== t.id)
  const pnl = day.reduce((a, x) => a + (+x.pnl || 0), 0)
  if (isNew && R.maxTrades && day.length >= R.maxTrades) w.push(`You already have ${day.length} trades on ${t.date} — your max is ${R.maxTrades}.`)
  if (isNew && R.dailyLoss && -pnl >= R.dailyLoss) w.push(`Day loss is already $${(-pnl).toFixed(0)} — your daily limit is $${R.dailyLoss}. Rule says stop.`)
  let streak = 0; for (const x of [...day].sort((a, b) => (b.time || '').localeCompare(a.time || ''))) { if (+x.pnl < 0) streak++; else break }
  if (isNew && R.maxLossStreak && streak >= R.maxLossStreak) w.push(`${streak} losses in a row — your stop is ${R.maxLossStreak}.`)
  return w
}
