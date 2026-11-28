import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { C } from './theme'
import { NumInput, Tile, fadeUp } from './ui'
import { dayBlocksOf, findAlpha, migrate, simulate } from './simEngine'
import { money, plain, stats } from './utils'

const DD_TYPES = [['eod', 'Trailing EOD'], ['intraday', 'Trailing intraday'], ['static', 'Static']]
const PKEY = 'qtf-sim-presets'
const RULE_KEYS = ['target', 'maxDD', 'ddType', 'dailyLimit', 'hardDaily', 'minDays', 'consistency', 'maxDays', 'fee', 'fDD', 'fDdType', 'fDailyLimit', 'fHardDaily', 'payoutAt', 'fMinDays', 'fConsistency', 'split', 'payoutCap', 'payoutMode', 'activation', 'fMaxDays']
const pct = v => (v * 100).toFixed(1) + '%'
const tip = { contentStyle: { background: 'rgba(24,24,27,.92)', border: '1px solid rgba(255,255,255,.16)', borderRadius: 10, fontSize: 12 }, cursor: { fill: 'rgba(255,255,255,.04)' } }

function Num({ c, set, k, label, min = 0, max }) { return <div><label>{label}</label><NumInput min={min} max={max} value={c[k]} onChange={v => set(k, v)} /></div> }
function Pick({ c, set, k, label, opts }) {
  return <div><label>{label}</label><select className="sel" value={String(c[k])} onChange={e => set(k, e.target.value === 'true' ? true : e.target.value === 'false' ? false : e.target.value)}>
    {opts.map(([v, t]) => <option key={String(v)} value={String(v)}>{t}</option>)}</select></div>
}
const Sec = ({ t, sub }) => <div className="full" style={{ borderTop: '1px solid var(--line)', paddingTop: 12, marginTop: 4 }}><div style={{ fontSize: 13, fontWeight: 600 }}>{t}</div>{sub && <div className="note">{sub}</div>}</div>

function Alpha({ a, c, apply }) {
  const { base, eBest, fBest, bestRun, journal } = a
  const lbl = (k, v) => journal ? `×${v[k + 'Scale']}` : `$${v[k + 'Risk']}`
  const cur = k => journal ? `×${c[k + 'Scale']}` : `$${c[k + 'Risk']}`
  const gain = bestRun.evAttempt - base.evAttempt
  const items = []
  if (a.eOver) items.push(`Your challenge sizing ${cur('e')} breaks the safety limit (${a.limitNote}) — it's a coin-flip on the account.`)
  if (a.fOver) items.push(`Your funded sizing ${cur('f')} breaks the safety limit (${a.limitNote}) — one bad trade ends the account.`)
  items.push(eBest.m === 1 ? `Challenge sizing ${cur('e')} is already about optimal (pass ${pct(eBest.pPass)}).`
    : `Challenge: use ${lbl('e', eBest.v)} instead of ${cur('e')} per trade → pass ${pct(eBest.pPass)} (now ${pct(a.eS.find(x => x.m === 1).pPass)}).`)
  items.push(fBest.m === 1 ? `Funded sizing ${cur('f')} is already about optimal (reach payout ${pct(fBest.pPay)}).`
    : `Funded: use ${lbl('f', fBest.v)} instead of ${cur('f')} → reach first payout ${pct(fBest.pPay)} of the time (now ${pct(a.fS.find(x => x.m === 1).pPay)}).`)
  if (!journal && a.perDay) { const b = a.perDay.reduce((x, y) => y.ev > x.ev ? y : x); items.push(b.n === Math.round(c.ePerDay) ? `${b.n} trade(s) per day is the best of 1–4.` : `${b.n} trade(s) per day beats your ${c.ePerDay}: EV ${money(b.ev)} vs ${money(a.perDay.find(x => x.n === Math.round(c.ePerDay))?.ev ?? base.evAttempt)} per attempt — only if your extra trades keep the same win rate and RR.`) }
  if (!journal && a.levers) { const top = [...a.levers.slice(0, 2)].sort((x, y) => y.d - x.d)[0]; items.push(`Biggest lever: ${top.l.toLowerCase()} adds ${money(top.d)} EV per attempt. Losing 5 pp of win rate costs ${money(a.levers[2].d)}.`) }
  if (!journal) items.push(a.breakeven == null ? 'No win rate makes this challenge profitable with these rules and RR.' : `Break-even win rate at ${c.rr}:1 is ${a.breakeven.toFixed(1)}% — you are ${(c.winrate - a.breakeven) >= 0 ? (c.winrate - a.breakeven).toFixed(1) + ' pp above' : (a.breakeven - c.winrate).toFixed(1) + ' pp below'} it.`)
  const ms = [...new Set([...a.eS, ...a.fS].map(x => x.m))].sort((x, y) => x - y)
  const chart = ms.map(m => ({ m: '×' + m, challenge: a.eS.find(x => x.m === m) ? Math.round(a.eS.find(x => x.m === m).ev) : null, funded: a.fS.find(x => x.m === m) ? Math.round(a.fS.find(x => x.m === m).ev) : null }))
  const leverData = !journal && a.levers ? [...a.levers, ...(a.perDay || []).map(x => ({ l: `${x.n} trade${x.n > 1 ? 's' : ''}/day`, d: x.ev - base.evAttempt }))] : []
  return <motion.div className="card mt" {...fadeUp(10)} style={{ borderColor: 'rgba(74,222,128,.28)' }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
      <h3 style={{ margin: 0, color: 'var(--tx)', fontSize: 15, fontWeight: 600 }}>Alpha — what to change</h3>
      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
        <span className="note">Same random paths: EV per attempt now {money(base.evAttempt)} → optimal <b className={bestRun.evAttempt >= 0 ? 'pos' : 'neg'}>{money(bestRun.evAttempt)}</b> ({money(gain)})</span>
        {(eBest.m !== 1 || fBest.m !== 1) && <button className="btn primary sm" onClick={() => apply({ ...eBest.v, ...fBest.v })}>Apply optimal sizing</button>}</div></div>
    <div style={{ display: 'grid', gap: 8 }}>{items.map((t, i) => <motion.div key={i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * .06 }} style={{ display: 'flex', gap: 10, fontSize: 14 }}><span style={{ color: C.win }}>→</span><span>{t}</span></motion.div>)}</div>
    <div className="grid g2 mt">
      <div><div className="note" style={{ marginBottom: 6 }}>EV per attempt vs sizing (× your current {journal ? 'size multiplier' : 'risk'})</div>
        <ResponsiveContainer width="100%" height={220}><LineChart data={chart}><CartesianGrid stroke={C.grid} vertical={false} />
          <XAxis dataKey="m" stroke={C.axis} fontSize={10} tickLine={false} axisLine={false} /><YAxis stroke={C.axis} fontSize={10} tickLine={false} axisLine={false} width={55} tickFormatter={v => plain(v)} />
          <ReferenceLine y={0} stroke="rgba(255,255,255,.2)" /><Tooltip {...tip} formatter={v => money(v)} /><Legend wrapperStyle={{ fontSize: 12 }} />
          <Line connectNulls dataKey="challenge" name="Challenge sizing" stroke="#e4e4e7" strokeWidth={2} dot={{ r: 3 }} animationDuration={900} />
          <Line connectNulls dataKey="funded" name="Funded sizing" stroke={C.win} strokeWidth={2} dot={{ r: 3 }} animationDuration={900} /></LineChart></ResponsiveContainer></div>
      {!journal && a.levers ? <div><div className="note" style={{ marginBottom: 10 }}>What moves EV per attempt (vs now)</div>
        <div style={{ display: 'grid', gap: 9 }}>{leverData.map((x, i) => { const mx = Math.max(1, ...leverData.map(y => Math.abs(y.d)))
          return <div key={i} style={{ display: 'grid', gridTemplateColumns: '120px 1fr 80px', alignItems: 'center', gap: 10, fontSize: 13 }}>
            <span className="note" style={{ fontSize: 12 }}>{x.l}</span>
            <div style={{ position: 'relative', height: 8, background: 'rgba(255,255,255,.06)', borderRadius: 6 }}>
              <div style={{ position: 'absolute', left: '50%', top: -3, bottom: -3, width: 1, background: 'rgba(255,255,255,.25)' }} />
              <motion.div initial={{ width: 0 }} animate={{ width: Math.abs(x.d) / mx * 50 + '%' }} transition={{ duration: .8, delay: i * .05 }}
                style={{ position: 'absolute', top: 0, bottom: 0, borderRadius: 6, background: x.d >= 0 ? C.win : C.loss, ...(x.d >= 0 ? { left: '50%' } : { right: '50%' }) }} /></div>
            <b className={x.d >= 0 ? 'pos' : 'neg'} style={{ textAlign: 'right', fontWeight: 600 }}>{Math.abs(x.d) < 0.5 ? '—' : money(x.d)}</b></div> })}</div></div>
        : <div className="note" style={{ alignSelf: 'center' }}>In “Replay my journal days” mode sizing is a multiplier on your real P&L. Switch to Parameters to see win-rate / RR levers and the break-even win rate.</div>}
    </div>
    <div className="note" style={{ marginTop: 8 }}>Search runs {a.eS.length + a.fS.length + 1} scenarios on the same random paths, limited to {a.limitNote}. Results are model estimates: never size above what your stop distance and the firm's contract limits allow.</div>
  </motion.div>
}

export default function Simulator({ trades }) {
  const [c, setC] = useState(() => { try { return migrate(JSON.parse(localStorage.getItem('qtf-sim')) || {}) } catch { return migrate() } })
  const [presets, setPresets] = useState(() => { try { return JSON.parse(localStorage.getItem(PKEY)) || {} } catch { return {} } })
  const [r, setR] = useState(null), [alpha, setAlpha] = useState(null), [busy, setBusy] = useState(false)
  const js = useMemo(() => stats(trades), [trades])
  const blocks = useMemo(() => dayBlocksOf(trades), [trades])
  const set = (k, v) => setC(p => ({ ...p, [k]: v }))
  const save = cc => { try { localStorage.setItem('qtf-sim', JSON.stringify(cc)) } catch {} }
  const go = (cc = c) => {
    save(cc); setBusy(true); setAlpha(null)
    setTimeout(() => {
      const res = simulate(cc, blocks, { keep: 40 }); setR(res)
      setTimeout(() => { setAlpha(findAlpha(cc, blocks)); setBusy(false) }, 20)
    }, 20)
  }
  const apply = v => { const cc = { ...c, ...v }; setC(cc); go(cc) }
  const savePreset = () => { const name = prompt('Preset name (e.g. "Topstep 150K")'); if (!name) return; const p = { ...presets, [name]: Object.fromEntries(RULE_KEYS.map(k => [k, c[k]])) }; setPresets(p); localStorage.setItem(PKEY, JSON.stringify(p)) }
  const delPreset = name => { const p = { ...presets }; delete p[name]; setPresets(p); localStorage.setItem(PKEY, JSON.stringify(p)) }
  const nDays = blocks.length
  const fromJournal = () => { if (!js.n) return; const perDay = Math.max(1, Math.round(js.n / Math.max(1, nDays))), risk = Math.round(Math.abs(js.avgLoss) || c.eRisk)
    setC(p => ({ ...p, winrate: +js.winrate.toFixed(1), rr: +(js.avgLoss ? js.avgWin / Math.abs(js.avgLoss) : 2).toFixed(2), eRisk: risk, fRisk: risk, ePerDay: perDay, fPerDay: perDay })) }
  const P = { c, set }
  const chart = useMemo(() => { if (!r) return []; const len = Math.max(...r.paths.map(x => x.path.length)); return Array.from({ length: len }, (_, i) => { const o = { d: i }; r.paths.forEach((x, j) => { o['p' + j] = x.path[Math.min(i, x.path.length - 1)] }); return o }) }, [r])
  const dh = useMemo(() => { if (!r) return []; const h = {}; r.passDays.forEach(x => { const b = Math.ceil(x / 5) * 5; h[b] = (h[b] || 0) + 1 }); return Object.entries(h).map(([k, v]) => ({ name: k + 'd', n: v, k: +k })).sort((a, b) => a.k - b.k) }, [r])
  const params = c.source === 'params'

  return (
    <div className="grid" style={{ gridTemplateColumns: 'minmax(300px,410px) 1fr', alignItems: 'start' }}>
      <motion.div className="card" {...fadeUp(0)}>
        <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
          <select className="sel" value="" onChange={e => e.target.value && setC(p => ({ ...p, ...presets[e.target.value] }))}><option value="">Load preset…</option>{Object.keys(presets).map(k => <option key={k}>{k}</option>)}</select>
          <button className="btn sm" onClick={savePreset}>Save preset</button></div>
        {Object.keys(presets).length > 0 && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>{Object.keys(presets).map(k => <span key={k} className="tag">{k} <a style={{ cursor: 'pointer', marginLeft: 4, color: 'var(--mut)' }} onClick={() => confirm(`Delete preset "${k}"?`) && delPreset(k)}>×</a></span>)}</div>}
        <div className="form">
          <Sec t="1 · Challenge rules" />
          <Num {...P} k="target" label="Profit target $" /><Num {...P} k="maxDD" label="Max drawdown $" />
          <Pick {...P} k="ddType" label="Drawdown type" opts={DD_TYPES} /><Num {...P} k="dailyLimit" label="Daily loss limit $ (0 = off)" />
          <Pick {...P} k="hardDaily" label="Hitting daily limit" opts={[[false, 'Stops the day'], [true, 'Fails the account']]} /><Num {...P} k="minDays" label="Min trading days" />
          <Num {...P} k="consistency" label="Consistency: best day ≤ % (0 = off)" max={100} /><Num {...P} k="maxDays" label="Max days to pass" min={1} />
          <Sec t="2 · Funded rules → first payout" />
          <Num {...P} k="payoutAt" label="Profit needed for payout $" /><Num {...P} k="fDD" label="Funded max drawdown $" />
          <Pick {...P} k="fDdType" label="Funded drawdown type" opts={DD_TYPES} /><Num {...P} k="fDailyLimit" label="Funded daily limit $ (0 = off)" />
          <Pick {...P} k="fHardDaily" label="Hitting funded daily limit" opts={[[false, 'Stops the day'], [true, 'Fails the account']]} /><Num {...P} k="fMinDays" label="Min funded days" />
          <Num {...P} k="fConsistency" label="Funded consistency % (0 = off)" max={100} /><Num {...P} k="fMaxDays" label="Max funded days" min={1} />
          <Num {...P} k="split" label="Profit split %" max={100} /><Num {...P} k="payoutCap" label="Payout cap $ (0 = none)" />
          <div className="full"><Pick {...P} k="payoutMode" label="Payout amount" opts={[['target', 'Withdraw the threshold amount (keeps buffer, recommended)'], ['all', 'Withdraw all profit at request']]} /></div>
          <Sec t="3 · Your trading" />
          <div className="full"><div className="seg">{[['params', 'Parameters'], ['journal', 'Replay my journal days']].map(([k, l]) => <button key={k} style={{ background: c.source === k ? 'rgba(255,255,255,.14)' : undefined, color: c.source === k ? '#fff' : undefined }} onClick={() => set('source', k)}>{l}</button>)}</div></div>
          {params ? <><Num {...P} k="winrate" label="Win rate %" max={100} /><Num {...P} k="rr" label="Avg win / avg loss" />
            <div className="full"><button className="btn sm" onClick={fromJournal} disabled={!js.n}>↧ Fill from journal ({js.n} trades)</button></div></>
            : <div className="full note">Whole trading days are resampled from your {nDays} real days, so streaks and overtrading days stay realistic. Uses the period selected at the top.{!nDays && ' No trades yet — add some or switch to Parameters.'}</div>}
          <Sec t="4 · Sizing — challenge" sub={params ? 'Risk per losing trade and trades per day during the evaluation' : 'Multiplier on your real P&L during the evaluation'} />
          {params ? <><Num {...P} k="eRisk" label="Risk per trade $" min={1} /><Num {...P} k="ePerDay" label="Trades per day" min={1} max={20} /></> : <Num {...P} k="eScale" label="Size multiplier" min={0.05} />}
          <Sec t="5 · Sizing — funded" sub="Usually smaller: protecting the account matters more than speed" />
          {params ? <><Num {...P} k="fRisk" label="Risk per trade $" min={1} /><Num {...P} k="fPerDay" label="Trades per day" min={1} max={20} /></> : <Num {...P} k="fScale" label="Size multiplier" min={0.05} />}
          <div className="full"><button className="btn sm" onClick={() => setC(p => ({ ...p, fRisk: p.eRisk, fPerDay: p.ePerDay, fScale: p.eScale }))}>Copy challenge sizing → funded</button></div>
          <Sec t="6 · Budget" />
          <Num {...P} k="fee" label="Cost per evaluation $" /><Num {...P} k="activation" label="Activation fee on pass $" />
          <Num {...P} k="budget" label="Budget $" /><Num {...P} k="sims" label="Simulations" min={200} max={20000} />
        </div>
        <button className="btn primary" style={{ width: '100%', marginTop: 16 }} disabled={busy || (!params && !nDays)} onClick={() => go()}>{busy ? 'Simulating…' : '▶ Run simulation'}</button>
        <div className="note" style={{ marginTop: 10 }}>Enter your firm's current rules — they change often. Closed-trade P&L only: intraday open drawdown isn't modelled, so real breach odds are somewhat higher.</div>
      </motion.div>

      <div>
        {!r ? <div className="card empty">Set the parameters and run the simulation to see pass odds, payout odds, the real EV of your budget — and the sizing that maximises it.</div> : <>
          <div className="grid g4">
            <Tile i={0} label="Pass challenge" value={r.pPass * 100} fmt={v => v.toFixed(1) + '%'} color={r.pPass > .5 ? 'pos' : r.pPass < .25 ? 'neg' : ''} sub={`blow ${pct(r.pBlow)} · timeout ${pct(r.pTimeout)}`} />
            <Tile i={1} label="Payout after pass" value={r.pPayGivenPass * 100} fmt={v => v.toFixed(1) + '%'} color={r.pPayGivenPass > .5 ? 'pos' : 'neg'} sub={`funded blown ${pct(r.pFundedBlow)}`} />
            <Tile i={2} label="Challenge → payout" value={r.pPayout * 100} fmt={v => v.toFixed(1) + '%'} sub={`avg first payout ${plain(r.avgPayout)}`} />
            <Tile i={3} label="EV per attempt" value={r.evAttempt} fmt={v => money(v)} color={r.evAttempt >= 0 ? 'pos' : 'neg'} sub={`fee ${plain(c.fee)}${c.activation ? ` + activation ${plain(c.activation)}` : ''}`} />
          </div>
          <div className="grid g4 mt">
            <Tile i={4} label="Fees per payout" value={isFinite(r.costPerPayout) ? r.costPerPayout : 0} fmt={v => isFinite(r.costPerPayout) ? plain(v) : '∞'} sub="spent on attempts per payout received" />
            <Tile i={5} label={`≥1 payout with ${plain(c.budget)}`} value={r.pAnyPayout * 100} fmt={v => v.toFixed(1) + '%'} sub={`${r.attempts} attempts`} />
            <Tile i={6} label="Budget EV" value={r.evBudget} fmt={v => money(v)} color={r.evBudget >= 0 ? 'pos' : 'neg'} sub="first payouts only" />
            <Tile i={7} label="Avg days to pass" value={r.avgDays} fmt={v => v.toFixed(1)} sub="among passed" />
          </div>
          {alpha ? <Alpha a={alpha} c={c} apply={apply} /> : <div className="card mt empty" style={{ padding: 28 }}>Searching for better sizing…</div>}
          <motion.div className="card mt" {...fadeUp(8)}><h3>40 challenge paths</h3>
            <ResponsiveContainer width="100%" height={280}><LineChart data={chart}><CartesianGrid stroke={C.grid} vertical={false} />
              <XAxis dataKey="d" stroke={C.axis} fontSize={10} tickLine={false} axisLine={false} /><YAxis stroke={C.axis} fontSize={10} tickLine={false} axisLine={false} width={55} tickFormatter={v => plain(v)} />
              <ReferenceLine y={c.target} stroke={C.win} strokeDasharray="5 4" label={{ value: 'target', fill: C.win, fontSize: 11, position: 'insideTopLeft' }} />
              <ReferenceLine y={-c.maxDD} stroke={C.loss} strokeDasharray="5 4" label={{ value: c.ddType === 'static' ? 'drawdown' : 'starting drawdown', fill: C.loss, fontSize: 11, position: 'insideBottomLeft' }} />
              {r.paths.map((x, j) => <Line key={j} type="linear" dataKey={'p' + j} dot={false} strokeWidth={1.3} animationDuration={1500} stroke={x.res === 'pass' ? C.win : x.res === 'blow' ? C.loss : C.mut} strokeOpacity={.55} />)}
            </LineChart></ResponsiveContainer></motion.div>
          {dh.length > 0 && <motion.div className="card mt" {...fadeUp(9)}><h3>Days to pass</h3>
            <ResponsiveContainer width="100%" height={170}><BarChart data={dh}><XAxis dataKey="name" stroke={C.axis} fontSize={10} tickLine={false} axisLine={false} /><YAxis stroke={C.axis} fontSize={10} tickLine={false} axisLine={false} width={35} />
              <Tooltip {...tip} /><Bar dataKey="n" fill={C.win} radius={[6, 6, 0, 0]} animationDuration={900} /></BarChart></ResponsiveContainer></motion.div>}
        </>}
      </div>
    </div>)
}
