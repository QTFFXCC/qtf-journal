import { INSTRUMENTS } from './config'
export const money = (n, d = 0) => (n < 0 ? '-' : n > 0 ? '+' : '') + '$' + Math.abs(n).toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d })
export const plain = (n, d = 0) => '$' + Math.abs(n).toLocaleString('en-US', { maximumFractionDigits: d })
export const tone = n => (n > 0 ? 'pos' : n < 0 ? 'neg' : '')
export const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2))
const pad = n => String(n).padStart(2, '0')
export const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const todayStr = () => ymd(new Date())          // local date, not UTC
export const parseDay = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1) }
export const dow = s => parseDay(s).getDay()            // local weekday
// minutes offset of a time zone from UTC at a given instant
function tzOffset(tz, date) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(date).map(x => [x.type, x.value]))
  return (Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second) - date.getTime()) / 60000
}
// convert wall-clock date+time entered in `fromTz` to hour (0-23) in `toTz`
export function hourIn(date, time, fromTz, toTz = 'America/New_York') {
  try {
    const [y, m, d] = date.split('-').map(Number), [hh, mm] = time.split(':').map(Number)
    let utc = Date.UTC(y, m - 1, d, hh, mm); utc -= tzOffset(fromTz, new Date(utc)) * 60000
    const p = new Intl.DateTimeFormat('en-US', { timeZone: toTz, hour: '2-digit', hourCycle: 'h23' }).format(new Date(utc))
    return +p % 24
  } catch { return +time.split(':')[0] }
}
export const browserTz = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC' } catch { return 'UTC' } }
// accounts are linked by id; old data linked by name
export const accOf = (accounts, t) => accounts.find(a => a.id === t.accountId) || accounts.find(a => a.name === t.account)
// backtest accounts: their trades live in the journal but stay out of the main statistics
export const isBacktest = a => !!a?.backtest
export const looksBacktest = a => /back ?test|бэк ?тест|бек ?тест|fx ?replay|replay/i.test(`${a?.name || ''} ${a?.firm || ''}`)
export function splitBacktest(trades, accounts) {
  const bt = new Set(accounts.filter(isBacktest).map(a => a.id)), btNames = new Set(accounts.filter(isBacktest).map(a => a.name))
  if (!bt.size) return { live: trades, bt: [] }
  const live = [], test = []
  for (const t of trades) ((t.accountId ? bt.has(t.accountId) : btNames.has(t.account)) ? test : live).push(t)
  return { live, bt: test }
}
export const accName = (accounts, t) => accOf(accounts, t)?.name || t.account || ''

export function calcPnl(t) {
  const pv = INSTRUMENTS[t.instr]?.pv ?? 1
  const e = +t.entry, x = +t.exit, q = +t.qty || 1
  if (!isFinite(e) || !isFinite(x) || t.entry === '' || t.exit === '') return null
  return +((t.side === 'Short' ? e - x : x - e) * pv * q).toFixed(2)
}
export function calcR(t) {
  const pv = INSTRUMENTS[t.instr]?.pv ?? 1
  const risk = Math.abs(+t.entry - +t.stop) * pv * (+t.qty || 1)
  if (!risk || t.stop === '' || t.pnl === '') return null
  return +(+t.pnl / risk).toFixed(2)
}

export function stats(list) {
  const p = list.map(t => +t.pnl || 0)
  const n = p.length
  const wins = p.filter(x => x > 0), losses = p.filter(x => x < 0)
  const gw = wins.reduce((a, b) => a + b, 0), gl = Math.abs(losses.reduce((a, b) => a + b, 0))
  const total = p.reduce((a, b) => a + b, 0)
  const rs = list.map(t => t.r).filter(v => v !== '' && v != null && isFinite(+v)).map(Number)
  const sorted = [...list].sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')))
  let eq = 0, peak = 0, maxDD = 0, ws = 0, ls = 0, bw = 0, bl = 0
  const curve = [{ i: 0, label: sorted[0]?.date || '', v: 0 }]
  sorted.forEach((t, i) => {
    const v = +t.pnl || 0; eq += v; peak = Math.max(peak, eq); maxDD = Math.max(maxDD, peak - eq)
    if (v > 0) { ws++; ls = 0 } else if (v < 0) { ls++; ws = 0 } else { ws = 0; ls = 0 }
    bw = Math.max(bw, ws); bl = Math.max(bl, ls)
    curve.push({ i: i + 1, label: t.date, v: +eq.toFixed(2) })
  })
  return {
    n, total, winrate: n ? wins.length / n * 100 : 0,
    pf: gl ? gw / gl : gw ? Infinity : 0,
    avgWin: wins.length ? gw / wins.length : 0, avgLoss: losses.length ? -gl / losses.length : 0,
    avgR: rs.length ? rs.reduce((a, b) => a + b, 0) / rs.length : 0,
    expectancy: n ? total / n : 0, maxDD, bestStreak: bw, worstStreak: bl,
    best: n ? Math.max(...p) : 0, worst: n ? Math.min(...p) : 0, curve, wins: wins.length, losses: losses.length,
  }
}
const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0
const std = a => { if (a.length < 2) return 0; const m = mean(a); return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / (a.length - 1)) }
export function advanced(list) {
  const base = stats(list)
  const daily = {}; list.forEach(t => { daily[t.date] = (daily[t.date] || 0) + (+t.pnl || 0) })
  const d = Object.values(daily)                       // days with trades
  // Sharpe/Sortino over EVERY business day in the period (no-trade days count as 0)
  const keys = Object.keys(daily).sort(), all = []
  if (keys.length) for (let x = parseDay(keys[0]), end = parseDay(keys[keys.length - 1]); x <= end; x.setDate(x.getDate() + 1)) {
    if (x.getDay() === 0 || x.getDay() === 6) { const k = ymd(x); if (daily[k]) all.push(daily[k]); continue }
    all.push(daily[ymd(x)] || 0) }
  const am = mean(all), as = std(all), downside = Math.sqrt(mean(all.map(x => Math.min(x, 0) ** 2)))
  const sharpe = all.length > 5 && as ? am / as * Math.sqrt(252) : 0
  const sortino = all.length > 5 && downside ? am / downside * Math.sqrt(252) : 0
  const dm = mean(d), ds = std(d)
  const rs = list.map(t => t.r).filter(v => v !== '' && v != null && isFinite(+v)).map(Number)
  const sqn = rs.length > 1 && std(rs) ? Math.sqrt(Math.min(rs.length, 100)) * mean(rs) / std(rs) : 0
  const W = base.n ? base.wins / base.n : 0, payoff = base.avgLoss ? base.avgWin / Math.abs(base.avgLoss) : 0
  // Kelly in R units when R is filled on most trades, else in $
  const rW = rs.filter(x => x > 0), rL = rs.filter(x => x < 0)
  const useR = rs.length >= list.length * .7 && rW.length && rL.length
  const payoffR = useR ? mean(rW) / Math.abs(mean(rL)) : payoff
  const WR = useR ? rW.length / rs.length : W
  const kelly = payoffR ? WR - (1 - WR) / payoffR : 0
  // MAE / MFE: measured in R (maeR / mfeR) on new trades; older trades may still have them in $ (mae / mfe)
  const exUnit = list.some(t => +t.maeR > 0 || +t.mfeR > 0) ? 'R' : '$'
  const exOf = t => exUnit === 'R' ? { mae: +t.maeR || 0, mfe: +t.mfeR || 0, res: t.r !== '' && t.r != null && isFinite(+t.r) ? +t.r : null } : { mae: +t.mae || 0, mfe: +t.mfe || 0, res: +t.pnl || 0 }
  const withEx = list.filter(t => { const e = exOf(t); return e.mfe > 0 || e.mae > 0 })
  const maes = withEx.map(t => exOf(t).mae), mfes = withEx.map(t => exOf(t).mfe)
  const winners = withEx.filter(t => { const e = exOf(t); return e.res > 0 && e.mfe > 0 })
  const capture = winners.length ? mean(winners.map(t => { const e = exOf(t); return Math.min(1.5, e.res / e.mfe) })) * 100 : 0
  const losersMfe = withEx.filter(t => +t.pnl < 0)
  const holds = list.map(t => +t.holdMin).filter(x => x > 0)
  // underwater
  const under = []; let peak = 0
  base.curve.forEach(c => { peak = Math.max(peak, c.v); under.push({ i: c.i, dd: -(peak - c.v) }) })
  // R histogram
  const bins = {}; rs.forEach(r => { const b = Math.max(-3, Math.min(5, Math.round(r * 2) / 2)); bins[b] = (bins[b] || 0) + 1 })
  const hist = []; for (let b = -3; b <= 5; b += .5) hist.push({ name: (b > 0 ? '+' : '') + b + 'R', n: bins[b] || 0, neg: b < 0 })
  return { ...base, sharpe, sortino, sqn, kelly, halfKelly: kelly / 2, kellyUnit: useR ? 'R' : '$', payoff, sampleDays: all.length, calmar: base.maxDD ? base.total / base.maxDD : 0,
    recovery: base.maxDD ? base.total / base.maxDD : 0, dailyAvg: dm, dailyStd: ds, tradingDays: d.length,
    bestDay: d.length ? Math.max(...d) : 0, worstDay: d.length ? Math.min(...d) : 0, greenDays: d.filter(x => x > 0).length,
    avgMae: mean(maes), avgMfe: mean(mfes), exUnit, exOf, edgeRatio: mean(maes) ? mean(mfes) / mean(maes) : 0, capture, withEx, losersMfe,
    avgHold: mean(holds), under, hist, avgRtrade: mean(rs) }
}
export function tagStats(list) {
  const m = {}
  list.forEach(t => (t.tags || []).forEach(g => { (m[g] ||= []).push(t) }))
  return Object.entries(m).map(([name, ts]) => { const s = stats(ts); return { name, n: s.n, pnl: s.total, winrate: s.winrate, pf: s.pf, avgR: s.avgR, exp: s.expectancy } }).sort((a, b) => b.pnl - a.pnl)
}
export function groupSum(list, fn) {
  const m = {}
  list.forEach(t => { const k = fn(t) || '—'; (m[k] ||= { name: k, pnl: 0, n: 0, w: 0 }); m[k].pnl += +t.pnl || 0; m[k].n++; if (+t.pnl > 0) m[k].w++ })
  return Object.values(m)
}
export const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
export const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December']

export function downloadFile(name, text, type) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click()
}
export function parseCSV(s) {
  const rows = []; let r = [], c = '', q = false
  for (let i = 0; i < s.length; i++) { const ch = s[i]
    if (q) { if (ch === '"') { if (s[i + 1] === '"') { c += '"'; i++ } else q = false } else c += ch }
    else if (ch === '"') q = true
    else if (ch === ',') { r.push(c); c = '' }
    else if (ch === '\n') { r.push(c); rows.push(r); r = []; c = '' }
    else if (ch !== '\r') c += ch }
  if (c || r.length) { r.push(c); rows.push(r) }
  return rows
}
export function resizeImage(file, max = 800, q = 0.62) {
  return new Promise(res => {
    const img = new Image(), fr = new FileReader()
    fr.onload = () => { img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas')
      c.width = img.width * k; c.height = img.height * k; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
      res(c.toDataURL('image/jpeg', q)) }; img.src = fr.result }
    fr.readAsDataURL(file)
  })
}

// Real account state: balance, peak and liquidation threshold.
// ddType: 'intraday' trailing (follows every closed-trade high), 'eod' trailing (follows end-of-day highs), 'static'.
// Trailing thresholds stop rising once they reach the starting balance (common prop-firm rule).
export function accountState(a, trades) {
  const size = +a.size || 0, dd = +a.maxDD || 0, type = a.ddType || 'eod'
  const ts = [...trades].sort((x, y) => (x.date + (x.time || '')).localeCompare(y.date + (y.time || '')))
  let bal = size, peak = size, threshold = type === 'static' ? size - dd : size - dd, breached = false, lowBuffer = dd
  const byDay = {}
  ts.forEach((t, i) => {
    bal += +t.pnl || 0
    if (type === 'intraday') { peak = Math.max(peak, bal); threshold = Math.min(size, Math.max(threshold, peak - dd)) }
    const last = i === ts.length - 1 || ts[i + 1].date !== t.date
    if (bal <= threshold) breached = true
    lowBuffer = Math.min(lowBuffer, bal - threshold)
    if (last) { byDay[t.date] = bal; if (type === 'eod') { peak = Math.max(peak, bal); threshold = Math.min(size, Math.max(threshold, peak - dd)) } }
  })
  const profit = bal - size, buffer = bal - threshold
  return { balance: bal, profit, threshold, buffer, used: dd ? Math.max(0, Math.min(1, 1 - buffer / dd)) : 0,
    targetPct: +a.target ? profit / +a.target : 0, breached, lowBuffer, n: ts.length }
}

// ——— passed challenge → new funded account ———
const nowLocal = () => { const d = new Date(); return ymd(d) + 'T' + d.toTimeString().slice(0, 5) }
export const stampNow = nowLocal
export const passedAt = a => { const e = (a.events || []).find(e => e.type === 'passed'); return e ? (e.at || e.date + 'T23:59') : null }
// the funded account that continues a passed challenge (same rules, fresh balance)
export const fundedFrom = (a, date) => ({ id: uid(), name: a.name.replace(/\s*·?\s*(challenge|eval)$/i, '') + ' Funded', firm: a.firm, size: a.size, target: a.target, maxDD: a.maxDD,
  ddType: a.ddType, status: 'Funded', fromId: a.id, cost: '', bought: date, events: [] })
// balance for an account: its own trades, minus payouts withdrawn
export function currentState(a, trades) {
  const outs = (a.events || []).filter(e => e.type === 'payout' && +e.amount).map(e => ({ date: e.date, time: (e.at || '').slice(11) || '23:59', pnl: -Math.abs(+e.amount) }))
  const st = accountState(a, [...trades, ...outs])
  return { ...st, n: trades.length, traded: trades.reduce((s, t) => s + (+t.pnl || 0), 0), withdrawn: outs.reduce((s, o) => s - o.pnl, 0) }
}
// one-time migration of accounts that were passed under the old "phases in one account" model
export function splitPassedAccounts(accounts, trades) {
  let A = [...accounts], T = trades, changed = false
  for (const a of accounts) {
    const p = passedAt(a)
    if (!p || a.instant || a.fromId || a.status !== 'Funded' || A.some(x => x.fromId === a.id)) continue
    const f = fundedFrom(a, p.slice(0, 10))
    const addedPassed = !(a.events || []).find(e => e.type === 'passed')?.at && a.bought && p.slice(0, 10) <= a.bought   // logged already passed
    const isFunded = t => t.phase === 'Funded' || (t.phase !== 'Eval' && (addedPassed || (t.date + 'T' + (t.time || '00:00')) > p))
    const mineF = new Set(T.filter(t => (t.accountId === a.id || (!t.accountId && t.account === a.name)) && isFunded(t)).map(t => t.id))
    T = T.map(t => mineF.has(t.id) ? { ...t, accountId: f.id, account: f.name, phase: undefined } : t)
    const evs = a.events || []
    f.events = evs.filter(e => e.type === 'payout' || e.type === 'blown' || (e.type === 'fee' && e.note !== 'Activation fee' && (e.at || e.date + 'T23:59') > p))
    if (a.status === 'Blown' || evs.some(e => e.type === 'blown' && e.phase === 'Funded')) f.status = 'Blown'
    const keep = evs.filter(e => !f.events.includes(e))
    A = A.map(x => x.id === a.id ? { ...a, status: 'Passed', events: keep } : x); A.push(f); changed = true
  }
  return { accounts: A, trades: T, changed }
}
