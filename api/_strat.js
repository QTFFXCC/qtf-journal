// Strategy-lab tools for the MCP connector — only for the lab owner's AI link (checked in the database by strat_api).
import { SB, KEY } from './_ai.js'
import { DEFAULT_CFG, TEMPLATE, compile, dailyPnl, marketStats, report, series, sweep, unpackDays } from '../src/stratEngine.js'

async function api(token, action, p = {}) {
  const r = await fetch(`${SB}/rest/v1/rpc/strat_api`, { method: 'POST', headers: { apikey: KEY, authorization: 'Bearer ' + KEY, 'content-type': 'application/json' },
    body: JSON.stringify({ p_secret: process.env.NOTIFY_SECRET, p_token: token, p_action: action, p }) })
  if (!r.ok) { console.error('strat_api', action, r.status, (await r.text()).slice(0, 200)); throw new Error('database call failed') }
  const j = await r.json(); if (j && j.error) throw Object.assign(new Error(j.error), { code: -32001 }); return j
}
export async function labEnabled(token) { try { await api(token, 'coverage'); return true } catch { return false } }

const CODE_DOC = TEMPLATE.split('\n').filter(l => l.startsWith('//')).join('\n')
const ID = { type: 'string', description: 'strategy id (uuid) from list_strategies' }, DATE = { type: 'string', description: 'YYYY-MM-DD' }
const CFG = { type: 'object', description: 'backtest settings: risk ($ per trade), sizing ("risk" | "fixed"), qty, fee ($ per contract round turn, default by symbol), slip (ticks per side on market/stop fills), flat ("HH:MM" NY time to close everything), maxPerDay, isSplit (in-sample share, default 0.7), from, to' }
export const LAB_TOOLS = [
  { name: 'data_coverage', description: 'Which historical bars are loaded in the strategy lab: symbol, timeframe (minutes), first/last trading day, days, bars.', inputSchema: { type: 'object', properties: {} }, ro: true },
  { name: 'list_strategies', description: 'All strategies in the lab with status (idea/testing/paper/live/killed), number of variations tried, kill criteria, linked journal setup code and the summary of their last backtest.', inputSchema: { type: 'object', properties: {} }, ro: true },
  { name: 'get_strategy', description: 'One strategy with its full JavaScript code, params, backtest settings and notes.', inputSchema: { type: 'object', properties: { id: ID }, required: ['id'] }, ro: true },
  { name: 'save_strategy', description: 'Create (omit id) or update a strategy. Every change of code or params counts as one more variation tried, which raises the Sharpe bar — do not tweak blindly. Before writing code, pin down every rule with the trader and fill `kill` (the result that makes him drop it) BEFORE the first test. Code contract:\n' + CODE_DOC + '\nDefine `const params = {...}`, optional `function init(b, p, h)` returning precomputed series, and `function onBar(i, b, p, h, s, pos)`. Indicators must only use data up to bar i.',
    inputSchema: { type: 'object', properties: { id: ID, name: { type: 'string' }, sym: { type: 'string', description: 'NQ, MNQ, ES, MES, GC, MGC, XAUUSD…' }, tf: { type: 'integer', description: 'bar size in minutes; must match loaded data' }, code: { type: 'string' }, params: { type: 'object' }, cfg: CFG, status: { type: 'string', enum: ['idea', 'testing', 'paper', 'live', 'killed'] }, notes: { type: 'string', description: 'why it should work: risk premium, behaviour or structure' }, kill: { type: 'string' }, setup: { type: 'string', description: 'journal setup code (e.g. T1+M2+I1) to compare with live trades' } } } },
  { name: 'run_backtest', description: 'Backtest a saved strategy on the loaded bars. Returns a verdict (6 checks: sample, P(EV>0), out-of-sample EV, 2× costs, shuffled-data test, Sharpe vs the luck bar for the variations tried), stats for the whole period, in-sample, out-of-sample, 2× costs and shuffled data, breakdowns by hour/weekday/side/exit, and the last trades. Saves the result to the strategy so the trader sees it in the app. Judge by the out-of-sample row, not the whole period.',
    inputSchema: { type: 'object', properties: { id: ID, params: { type: 'object', description: 'temporary param overrides (not saved)' }, cfg: CFG, from: DATE, to: DATE } } },
  { name: 'run_sweep', description: 'Try every combination of array-valued params (e.g. {"rr":[1,2,3],"orEnd":["09:45","10:00"]}, max 300). Returns in-sample vs out-of-sample EV/Sharpe per combination and their correlation. A correlation near zero or negative means the best in-sample setting is luck. Every combination is added to the variations-tried count.',
    inputSchema: { type: 'object', properties: { id: ID, grid: { type: 'object' }, cfg: CFG, from: DATE, to: DATE }, required: ['id', 'grid'] } },
]
LAB_TOOLS.push({ name: 'market_stats', description: 'Market statistics from the loaded 1-minute bars (New York time): which hour makes the day high/low (probabilities), which weekday makes the week high/low, both split by season/month/year/weekday; seasonality (average range, range %, daily ATR 14, average day return, % green days) by month and year; sessions (Asia 18–02, London 02–08, NY AM 08–12, NY PM 12–17: which makes the day high/low, how each later session takes the earlier one\'s high/low); opening levels 18:00/00:00/08:30/09:30 (close above, retest after 10:00, revisit and close side given price above/below at 09:30); and for chosen NY hours (default 8, 9, 10) what happens to that hour\'s high/low later in the session (taken out, both, neither, equals the day extreme, closes back after a one-sided sweep). session: "full" (18:00–17:00) or "rth" (09:30–16:00). Frequencies, not forecasts.',
  inputSchema: { type: 'object', properties: { sym: { type: 'string', description: 'XAUUSD, XAGUSD, USA100…' }, session: { type: 'string', enum: ['full', 'rth'] }, group: { type: 'string', enum: ['season', 'month', 'year', 'dow'] }, hours: { type: 'array', items: { type: 'integer' } }, from: DATE, to: DATE }, required: ['sym'] }, ro: true })
export const LAB_NAMES = LAB_TOOLS.map(t => t.name)

async function loadSeries(token, s, cfg) {
  const cov = (await api(token, 'coverage')).find(c => c.sym === s.sym && +c.tf === +s.tf)
  if (!cov) throw Object.assign(new Error(`no ${s.sym} ${s.tf}m bars loaded — upload them in Strategies → Data`), { code: -32602 })
  const lo = cfg.from && cfg.from > cov.from ? cfg.from : cov.from, hi = cfg.to && cfg.to < cov.to ? cfg.to : cov.to, years = []
  for (let y = +lo.slice(0, 4); y <= +hi.slice(0, 4); y++) years.push(y)
  // one request per year (≈6 MB each) in parallel: a single multi-year request would hit the database statement timeout
  const parts = await Promise.all(years.map(y => api(token, 'bars', { sym: s.sym, tf: s.tf, from: y === +lo.slice(0, 4) ? lo : `${y}-01-01`, to: y === +hi.slice(0, 4) ? hi : `${y}-12-31` })))
  const rows = parts.flat()
  if (!rows.length) throw Object.assign(new Error(`no ${s.sym} ${s.tf}m bars loaded for that range — upload them in Strategies → Data`), { code: -32602 })
  return series(unpackDays(rows, s.sym))
}
const strip = x => x && Object.fromEntries(Object.entries(x).filter(([k]) => !['curve', 'byMonth'].includes(k)))
const r3 = o => JSON.parse(JSON.stringify(o, (k, v) => typeof v === 'number' ? +v.toFixed(3) : v))

export async function runLab(token, name, a) {
  switch (name) {
    case 'data_coverage': return api(token, 'coverage')
    case 'list_strategies': return api(token, 'list')
    case 'get_strategy': return api(token, 'get', { id: a.id })
    case 'save_strategy': { const s = await api(token, 'save', { ...a, cfg: a.cfg ? { ...DEFAULT_CFG, ...a.cfg } : undefined }); return { saved: true, id: s.id, attempts: s.attempts, name: s.name } }
    case 'run_backtest': {
      const s = await api(token, 'get', { id: a.id }); if (!s) throw Object.assign(new Error('strategy not found'), { code: -32602 })
      const cfg = { ...DEFAULT_CFG, ...(s.cfg || {}), ...(a.cfg || {}), ...(a.from ? { from: a.from } : {}), ...(a.to ? { to: a.to } : {}) }
      const S = await loadSeries(token, s, cfg), r = report(S, compile(s.code), { ...(s.params || {}), ...(a.params || {}) }, cfg, s.sym, s.attempts || 1)
      const sum = { all: strip(r.all), is: r.is, oos: r.oos, x2: r.x2, rnd: r.rnd }
      if (!a.params) await api(token, 'result', { id: s.id, last: { at: new Date().toISOString(), range: r.range, cut: r.cut, all: { ...sum.all, byHour: undefined, byDow: undefined, byExit: undefined, bySide: undefined }, oos: r.oos, x2: r.x2, rnd: r.rnd, verdict: { label: r.verdict.label, passed: r.verdict.passed }, daily: dailyPnl(r.trades), cfg, by: 'claude' } })
      return r3({ strategy: s.name, sym: s.sym, tf: s.tf, range: r.range, outOfSampleFrom: r.cut, variationsTried: s.attempts, verdict: r.verdict, ...sum,
        lastTrades: r.trades.slice(-25).map(t => ({ day: t.day, nyMin: t.min, side: t.side, entry: t.entry, stop: t.stop, target: t.target, exit: t.exit, qty: t.qty, r: t.r, pnl: t.pnl, why: t.why })), saved: !a.params })
    }
    case 'market_stats': {
      const S = await loadSeries(token, { sym: a.sym, tf: 1 }, { from: a.from, to: a.to })
      return r3(marketStats(S, { session: a.session || 'full', group: a.group || 'season', hours: a.hours || [8, 9, 10], from: a.from, to: a.to }))
    }
    case 'run_sweep': {
      const s = await api(token, 'get', { id: a.id }); if (!s) throw Object.assign(new Error('strategy not found'), { code: -32602 })
      const cfg = { ...DEFAULT_CFG, ...(s.cfg || {}), ...(a.cfg || {}), ...(a.from ? { from: a.from } : {}), ...(a.to ? { to: a.to } : {}) }
      const S = await loadSeries(token, s, cfg), out = sweep(S, compile(s.code), { ...(s.params || {}), ...(a.grid || {}) }, cfg, s.sym)
      await api(token, 'result', { id: s.id, add: Math.max(0, out.tried - 1) })
      return r3({ tried: out.tried, correlationISvsOOS: out.corr, outOfSampleFrom: out.cut, top: out.rows.slice(0, 20), note: 'rows sorted by in-sample Sharpe; trust settings whose out-of-sample numbers hold up and whose neighbours look similar' })
    }
  }
  throw Object.assign(new Error('unknown tool'), { code: -32602 })
}
