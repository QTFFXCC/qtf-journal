import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { C } from './theme'
import { fadeUp } from './ui'
import { comboStats, DIM_LABEL, hasSetup, setupCode } from './setup'
import { money, plain, tone } from './utils'

const DIMS = ['T', 'M', 'I', 'target', 'rr', 'instr', 'time']
const METRICS = {
  avgR: { l: 'Expectancy (R)', f: v => (v >= 0 ? '+' : '') + v.toFixed(2) + 'R' },
  exp: { l: 'Expectancy ($/trade)', f: v => money(v) },
  pnl: { l: 'Net P&L', f: v => money(v) },
  winrate: { l: 'Win rate', f: v => v.toFixed(0) + '%' },
  pf: { l: 'Profit factor', f: v => isFinite(v) ? v.toFixed(2) : '∞' },
}
const PRESETS = [['Full setup', DIMS], ['T + M', ['T', 'M']], ['T + M + I', ['T', 'M', 'I']], ['Model + time', ['M', 'time']], ['Target + RR', ['target', 'rr']]]
const val = (g, m) => m === 'avgR' ? g.avgR : m === 'pf' ? (isFinite(g.pf) ? g.pf : 99) : g[m]
const signed = (v, m) => m === 'winrate' ? v - 50 : m === 'pf' ? v - 1 : v

function Pill({ on, children, onClick }) {
  return <motion.button whileTap={{ scale: .94 }} className="tag" onClick={onClick} style={{ cursor: 'pointer', padding: '5px 12px', background: on ? 'rgba(255,255,255,.9)' : undefined, color: on ? '#0a0a0b' : undefined, fontWeight: on ? 600 : 400 }}>{children}</motion.button>
}
function Rank({ title, list, m, max, onPick }) {
  return <motion.div className="card" {...fadeUp(2)}><h3>{title}</h3>
    {!list.length ? <div className="note">Not enough trades per combination yet.</div> :
      <div style={{ display: 'grid', gap: 10 }}>{list.map((g, i) => { const v = val(g, m), s = signed(v, m)
        return <motion.div key={g.key} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * .05 }} onClick={() => onPick(g.key)} style={{ cursor: 'pointer' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'baseline' }}>
            <span style={{ fontWeight: 500 }}>{g.parts.join(' + ')}</span><b className={tone(s)}>{METRICS[m].f(v)}</b></div>
          <div className="bar" style={{ margin: '5px 0 3px' }}><motion.div initial={{ width: 0 }} animate={{ width: Math.min(100, Math.abs(s) / (max || 1) * 100) + '%' }} transition={{ duration: .9 }} style={{ background: s >= 0 ? C.win : C.loss }} /></div>
          <div className="note">{g.n} trades · {g.winrate.toFixed(0)}% win · PF {isFinite(g.pf) ? g.pf.toFixed(2) : '∞'} · {money(g.pnl)}</div></motion.div> })}</div>}
  </motion.div>
}

export default function Setups({ trades, settings }) {
  const [dims, setDims] = useState(['T', 'M', 'I']), [showLow, setShowLow] = useState(false), [mins, setMins] = useState(30), [minN, setMinN] = useState(3), [m, setM] = useState('avgR')
  const [hx, setHx] = useState('M'), [hy, setHy] = useState('T'), [open, setOpen] = useState(null), [sort, setSort] = useState({ k: 'v', d: -1 })
  const tz = settings?.tz
  const withSetup = useMemo(() => trades.filter(hasSetup), [trades])
  const rows = useMemo(() => comboStats(withSetup, dims, tz, mins), [withSetup, dims, tz, mins])
  const metric = rows.some(r => r.avgR != null) ? m : (m === 'avgR' ? 'exp' : m)
  const ok = rows.filter(r => r.n >= minN && val(r, metric) != null)
  const sorted = [...ok].sort((a, b) => val(b, metric) - val(a, metric))
  const best = sorted.slice(0, Math.min(5, Math.ceil(sorted.length / 2))), worst = sorted.slice(best.length).reverse().slice(0, 5)
  const maxAbs = Math.max(0, ...ok.map(r => Math.abs(signed(val(r, metric), metric))))
  const perDim = DIMS.map(d => ({ d, items: comboStats(withSetup, [d], tz, mins).sort((a, b) => (val(b, metric) ?? -1e9) - (val(a, metric) ?? -1e9)) }))
  const heat = useMemo(() => {
    const cells = comboStats(withSetup, [hy, hx], tz, mins), xs = [...new Set(cells.map(c => c.parts[1]))].sort(), ys = [...new Set(cells.map(c => c.parts[0]))].sort()
    return { xs, ys, get: (y, x) => cells.find(c => c.parts[0] === y && c.parts[1] === x) }
  }, [withSetup, hx, hy, tz, mins])
  const heatMax = Math.max(1e-9, ...heat.ys.flatMap(y => heat.xs.map(x => { const c = heat.get(y, x); return c && c.n >= minN && val(c, metric) != null ? Math.abs(signed(val(c, metric), metric)) : 0 })))
  const lowCount = rows.filter(r => r.n < minN).length
  const table = [...rows].filter(r => showLow || r.n >= minN).sort((a, b) => { const x = sort.k === 'v' ? val(a, metric) ?? -1e9 : a[sort.k], y = sort.k === 'v' ? val(b, metric) ?? -1e9 : b[sort.k]; return typeof x === 'string' ? x.localeCompare(y) * sort.d : (x - y) * sort.d })
  const th = (k, l) => <th onClick={() => setSort(s => ({ k, d: s.k === k ? -s.d : -1 }))}>{l}{sort.k === k ? (sort.d > 0 ? ' ▲' : ' ▼') : ''}</th>
  const fmtCell = v => METRICS[metric].f(v)

  if (!withSetup.length) return <div className="card empty">No trades with setup codes yet. Open a trade and pick T / M / I / Target / RR in the Setup builder, or paste a code like T1+M2+I1+0.5+1:1/NQ 9:50.</div>
  return (
    <div>
      <motion.div className="card" {...fadeUp(0)}>
        <div style={{ display: 'grid', gap: 12 }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}><span className="note" style={{ width: 90 }}>Combine</span>
            {DIMS.map(d => <Pill key={d} on={dims.includes(d)} onClick={() => setDims(x => x.includes(d) ? (x.length > 1 ? x.filter(y => y !== d) : x) : DIMS.filter(y => x.includes(y) || y === d))}>{DIM_LABEL[d]}</Pill>)}</div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}><span className="note" style={{ width: 90 }}>Quick</span>
            {PRESETS.map(([l, ds]) => <button key={l} className="btn sm" onClick={() => setDims(ds)}>{l}</button>)}</div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}><span className="note" style={{ width: 90 }}>Rank by</span>
            <select className="sel" style={{ width: 'auto' }} value={metric} onChange={e => setM(e.target.value)}>{Object.entries(METRICS).map(([k, o]) => <option key={k} value={k}>{o.l}</option>)}</select>
            <span className="note">Min trades</span><input className="inp" type="number" min="1" style={{ width: 80 }} value={minN} onChange={e => setMinN(Math.max(1, +e.target.value || 1))} />
            <span className="note">Time bucket</span><select className="sel" style={{ width: 'auto' }} value={mins} onChange={e => setMins(+e.target.value)}>{[15, 30, 60].map(x => <option key={x} value={x}>{x} min (NY)</option>)}</select>
            <span className="note">{withSetup.length} trades with setups · {rows.length} combinations · {ok.length} with ≥ {minN} trades</span></div>
        </div></motion.div>

      {!ok.length && <div className="warnbox mt">Every combination of {dims.map(d => DIM_LABEL[d]).join(' + ')} has fewer than {minN} trades — too specific for statistics yet. Combine fewer parts (e.g. T + M) or lower “Min trades”.</div>}
      <div className="grid g2 mt"><Rank title="Best combinations" list={best} m={metric} max={maxAbs} onPick={setOpen} /><Rank title="Weakest combinations" list={worst} m={metric} max={maxAbs} onPick={setOpen} /></div>

      <motion.div className="card mt" {...fadeUp(3)}><h3>Each part on its own</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(190px,1fr))', gap: 18 }}>{perDim.map(({ d, items }) => <div key={d}>
          <div style={{ fontWeight: 600, marginBottom: 8, fontSize: 13 }}>{DIM_LABEL[d]}</div>
          {items.length ? items.map(g => { const v = val(g, metric), s = v == null ? 0 : signed(v, metric), low = g.n < minN
            const mx = Math.max(1e-9, ...items.map(x => val(x, metric) == null ? 0 : Math.abs(signed(val(x, metric), metric))))
            return <div key={g.key} style={{ marginBottom: 8, opacity: low ? .45 : 1 }} title={low ? `fewer than ${minN} trades` : ''}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}><span>{g.key}</span><span className={tone(s)}>{v == null ? '—' : fmtCell(v)} <span className="note">({g.n})</span></span></div>
              <div className="bar" style={{ height: 4 }}><motion.div initial={{ width: 0 }} animate={{ width: Math.abs(s) / mx * 100 + '%' }} transition={{ duration: .8 }} style={{ background: s >= 0 ? C.win : C.loss }} /></div></div> }) : <div className="note">—</div>}
        </div>)}</div></motion.div>

      <motion.div className="card mt" {...fadeUp(4)}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}><h3 style={{ margin: 0 }}>Heatmap</h3>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <select className="sel" style={{ width: 'auto' }} value={hy} onChange={e => setHy(e.target.value)}>{DIMS.filter(d => d !== hx).map(d => <option key={d} value={d}>{DIM_LABEL[d]}</option>)}</select><span className="note">×</span>
            <select className="sel" style={{ width: 'auto' }} value={hx} onChange={e => setHx(e.target.value)}>{DIMS.filter(d => d !== hy).map(d => <option key={d} value={d}>{DIM_LABEL[d]}</option>)}</select></div></div>
        <div style={{ overflowX: 'auto' }}><div style={{ display: 'grid', gridTemplateColumns: `110px repeat(${heat.xs.length}, minmax(92px,1fr))`, gap: 6 }}>
          <div />{heat.xs.map(x => <div key={x} className="note" style={{ textAlign: 'center' }}>{x}</div>)}
          {heat.ys.map((y, yi) => [<div key={y} className="note" style={{ display: 'flex', alignItems: 'center' }}>{y}</div>, ...heat.xs.map((x, xi) => { const c = heat.get(y, x), v = c ? val(c, metric) : null, s = v == null ? 0 : signed(v, metric), low = !c || c.n < minN
            const a = low ? 0 : .12 + .5 * Math.abs(s) / heatMax
            return <motion.div key={y + x} initial={{ opacity: 0, scale: .9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: (yi * heat.xs.length + xi) * .015 }}
              style={{ borderRadius: 10, padding: '10px 8px', textAlign: 'center', border: '1px solid var(--line)', background: low ? 'rgba(255,255,255,.02)' : s >= 0 ? `rgba(74,222,128,${a})` : `rgba(248,113,113,${a})` }}>
              <div style={{ fontWeight: 600, opacity: low ? .4 : 1 }}>{c && v != null ? fmtCell(v) : '—'}</div><div className="note">{c ? c.n + ' tr' : ''}</div></motion.div> })])}
        </div></div>
        <div className="note" style={{ marginTop: 10 }}>Faded cells have fewer than {minN} trades.</div></motion.div>

      <motion.div className="card mt" style={{ padding: 4 }} {...fadeUp(5)}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 14px 4px' }}><h3 style={{ margin: 0 }}>All combinations · click a row to see its trades</h3>
          {lowCount > 0 && <button className="btn sm" onClick={() => setShowLow(x => !x)}>{showLow ? 'Hide' : 'Show'} {lowCount} with &lt; {minN} trades</button>}</div>
        <div style={{ overflowX: 'auto' }}><table><thead><tr>{th('key', 'Combination')}{th('n', 'Trades')}{th('winrate', 'Win %')}{th('pf', 'PF')}{th('avgR', 'Avg R')}{th('exp', '$/trade')}{th('pnl', 'Net P&L')}{th('maxDD', 'Max DD')}</tr></thead>
          <tbody>{table.map(g => [
            <tr key={g.key} onClick={() => setOpen(open === g.key ? null : g.key)} style={{ opacity: g.n < minN ? .5 : 1 }}>
              <td style={{ fontWeight: 500 }}>{open === g.key ? '▾ ' : '▸ '}{g.parts.join(' + ')}</td><td>{g.n}</td><td>{g.winrate.toFixed(0)}%</td><td>{isFinite(g.pf) ? g.pf.toFixed(2) : '∞'}</td>
              <td className={tone(g.avgR)}>{g.avgR == null ? '—' : g.avgR.toFixed(2)}</td><td className={tone(g.exp)}>{money(g.exp)}</td><td className={tone(g.pnl)}><b>{money(g.pnl)}</b></td><td className="neg">{plain(g.maxDD)}</td></tr>,
            open === g.key && <tr key={g.key + 'x'} style={{ cursor: 'default', background: 'rgba(255,255,255,.02)' }}><td colSpan={8} style={{ whiteSpace: 'normal' }}>
              <AnimatePresence><motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} style={{ display: 'grid', gap: 4 }}>
                {[...g.trades].sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time)).map(t => <div key={t.id} style={{ display: 'flex', gap: 14, fontSize: 13 }}>
                  <span className="note" style={{ width: 130 }}>{t.date} {t.time}</span><span style={{ flex: 1 }}>{setupCode(t)}</span>
                  <span className={tone(+t.r)} style={{ width: 60, textAlign: 'right' }}>{t.r !== '' && t.r != null ? (+t.r).toFixed(2) + 'R' : ''}</span><b className={tone(+t.pnl)} style={{ width: 90, textAlign: 'right' }}>{money(+t.pnl)}</b></div>)}
              </motion.div></AnimatePresence></td></tr>])}</tbody></table></div></motion.div>
    </div>)
}
