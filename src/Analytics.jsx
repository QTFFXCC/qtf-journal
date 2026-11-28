import { motion } from 'framer-motion'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ReferenceLine, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis } from 'recharts'
import { Tile, Tip, fadeUp } from './ui'
import { C } from './theme'
import { advanced, groupSum, hourIn, money, plain, stats, tagStats, tone } from './utils'

const axis = { stroke: C.axis, fontSize: 10, tickLine: false, axisLine: false }
const f2 = v => v.toFixed(2)
const ScatterTip = ({ active, payload }) => active && payload?.length ? <div className="rc-tip"><div>{payload[0].payload.date} {payload[0].payload.instr}</div>
  <div>{payload[0].name}: {plain(payload[0].value)}</div><div className={tone(payload[1]?.value)}>P&L: {money(payload[1]?.value || 0)}</div></div> : null

function Scat({ data, xKey, title, hint }) {
  return <motion.div className="card" {...fadeUp(8)}><h3>{title}</h3>
    <ResponsiveContainer width="100%" height={240}><ScatterChart><CartesianGrid stroke="rgba(255,255,255,.06)" />
      <XAxis type="number" dataKey={xKey} name={xKey.toUpperCase()} {...axis} tickFormatter={v => plain(v)} /><YAxis type="number" dataKey="pnl" name="P&L" {...axis} width={55} tickFormatter={v => plain(v)} /><ZAxis range={[40, 40]} />
      <ReferenceLine y={0} stroke="#444" /><Tooltip content={<ScatterTip />} cursor={{ strokeDasharray: '3 3' }} />
      <Scatter data={data} animationDuration={900}>{data.map((d, i) => <Cell key={i} fill={d.pnl >= 0 ? C.win : C.loss} fillOpacity={.75} />)}</Scatter></ScatterChart></ResponsiveContainer>
    <small style={{ color: '#8b909c' }}>{hint}</small></motion.div>
}

export default function Analytics({ trades, accounts = [], settings }) {
  if (trades.length < 3) return <div className="card empty">Add at least 3 trades to see analytics.</div>
  const a = advanced(trades)
  const ex = a.withEx.map(t => ({ mae: +t.mae || 0, mfe: +t.mfe || 0, pnl: +t.pnl || 0, date: t.date, instr: t.instr }))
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
    ['Avg MAE', a.avgMae, v => plain(v), '', 'how far trades go against you'],
    ['Avg MFE', a.avgMfe, v => plain(v), '', 'how far trades go in your favor'],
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
      <div className="grid g2 mt">
        <motion.div className="card" {...fadeUp(12)}><h3>Drawdown (underwater)</h3>
          <ResponsiveContainer width="100%" height={220}><AreaChart data={a.under}><CartesianGrid stroke="rgba(255,255,255,.06)" vertical={false} /><XAxis dataKey="i" {...axis} /><YAxis {...axis} width={55} tickFormatter={v => plain(v)} /><Tooltip content={<Tip />} />
            <Area type="monotone" dataKey="dd" stroke="#ff6b5e" fill="rgba(255,107,94,.22)" strokeWidth={2} animationDuration={1200} /></AreaChart></ResponsiveContainer></motion.div>
        <motion.div className="card" {...fadeUp(13)}><h3>R distribution</h3>
          <ResponsiveContainer width="100%" height={220}><BarChart data={a.hist}><CartesianGrid stroke="rgba(255,255,255,.06)" vertical={false} /><XAxis dataKey="name" {...axis} interval={1} /><YAxis {...axis} width={30} allowDecimals={false} /><Tooltip content={<Tip f={v => v + ' trades'} />} cursor={{ fill: 'rgba(255,255,255,.04)' }} />
            <Bar dataKey="n" radius={[5, 5, 0, 0]} animationDuration={900}>{a.hist.map((h, i) => <Cell key={i} fill={h.neg ? C.loss : C.win} />)}</Bar></BarChart></ResponsiveContainer></motion.div>
      </div>
      {ex.length > 2 && <div className="grid g2 mt">
        <Scat data={ex} xKey="mae" title="MAE vs P&L" hint="If winners barely go against you while losers go deep, your stop can likely be tighter." />
        <Scat data={ex} xKey="mfe" title="MFE vs P&L" hint="Large MFE with weak P&L means you leave money on the table: review partials and trailing." /></div>}
      <div className="grid g21 mt">
        <motion.div className="card" {...fadeUp(14)}><h3>Entry arguments — statistics</h3>
          {tags.length ? <div style={{ overflowX: 'auto' }}><table><thead><tr><th>Argument</th><th>Trades</th><th>Win rate</th><th>PF</th><th>Avg R</th><th>Expect.</th><th>P&L</th></tr></thead><tbody>
            {tags.map(g => <tr key={g.name} style={{ cursor: 'default' }}><td><span className="tag">{g.name}</span></td><td>{g.n}</td><td>{g.winrate.toFixed(0)}%</td><td>{isFinite(g.pf) ? g.pf.toFixed(2) : '∞'}</td><td className={tone(g.avgR)}>{g.avgR.toFixed(2)}</td><td className={tone(g.exp)}>{money(g.exp)}</td><td className={tone(g.pnl)}><b>{money(g.pnl)}</b></td></tr>)}</tbody></table></div>
            : <div className="empty">Tag your trades with arguments — per-argument stats will appear here</div>}</motion.div>
        <motion.div className="card" {...fadeUp(15)}><h3>P&L by hour (New York time)</h3>
          <ResponsiveContainer width="100%" height={Math.max(220, hours.length * 34)}><BarChart data={hours} layout="vertical"><XAxis type="number" {...axis} tickFormatter={v => plain(v)} /><YAxis type="category" dataKey="name" {...axis} width={46} />
            <Tooltip content={<Tip />} cursor={{ fill: 'rgba(255,255,255,.04)' }} /><ReferenceLine x={0} stroke="#444" />
            <Bar dataKey="pnl" radius={4} animationDuration={900}>{hours.map((h, i) => <Cell key={i} fill={h.pnl >= 0 ? C.win : C.loss} />)}</Bar></BarChart></ResponsiveContainer></motion.div>
      </div>
    </div>)
}
