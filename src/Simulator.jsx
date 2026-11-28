import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Bar, BarChart, CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import Alpha from './Alpha'
import { C } from './theme'
import { NumInput, Tile, fadeUp } from './ui'
import { dayBlocksOf, findAlpha, migrate, riskOfRuin, simulate } from './simEngine'
import { money, plain, stats, uid } from './utils'

const DD_TYPES = [['eod', 'Trailing EOD'], ['intraday', 'Trailing intraday'], ['static', 'Static']]
const PKEY = 'qtf-sim-presets', HKEY = 'qtf-sim-history'
const RULE_KEYS = ['target', 'maxDD', 'ddType', 'dailyLimit', 'hardDaily', 'minDays', 'consistency', 'maxDays', 'fee', 'fDD', 'fDdType', 'fDailyLimit', 'fHardDaily', 'payoutAt', 'fMinDays', 'fConsistency', 'split', 'payoutCap', 'payoutMode', 'activation', 'fMaxDays']
const pct = v => (v * 100).toFixed(1) + '%'
const tip = { contentStyle: { background: 'rgba(24,24,27,.92)', border: '1px solid rgba(255,255,255,.16)', borderRadius: 10, fontSize: 12 }, cursor: { fill: 'rgba(255,255,255,.04)' } }
const loadLS = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }

function Num({ c, set, k, label, min = 0, max }) { return <div><label>{label}</label><NumInput min={min} max={max} value={c[k]} onChange={v => set(k, v)} /></div> }
function Pick({ c, set, k, label, opts, full }) {
  return <div className={full ? 'full' : ''}><label>{label}</label><select className="sel" value={String(c[k])} onChange={e => set(k, e.target.value === 'true' ? true : e.target.value === 'false' ? false : e.target.value)}>
    {opts.map(([v, t]) => <option key={String(v)} value={String(v)}>{t}</option>)}</select></div>
}
function Seg({ items, value, onChange, small }) {
  return <div className="seg" style={small ? { padding: 2 } : undefined}>{items.map(([k, l]) => <button key={k} style={{ background: value === k ? 'rgba(255,255,255,.14)' : undefined, color: value === k ? '#fff' : undefined, fontSize: small ? 12 : undefined, padding: small ? '5px 6px' : undefined }} onClick={() => onChange(k)}>{l}</button>)}</div>
}

// what we keep about a run (small, synced)
const summarize = (c, r, ror) => ({ pPass: r.pPass, pPay: r.pPayGivenPass, pPayout: r.pPayout, avgPayout: r.avgPayout, ev: r.evAttempt, roi: r.roi, costPerPayout: isFinite(r.costPerPayout) ? r.costPerPayout : null,
  avgDays: r.avgDays, pBlow: r.pBlow, ror: ror?.pRuin ?? null, rorMedian: ror?.median ?? null, bankroll: c.bankroll, horizon: c.horizon, fee: c.fee, source: c.source })
const autoLabel = c => `${plain(c.target)} target · ${plain(c.maxDD)} DD · ${plain(c.fee)}`

const COLS = [['name', 'Account type'], ['ev', 'EV / attempt'], ['roi', 'ROI / fee'], ['pPayout', 'Eval → payout'], ['pPass', 'Pass'], ['pPay', 'Payout after pass'], ['costPerPayout', 'Fees / payout'], ['ror', 'Risk of ruin'], ['avgDays', 'Days to pass']]
const fmtCol = (k, v) => v == null ? '—' : ['pPass', 'pPay', 'pPayout', 'ror'].includes(k) ? pct(v) : k === 'roi' ? (v * 100).toFixed(0) + '%' : k === 'avgDays' ? v.toFixed(1) : ['ev'].includes(k) ? money(v) : k === 'costPerPayout' ? plain(v) : v

function Board({ rows, onLoad, onDelete, title, empty, saved }) {
  const [sort, setSort] = useState({ k: 'ev', d: -1 })
  const sorted = [...rows].sort((a, b) => { const x = sort.k === 'name' ? a.name : a.res[sort.k], y = sort.k === 'name' ? b.name : b.res[sort.k]
    if (x == null) return 1; if (y == null) return -1; return (typeof x === 'string' ? x.localeCompare(y) : x - y) * sort.d })
  const maxEv = Math.max(1, ...rows.map(r => Math.abs(r.res.ev)))
  if (!rows.length) return <div className="card empty">{empty}</div>
  return <motion.div className="card" style={{ padding: 4 }} {...fadeUp(0)}>
    <div style={{ padding: '12px 14px 2px' }}><h3 style={{ margin: 0 }}>{title}</h3></div>
    <div style={{ overflowX: 'auto' }}><table><thead><tr><th style={{ width: 28 }}>#</th>{COLS.map(([k, l]) => <th key={k} onClick={() => setSort(s => ({ k, d: s.k === k ? -s.d : (k === 'ror' || k === 'costPerPayout' || k === 'avgDays' ? 1 : -1) }))}>{l}{sort.k === k ? (sort.d > 0 ? ' ▲' : ' ▼') : ''}</th>)}<th></th></tr></thead>
      <tbody><AnimatePresence initial={false}>{sorted.map((r, i) => <motion.tr key={r.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ cursor: 'default' }}>
        <td className="note">{i === 0 && sort.k === 'ev' && sort.d < 0 ? '🏆' : i + 1}</td>
        <td><b style={{ fontWeight: 600 }}>{r.name}</b><div className="note">{saved ? new Date(r.at).toLocaleDateString() : new Date(r.at).toLocaleString()}{r.res.source === 'journal' ? ' · journal replay' : ''}</div></td>
        <td><b className={r.res.ev >= 0 ? 'pos' : 'neg'}>{money(r.res.ev)}</b><div className="bar" style={{ height: 3, marginTop: 4, width: 90 }}><div style={{ width: Math.abs(r.res.ev) / maxEv * 100 + '%', background: r.res.ev >= 0 ? C.win : C.loss }} /></div></td>
        {COLS.slice(2).map(([k]) => <td key={k} className={k === 'ror' ? (r.res.ror > .3 ? 'neg' : r.res.ror < .1 ? 'pos' : '') : k === 'roi' ? (r.res.roi >= 0 ? 'pos' : 'neg') : ''}>{fmtCol(k, r.res[k])}{k === 'ror' && r.res.bankroll ? <div className="note">{plain(r.res.bankroll)}</div> : null}</td>)}
        <td style={{ whiteSpace: 'nowrap' }}><button className="btn sm" onClick={() => onLoad(r)}>Load</button> {onDelete && <button className="btn sm" title="Delete" onClick={() => confirm(`Delete “${r.name}”?`) && onDelete(r.id)}>×</button>}</td>
      </motion.tr>)}</AnimatePresence></tbody></table></div></motion.div>
}

export default function Simulator({ trades, settings, setSettings }) {
  const [c, setC] = useState(() => migrate(loadLS('qtf-sim', {})))
  const [presets, setPresets] = useState(() => loadLS(PKEY, {}))
  const [history, setHistory] = useState(() => loadLS(HKEY, []))
  const [view, setView] = useState('sim'), [sec, setSec] = useState('ch')
  const [r, setR] = useState(null), [ror, setRor] = useState(null), [alpha, setAlpha] = useState(null), [busy, setBusy] = useState(false)
  const [saveName, setSaveName] = useState(''), [savedMsg, setSavedMsg] = useState('')
  const types = settings?.simTypes || []
  const js = useMemo(() => stats(trades), [trades])
  const blocks = useMemo(() => dayBlocksOf(trades), [trades])
  const set = (k, v) => setC(p => ({ ...p, [k]: v }))
  const P = { c, set }, params = c.source === 'params', nDays = blocks.length

  const go = (cc = c) => {
    try { localStorage.setItem('qtf-sim', JSON.stringify(cc)) } catch {}
    setBusy(true); setAlpha(null); setSavedMsg(''); setView('sim')
    setTimeout(() => {
      const res = simulate(cc, blocks, { keep: 40 }), rr = riskOfRuin(res.nets, { bankroll: cc.bankroll, fee: cc.fee, horizon: cc.horizon })
      setR(res); setRor(rr)
      const h = [{ id: uid(), name: autoLabel(cc), at: Date.now(), config: cc, res: summarize(cc, res, rr) }, ...history].slice(0, 30)
      setHistory(h); try { localStorage.setItem(HKEY, JSON.stringify(h)) } catch {}
      setTimeout(() => { setAlpha(findAlpha(cc, blocks)); setBusy(false) }, 20)
    }, 20)
  }
  const apply = v => { const cc = { ...c, ...v }; setC(cc); go(cc) }
  const saveType = () => { if (!r || !saveName.trim()) return
    const entry = { id: uid(), name: saveName.trim(), at: Date.now(), config: c, res: summarize(c, r, ror) }
    setSettings({ ...settings, simTypes: [entry, ...types.filter(t => t.name !== entry.name)] }); setSavedMsg(`Saved “${entry.name}” to the leaderboard`); setSaveName('') }
  const load = t => { const cc = migrate(t.config); setC(cc); setSaveName(t.name); go(cc) }
  const savePreset = () => { const name = prompt('Preset name (e.g. "Topstep 150K")'); if (!name) return; const p = { ...presets, [name]: Object.fromEntries(RULE_KEYS.map(k => [k, c[k]])) }; setPresets(p); localStorage.setItem(PKEY, JSON.stringify(p)) }
  const delPreset = name => { const p = { ...presets }; delete p[name]; setPresets(p); localStorage.setItem(PKEY, JSON.stringify(p)) }
  const fromJournal = () => { if (!js.n) return; const perDay = Math.max(1, Math.round(js.n / Math.max(1, nDays))), risk = Math.round(Math.abs(js.avgLoss) || c.eRisk)
    setC(p => ({ ...p, winrate: +js.winrate.toFixed(1), rr: +(js.avgLoss ? js.avgWin / Math.abs(js.avgLoss) : 2).toFixed(2), eRisk: risk, fRisk: risk, ePerDay: perDay, fPerDay: perDay })) }
  const chart = useMemo(() => { if (!r) return []; const len = Math.max(...r.paths.map(x => x.path.length)); return Array.from({ length: len }, (_, i) => { const o = { d: i }; r.paths.forEach((x, j) => { o['p' + j] = x.path[Math.min(i, x.path.length - 1)] }); return o }) }, [r])
  const dh = useMemo(() => { if (!r) return []; const h = {}; r.passDays.forEach(x => { const b = Math.ceil(x / 5) * 5; h[b] = (h[b] || 0) + 1 }); return Object.entries(h).map(([k, v]) => ({ name: k + 'd', n: v, k: +k })).sort((a, b) => a.k - b.k) }, [r])

  const SECTIONS = [['ch', 'Challenge'], ['fu', 'Funded'], ['tr', 'Trading'], ['bu', 'Budget']]
  return (
    <div>
      <div className="toolbar"><Seg value={view} onChange={setView} items={[['sim', 'Simulate'], ['board', `Leaderboard${types.length ? ` (${types.length})` : ''}`], ['hist', `History${history.length ? ` (${history.length})` : ''}`]]} /></div>

      {view === 'board' && <Board rows={types} saved title="Saved account types — ranked by edge" onLoad={load} onDelete={id => setSettings({ ...settings, simTypes: types.filter(t => t.id !== id) })}
        empty="No saved account types yet. Run a simulation, give it a name like “FundedNext 100K” and press Save — it lands here to compare against the others." />}
      {view === 'hist' && <div>
        {history.length > 0 && <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 10 }}><button className="btn sm" onClick={() => { if (confirm('Clear run history?')) { setHistory([]); localStorage.removeItem(HKEY) } }}>Clear history</button></div>}
        <Board rows={history} title="Recent runs (last 30, this browser)" onLoad={load} empty="Run a simulation — every run is kept here so you can come back to it." /></div>}

      {view === 'sim' && <div className="grid simgrid" style={{ alignItems: 'start' }}>
        <motion.div className="card simpanel" {...fadeUp(0)}>
          <div style={{ display: 'flex', gap: 6, marginBottom: 10 }}>
            <select className="sel" value="" onChange={e => { const v = e.target.value; if (!v) return; if (v.startsWith('t:')) load(types.find(t => t.id === v.slice(2))); else setC(p => ({ ...p, ...presets[v] })) }}>
              <option value="">Load rules…</option>
              {types.length > 0 && <optgroup label="Saved account types">{types.map(t => <option key={t.id} value={'t:' + t.id}>{t.name}</option>)}</optgroup>}
              {Object.keys(presets).length > 0 && <optgroup label="Rule presets">{Object.keys(presets).map(k => <option key={k} value={k}>{k}</option>)}</optgroup>}</select>
            <button className="btn sm" onClick={savePreset}>Save rules</button></div>
          {Object.keys(presets).length > 0 && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginBottom: 10 }}>{Object.keys(presets).map(k => <span key={k} className="tag" style={{ fontSize: 11 }}>{k} <a style={{ cursor: 'pointer', marginLeft: 3, color: 'var(--mut)' }} onClick={() => confirm(`Delete preset "${k}"?`) && delPreset(k)}>×</a></span>)}</div>}
          <Seg small value={sec} onChange={setSec} items={SECTIONS} />
          <AnimatePresence mode="wait"><motion.div key={sec} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: .15 }} className="form compact" style={{ marginTop: 12 }}>
            {sec === 'ch' && <>
              <Num {...P} k="target" label="Profit target $" /><Num {...P} k="maxDD" label="Max drawdown $" />
              <Pick {...P} k="ddType" label="Drawdown type" opts={DD_TYPES} /><Num {...P} k="dailyLimit" label="Daily limit $ (0 off)" />
              <Pick {...P} k="hardDaily" label="On daily limit" opts={[[false, 'Stop the day'], [true, 'Fail account']]} /><Num {...P} k="minDays" label="Min trading days" />
              <Num {...P} k="consistency" label="Consistency % (0 off)" max={100} /><Num {...P} k="maxDays" label="Max days" min={1} /></>}
            {sec === 'fu' && <>
              <Num {...P} k="payoutAt" label="Profit for payout $" /><Num {...P} k="fDD" label="Max drawdown $" />
              <Pick {...P} k="fDdType" label="Drawdown type" opts={DD_TYPES} /><Num {...P} k="fDailyLimit" label="Daily limit $ (0 off)" />
              <Pick {...P} k="fHardDaily" label="On daily limit" opts={[[false, 'Stop the day'], [true, 'Fail account']]} /><Num {...P} k="fMinDays" label="Min funded days" />
              <Num {...P} k="fConsistency" label="Consistency % (0 off)" max={100} /><Num {...P} k="fMaxDays" label="Max days" min={1} />
              <Num {...P} k="split" label="Profit split %" max={100} /><Num {...P} k="payoutCap" label="Payout cap $ (0 none)" />
              <Pick full {...P} k="payoutMode" label="Payout amount" opts={[['target', 'Withdraw the threshold (keeps buffer)'], ['all', 'Withdraw all profit at request']]} /></>}
            {sec === 'tr' && <>
              <div className="full"><Seg small value={c.source} onChange={v => set('source', v)} items={[['params', 'Parameters'], ['journal', 'Replay my journal days']]} /></div>
              {params ? <><Num {...P} k="winrate" label="Win rate %" max={100} /><Num {...P} k="rr" label="Avg win / avg loss" />
                <div className="full"><button className="btn sm" onClick={fromJournal} disabled={!js.n}>↧ Fill from journal ({js.n} trades)</button></div></>
                : <div className="full note">Resamples whole days from your {nDays} real trading days (period selected at the top).{!nDays && ' No trades yet.'}</div>}
              <div className="full note" style={{ fontWeight: 600, color: 'var(--tx)', marginTop: 4 }}>Sizing</div>
              {params ? <><Num {...P} k="eRisk" label="Challenge risk / trade $" min={1} /><Num {...P} k="ePerDay" label="Challenge trades / day" min={1} max={20} />
                <Num {...P} k="fRisk" label="Funded risk / trade $" min={1} /><Num {...P} k="fPerDay" label="Funded trades / day" min={1} max={20} /></>
                : <><Num {...P} k="eScale" label="Challenge size ×" min={0.05} /><Num {...P} k="fScale" label="Funded size ×" min={0.05} /></>}
              <div className="full"><button className="btn sm" onClick={() => setC(p => ({ ...p, fRisk: p.eRisk, fPerDay: p.ePerDay, fScale: p.eScale }))}>Copy challenge sizing → funded</button></div></>}
            {sec === 'bu' && <>
              <Num {...P} k="fee" label="Evaluation fee $" /><Num {...P} k="activation" label="Activation fee $" />
              <Num {...P} k="bankroll" label="Bankroll for ruin $" min={1} /><Num {...P} k="horizon" label="Ruin horizon (attempts)" min={1} max={1000} />
              <Num {...P} k="budget" label="Budget for EV $" /><Num {...P} k="sims" label="Simulations" min={200} max={20000} />
              <div className="full note">Risk of ruin = chance your bankroll can't pay for the next evaluation within the horizon, with first payouts added back.</div></>}
          </motion.div></AnimatePresence>
          <button className="btn primary" style={{ width: '100%', marginTop: 14 }} disabled={busy || (!params && !nDays)} onClick={() => go()}>{busy ? 'Simulating…' : '▶ Run simulation'}</button>
          <div className="note" style={{ marginTop: 8, fontSize: 11 }}>Use your firm's current rules. Closed-trade P&L only — real breach odds are a bit higher.</div>
        </motion.div>

        <div style={{ minWidth: 0 }}>
          {!r ? <div className="card empty">Set the rules on the left and run. Save the result as an account type to compare firms on the leaderboard.</div> : <>
            <motion.div className="card" {...fadeUp(0)} style={{ padding: 12, marginBottom: 14, display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <input className="inp" style={{ flex: '1 1 220px' }} placeholder="Name this account type, e.g. FundedNext 100K Stellar" value={saveName} onChange={e => setSaveName(e.target.value)} onKeyDown={e => e.key === 'Enter' && saveType()} />
              <button className="btn primary" disabled={!saveName.trim()} onClick={saveType}>Save to leaderboard</button>
              {savedMsg && <span className="note" style={{ color: C.win }}>{savedMsg} · <a style={{ textDecoration: 'underline', cursor: 'pointer' }} onClick={() => setView('board')}>open</a></span>}
            </motion.div>
            <div className="grid g4">
              <Tile i={0} label="Pass challenge" value={r.pPass * 100} fmt={v => v.toFixed(1) + '%'} color={r.pPass > .5 ? 'pos' : r.pPass < .25 ? 'neg' : ''} sub={`blow ${pct(r.pBlow)} · timeout ${pct(r.pTimeout)}`} />
              <Tile i={1} label="Payout after pass" value={r.pPayGivenPass * 100} fmt={v => v.toFixed(1) + '%'} color={r.pPayGivenPass > .5 ? 'pos' : 'neg'} sub={`funded blown ${pct(r.pFundedBlow)}`} />
              <Tile i={2} label="EV per attempt" value={r.evAttempt} fmt={v => money(v)} color={r.evAttempt >= 0 ? 'pos' : 'neg'} sub={`ROI ${(r.roi * 100).toFixed(0)}% of the fee`} />
              <Tile i={3} label="Fees per payout" value={isFinite(r.costPerPayout) ? r.costPerPayout : 0} fmt={v => isFinite(r.costPerPayout) ? plain(v) : '∞'} sub={`avg first payout ${plain(r.avgPayout)}`} />
            </div>
            {ror && <div className="grid g4 mt">
              <Tile i={4} label={`Risk of ruin · ${plain(c.bankroll)}`} value={ror.pRuin * 100} fmt={v => v.toFixed(1) + '%'} color={ror.pRuin > .3 ? 'neg' : ror.pRuin < .1 ? 'pos' : ''} sub={`${ror.affordable} evals affordable · ${c.horizon} attempt horizon`} />
              <Tile i={5} label="No payout before money runs out" value={ror.pNoPayoutAffordable * 100} fmt={v => v.toFixed(1) + '%'} color={ror.pNoPayoutAffordable > .3 ? 'neg' : ''} sub="if you just buy until the bankroll is gone" />
              <Tile i={6} label={`Bankroll after ${c.horizon} attempts`} value={ror.median} fmt={v => plain(v)} color={ror.median >= c.bankroll ? 'pos' : 'neg'} sub={`10–90%: ${plain(ror.p10)} – ${plain(ror.p90)}`} />
              <Tile i={7} label="Ends in profit / doubles" value={ror.pProfit * 100} fmt={v => v.toFixed(0) + '%'} sub={`doubles bankroll ${pct(ror.pDouble)}`} />
            </div>}
            {alpha ? <Alpha a={alpha} c={c} apply={apply} /> : <div className="card mt empty" style={{ padding: 24 }}>Searching for better sizing…</div>}
            <div className="grid g21 mt">
              <motion.div className="card" {...fadeUp(8)}><h3>40 challenge paths · avg {r.avgDays.toFixed(1)} days to pass</h3>
                <ResponsiveContainer width="100%" height={240}><LineChart data={chart}><CartesianGrid stroke={C.grid} vertical={false} />
                  <XAxis dataKey="d" stroke={C.axis} fontSize={10} tickLine={false} axisLine={false} /><YAxis stroke={C.axis} fontSize={10} tickLine={false} axisLine={false} width={50} tickFormatter={v => plain(v)} />
                  <ReferenceLine y={c.target} stroke={C.win} strokeDasharray="5 4" /><ReferenceLine y={-c.maxDD} stroke={C.loss} strokeDasharray="5 4" />
                  {r.paths.map((x, j) => <Line key={j} type="linear" dataKey={'p' + j} dot={false} strokeWidth={1.2} animationDuration={1400} stroke={x.res === 'pass' ? C.win : x.res === 'blow' ? C.loss : C.mut} strokeOpacity={.55} />)}
                </LineChart></ResponsiveContainer></motion.div>
              <motion.div className="card" {...fadeUp(9)}><h3>Days to pass</h3>
                <ResponsiveContainer width="100%" height={240}><BarChart data={dh}><XAxis dataKey="name" stroke={C.axis} fontSize={10} tickLine={false} axisLine={false} /><YAxis stroke={C.axis} fontSize={10} tickLine={false} axisLine={false} width={30} />
                  <Tooltip {...tip} /><Bar dataKey="n" fill={C.win} radius={[5, 5, 0, 0]} animationDuration={900} /></BarChart></ResponsiveContainer></motion.div>
            </div>
          </>}
        </div>
      </div>}
    </div>)
}
