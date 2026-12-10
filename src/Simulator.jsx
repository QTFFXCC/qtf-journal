import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { StippleBars, StippleLines } from './Viz'
import Alpha from './Alpha'
import { C } from './theme'
import { NumInput, Tile, fadeUp } from './ui'
import { dayBlocksOf, findAlpha, migrate, riskOfRuin, simulate, edgeScenarios, wrFor } from './simEngine'
import { money, plain, stats, uid } from './utils'

const DD_TYPES = [['eod', 'Trailing EOD'], ['intraday', 'Trailing intraday'], ['static', 'Static']]
const RULE_KEYS = ['market', 'steps', 'size', 'target', 'maxDD', 'ddType', 'dailyLimit', 'hardDaily', 'minDays', 'consistency', 'maxDays', 'target2', 'maxDD2', 'ddType2', 'dailyLimit2', 'minDays2', 'consistency2', 'maxDays2', 'fee',
  'fDD', 'fDdType', 'fDailyLimit', 'fHardDaily', 'fConsistency', 'fMaxDays', 'payoutAt', 'payoutMode', 'payoutAmount', 'payoutBuffer', 'afterPayout', 'maxPayouts', 'fMinDays', 'split', 'payoutCap', 'activation']
const MARKETS = [['futures', 'Futures'], ['cfd', 'CFD'], ['perps', 'Perps']]
const STEPS = [[0, 'Instant'], [1, '1-step'], [2, '2-step']]
const MLABEL = Object.fromEntries(MARKETS), SLABEL = Object.fromEntries(STEPS)
// starting templates (structure typical for the market) — numbers are % of account size; always edit to your firm's rules
const TEMPLATES = {
  futures: z => ({ steps: 1, target: z * .06, maxDD: z * .03, ddType: 'eod', dailyLimit: 0, hardDaily: false, minDays: 2, consistency: 0, maxDays: 60,
    fDD: z * .03, fDdType: 'eod', fDailyLimit: 0, fHardDaily: false, fConsistency: 0, payoutAt: z * .02, payoutMode: 'fixed', payoutAmount: z * .01, afterPayout: 'continue', maxPayouts: 3, fMinDays: 5, split: 90 }),
  cfd: z => ({ steps: 2, target: z * .10, maxDD: z * .10, ddType: 'static', dailyLimit: z * .05, hardDaily: true, minDays: 4, consistency: 0, maxDays: 60,
    target2: z * .05, maxDD2: z * .10, ddType2: 'static', dailyLimit2: z * .05, minDays2: 4, consistency2: 0, maxDays2: 60,
    fDD: z * .10, fDdType: 'static', fDailyLimit: z * .05, fHardDaily: true, fConsistency: 0, payoutAt: z * .01, payoutMode: 'all', afterPayout: 'continue', maxPayouts: 3, fMinDays: 10, split: 80 }),
  perps: z => ({ steps: 2, target: z * .10, maxDD: z * .08, ddType: 'static', dailyLimit: z * .04, hardDaily: true, minDays: 0, consistency: 0, maxDays: 60,
    target2: z * .05, maxDD2: z * .08, ddType2: 'static', dailyLimit2: z * .04, minDays2: 0, consistency2: 0, maxDays2: 60,
    fDD: z * .08, fDdType: 'static', fDailyLimit: z * .04, fHardDaily: true, fConsistency: 0, payoutAt: z * .01, payoutMode: 'all', afterPayout: 'continue', maxPayouts: 3, fMinDays: 7, split: 80 }),
}
const round = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'number' && v > 50 ? Math.round(v) : v]))
const pct = v => (v * 100).toFixed(1) + '%'
const tip = { contentStyle: { background: 'rgba(24,24,27,.92)', border: '1px solid rgba(255,255,255,.16)', borderRadius: 10, fontSize: 12 }, cursor: { fill: 'rgba(255,255,255,.04)' } }

// q: quick-fill chips [[value, label], …]
function Num({ c, set, k, label, min = 0, max, q: q0, QK }) {
  const q = q0 ?? QK?.[k]
  return <div><label>{label}</label><NumInput min={min} max={max} value={c[k]} onChange={v => set(k, v)} />
    {q?.length > 0 && <div className="qk">{q.map(([v, l]) => <button key={l} type="button" className={'qk-b' + (Math.abs((c[k] || 0) - v) < 1e-9 ? ' on' : '')} onClick={() => set(k, v)}>{l}</button>)}</div>}</div>
}
// quick-fill sets, computed from the account (size, drawdown)
const pctOf = (z, ps) => ps.map(p => [Math.round(z * p / 100), p + '%'])
const QUICK = c => {
  const z = c.size || 50000, dd = c.maxDD || z * .04, fdd = c.fDD || dd
  const riskQ = d => [[10, '⅒'], [5, '⅕'], [4, '¼'], [3, '⅓']].map(([n, l]) => [Math.max(1, Math.round(d / n / 5) * 5), l + ' DD'])
  return {
    target: pctOf(z, [3, 6, 8, 10]), target2: pctOf(z, [3, 5, 6]), maxDD: pctOf(z, [2, 3, 4, 5, 10]), maxDD2: pctOf(z, [2, 3, 4, 5, 10]), fDD: pctOf(z, [2, 3, 4, 5, 10]),
    dailyLimit: [[0, 'off'], ...pctOf(z, [1, 2, 3, 5])], dailyLimit2: [[0, 'off'], ...pctOf(z, [1, 2, 3, 5])], fDailyLimit: [[0, 'off'], ...pctOf(z, [1, 2, 3, 5])],
    consistency: [[0, 'off'], [30, '30'], [40, '40'], [50, '50']], consistency2: [[0, 'off'], [30, '30'], [40, '40'], [50, '50']], fConsistency: [[0, 'off'], [20, '20'], [30, '30'], [40, '40'], [50, '50']],
    minDays: [[0, '0'], [2, '2'], [3, '3'], [5, '5']], minDays2: [[0, '0'], [3, '3'], [5, '5']], fMinDays: [[1, '1'], [5, '5'], [7, '7'], [8, '8']],
    maxDays: [[30, '30'], [60, '60'], [365, '∞']], maxDays2: [[30, '30'], [60, '60'], [365, '∞']], fMaxDays: [[60, '60'], [120, '120'], [365, '365']],
    payoutAt: pctOf(z, [1, 2, 3, 5]), payoutAmount: [[500, '500'], [1000, '1K'], [2000, '2K'], [3000, '3K'], [5000, '5K']], payoutBuffer: pctOf(z, [0.5, 1, 2]),
    payoutPct: [[25, '25'], [50, '50'], [100, '100']], payoutMin: [[0, 'none'], [250, '250'], [500, '500']], fCycleMin: [[0, 'none'], ...pctOf(z, [2, 4, 6])],
    fWinDays: [[0, 'off'], [4, '4'], [5, '5'], [7, '7']], fWinDayMin: [[100, '100'], [150, '150'], [200, '200'], [300, '300']],
    maxPayouts: [[1, '1'], [3, '3'], [5, '5'], [10, '10']], split: [[80, '80'], [90, '90'], [100, '100']], payoutCap: [[0, 'none'], [2000, '2K'], [5000, '5K'], [10000, '10K']],
    eWinrate: [[35, '35'], [40, '40'], [45, '45'], [50, '50'], [55, '55'], [60, '60']], fWinrate: [[35, '35'], [40, '40'], [45, '45'], [50, '50'], [55, '55'], [60, '60']],
    eRr: [[1, '1'], [1.5, '1.5'], [2, '2'], [2.5, '2.5'], [3, '3']], fRr: [[1, '1'], [1.5, '1.5'], [2, '2'], [2.5, '2.5'], [3, '3']],
    eRisk: riskQ(Math.min(dd, c.dailyLimit || Infinity)), fRisk: riskQ(Math.min(fdd, c.fDailyLimit || Infinity)),
    ePerDay: [[1, '1'], [2, '2'], [3, '3'], [5, '5']], fPerDay: [[1, '1'], [2, '2'], [3, '3'], [5, '5']],
    eScale: [[0.5, '×0.5'], [1, '×1'], [2, '×2']], fScale: [[0.5, '×0.5'], [1, '×1'], [2, '×2']],
    fee: [[50, '50'], [100, '100'], [150, '150'], [200, '200'], [300, '300'], [500, '500']], activation: [[0, '0'], [130, '130'], [150, '150']],
    size: [[25000, '25K'], [50000, '50K'], [100000, '100K'], [150000, '150K'], [200000, '200K']],
  }
}
function Pick({ c, set, k, label, opts, full }) {
  return <div className={full ? 'full' : ''}><label>{label}</label><select className="sel" value={String(c[k])} onChange={e => set(k, e.target.value === 'true' ? true : e.target.value === 'false' ? false : e.target.value)}>
    {opts.map(([v, t]) => <option key={String(v)} value={String(v)}>{t}</option>)}</select></div>
}
function Seg({ items, value, onChange, small }) {
  return <div className="seg" style={small ? { padding: 2 } : undefined}>{items.map(([k, l]) => <button key={k} style={{ background: value === k ? 'rgba(255,255,255,.14)' : undefined, color: value === k ? '#fff' : undefined, fontSize: small ? 12 : undefined, padding: small ? '5px 6px' : undefined }} onClick={() => onChange(k)}>{l}</button>)}</div>
}

// what we keep about a run (small, synced)
const summarize = (c, r, ror) => ({ edgePaid: isFinite(r.costPerPayout) ? r.avgPayout - r.costPerPayout : null, market: c.market, steps: c.steps, payoutsPer: r.avgPayoutCount, pPass: r.pPass, pPay: r.pPayGivenPass, pPayout: r.pPayout, avgPayout: r.avgPayout, ev: r.evAttempt, roi: r.roi, costPerPayout: isFinite(r.costPerPayout) ? r.costPerPayout : null,
  avgDays: r.avgDays, pBlow: r.pBlow, ror: ror?.pRuin ?? null, rorMedian: ror?.median ?? null, bankroll: c.bankroll, horizon: c.horizon, fee: c.fee, source: c.source,
  daysToPayout: r.daysToPayout, cycleDays: r.cycleDays, evPerDay: r.evPerDay, attemptDays: r.attemptDays, daysBetweenPayouts: r.daysBetweenPayouts, size: c.size })
const autoLabel = c => `${MLABEL[c.market] || 'Futures'} ${SLABEL[c.steps ?? 1]} · ${c.steps === 0 ? '' : plain(c.target) + ' target · '}${plain(c.steps === 0 ? c.fDD : c.maxDD)} DD · ${plain(c.fee)}`

const COLS = [['name', 'Account type'], ['ev', 'EV / attempt'], ['evPerDay', 'EV / day'], ['roi', 'ROI / fee'], ['pPayout', 'Gets paid'], ['avgPayout', 'Avg total payout'], ['pPass', 'Pass'], ['payoutsPer', 'Payouts / acct'], ['costPerPayout', 'Fees / paid acct'], ['edgePaid', 'Edge / paid acct'], ['ror', 'Risk of ruin'], ['avgDays', 'Days to pass'], ['daysToPayout', 'Funded → payout'], ['cycleDays', 'Fee → 1st payout']]
const LOWER = new Set(['ror', 'costPerPayout', 'avgDays', 'daysToPayout', 'cycleDays'])            // smaller is better
const DAYS = new Set(['avgDays', 'payoutsPer', 'daysToPayout', 'cycleDays'])
const fmtCol = (k, v) => v == null ? '—' : ['pPass', 'pPay', 'pPayout', 'ror'].includes(k) ? pct(v) : k === 'roi' ? (v * 100).toFixed(0) + '%' : DAYS.has(k) ? v.toFixed(1) + (k === 'payoutsPer' ? '' : 'd') : ['ev', 'edgePaid', 'evPerDay'].includes(k) ? money(v) : ['costPerPayout', 'avgPayout'].includes(k) ? plain(v) : v

// plain-language takeaways over the saved account types
function boardInsights(rows) {
  const ok = rows.filter(r => r.res && isFinite(r.res.ev)), by = (k, lower) => [...ok].filter(r => r.res[k] != null && isFinite(r.res[k])).sort((a, b) => (lower ? 1 : -1) * (a.res[k] - b.res[k]))[0]
  if (ok.length < 2) return []
  const out = [], ev = by('ev'), day = by('evPerDay'), fast = by('cycleDays', true), safe = by('ror', true), paid = by('pPayout')
  if (ev) out.push({ t: 'Most money per attempt', w: ev.name, v: `${money(ev.res.ev)} per attempt` })
  if (day && day.res.evPerDay != null) out.push({ t: 'Fastest money (EV per day)', w: day.name, v: `${money(day.res.evPerDay)} per trading day · ≈${money(day.res.evPerDay * 21)} / month` })
  if (fast && fast.res.cycleDays != null) out.push({ t: 'Quickest to the first payout', w: fast.name, v: `${fast.res.cycleDays.toFixed(0)} days from fee to money` })
  if (paid) out.push({ t: 'Most likely to get paid', w: paid.name, v: `${pct(paid.res.pPayout)} of attempts get paid` })
  if (safe && safe.res.ror != null) out.push({ t: 'Lowest risk of ruin', w: safe.name, v: pct(safe.res.ror) })
  if (ev && day && ev.id !== day.id && day.res.evPerDay != null && ev.res.evPerDay != null)
    out.push({ t: 'Trade-off', w: '', v: `${ev.name} pays more per attempt, but ${day.name} turns money over faster — ${money(day.res.evPerDay)} vs ${money(ev.res.evPerDay)} per day. With several accounts in parallel, speed usually wins.` })
  return out
}

function Compare({ rows, onClose }) {
  const metrics = COLS.slice(1)
  const best = k => { const vals = rows.map(r => r.res[k]).filter(v => v != null && isFinite(v)); if (vals.length < 2) return null; return LOWER.has(k) ? Math.min(...vals) : Math.max(...vals) }
  return <div className="card cmp">
    <div className="cmp-h"><h3 style={{ margin: 0 }}>Compare · {rows.length}</h3><button className="btn sm" onClick={onClose}>Close</button></div>
    <div style={{ overflowX: 'auto' }}><table className="lboard cmp-t"><thead><tr><th />{rows.map(r => <th key={r.id}>{r.name}</th>)}</tr></thead>
      <tbody>{metrics.map(([k, l]) => { const b = best(k), vals = rows.map(r => r.res[k]), max = Math.max(...vals.filter(v => v != null && isFinite(v)).map(Math.abs), 1e-9)
        return <tr key={k}><td className="note">{l}</td>{rows.map(r => { const v = r.res[k], win = b != null && v === b
          return <td key={r.id} className={win ? 'cmp-win' : ''}><b>{fmtCol(k, v)}</b>{v != null && isFinite(v) && <i className="cmp-bar"><em style={{ width: Math.abs(v) / max * 100 + '%' }} className={v < 0 ? 'neg' : ''} /></i>}</td> })}</tr> })}</tbody></table></div>
    <div className="note" style={{ marginTop: 8 }}>Brightest cell = best in the row. Days and risk: lower is better; everything else: higher is better.</div>
  </div>
}

function Board({ rows: all, onLoad, onDelete, title, empty, saved, onRecalc, busy }) {
  const [sort, setSort] = useState({ k: 'ev', d: -1 }), [mk, setMk] = useState('all'), [pick, setPick] = useState([]), [cmp, setCmp] = useState(false)
  const rows = all.filter(r => mk === 'all' || (r.res.market || 'futures') === mk)
  const sorted = [...rows].sort((a, b) => { const x = sort.k === 'name' ? a.name : a.res[sort.k], y = sort.k === 'name' ? b.name : b.res[sort.k]
    if (x == null) return 1; if (y == null) return -1; return (typeof x === 'string' ? x.localeCompare(y) : x - y) * sort.d })
  const maxEv = Math.max(1, ...rows.map(r => Math.abs(r.res.ev)))
  const ins = saved ? boardInsights(rows) : [], stale = all.filter(r => r.res.cycleDays === undefined).length
  const toggle = id => setPick(p => p.includes(id) ? p.filter(x => x !== id) : p.length >= 5 ? p : [...p, id])
  if (!all.length) return <div className="card empty">{empty}</div>
  return <>
    {ins.length > 0 && <div className="card bins"><div className="bins-h"><h3 style={{ margin: 0 }}>Insights</h3>{stale > 0 && onRecalc && <button className="btn sm" disabled={busy} onClick={onRecalc}>{busy ? 'Recalculating…' : `↻ Recalculate ${stale} older run${stale === 1 ? '' : 's'} (adds payout timing)`}</button>}</div>
      <div className="bins-g">{ins.map((x, i) => <div key={i} className={'bins-i' + (x.t === 'Trade-off' ? ' wide' : '')}><small>{x.t}</small>{x.w && <b>{x.w}</b>}<span>{x.v}</span></div>)}</div></div>}
    {cmp && pick.length >= 2 && <Compare rows={all.filter(r => pick.includes(r.id))} onClose={() => setCmp(false)} />}
    <motion.div className="card" style={{ padding: 4 }}>
    <div style={{ padding: '10px 14px 4px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}><h3 style={{ margin: 0 }}>{title}</h3>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <button className={'btn sm' + (pick.length >= 2 ? ' primary' : '')} disabled={pick.length < 2} onClick={() => setCmp(true)} title="Tick 2–5 rows">{pick.length >= 2 ? `Compare ${pick.length}` : 'Compare — tick 2–5 rows'}</button>
        {pick.length > 0 && <button className="linkbtn" onClick={() => { setPick([]); setCmp(false) }}>clear</button>}
        <div style={{ width: 300 }}><Seg small value={mk} onChange={setMk} items={[['all', 'All'], ...MARKETS]} /></div></div></div>
    {!rows.length && <div className="empty" style={{ padding: 24 }}>Nothing saved for this market yet.</div>}
    <div style={{ overflowX: 'auto' }}><table className="lboard"><thead><tr><th style={{ width: 28 }} /><th style={{ width: 28 }}>#</th>{COLS.map(([k, l]) => <th key={k} onClick={() => setSort(s => ({ k, d: s.k === k ? -s.d : (LOWER.has(k) ? 1 : -1) }))}>{l}{sort.k === k ? (sort.d > 0 ? ' ▲' : ' ▼') : ''}</th>)}<th className="act"></th></tr></thead>
      <tbody><AnimatePresence initial={false}>{sorted.map((r, i) => <motion.tr key={r.id} style={{ cursor: 'default' }} className={pick.includes(r.id) ? 'picked' : ''}>
        <td><input type="checkbox" className="cmp-ck" checked={pick.includes(r.id)} onChange={() => toggle(r.id)} aria-label={'Compare ' + r.name} /></td>
        <td className="note">{i === 0 && sort.k === 'ev' && sort.d < 0 ? '🏆' : i + 1}</td>
        <td className="nm"><b style={{ fontWeight: 600 }}>{r.name}</b><div className="note"><span className="tag" style={{ fontSize: 10, padding: '0 6px', marginRight: 4 }}>{MLABEL[r.res.market] || 'Futures'} · {SLABEL[r.res.steps ?? 1]}</span>{saved ? new Date(r.at).toLocaleDateString() : new Date(r.at).toLocaleString()}{r.res.source === 'journal' ? ' · journal' : ''}</div></td>
        <td><b className={r.res.ev >= 0 ? 'pos' : 'neg'}>{money(r.res.ev)}</b><div className="bar" style={{ height: 3, marginTop: 4, width: 90 }}><div style={{ width: Math.abs(r.res.ev) / maxEv * 100 + '%', background: r.res.ev >= 0 ? C.win : C.loss }} /></div></td>
        {COLS.slice(2).map(([k]) => <td key={k} className={k === 'ror' ? (r.res.ror > .3 ? 'neg' : r.res.ror < .1 ? 'pos' : '') : k === 'roi' || k === 'evPerDay' ? (r.res[k] >= 0 ? 'pos' : 'neg') : ''}>{fmtCol(k, r.res[k])}{k === 'ror' && r.res.bankroll ? <div className="note">{plain(r.res.bankroll)}</div> : null}</td>)}
        <td className="act"><button className="btn sm" onClick={() => onLoad(r)}>Load</button>{onDelete && <button className="btn sm" style={{ marginLeft: 4 }} title="Delete" onClick={() => confirm(`Delete “${r.name}”?`) && onDelete(r.id)}>×</button>}</td>
      </motion.tr>)}</AnimatePresence></tbody></table></div></motion.div></>
}

// ——— several sizes of the same account type at once ———
const SIZES = { futures: [25000, 50000, 100000, 150000], cfd: [10000, 25000, 50000, 100000, 200000], perps: [10000, 25000, 50000, 100000, 200000] }
const MONEY_KEYS = ['target', 'maxDD', 'dailyLimit', 'target2', 'maxDD2', 'dailyLimit2', 'fDD', 'fDailyLimit', 'payoutAt', 'payoutAmount', 'payoutBuffer', 'payoutCap', 'fee', 'activation']
const k$ = v => v >= 1000 ? Math.round(v / 1000) + 'K' : String(v)
function scaled(c, size, scaleRisk) {
  const k = size / (c.size || size), o = { ...c, size }
  for (const key of MONEY_KEYS) if (typeof c[key] === 'number' && c[key]) o[key] = Math.round(c[key] * k)
  if (scaleRisk) { if (c.source === 'journal') { o.eScale = +(c.eScale * k).toFixed(2); o.fScale = +(c.fScale * k).toFixed(2) } else { o.eRisk = Math.max(1, Math.round(c.eRisk * k)); o.fRisk = Math.max(1, Math.round(c.fRisk * k)) } }
  return o
}
const EDIT_ALL = [['fee', 'Fee'], ['target', 'Target'], ['maxDD', 'Max DD'], ['dailyLimit', 'DLL'], ['target2', 'Target 2'], ['maxDD2', 'Max DD 2'], ['dailyLimit2', 'DLL 2'], ['fDD', 'Funded DD'], ['fDailyLimit', 'Funded DLL'], ['payoutAt', 'Payout at'], ['payoutAmount', 'Payout amount']]
const editCols = c => EDIT_ALL.filter(([k]) => (c.steps === 2 || !/2$/.test(k)) && (c.steps !== 0 || !['target', 'maxDD', 'dailyLimit'].includes(k)))

function Sizes({ c, blocks, onSave, name, setName, runKey, onBusy, onDrill }) {
  const [scaleRisk, setScaleRisk] = useState(true), [res, setRes] = useState(null)
  const [sizes, setSizes] = useState(() => SIZES[c.market] || SIZES.futures), [ov, setOv] = useState({}), [add, setAdd] = useState('')
  useEffect(() => { setSizes(SIZES[c.market] || SIZES.futures); setOv({}); setRes(null) }, [c.market])
  // each size = your current rules scaled to it, plus anything you typed for that size
  const EDIT = editCols(c)
  const rows = sizes.map(sz => ({ ...scaled(c, sz, scaleRisk), ...(ov[sz] || {}) }))
  const edit = (sz, k, v) => setOv(o => ({ ...o, [sz]: { ...(o[sz] || {}), [k]: v } }))
  const run = () => {
    if (!rows.length) return; onBusy?.(true); setRes(null); const out = []
    const step = i => {
      if (i >= rows.length) { setRes(out); onBusy?.(false); return }
      const cc = rows[i], r = simulate(cc, blocks, { sims: Math.min(cc.sims || 4000, 4000) }), rr = riskOfRuin(r.nets, { bankroll: cc.bankroll, fee: cc.fee, horizon: cc.horizon, pPayout: r.pPayout })
      out.push({ size: cc.size, cfg: cc, r, rr }); setTimeout(() => step(i + 1), 10)
    }
    setTimeout(() => step(0), 10)
  }
  useEffect(() => { if (runKey) run() }, [runKey])          // the main ▶ button
  const nm = (sz, cfg) => name?.trim() ? `${name.trim()} ${k$(sz)}` : `${k$(sz)} · ${autoLabel(cfg || { ...c, size: sz })}`
  const [saved, setSaved] = useState({})
  const save = x => { onSave(nm(x.size, x.cfg), x.cfg, x.r, x.rr); setSaved(s => ({ ...s, [x.size]: true })) }
  const bars = (k, f) => res && <StippleBars height={150} best fmt={f} data={res.map(x => ({ name: k$(x.size), pnl: +(+x.r[k] || 0).toFixed(2), n: 1 }))} />
  const bestOf = (k, lower) => res && res.reduce((a, b) => (b.r[k] == null ? a : a.r[k] == null || (lower ? b.r[k] < a.r[k] : b.r[k] > a.r[k]) ? b : a))
  return <div>
    <div className="card" style={{ padding: 16 }}>
      <div className="sz-head"><h3 style={{ margin: 0 }}>Several sizes</h3>
        <input className="inp" style={{ flex: '1 1 220px', maxWidth: 320 }} placeholder="Name for the leaderboard, e.g. Topstep" value={name} onChange={e => setName(e.target.value)} /></div>
      <div className="note" style={{ margin: '8px 0 10px' }}>DLL 0 = no daily loss limit. Each size starts from the rules on the left, scaled. Firms don’t scale everything evenly — fix the fee, drawdown and payout of each size to match your firm.</div>
      <div className="chips-row" style={{ marginBottom: 10 }}>
        {[...new Set([...(SIZES[c.market] || SIZES.futures), ...sizes])].sort((x, y) => x - y).map(sz => <button key={sz} className={'pick' + (sizes.includes(sz) ? ' on' : '')} onClick={() => setSizes(z => z.includes(sz) ? z.filter(x => x !== sz) : [...z, sz].sort((x, y) => x - y))}>{k$(sz)}</button>)}
        <input className="inp" style={{ width: 110 }} inputMode="numeric" placeholder="+ size, $" value={add} onChange={e => setAdd(e.target.value.replace(/[^\d]/g, ''))} onKeyDown={e => { if (e.key === 'Enter' && +add >= 1000) { setSizes(z => [...new Set([...z, +add])].sort((x, y) => x - y)); setAdd('') } }} />
        <label className="bt-check"><input type="checkbox" checked={scaleRisk} onChange={e => setScaleRisk(e.target.checked)} /> Scale risk with size</label>
        {Object.keys(ov).length > 0 && <button className="linkbtn" onClick={() => setOv({})}>reset edits</button>}
      </div>
      {rows.length > 0 && <div style={{ overflowX: 'auto' }}><table className="lboard sz-t"><thead><tr><th>Size</th>{EDIT.map(([k, l]) => <th key={k}>{l}</th>)}<th>{c.source === 'journal' ? 'Size ×' : 'Risk / trade'}</th></tr></thead>
        <tbody>{rows.map(r => <tr key={r.size}><td><b>{k$(r.size)}</b></td>
          {EDIT.map(([k]) => <td key={k} className={ov[r.size]?.[k] != null ? 'sz-ed' : ''}><NumInput value={r[k] || 0} onChange={v => edit(r.size, k, v)} /></td>)}
          <td className={ov[r.size]?.fRisk != null || ov[r.size]?.fScale != null ? 'sz-ed' : ''}><NumInput value={c.source === 'journal' ? r.fScale : r.fRisk} onChange={v => setOv(o => ({ ...o, [r.size]: { ...(o[r.size] || {}), ...(c.source === 'journal' ? { eScale: v, fScale: v } : { eRisk: v, fRisk: v }) } }))} /></td></tr>)}</tbody></table></div>}
      {!rows.length && <div className="note">Pick at least one size.</div>}
    </div>
    {!res ? <div className="card empty mt">Press ▶ to simulate {rows.length} size{rows.length === 1 ? '' : 's'} at once.</div> : <>
      <div className="card bins mt"><div className="bins-g">
        {[['evAttempt', 'Most money per attempt', false, x => money(x.r.evAttempt)], ['evPerDay', 'Fastest money (EV / day)', false, x => money(x.r.evPerDay) + ' / day'], ['pPayout', 'Most likely to get paid', false, x => pct(x.r.pPayout)], ['cycleDays', 'Quickest first payout', true, x => x.r.cycleDays == null ? '—' : x.r.cycleDays.toFixed(0) + ' days']]
          .map(([k, t, lower, f]) => { const b = bestOf(k, lower); return <div key={k} className="bins-i"><small>{t}</small><b>{k$(b.size)}</b><span>{f(b)}</span></div> })}
      </div></div>
      <div style={{ overflowX: 'auto' }} className="card mt"><table className="lboard"><thead><tr><th>Size</th><th>EV / attempt</th><th>EV / day</th><th>ROI / fee</th><th>Pass</th><th>Gets paid</th><th>Avg payout</th><th>Risk of ruin</th><th>Days to pass</th><th>Funded → payout</th><th>Fee → 1st payout</th><th className="act" /></tr></thead>
        <tbody>{res.map(x => <tr key={x.size}><td><b>{k$(x.size)}</b><div className="note">fee {plain(x.cfg.fee)}</div></td>
          <td className={x.r.evAttempt >= 0 ? 'pos' : 'neg'}><b>{money(x.r.evAttempt)}</b><div className="note">± {plain(1.96 * (x.r.evSE || 0))}</div></td><td className={x.r.evPerDay >= 0 ? 'pos' : 'neg'}>{money(x.r.evPerDay)}</td><td>{(x.r.roi * 100).toFixed(0)}%</td>
          <td>{x.cfg.steps === 0 ? '—' : pct(x.r.pPass)}</td><td>{pct(x.r.pPayout)}</td><td>{plain(x.r.avgPayout)}</td><td>{x.rr ? pct(x.rr.pRuin) : '—'}</td>
          <td>{x.cfg.steps === 0 ? '—' : x.r.avgDays.toFixed(1) + 'd'}</td><td>{x.r.daysToPayout == null ? '—' : x.r.daysToPayout.toFixed(1) + 'd'}</td><td>{x.r.cycleDays == null ? '—' : x.r.cycleDays.toFixed(1) + 'd'}</td>
          <td className="act"><button className="btn sm" onClick={() => onDrill(x.cfg)} title="Open the full analysis of this size">Details</button>
            <button className={'btn sm' + (saved[x.size] ? '' : ' primary')} style={{ marginLeft: 4 }} onClick={() => save(x)}>{saved[x.size] ? '✓ Saved' : 'Save'}</button></td></tr>)}</tbody></table>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 10px', gap: 10, flexWrap: 'wrap' }}><span className="note">Saved as “{nm(res[0].size, res[0].cfg)}”… — each size is its own row in the leaderboard{name?.trim() ? '' : '; type a name above to label them'}.</span>
          <button className="btn sm primary" onClick={() => res.forEach(save)}>Save all {res.length}</button></div></div>
      <div className="grid g2 mt">
        <div className="card"><h3>EV per attempt</h3>{bars('evAttempt', v => money(v))}</div>
        <div className="card"><h3>EV per trading day — speed</h3>{bars('evPerDay', v => money(v))}</div>
        <div className="card"><h3>Gets paid, %</h3><StippleBars height={150} best fmt={v => v.toFixed(0) + '%'} data={res.map(x => ({ name: k$(x.size), pnl: +(x.r.pPayout * 100).toFixed(1), n: 1 }))} /></div>
        <div className="card"><h3>Days from fee to first payout</h3><StippleBars height={150} fmt={v => v.toFixed(0) + ' days'} data={res.map(x => ({ name: k$(x.size), pnl: +(x.r.cycleDays || 0).toFixed(1), n: 1 }))} /></div>
      </div>
    </>}
  </div>
}

// ——— visuals for one run ———
function Funnel({ r, rc }) {
  const rows = [
    ['Bought', 100, `${plain(100 * rc.fee)} in fees`],
    ...(rc.steps === 0 ? [] : [['Passed the challenge', r.pPass * 100, rc.activation ? `+ ${plain(r.pPass * 100 * rc.activation)} activation` : `${r.avgDays.toFixed(0)} days on average`]]),
    ['Got at least one payout', r.pPayout * 100, `${r.avgPayoutCount.toFixed(1)} payouts each · ${plain(r.avgPayout)} per paid account`],
  ]
  const back = r.pPayout * 100 * r.avgPayout, spent = 100 * (rc.fee + r.pPass * (rc.activation || 0))
  return <div className="card viz-card"><h3>Out of 100 accounts</h3>
    <div className="fun">{rows.map(([l, v, sub], i) => <div key={l} className="fun-r"><div className="fun-l"><b>{Math.round(v)}</b><span>{l}</span></div>
      <i className="fun-bar"><em style={{ width: Math.max(1, v) + '%', opacity: 1 - i * .18 }} /></i><small>{sub}</small></div>)}</div>
    <div className="fun-money">
      <div><small>You pay</small><b className="neg">−{plain(spent)}</b></div>
      <div><small>You get back</small><b className="pos">+{plain(back)}</b></div>
      <div><small>Net on 100 accounts</small><b className={back - spent >= 0 ? 'pos' : 'neg'}>{money(back - spent)}</b></div>
    </div></div>
}

function CycleBar({ r, rc }) {
  if (r.cycleDays == null) return <div className="card viz-card"><h3>Cycle</h3><div className="note">Nobody got paid in this simulation, so there is no cycle to show.</div></div>
  const ev = rc.steps === 0 ? 0 : r.avgDays, toPay = r.daysToPayout || 0, more = Math.max(0, r.avgPayoutCount - 1), gap = r.daysBetweenPayouts || 0
  const segs = [...(ev ? [['Challenge', ev]] : []), ['Funded → 1st payout', toPay], ...(more >= .1 && gap ? [[`${more.toFixed(1)} more payouts`, more * gap]] : [])]
  const tot = segs.reduce((a, x) => a + x[1], 0)
  return <div className="card viz-card"><h3>How long it takes <span className="note">· trading days, average of paid accounts</span></h3>
    <div className="cyc">{segs.map(([l, d], i) => <div key={l} className={'cyc-s s' + i} style={{ flexGrow: Math.max(d, tot * .08) }}><b>{d.toFixed(0)}d</b><span>{l}</span></div>)}</div>
    <div className="cyc-foot"><span>Fee → first money: <b>{r.cycleDays.toFixed(0)} days</b>{r.cycleMedian != null && <> · half of paid accounts within {r.cycleMedian}d</>}</span>
      <span>≈ <b>{(r.cycleDays / 21).toFixed(1)}</b> months of trading</span></div></div>
}

function Outcomes({ r, rc }) {
  // what one attempt ends with: lost the fee, small win, big win…
  const nets = r.nets, n = nets.length; if (!n) return null
  const cost = rc.fee + (rc.activation || 0), pos = []; let lost = 0, partial = 0
  for (const x of nets) { if (x <= -rc.fee + 1e-9) lost++; else if (x < 0) partial++; else pos.push(x) }
  const mx = pos.length ? Math.max(...pos) : 0, step = mx > 0 ? Math.max(1, Math.ceil(mx / 5 / 100) * 100) : 1
  const buckets = [{ name: `−${k$(rc.fee)}`, pnl: -lost / n * 100 }, ...(partial ? [{ name: 'small loss', pnl: -partial / n * 100 }] : [])]
  for (let b = 0; b < 5 && mx > 0; b++) { const lo = b * step, hi = (b + 1) * step, cnt = pos.filter(x => x >= lo && (b === 4 ? true : x < hi)).length; buckets.push({ name: `+${k$(lo)}${b === 4 ? '+' : ''}`, pnl: cnt / n * 100 }) }
  return <div className="card viz-card"><h3>What one attempt ends with</h3>
    <StippleBars height={190} fmt={v => Math.abs(v).toFixed(1) + '% of attempts'} data={buckets.map(x => ({ ...x, pnl: +x.pnl.toFixed(2), n: 1 }))} />
    <div className="note">Left: attempts that lose the fee ({pct(lost / n)}). Right: net result after fees of attempts that got paid. Average of everything = EV {money(r.evAttempt)}.</div></div>
}

function PayoutDays({ r }) {
  const xs = r.cycles || []; if (xs.length < 10) return null
  const mx = Math.max(...xs), w = Math.max(5, Math.ceil(mx / 8 / 5) * 5), h = {}
  for (const x of xs) { const b = Math.floor(x / w) * w; h[b] = (h[b] || 0) + 1 }
  const data = Object.entries(h).map(([k, v]) => ({ k: +k, name: `${k}–${+k + w - 1}d`, pnl: +(v / xs.length * 100).toFixed(1), n: v })).sort((a, b) => a.k - b.k)
  return <div className="card viz-card"><h3>Days from fee to first payout</h3>
    <StippleBars height={190} best fmt={v => v + '% of paid accounts'} data={data} /></div>
}

// the same account at three edges: 50 / 55 / 60% at 1:1, converted to your R:R (equal EV per trade)
function EdgeCard({ edge, rc, r, onUse }) {
  const eR = (wr, rr) => wr / 100 * rr - (1 - wr / 100)
  const you = { e: eR(rc.fWinrate, rc.fRr) }
  const rows = [...edge.map(x => ({ key: x.w, name: `${x.w}% at 1:1`, sub: `${x.e >= 0 ? '+' : ''}${x.e.toFixed(1)}R / trade`, cfg: x.cfg, r: x.r })),
    { key: 'you', name: 'Your stats', sub: `${you.e >= 0 ? '+' : ''}${you.e.toFixed(2)}R / trade`, cfg: rc, r, you: true }].sort((a, b) => eR(a.cfg.fWinrate, a.cfg.fRr) - eR(b.cfg.fWinrate, b.cfg.fRr))
  const sameRr = rc.eRr === rc.fRr
  return <motion.div className="card mt" style={{ padding: 0 }}>
    <div style={{ padding: '14px 16px 6px' }}><h3 style={{ margin: 0 }}>Three edges on this account</h3>
      <div className="note" style={{ marginTop: 4 }}>{sameRr ? `At your R:R 1:${rc.fRr} the same edge as 50 / 55 / 60% at 1:1 is ${edge.map(x => x.cfg.fWinrate + '%').join(' / ')} win rate.` : `Same edge as 50 / 55 / 60% at 1:1 — challenge at 1:${rc.eRr}: ${edge.map(x => x.cfg.eWinrate + '%').join(' / ')}, funded at 1:${rc.fRr}: ${edge.map(x => x.cfg.fWinrate + '%').join(' / ')}.`} Everything else is your rules and sizing.</div></div>
    <div style={{ overflowX: 'auto' }}><table className="lboard"><thead><tr><th>Edge</th><th>Win rate{sameRr ? ` at 1:${rc.fRr}` : ' (ch / funded)'}</th><th>EV / attempt</th><th>EV / day</th>{rc.steps !== 0 && <th>Pass</th>}<th>Gets paid</th><th>Fee → 1st payout</th><th className="act" /></tr></thead>
      <tbody>{rows.map(x => <tr key={x.key} className={x.you ? 'edge-you' : ''}><td><b>{x.name}</b><div className="note">{x.sub}</div></td>
        <td>{sameRr || rc.steps === 0 ? x.cfg.fWinrate + '%' : `${x.cfg.eWinrate}% / ${x.cfg.fWinrate}%`}</td>
        <td className={x.r.evAttempt >= 0 ? 'pos' : 'neg'}><b>{money(x.r.evAttempt)}</b></td><td className={x.r.evPerDay >= 0 ? 'pos' : 'neg'}>{money(x.r.evPerDay)}</td>
        {rc.steps !== 0 && <td>{pct(x.r.pPass)}</td>}<td>{pct(x.r.pPayout)}</td><td>{x.r.cycleDays == null ? '—' : x.r.cycleDays.toFixed(0) + 'd'}</td>
        <td className="act">{!x.you && <button className="btn sm" onClick={() => onUse(x.cfg)} title="Run the full analysis with this win rate">Use</button>}</td></tr>)}</tbody></table></div>
  </motion.div>
}

export default function Simulator({ trades, settings, setSettings }) {
  const [c, setC] = useState(() => migrate(settings?.sim || {}))
  const presets = settings?.simPresets || {}, history = settings?.simHistory || []
  const setPresets = p => setSettings(s => ({ ...s, simPresets: p }))
  const [view, setView] = useState('sim'), [sec, setSec] = useState('ch'), [ph, setPh] = useState(1), [fsec, setFsec] = useState('pay')
  const [edge, setEdge] = useState(null), [r, setR] = useState(null), [ror, setRor] = useState(null), [alpha, setAlpha] = useState(null), [busy, setBusy] = useState(false)
  const [saveName, setSaveName] = useState(''), [savedMsg, setSavedMsg] = useState(''), [recalc, setRecalc] = useState(false)
  const [mode, setModeS] = useState(settings?.simMode || 'one'), [runKey, setRunKey] = useState(0), [mBusy, setMBusy] = useState(false)
  const setMode = m => { setModeS(m); setSettings(s => ({ ...s, simMode: m })) }
  const types = settings?.simTypes || []
  const js = useMemo(() => stats(trades), [trades])
  const blocks = useMemo(() => dayBlocksOf(trades), [trades])
  const set = (k, v) => setC(p => ({ ...p, [k]: v }))
  const QK = useMemo(() => QUICK(c), [c.size, c.maxDD, c.fDD, c.dailyLimit, c.fDailyLimit])
  const P = { c, set, QK }, params = c.source === 'params', nDays = blocks.length

  const go = (cc = c) => {
    setBusy(true); setAlpha(null); setEdge(null); setSavedMsg(''); setView('sim')
    setTimeout(() => {
      const res = simulate(cc, blocks, { keep: 40 }), rr = riskOfRuin(res.nets, { bankroll: cc.bankroll, fee: cc.fee, horizon: cc.horizon, pPayout: res.pPayout })
      setR({ ...res, cfg: cc }); setRor(rr)
      setSettings(s => ({ ...s, sim: cc, simHistory: [{ id: uid(), name: autoLabel(cc), at: Date.now(), config: cc, res: summarize(cc, res, rr) }, ...(s.simHistory || [])].slice(0, 30) }))
      setTimeout(() => { if (cc.source === 'params') setEdge(edgeScenarios(cc)); setTimeout(() => { setAlpha(findAlpha(cc, blocks)); setBusy(false) }, 10) }, 20)
    }, 20)
  }
  const apply = v => { const cc = { ...c, ...v }; setC(cc); go(cc) }
  const saveType = () => { if (!r || !saveName.trim()) return
    const entry = { id: uid(), name: saveName.trim(), at: Date.now(), config: c, res: summarize(c, r, ror) }
    setSettings(s => ({ ...s, simTypes: [entry, ...(s.simTypes || []).filter(t => t.name !== entry.name)] })); setSavedMsg(`Saved “${entry.name}” to the leaderboard`); setSaveName('') }
  const load = t => { const cc = migrate(t.config); setC(cc); setSaveName(t.name); go(cc) }
  const saveSized = (name, cc, rr0, ror0) => setSettings(s => ({ ...s, simTypes: [{ id: uid(), name, at: Date.now(), config: cc, res: summarize(cc, rr0, ror0) }, ...(s.simTypes || []).filter(t => t.name !== name)] }))
  // older saved runs don't have payout timing yet — run them again (same rules, fresh paths)
  const recalcAll = () => { setRecalc(true)
    setTimeout(() => { const next = types.map(t => { if (t.res.cycleDays !== undefined) return t; const cc = migrate(t.config); if (cc.source === 'journal' && !blocks.length) return t
      const r0 = simulate(cc, blocks, { sims: Math.min(cc.sims || 4000, 4000) }), rr0 = riskOfRuin(r0.nets, { bankroll: cc.bankroll, fee: cc.fee, horizon: cc.horizon, pPayout: r0.pPayout }); return { ...t, res: summarize(cc, r0, rr0) } })
      setSettings(s => ({ ...s, simTypes: next })); setRecalc(false) }, 20) }
  const savePreset = () => { const name = prompt('Preset name (e.g. "Topstep 150K")'); if (!name) return; const p = { ...presets, [name]: Object.fromEntries(RULE_KEYS.map(k => [k, c[k]])) }; setPresets(p) }
  const delPreset = name => { const p = { ...presets }; delete p[name]; setPresets(p) }
  const fromJournal = () => { if (!js.n) return; const perDay = Math.max(1, Math.round(js.n / Math.max(1, nDays))), risk = Math.round(Math.abs(js.avgLoss) || c.eRisk)
    const wr = +js.winrate.toFixed(1), rr = +(js.avgLoss ? js.avgWin / Math.abs(js.avgLoss) : 2).toFixed(2)
    setC(p => ({ ...p, eWinrate: wr, fWinrate: wr, eRr: rr, fRr: rr, eRisk: risk, fRisk: risk, ePerDay: perDay, fPerDay: perDay })) }
  const chart = useMemo(() => { if (!r) return []; const len = Math.max(...r.paths.map(x => x.path.length)); return Array.from({ length: len }, (_, i) => { const o = { d: i }; r.paths.forEach((x, j) => { o['p' + j] = x.path[Math.min(i, x.path.length - 1)] }); return o }) }, [r])
  const dh = useMemo(() => { if (!r) return []; const h = {}; r.passDays.forEach(x => { const b = Math.ceil(x / 5) * 5; h[b] = (h[b] || 0) + 1 }); return Object.entries(h).map(([k, v]) => ({ name: k + 'd', n: v, k: +k })).sort((a, b) => a.k - b.k) }, [r])

  const rc = r?.cfg || c
  const SECTIONS = [['ch', 'Challenge'], ['fu', 'Funded'], ['tr', 'Trading'], ['bu', 'Budget']]
  return (
    <div>
      <div className="toolbar"><Seg value={view} onChange={setView} items={[['sim', 'Simulate'], ['board', `Leaderboard${types.length ? ` (${types.length})` : ''}`], ['hist', `History${history.length ? ` (${history.length})` : ''}`]]} /></div>

      {view === 'board' && <Board rows={types} saved title="Saved account types — ranked by edge" onLoad={load} onRecalc={recalcAll} busy={recalc} onDelete={id => setSettings(s => ({ ...s, simTypes: (s.simTypes || []).filter(t => t.id !== id) }))}
        empty="No saved account types yet. Run a simulation, give it a name like “FundedNext 100K” and press Save — it lands here to compare against the others." />}
      {view === 'hist' && <div>
        {history.length > 0 && <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 10 }}><button className="btn sm" onClick={() => { if (confirm('Clear run history?')) { setSettings(s => ({ ...s, simHistory: [] })) } }}>Clear history</button></div>}
        <Board rows={history} title="Recent runs (last 30, this browser)" onLoad={load} empty="Run a simulation — every run is kept here so you can come back to it." /></div>}

      {view === 'sim' && <div className="grid simgrid" style={{ alignItems: 'start' }}>
        <motion.div className="card simpanel">
          <div style={{ display: 'flex', gap: 6, marginBottom: 10 }}>
            <select className="sel" value="" onChange={e => { const v = e.target.value; if (!v) return; if (v.startsWith('t:')) load(types.find(t => t.id === v.slice(2))); else setC(p => ({ ...p, ...presets[v] })) }}>
              <option value="">Load rules…</option>
              {types.length > 0 && <optgroup label="Saved account types">{types.map(t => <option key={t.id} value={'t:' + t.id}>{t.name}</option>)}</optgroup>}
              {Object.keys(presets).length > 0 && <optgroup label="Rule presets">{Object.keys(presets).map(k => <option key={k} value={k}>{k}</option>)}</optgroup>}</select>
            <button className="btn sm" onClick={savePreset}>Save rules</button></div>
          {Object.keys(presets).length > 0 && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginBottom: 10 }}>{Object.keys(presets).map(k => <span key={k} className="tag" style={{ fontSize: 11 }}>{k} <a style={{ cursor: 'pointer', marginLeft: 3, color: 'var(--mut)' }} onClick={() => confirm(`Delete preset "${k}"?`) && delPreset(k)}>×</a></span>)}</div>}
          <Seg small value={sec} onChange={setSec} items={SECTIONS} />
          <AnimatePresence mode="wait"><motion.div key={sec} className="form compact" style={{ marginTop: 12 }}>
            {sec === 'ch' && <>
              <div className="full"><label>Market</label><Seg small value={c.market} onChange={v => set('market', v)} items={MARKETS} /></div>
              <div className="full"><label>Challenge type</label><Seg small value={c.steps} onChange={v => { set('steps', v); setPh(1) }} items={STEPS} /></div>
              <Num {...P} k="size" label="Account size $" min={1} />
              <div style={{ display: 'flex', alignItems: 'flex-end' }}><button className="btn sm" style={{ width: '100%' }} title="Fills typical rules for this market as % of account size — edit to your firm" onClick={() => setC(p => ({ ...p, ...round(TEMPLATES[p.market](p.size)) }))}>Typical {MLABEL[c.market]} template</button></div>
              {c.steps === 0 && <div className="full note">Instant funding: no evaluation — you pay the fee and go straight to the funded rules (Funded tab).</div>}
              {c.steps === 2 && <div className="full"><Seg small value={ph} onChange={setPh} items={[[1, 'Phase 1'], [2, 'Phase 2']]} /></div>}
              {c.steps >= 1 && (c.steps === 1 || ph === 1) && <>
                <Num {...P} k="target" label="Profit target $" /><Num {...P} k="maxDD" label="Max drawdown $" />
                <Pick {...P} k="ddType" label="Drawdown type" opts={DD_TYPES} /><Num {...P} k="dailyLimit" label="Daily limit $ (0 off)" />
                <Pick {...P} k="hardDaily" label="On daily limit" opts={[[false, 'Stop the day'], [true, 'Fail account']]} /><Num {...P} k="minDays" label="Min trading days" />
                <Num {...P} k="consistency" label="Consistency % (0 off)" max={100} /><Num {...P} k="maxDays" label="Max days" min={1} /></>}
              {c.steps === 2 && ph === 2 && <>
                <Num {...P} k="target2" label="Phase 2 target $" /><Num {...P} k="maxDD2" label="Max drawdown $" />
                <Pick {...P} k="ddType2" label="Drawdown type" opts={DD_TYPES} /><Num {...P} k="dailyLimit2" label="Daily limit $ (0 off)" />
                <Num {...P} k="minDays2" label="Min trading days" /><Num {...P} k="maxDays2" label="Max days" min={1} />
                <Num {...P} k="consistency2" label="Consistency % (0 off)" max={100} /></>}</>}
            {sec === 'fu' && <>
              <div className="full"><Seg small value={fsec} onChange={setFsec} items={[['pay', 'Payouts'], ['rules', 'Funded rules']]} /></div>
              {fsec === 'rules' && <>
                <Num {...P} k="fDD" label="Max drawdown $" /><Pick {...P} k="fDdType" label="Drawdown type" opts={DD_TYPES} />
                <Num {...P} k="fDailyLimit" label="Daily limit $ (0 off)" /><Pick {...P} k="fHardDaily" label="On daily limit" opts={[[false, 'Stop the day'], [true, 'Fail account']]} />
                <Num {...P} k="fConsistency" label="Consistency % (0 off)" max={100} /><Num {...P} k="fMaxDays" label="Max funded days" min={1} /></>}
              {fsec === 'pay' && <>
                <Num {...P} k="payoutAt" label="Profit needed to request $" /><Num {...P} k="fMinDays" label="Min trading days / payout" />
                <Pick full {...P} k="payoutMode" label="How much you withdraw" opts={[['fixed', 'A fixed amount each time'], ['pct', 'A % of profit'], ['buffer', 'Everything above a buffer'], ['all', 'All profit']]} />
                {c.payoutMode === 'fixed' && <Num {...P} k="payoutAmount" label="Amount per payout $" min={1} />}
                {c.payoutMode === 'buffer' && <Num {...P} k="payoutBuffer" label="Buffer that stays $" />}
                {c.payoutMode === 'pct' && <Num {...P} k="payoutPct" label="% of profit withdrawn" min={1} max={100} />}
                <Num {...P} k="payoutMin" label="Min payout $ (0 none)" /><Num {...P} k="fCycleMin" label="Profit since last payout $" />
                <Num {...P} k="fWinDays" label="Winning days / payout" max={30} /><Num {...P} k="fWinDayMin" label="…each at least $" />
                <Pick full {...P} k="fLockAfterPay" label="Drawdown after a payout" opts={[[false, 'Unchanged'], [true, 'Locks at the starting balance']]} />
                <Pick {...P} k="afterPayout" label="After a payout" opts={[['continue', 'Keep trading'], ['close', 'Account closes']]} />
                <Num {...P} k="maxPayouts" label="Payouts to simulate" min={1} max={50} />
                <Num {...P} k="split" label="Profit split %" max={100} /><Num {...P} k="payoutCap" label="Cap per payout $ (0 none)" />
                <div className="full note">{c.payoutMode === 'fixed' ? `Each time profit reaches ${plain(c.payoutAt)}, you withdraw ${plain(c.payoutAmount)} (× ${c.split}% split).` : c.payoutMode === 'pct' ? `Each time profit reaches ${plain(c.payoutAt)}, you withdraw ${c.payoutPct}% of it (× ${c.split}% split).` : c.payoutMode === 'buffer' ? `Each time profit reaches ${plain(c.payoutAt)}, you withdraw everything above ${plain(c.payoutBuffer)} (× ${c.split}% split).` : `Each time profit reaches ${plain(c.payoutAt)}, you withdraw all of it (× ${c.split}% split).`} {c.afterPayout === 'close' ? 'Then the account is closed.' : `Then you keep trading — up to ${c.maxPayouts} payouts. If a withdrawal drops the balance to the liquidation level, the account ends.`}</div></>}</>}
            {sec === 'tr' && <>
              <div className="full"><Seg small value={c.source} onChange={v => set('source', v)} items={[['params', 'Parameters'], ['journal', 'Replay my journal days']]} /></div>
              {params ? <>
                <div className="full"><button className="btn sm" onClick={fromJournal} disabled={!js.n}>↧ Fill both from journal ({js.n} trades)</button></div>
                {c.steps !== 0 && <><div className="full note" style={{ fontWeight: 600, color: 'var(--tx)', marginTop: 2 }}>Challenge</div>
                  <Num {...P} k="eWinrate" label="Win rate %" max={100} /><Num {...P} k="eRr" label="Avg win / avg loss" />
                  <Num {...P} k="eRisk" label="Risk / trade $" min={1} /><Num {...P} k="ePerDay" label="Trades / day" min={1} max={20} /></>}
                <div className="full note" style={{ fontWeight: 600, color: 'var(--tx)', marginTop: 2 }}>Funded</div>
                <Num {...P} k="fWinrate" label="Win rate %" max={100} /><Num {...P} k="fRr" label="Avg win / avg loss" />
                <Num {...P} k="fRisk" label="Risk / trade $" min={1} /><Num {...P} k="fPerDay" label="Trades / day" min={1} max={20} />
                {c.steps !== 0 && <div className="full"><button className="btn sm" onClick={() => setC(p => ({ ...p, fWinrate: p.eWinrate, fRr: p.eRr, fRisk: p.eRisk, fPerDay: p.ePerDay }))}>Copy challenge → funded</button></div>}</>
                : <><div className="full note">Resamples whole days from your {nDays} real trading days (period selected at the top).{!nDays && ' No trades yet.'}</div>
                  {c.steps !== 0 && <Num {...P} k="eScale" label="Challenge size ×" min={0.05} />}<Num {...P} k="fScale" label="Funded size ×" min={0.05} />
                  {c.steps !== 0 && <div className="full"><button className="btn sm" onClick={() => setC(p => ({ ...p, fScale: p.eScale }))}>Copy challenge → funded</button></div>}</>}</>}
            {sec === 'bu' && <>
              <Num {...P} k="fee" label="Evaluation fee $" /><Num {...P} k="activation" label="Activation fee $" />
              <Num {...P} k="bankroll" label="Bankroll for ruin $" min={1} /><Num {...P} k="horizon" label="Ruin horizon (attempts)" min={1} max={1000} />
              <Num {...P} k="budget" label="Budget for EV $" /><Num {...P} k="sims" label="Simulations" min={200} max={20000} />
              <div className="full note">Risk of ruin = chance your bankroll can't pay for the next evaluation within the horizon, with first payouts added back.</div></>}
          </motion.div></AnimatePresence>
          <div style={{ marginTop: 14 }}><Seg small value={mode} onChange={setMode} items={[['one', 'One account'], ['multi', 'Several sizes']]} /></div>
          <button className="btn primary" style={{ width: '100%', marginTop: 8 }} disabled={busy || mBusy || (!params && !nDays)} onClick={() => mode === 'multi' ? setRunKey(k => k + 1) : go()}>{busy || mBusy ? 'Simulating…' : mode === 'multi' ? '▶ Simulate all sizes' : '▶ Run simulation'}</button>
          <div className="note" style={{ marginTop: 8, fontSize: 11 }}>Use your firm's current rules. Closed-trade P&L only — real breach odds are a bit higher.</div>
        </motion.div>

        <div style={{ minWidth: 0 }}>
          {mode === 'multi' ? <Sizes c={c} blocks={blocks} name={saveName} setName={setSaveName} runKey={runKey} onBusy={setMBusy} onSave={saveSized} onDrill={cfg => { setMode('one'); setC(cfg); go(cfg) }} /> :
          !r ? <div className="card empty">Set the rules on the left and run. Save the result as an account type to compare firms on the leaderboard.</div> : <>
            <motion.div className="card" style={{ padding: 12, marginBottom: 14, display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <input className="inp" style={{ flex: '1 1 220px' }} placeholder="Name this account type, e.g. FundedNext 100K Stellar" value={saveName} onChange={e => setSaveName(e.target.value)} onKeyDown={e => e.key === 'Enter' && saveType()} />
              <button className="btn primary" disabled={!saveName.trim()} onClick={saveType}>Save to leaderboard</button>
              {savedMsg && <span className="note" style={{ color: C.win }}>{savedMsg} · <a style={{ textDecoration: 'underline', cursor: 'pointer' }} onClick={() => setView('board')}>open</a></span>}
            </motion.div>
            <div className="grid g4">
              {rc.steps === 0 ? <Tile i={0} label="Gets paid per purchase" value={r.pPayout * 100} fmt={v => v.toFixed(1) + '%'} color={r.pPayout > .5 ? 'pos' : 'neg'} sub="instant funding — no evaluation" />
                : <Tile i={0} label={rc.steps === 2 ? 'Pass both phases' : 'Pass challenge'} value={r.pPass * 100} fmt={v => v.toFixed(1) + '%'} color={r.pPass > .5 ? 'pos' : r.pPass < .25 ? 'neg' : ''} sub={rc.steps === 2 ? `phase 1 ${pct(r.pPhase1)} · blow ${pct(r.pBlow)}` : `blow ${pct(r.pBlow)} · timeout ${pct(r.pTimeout)}`} />}
              <Tile i={1} label={rc.steps === 0 ? 'Gets paid' : 'Gets paid after pass'} value={r.pPayGivenPass * 100} fmt={v => v.toFixed(1) + '%'} color={r.pPayGivenPass > .5 ? 'pos' : 'neg'} sub={`${r.avgPayoutCount.toFixed(1)} payouts / paid account · lost ${pct(r.pFundedBlow)}`} />
              <Tile i={2} label="EV per attempt" value={r.evAttempt} fmt={v => money(v)} color={r.evAttempt >= 0 ? 'pos' : 'neg'} sub={`± ${plain(1.96 * (r.evSE || 0))} (95%) · ROI ${(r.roi * 100).toFixed(0)}% of the fee`} />
              <Tile i={3} label="Edge per paid account" value={isFinite(r.costPerPayout) ? r.avgPayout - r.costPerPayout : 0} fmt={v => isFinite(r.costPerPayout) ? money(v) : '—'} color={r.avgPayout - r.costPerPayout >= 0 ? 'pos' : 'neg'} sub={`payout ${plain(r.avgPayout)} − fees ${isFinite(r.costPerPayout) ? plain(r.costPerPayout) : '∞'}`} />
            </div>
            {edge && rc.source === 'params' && <EdgeCard edge={edge} rc={rc} r={r} onUse={cfg => apply({ eWinrate: cfg.eWinrate, fWinrate: cfg.fWinrate })} />}
            {(() => { const perFunded = rc.steps === 0 ? rc.fee : rc.fee / Math.max(r.pPass, 1e-9) + rc.activation, perPaid = r.costPerPayout, edge = r.avgPayout - perPaid
              const dd = { eod: 'trailing EOD', intraday: 'trailing intraday', static: 'static' }
              return <motion.div className="card mt" style={{ padding: '14px 18px' }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 10px', alignItems: 'center', fontSize: 14 }}>
                  <span className="note">How it adds up:</span>
                  {rc.steps !== 0 && <><span>fee {plain(rc.fee)} ÷ pass {pct(r.pPass)}{rc.activation ? ` + activation ${plain(rc.activation)}` : ''} = <b>{plain(perFunded)}</b> per funded account</span><span className="note">→</span></>}
                  <span>÷ gets paid {pct(r.pPayGivenPass)} = <b>{isFinite(perPaid) ? plain(perPaid) : '∞'}</b> per paid account</span><span className="note">→</span>
                  <span>payout {plain(r.avgPayout)}{r.avgPayoutCount > 1.05 ? ` (${r.avgPayoutCount.toFixed(1)} payouts)` : ''} − {isFinite(perPaid) ? plain(perPaid) : '∞'} = <b className={edge >= 0 ? 'pos' : 'neg'}>{isFinite(perPaid) ? money(edge) : '—'}</b> per paid account</span><span className="note">→</span>
                  <span>× {pct(r.pPayout)} of attempts get paid = <b className={r.evAttempt >= 0 ? 'pos' : 'neg'}>{money(r.evAttempt)}</b> per attempt</span>
                </div>
                <div className="note" style={{ marginTop: 8 }}>Funded rules used: {plain(rc.fDD)} {dd[rc.fDdType]} drawdown{rc.fDailyLimit ? `, ${plain(rc.fDailyLimit)} daily limit` : ''}{rc.fMinDays ? `, min ${rc.fMinDays} trading days before each payout` : ''}, max {rc.fMaxDays} days{rc.fConsistency ? `, consistency ${rc.fConsistency}%` : ''}. {rc.fDdType !== 'static' ? 'Trailing drawdown follows your profit, so it pays out less often than a static one.' : ''}</div>
              </motion.div> })()}
            <div className="grid g4 mt">
              <Tile i={8} label={rc.steps === 0 ? 'Days to pass' : 'Days to pass'} value={rc.steps === 0 ? '—' : r.avgDays} fmt={v => v.toFixed(1) + 'd'} sub={rc.steps === 0 ? 'instant funding' : `${pct(r.pPass)} of attempts pass`} />
              <Tile i={9} label="Funded → first payout" value={r.daysToPayout ?? '—'} fmt={v => v.toFixed(1) + 'd'} sub={r.daysBetweenPayouts ? `then every ${r.daysBetweenPayouts.toFixed(1)}d` : 'trading days on the funded account'} />
              <Tile i={10} label="Fee → first payout" value={r.cycleDays ?? '—'} fmt={v => v.toFixed(1) + 'd'} sub={r.cycleMedian != null ? `median ${r.cycleMedian}d · full cycle in trading days` : 'nobody got paid'} />
              <Tile i={11} label="EV per trading day" value={r.evPerDay} fmt={v => money(v)} color={r.evPerDay >= 0 ? 'pos' : 'neg'} sub={`≈${money(r.evPerDay * 21)} / month per account · attempt lasts ${r.attemptDays.toFixed(0)}d`} />
            </div>
            <div className="grid g2 mt viz-grid"><Funnel r={r} rc={rc} /><CycleBar r={r} rc={rc} /></div>
            <div className="grid g2 mt viz-grid"><Outcomes r={r} rc={rc} /><PayoutDays r={r} /></div>
            {ror && <div className="grid g4 mt">
              <Tile i={4} label={`Risk of ruin · ${plain(rc.bankroll)}`} value={ror.pRuin * 100} fmt={v => v.toFixed(1) + '%'} color={ror.pRuin > .3 ? 'neg' : ror.pRuin < .1 ? 'pos' : ''} sub={`${ror.affordable} evals affordable · ${rc.horizon} attempt horizon`} />
              <Tile i={5} label="No payout before money runs out" value={ror.pNoPayoutAffordable * 100} fmt={v => v.toFixed(1) + '%'} color={ror.pNoPayoutAffordable > .3 ? 'neg' : ''} sub="if you just buy until the bankroll is gone" />
              <Tile i={6} label={`Bankroll after ${rc.horizon} attempts`} value={ror.median} fmt={v => plain(v)} color={ror.median >= rc.bankroll ? 'pos' : 'neg'} sub={`10–90%: ${plain(ror.p10)} – ${plain(ror.p90)}`} />
              <Tile i={7} label="Ends in profit / doubles" value={ror.pProfit * 100} fmt={v => v.toFixed(0) + '%'} sub={`doubles bankroll ${pct(ror.pDouble)}`} />
            </div>}
            {alpha ? <Alpha a={alpha} c={rc} apply={apply} /> : <div className="card mt empty" style={{ padding: 24 }}>Searching for better sizing…</div>}
            <div className="grid g21 mt">
              <motion.div className="card"><h3>40 challenge paths · avg {r.avgDays.toFixed(1)} days to pass</h3>
                <StippleLines height={260} labels={chart.map(c => 'day ' + c.d)} fmt={v => plain(v)} refs={[{ y: rc.target, label: 'target' }, { y: -rc.maxDD, label: 'max DD' }]}
                  series={r.paths.map((x, j) => ({ name: j < 3 ? x.res : '', data: chart.map(c => c['p' + j] ?? null), alpha: x.res === 'pass' ? .55 : x.res === 'blow' ? .2 : .32, dashed: x.res === 'blow' }))} /></motion.div>
              <motion.div className="card"><h3>Days to pass</h3>
                <StippleBars data={dh.map(d => ({ name: d.name, pnl: d.n, n: d.n }))} height={260} fmt={v => v + ' runs'} /></motion.div>
            </div>
          </>}
        </div>
      </div>}
    </div>)
}
