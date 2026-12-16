// Runs the strategy lab off the main thread: decode bars, backtest, sweep, prop Monte Carlo.
import { marketStats, compile, parseCSV, packDays, report, series, sweep, unpackDays, dayBlocks, dailyPnl } from './stratEngine'
import { migrate, simulate } from './simEngine'

const cache = new Map()   // key → series
const slim = t => ({ day: t.day, t: t.t, min: t.min, side: t.side, entry: t.entry, stop: t.stop, target: t.target, exit: t.exit, qty: t.qty, bars: t.bars, why: t.why, pnl: +t.pnl.toFixed(2), r: +t.r.toFixed(3), tag: t.tag })

self.onmessage = e => {
  const { id, type } = e.data
  try {
    let out
    if (type === 'csv') {
      const { bars, tf } = parseCSV(e.data.text, e.data.opts), rows = packDays(bars, e.data.sym)
      out = { tf, n: bars.length, rows, from: rows[0]?.d, to: rows[rows.length - 1]?.d }
    } else if (type === 'load') {
      const S = series(unpackDays(e.data.rows, e.data.sym)); cache.set(e.data.key, S); out = { n: S.n, days: S.days.length, from: S.days[0], to: S.days[S.days.length - 1] }
    } else if (type === 'report') {
      const S = cache.get(e.data.key); if (!S) throw new Error('load bars first')
      const t0 = performance.now(), r = report(S, compile(e.data.code), e.data.params, e.data.cfg, e.data.sym, e.data.attempts || 1)
      out = { ...r, trades: r.trades.map(slim), daily: dailyPnl(r.trades), blocks: dayBlocks(r.trades), ms: Math.round(performance.now() - t0) }
    } else if (type === 'sweep') {
      const S = cache.get(e.data.key); if (!S) throw new Error('load bars first')
      out = sweep(S, compile(e.data.code), e.data.grid, e.data.cfg, e.data.sym)
    } else if (type === 'prop') {
      const c = migrate({ ...e.data.config, source: 'journal', eScale: e.data.scale || 1, fScale: e.data.scale || 1 })
      const r = simulate(c, e.data.blocks, { sims: 3000 })
      out = { pPass: r.pPass, pBlow: r.pBlow, pPayout: r.pPayout, pPayGivenPass: r.pPayGivenPass, avgDays: r.avgDays, evAttempt: r.evAttempt, avgPayout: r.avgPayout, daysToPayout: r.daysToPayout, costPerPayout: r.costPerPayout, fee: c.fee }
    } else if (type === 'mstats') {
      const S = cache.get(e.data.key); if (!S) throw new Error('load bars first'); out = marketStats(S, e.data.opts)
    } else if (type === 'drop') { cache.delete(e.data.key); out = true }
    self.postMessage({ id, ok: true, out })
  } catch (err) { self.postMessage({ id, ok: false, err: String(err && err.message || err) }) }
}
