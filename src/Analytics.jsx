import { useState } from 'react'
import { Insights, MyWeek } from './Report'
import Setups from './Setups'
import Recap from './Recap'
import { motion } from 'framer-motion'
import { ResultScatter, StippleBars, StippleLines, VHead } from './Viz'
import { Tile, Tip, fadeUp } from './ui'
import { C } from './theme'
import { advanced, groupSum, hourIn, money, plain, stats, tagStats, tone } from './utils'

const axis = { stroke: C.axis, fontSize: 10, tickLine: false, axisLine: false }
const f2 = v => v.toFixed(2)
const ScatterTip = ({ active, payload }) => active && payload?.length ? <div className="rc-tip"><div>{payload[0].payload.date} {payload[0].payload.instr}</div>
  <div>{payload[0].name}: {plain(payload[0].value)}</div><div className={tone(payload[1]?.value)}>P&L: {money(payload[1]?.value || 0)}</div></div> : null

function Scat({ data, xKey, title, hint, unit = '$' }) {
  const f = v => unit === 'R' ? (+v).toFixed(2) + 'R' : plain(v)
  return <div className="card vcard"><VHead title={title} />
    <ResultScatter points={data.map(d => ({ x: +d[xKey] || 0, y: +d.pnl || 0, label: `${d.date} ${d.instr || ''}` }))} xLabel={xKey.toUpperCase() + (unit === 'R' ? ', R' : '')} xFmt={f} {...(unit === 'R' ? { yFmt: f } : {})} height={260} />
    <small className="note" style={{ display: 'block', padding: '0 18px 16px' }}>{hint}</small></div>
}

export default function Analytics(props) {
  const { settings, setSettings, btTrades = [] } = props, [view, setView] = useState(settings?.anView || 'overview'), [scope, setScope] = useState('live')
  if (scope === 'bt') props = { ...props, trades: btTrades, allTrades: props.btAll || btTrades }
  const go = v => { setView(v); setSettings?.(s => ({ ...s, anView: v })) }
  return <div>
    {btTrades.length > 0 && <div className="seg an-scope" role="tablist" aria-label="Which trades">{[['live', 'Live trading'], ['bt', `Backtest · ${btTrades.length}`]].map(([k, l]) => <button key={k} role="tab" aria-selected={scope === k} className={scope === k ? 'on' : ''} onClick={() => setScope(k)}>{l}</button>)}</div>}
    <div className="seg pviews" role="tablist">{[['overview', 'Overview'], ['insights', 'Insights'], ['setups', 'Setups'], ['recap', 'Recap']].map(([k, l]) => <button key={k} role="tab" aria-selected={view === k} className={view === k ? 'on' : ''} onClick={() => go(k)}>{l}</button>)}</div>
    {view === 'insights' ? <div className="rp"><MyWeek trades={props.trades} days={props.days} settings={settings} /><Insights trades={props.trades} /></div> : view === 'setups' ? <Setups trades={props.trades} settings={settings} /> : view === 'recap' ? <Recap {...props} /> : <Overview {...props} />}
  </div>
}

function Overview({ trades, accounts = [], settings }) {
  if (trades.length < 3) return <div className="card empty">Add at least 3 trades to see analytics.</div>
  const a = advanced(trades)
  const ex = a.withEx.map(t => { const e = a.exOf(t); return { mae: e.mae, mfe: e.mfe, pnl: a.exUnit === 'R' ? (e.res ?? 0) : +t.pnl || 0, date: t.date, instr: t.instr } })
  const tz = settings?.tz || 'UTC'
  const hours = groupSum(trades.filter(t => t.time && t.date), t => String(hourIn(t.date, t.time, tz)).padStart(2, '0') + ':00').sort((x, y) => x.name.localeCompare(y.name))
  const dds = accounts.map(x => +x.maxDD).filter(x => x > 0), minDD = dds.length ? Math.min(...dds) : 0
  const streakRisk = minDD ? minDD / Math.max(8, 2 * a.worstStreak) : 0
  const tags = tagStats(trades)
  const k = a.kelly, kc = k > 0 ? 'pos' : 'neg'
  const items = [
    ['Sharpe (annualized)', a.sharpe, f2, a.sharpe >= 1 ? 'pos' : a.sharpe < 0 ? 'neg' : '', a.sampleDays < 60 ? `only ${a.sampleDays} days — low confidence` : `${a.sampleDays} business days, idle days = 0`],
    ['Sortino (annualized)', a.sortino, f2, a.sortino >= 1 ? 'pos' : a.sortino < 0 ? 'neg' : '', 'penalizes downside days only'],
    ['SQN (Van Tharp)', a.sqn, f2, a.sqn >= 2 ? 'pos' : a.sqn < 0 ? 'neg' : '', 'N capped at 100 · > 2 good, > 3 excellent'],
    ['Kelly % (' + a.kellyUnit + '-based)', k * 100, v => v.toFixed(1) + '%', kc, `Half-Kelly ${(a.halfKelly * 100).toFixed(1)}% — of capital, not of prop DD`],
    ['Payoff ratio', a.payoff, f2, '', 'avg win / avg loss'],
    ['Recovery factor', a.recovery, f2, a.recovery > 3 ? 'pos' : '', 'net P&L / max drawdown'],
    ['Green days', a.tradingDays ? a.greenDays / a.tradingDays * 100 : 0, v => v.toFixed(0) + '%', '', `${a.greenDays} of ${a.tradingDays} trading days`],
    ['Prop risk / trade', streakRisk, v => minDD ? plain(v) : '—', '', minDD ? `max DD ${plain(minDD)} ÷ (2 × worst streak ${a.worstStreak}, min 8)` : 'add an account to compute'],
  ]
  const ex2 = [
    ['Avg MAE', a.avgMae, v => a.exUnit === 'R' ? v.toFixed(2) + 'R' : plain(v), '', 'how far trades go against you'],
    ['Avg MFE', a.avgMfe, v => a.exUnit === 'R' ? v.toFixed(2) + 'R' : plain(v), '', 'how far trades go in your favor'],
    ['Edge ratio', a.edgeRatio, f2, a.edgeRatio > 1.5 ? 'pos' : '', 'MFE / MAE, > 1 means entry edge'],
    ['Capture (wins)', a.capture, v => v.toFixed(0) + '%', a.capture > 60 ? 'pos' : '', 'share of MFE you keep'],
  ]
  return (
    <div>
      <div className="grid g4">{items.map(([l, v, fm, c, sub], i) => <Tile key={l} i={i} label={l} value={v} fmt={fm} color={c} sub={sub} />)}</div>
      <div className="grid g4 mt">{ex2.map(([l, v, fm, c, sub], i) => <Tile key={l} i={i + 8} label={l} value={v} fmt={fm} color={c} sub={a.withEx.length ? sub : 'fill in MAE/MFE on trades'} />)}</div>
      {(() => { const on = trades.filter(t => t.onPlan === 'yes'), off = trades.filter(t => t.onPlan === 'no'); if (!on.length && !off.length) return null
        const so = stats(on), sf = stats(off)
        return <div className="grid g4 mt">
          <Tile i={12} label="Trades by plan" value={on.length / (on.length + off.length) * 100} fmt={v => v.toFixed(0) + '%'} color={on.length >= off.length * 4 ? 'pos' : 'neg'} sub={`${on.length} by plan · ${off.length} off plan`} />
          <Tile i={13} label="Expectancy — by plan" value={so.expectancy} fmt={v => money(v)} color={so.expectancy >= 0 ? 'pos' : 'neg'} sub={`${so.winrate.toFixed(0)}% win · PF ${isFinite(so.pf) ? so.pf.toFixed(2) : '∞'}`} />
          <Tile i={14} label="Expectancy — off plan" value={sf.expectancy} fmt={v => money(v)} color={sf.expectancy >= 0 ? 'pos' : 'neg'} sub={`${sf.winrate.toFixed(0)}% win · PF ${isFinite(sf.pf) ? sf.pf.toFixed(2) : '∞'}`} />
          <Tile i={15} label="Net P&L of off-plan trades" value={sf.total} fmt={v => money(v)} color={sf.total >= 0 ? 'pos' : 'neg'} sub="what deviating from the plan cost or made" />
        </div> })()}
      <AfterStreak trades={trades} />
      <div className="grid g2 mt">
        <div className="card vcard"><VHead title="Drawdown (underwater)" right={a.under.length ? money(Math.min(...a.under.map(d => d.dd))) : ''} />
          <StippleLines series={[{ name: 'Drawdown', data: a.under.map(d => d.dd), main: true }]} labels={a.under.map(d => '#' + d.i)} height={240} /></div>
        <div className="card vcard"><VHead title="R distribution" info="How many trades ended at each R. Below the line: losing buckets." />
          <StippleBars data={(() => { const h = a.hist, f = h.findIndex(x => x.n), l = h.length - 1 - [...h].reverse().findIndex(x => x.n); return f < 0 ? [] : h.slice(f, l + 1) })().map(h => ({ name: h.name, pnl: h.neg ? -h.n : h.n, n: h.n }))} height={240} fmt={v => Math.abs(v) + ' trades'} /></div>
      </div>
      {ex.length > 2 && <div className="grid g2 mt">
        <Scat data={ex} unit={a.exUnit} xKey="mae" title={a.exUnit === 'R' ? 'MAE vs result (R)' : 'MAE vs P&L'} hint="If winners barely go against you while losers go deep, your stop can likely be tighter." />
        <Scat data={ex} unit={a.exUnit} xKey="mfe" title={a.exUnit === 'R' ? 'MFE vs result (R)' : 'MFE vs P&L'} hint="Large MFE with weak P&L means you leave money on the table: review partials and trailing." /></div>}
      <div className="grid g21 mt">
        <motion.div className="card"><h3>Entry arguments — statistics</h3>
          {tags.length ? <div style={{ overflowX: 'auto' }}><table><thead><tr><th>Argument</th><th>Trades</th><th>Win rate</th><th>PF</th><th>Avg R</th><th>Expect.</th><th>P&L</th></tr></thead><tbody>
            {tags.map(g => <tr key={g.name} style={{ cursor: 'default' }}><td><span className="tag">{g.name}</span></td><td>{g.n}</td><td>{g.winrate.toFixed(0)}%</td><td>{isFinite(g.pf) ? g.pf.toFixed(2) : '∞'}</td><td className={tone(g.avgR)}>{g.avgR.toFixed(2)}</td><td className={tone(g.exp)}>{money(g.exp)}</td><td className={tone(g.pnl)}><b>{money(g.pnl)}</b></td></tr>)}</tbody></table></div>
            : <div className="empty">Tag your trades with arguments — per-argument stats will appear here</div>}</motion.div>
        <div className="card vcard"><VHead title="P&L by hour · New York time" /><StippleBars data={hours} height={260} /></div>
      </div>
    </div>)
}

// the next trade after a run of wins or losses on the same day — tilt and euphoria show up here in numbers
function AfterStreak({ trades }) {
  const sorted = [...trades].filter(t => t.date).sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')))
  const B = [['first', 'First trade of the day'], ['w1', 'After 1 win'], ['w2', 'After 2+ wins in a row'], ['l1', 'After 1 loss'], ['l2', 'After 2+ losses in a row']], g = Object.fromEntries(B.map(([k]) => [k, []]))
  let day = '', run = 0
  for (const t of sorted) { if (t.date !== day) { day = t.date; run = 0 }
    g[run === 0 ? 'first' : run === 1 ? 'w1' : run >= 2 ? 'w2' : run === -1 ? 'l1' : 'l2'].push(t)
    const p = +t.pnl || 0; run = p > 0 ? (run > 0 ? run + 1 : 1) : p < 0 ? (run < 0 ? run - 1 : -1) : run }
  const rows = B.map(([k, l]) => { const ts = g[k], st = stats(ts), rs = ts.filter(t => t.r !== '' && t.r != null && isFinite(+t.r)); return { k, l, n: ts.length, st, r: rs.length ? rs.reduce((a, t) => a + +t.r, 0) / rs.length : null } })
  if (rows.filter(r => r.k !== 'first' && r.n).length === 0) return null
  return <motion.div className="card mt"><h3>After a streak · same day</h3>
    <p className="note">How the next trade does after wins or losses in a row on the same day. Worse results after 2+ losses point to tilt; after 2+ wins, to euphoria. Under ~20 trades in a row of the table is not conclusive.</p>
    <div style={{ overflowX: 'auto' }}><table><thead><tr><th>Situation</th><th>Trades</th><th>Win rate</th><th>Avg R</th><th>Expect.</th><th>P&L</th></tr></thead><tbody>
      {rows.map(r => <tr key={r.k} style={{ cursor: 'default' }}><td>{r.l}</td><td>{r.n}</td><td>{r.n ? r.st.winrate.toFixed(0) + '%' : '—'}</td><td className={tone(r.r || 0)}>{r.r == null ? '—' : r.r.toFixed(2)}</td><td className={tone(r.st.expectancy)}>{r.n ? money(r.st.expectancy) : '—'}</td><td className={tone(r.st.total)}>{r.n ? money(r.st.total) : '—'}</td></tr>)}
    </tbody></table></div></motion.div>
}
