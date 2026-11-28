import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { Bar, BarChart, CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { C } from './theme'
import { Tile, fadeUp } from './ui'
import { money, plain, stats } from './utils'

const D = {
  target: 9000, maxDD: 4500, ddType: 'eod', dailyLimit: 0, hardDaily: false, minDays: 0, consistency: 0, maxDays: 60, fee: 165,
  fDD: 4500, fDdType: 'eod', fDailyLimit: 0, payoutAt: 3000, fMinDays: 5, fConsistency: 0, split: 90, payoutCap: 0, activation: 0, fMaxDays: 90,
  source: 'params', winrate: 45, rr: 2, risk: 450, perDay: 2, scale: 1, budget: 1000, sims: 3000,
}
const DD_TYPES = [['eod', 'Trailing EOD'], ['intraday', 'Trailing intraday'], ['static', 'Static']]
const PKEY = 'qtf-sim-presets'

// One phase (evaluation or funded). Returns outcome, days used, profit, best day.
function phase(r, nextDay, keepPath) {
  let eq = 0, peak = 0, thr = -r.dd, d = 0, best = 0, res = null
  const path = keepPath ? [0] : null
  while (!res && d < r.maxDays) {
    d++; let day = 0
    for (const p of nextDay()) {
      eq += p; day += p
      if (r.type === 'intraday') { peak = Math.max(peak, eq); thr = Math.min(0, Math.max(thr, peak - r.dd)) }
      if (eq <= thr) { res = 'blow'; break }
      if (r.daily && day <= -r.daily) { if (r.hardDaily) res = 'blow'; break }
    }
    best = Math.max(best, day)
    if (!res && r.type === 'eod') { peak = Math.max(peak, eq); thr = Math.min(0, Math.max(thr, peak - r.dd)) }
    if (!res && eq >= r.goal && d >= r.minDays && (!r.cons || best <= eq * r.cons / 100)) res = 'pass'
    if (path) path.push(Math.round(eq))
  }
  return { res: res || 'timeout', days: d, profit: eq, path }
}

function run(c, trades) {
  const days = {}; trades.forEach(t => { (days[t.date] ||= []).push(t) })
  const dayBlocks = Object.values(days).map(ts => ts.sort((a, b) => (a.time || '').localeCompare(b.time || '')).map(t => (+t.pnl || 0) * c.scale))
  const rnd = Math.random
  const nextDay = c.source === 'journal' && dayBlocks.length
    ? () => dayBlocks[Math.floor(rnd() * dayBlocks.length)]           // block bootstrap: whole real days keep intraday clustering
    : () => Array.from({ length: c.perDay }, () => rnd() < c.winrate / 100 ? c.risk * c.rr : -c.risk)
  const ev = { dd: c.maxDD, type: c.ddType, daily: c.dailyLimit, hardDaily: c.hardDaily, goal: c.target, minDays: c.minDays, cons: c.consistency, maxDays: c.maxDays }
  const fu = { dd: c.fDD, type: c.fDdType, daily: c.fDailyLimit, hardDaily: c.hardDaily, goal: c.payoutAt, minDays: c.fMinDays, cons: c.fConsistency, maxDays: c.fMaxDays }
  let pass = 0, blow = 0, payouts = 0, payoutSum = 0; const passDays = [], paths = []; const KEEP = 40
  for (let s = 0; s < c.sims; s++) {
    const e = phase(ev, nextDay, s < KEEP)
    if (s < KEEP) paths.push({ path: e.path, res: e.res })
    if (e.res === 'pass') {
      pass++; passDays.push(e.days)
      const f = phase(fu, nextDay, false)
      if (f.res === 'pass') { payouts++; const amt = f.profit * c.split / 100; payoutSum += c.payoutCap ? Math.min(c.payoutCap, amt) : amt }
    } else if (e.res === 'blow') blow++
  }
  const n = c.sims, pPass = pass / n, pPayGivenPass = pass ? payouts / pass : 0, pPayout = payouts / n
  const avgPayout = payouts ? payoutSum / payouts : 0
  const evAttempt = pPayout * avgPayout - c.fee - pPass * c.activation
  const attempts = Math.max(0, Math.floor(c.budget / c.fee))
  const hist = {}; passDays.forEach(x => { const b = Math.ceil(x / 5) * 5; hist[b] = (hist[b] || 0) + 1 })
  const len = Math.max(...paths.map(x => x.path.length))
  return {
    pPass, pBlow: blow / n, pTimeout: 1 - pPass - blow / n, avgDays: passDays.length ? passDays.reduce((a, b) => a + b, 0) / passDays.length : 0,
    pPayGivenPass, pPayout, avgPayout, evAttempt, attempts, evBudget: attempts * evAttempt,
    pAnyPayout: 1 - Math.pow(1 - pPayout, attempts), costPerPayout: pPayout ? (c.fee + pPass * c.activation) / pPayout : Infinity,
    dh: Object.entries(hist).map(([k, v]) => ({ name: k + 'd', n: v, k: +k })).sort((a, b) => a.k - b.k),
    chart: Array.from({ length: len }, (_, i) => { const o = { d: i }; paths.forEach((x, j) => { o['p' + j] = x.path[Math.min(i, x.path.length - 1)] }); return o }), paths,
  }
}

export default function Simulator({ trades }) {
  const [c, setC] = useState(() => { try { return { ...D, ...JSON.parse(localStorage.getItem('qtf-sim')) } } catch { return D } })
  const [presets, setPresets] = useState(() => { try { return JSON.parse(localStorage.getItem(PKEY)) || {} } catch { return {} } })
  const [r, setR] = useState(null)
  const js = useMemo(() => stats(trades), [trades])
  const set = (k, v) => setC(p => ({ ...p, [k]: v }))
  const go = () => { try { localStorage.setItem('qtf-sim', JSON.stringify(c)) } catch {} setR(run(c, trades)) }
  const savePreset = () => { const name = prompt('Preset name (e.g. "Topstep 150K")'); if (!name) return; const { source, winrate, rr, risk, perDay, scale, sims, budget, ...rules } = c; const p = { ...presets, [name]: rules }; setPresets(p); localStorage.setItem(PKEY, JSON.stringify(p)) }
  const delPreset = name => { const p = { ...presets }; delete p[name]; setPresets(p); localStorage.setItem(PKEY, JSON.stringify(p)) }
  const fromJournal = () => { if (js.n) setC(p => ({ ...p, winrate: +js.winrate.toFixed(1), rr: +(js.avgLoss ? js.avgWin / Math.abs(js.avgLoss) : 2).toFixed(2), risk: Math.round(Math.abs(js.avgLoss) || p.risk), perDay: Math.max(1, Math.round(js.n / Math.max(1, new Set(trades.map(t => t.date)).size))) })) }
  const N = (k, l, st = 1) => <div><label>{l}</label><input className="inp" type="number" step={st} value={c[k]} onChange={e => set(k, +e.target.value)} /></div>
  const S = (k, l, opts) => <div><label>{l}</label><select className="sel" value={String(c[k])} onChange={e => set(k, e.target.value === 'true' ? true : e.target.value === 'false' ? false : e.target.value)}>{opts.map(([v, t]) => <option key={v} value={String(v)}>{t}</option>)}</select></div>
  const Sec = ({ t }) => <div className="full" style={{ borderTop: '1px solid var(--line)', paddingTop: 12, marginTop: 4, fontSize: 12, fontWeight: 600 }}>{t}</div>
  const pct = v => (v * 100).toFixed(1) + '%'
  return (
    <div className="grid" style={{ gridTemplateColumns: 'minmax(300px,400px) 1fr', alignItems: 'start' }}>
      <motion.div className="card" {...fadeUp(0)}>
        <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
          <select className="sel" value="" onChange={e => e.target.value && setC(p => ({ ...p, ...presets[e.target.value] }))}><option value="">Load preset…</option>{Object.keys(presets).map(k => <option key={k}>{k}</option>)}</select>
          <button className="btn sm" onClick={savePreset}>Save preset</button></div>
        {Object.keys(presets).length > 0 && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>{Object.keys(presets).map(k => <span key={k} className="tag">{k} <a style={{ cursor: 'pointer', marginLeft: 4, color: 'var(--mut)' }} onClick={() => confirm(`Delete preset "${k}"?`) && delPreset(k)}>×</a></span>)}</div>}
        <div className="form">
          <Sec t="1 · Evaluation rules" />
          {N('target', 'Profit target $', 100)}{N('maxDD', 'Max drawdown $', 100)}
          {S('ddType', 'Drawdown type', DD_TYPES)}{N('dailyLimit', 'Daily loss limit $ (0 = off)', 50)}
          {S('hardDaily', 'Hitting daily limit', [[false, 'Stops the day'], [true, 'Fails the account']])}{N('minDays', 'Min trading days')}
          {N('consistency', 'Consistency: best day ≤ % of profit (0 = off)')}{N('maxDays', 'Max days to pass')}
          <Sec t="2 · Funded → first payout" />
          {N('payoutAt', 'Profit needed for payout $', 100)}{N('fDD', 'Funded max drawdown $', 100)}
          {S('fDdType', 'Funded drawdown type', DD_TYPES)}{N('fDailyLimit', 'Funded daily limit $', 50)}
          {N('fMinDays', 'Min funded days')}{N('fConsistency', 'Funded consistency %')}
          {N('split', 'Profit split %')}{N('payoutCap', 'Payout cap $ (0 = none)', 100)}
          <Sec t="3 · Your trading" />
          <div className="full"><div className="seg">{[['params', 'Parameters'], ['journal', 'Replay my journal days']].map(([k, l]) => <button key={k} style={{ background: c.source === k ? 'rgba(255,255,255,.14)' : undefined, color: c.source === k ? '#fff' : undefined }} onClick={() => set('source', k)}>{l}</button>)}</div></div>
          {c.source === 'params' ? <>{N('winrate', 'Win rate %', .5)}{N('rr', 'Avg win / avg loss', .1)}{N('risk', 'Risk per trade $', 25)}{N('perDay', 'Trades per day')}
            <div className="full"><button className="btn sm" onClick={fromJournal}>↧ Fill from journal ({js.n} trades)</button></div></>
            : <>{N('scale', 'Size multiplier', .1)}<div className="full note">Whole trading days are resampled from your {new Set(trades.map(t => t.date)).size} real days, so streaks and overtrading days stay realistic. Uses the period selected at the top.</div></>}
          <Sec t="4 · Budget" />
          {N('fee', 'Cost per evaluation $', 5)}{N('activation', 'Activation fee on pass $', 5)}{N('budget', 'Budget $', 50)}{N('sims', 'Simulations', 500)}
        </div>
        <button className="btn primary" style={{ width: '100%', marginTop: 16 }} onClick={go}>▶ Run simulation</button>
        <div className="note" style={{ marginTop: 10 }}>Enter your firm's current rules — they change often. Closed-trade P&L only: intraday open drawdown isn't modelled, so real breach odds are somewhat higher.</div>
      </motion.div>

      <div>
        {!r ? <div className="card empty">Set the parameters and run the simulation to see pass odds, payout odds and the real EV of your budget.</div> : <>
          <div className="grid g4">
            <Tile i={0} label="Pass evaluation" value={r.pPass * 100} fmt={v => v.toFixed(1) + '%'} color={r.pPass > .5 ? 'pos' : r.pPass < .25 ? 'neg' : ''} sub={`blow ${pct(r.pBlow)} · timeout ${pct(Math.max(0, r.pTimeout))}`} />
            <Tile i={1} label="Payout after pass" value={r.pPayGivenPass * 100} fmt={v => v.toFixed(1) + '%'} color={r.pPayGivenPass > .5 ? 'pos' : 'neg'} sub="funded survives to first payout" />
            <Tile i={2} label="Eval → payout" value={r.pPayout * 100} fmt={v => v.toFixed(1) + '%'} sub={`avg payout ${plain(r.avgPayout)}`} />
            <Tile i={3} label="EV per attempt" value={r.evAttempt} fmt={v => money(v)} color={r.evAttempt >= 0 ? 'pos' : 'neg'} sub={`fee ${plain(c.fee)}${c.activation ? ` + activation ${plain(c.activation)}` : ''}`} />
          </div>
          <div className="grid g4 mt">
            <Tile i={4} label="Cost per payout" value={isFinite(r.costPerPayout) ? r.costPerPayout : 0} fmt={v => isFinite(r.costPerPayout) ? plain(v) : '∞'} sub="fees spent per payout received" />
            <Tile i={5} label={`≥1 payout with ${plain(c.budget)}`} value={r.pAnyPayout * 100} fmt={v => v.toFixed(1) + '%'} sub={`${r.attempts} attempts`} />
            <Tile i={6} label="Budget EV" value={r.evBudget} fmt={v => money(v)} color={r.evBudget >= 0 ? 'pos' : 'neg'} sub="first payouts only" />
            <Tile i={7} label="Avg days to pass" value={r.avgDays} fmt={v => v.toFixed(1)} sub="among passed" />
          </div>
          <motion.div className="card mt" {...fadeUp(8)}><h3>40 evaluation paths</h3>
            <ResponsiveContainer width="100%" height={300}><LineChart data={r.chart}><CartesianGrid stroke={C.grid} vertical={false} />
              <XAxis dataKey="d" stroke={C.axis} fontSize={10} tickLine={false} axisLine={false} /><YAxis stroke={C.axis} fontSize={10} tickLine={false} axisLine={false} width={55} tickFormatter={v => plain(v)} />
              <ReferenceLine y={c.target} stroke={C.win} strokeDasharray="5 4" label={{ value: 'target', fill: C.win, fontSize: 11, position: 'insideTopLeft' }} />
              <ReferenceLine y={-c.maxDD} stroke={C.loss} strokeDasharray="5 4" label={{ value: c.ddType === 'static' ? 'drawdown' : 'starting drawdown', fill: C.loss, fontSize: 11, position: 'insideBottomLeft' }} />
              {r.paths.map((x, j) => <Line key={j} type="linear" dataKey={'p' + j} dot={false} strokeWidth={1.3} animationDuration={1500} stroke={x.res === 'pass' ? C.win : x.res === 'blow' ? C.loss : C.mut} strokeOpacity={.55} />)}
            </LineChart></ResponsiveContainer></motion.div>
          {r.dh.length > 0 && <motion.div className="card mt" {...fadeUp(9)}><h3>Days to pass</h3>
            <ResponsiveContainer width="100%" height={170}><BarChart data={r.dh}><XAxis dataKey="name" stroke={C.axis} fontSize={10} tickLine={false} axisLine={false} /><YAxis stroke={C.axis} fontSize={10} tickLine={false} axisLine={false} width={35} />
              <Tooltip cursor={{ fill: 'rgba(255,255,255,.04)' }} contentStyle={{ background: '#18181b', border: '1px solid #2a2a30', borderRadius: 10 }} /><Bar dataKey="n" fill={C.win} radius={[6, 6, 0, 0]} animationDuration={900} /></BarChart></ResponsiveContainer></motion.div>}
        </>}
      </div>
    </div>)
}
