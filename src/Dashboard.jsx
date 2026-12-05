import { motion } from 'framer-motion'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis, ReferenceLine } from 'recharts'
import { Tile, Tip, fadeUp } from './ui'
import { C } from './theme'
import { dow, groupSum, money, plain, stats, WD } from './utils'

const axis = { stroke: C.axis, fontSize: 10, tickLine: false, axisLine: false }
const PnlBars = ({ data, h = 200 }) => (
  <ResponsiveContainer width="100%" height={h}>
    <BarChart data={data} barCategoryGap="28%"><defs><linearGradient id="silverBar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#bdbdc2" stopOpacity=".85" /></linearGradient></defs><CartesianGrid stroke={C.grid} vertical={false} />
      <XAxis dataKey="name" {...axis} /><YAxis {...axis} width={50} tickFormatter={v => plain(v)} />
      <Tooltip content={<Tip />} cursor={{ fill: 'rgba(255,255,255,.04)' }} /><ReferenceLine y={0} stroke="#444" />
      <Bar dataKey="pnl" radius={[99, 99, 99, 99]} maxBarSize={34} isAnimationActive={false}>
        {data.map((d, i) => <Cell key={i} fill={d.pnl >= 0 ? 'url(#silverBar)' : 'rgba(255,255,255,.22)'} />)}</Bar>
    </BarChart></ResponsiveContainer>)

function Edge({ trades, s }) {
  const p = trades.map(t => +t.pnl || 0), n = p.length
  const mean = s.expectancy, sd = n > 1 ? Math.sqrt(p.reduce((a, x) => a + (x - mean) ** 2, 0) / (n - 1)) : 0
  const t = sd ? mean / (sd / Math.sqrt(n)) : 0
  const payoff = s.avgLoss ? s.avgWin / Math.abs(s.avgLoss) : 0
  const be = payoff ? 100 / (1 + payoff) : 100, edge = s.winrate - be
  const rs = trades.map(x => x.r).filter(v => v !== '' && v != null && isFinite(+v)).map(Number)
  const need = mean > 0 && sd ? Math.ceil((2 * sd / mean) ** 2) : null
  const verdict = n < 20 ? ['Too few trades to judge', C.mut] : t >= 2 ? ['Edge is statistically solid', C.win] : t >= 1 ? ['Promising — not proven yet', '#e4e4e7'] : mean > 0 ? ['Positive but could be luck', '#e4e4e7'] : ['No edge in this sample', C.loss]
  return <motion.div className="card mt">
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 8 }}><h3 style={{ margin: 0 }}>Your edge vs break-even</h3><b style={{ color: verdict[1], fontSize: 14, fontWeight: 600 }}>{verdict[0]}</b></div>
    <div className="edgegrid">
      <div>
        <div style={{ position: 'relative', height: 44, marginTop: 18 }}>
          <div style={{ position: 'absolute', left: 0, right: 0, top: 18, height: 8, borderRadius: 8, background: 'linear-gradient(90deg, rgba(255,255,255,.05), rgba(255,255,255,.1) 50%, rgba(255,255,255,.28))' }} />
          <motion.div style={{ left: be + '%', position: 'absolute', top: 6, width: 2, height: 32, background: 'rgba(255,255,255,.6)', transform: 'translateX(-1px)' }}>
            <span className="note" style={{ position: 'absolute', top: -16, ...(be > 65 ? { right: 6 } : { left: 6 }), whiteSpace: 'nowrap', fontSize: 11 }}>break-even {be.toFixed(1)}%</span></motion.div>
          <motion.div style={{ left: Math.min(100, s.winrate) + '%', position: 'absolute', top: 13, width: 18, height: 18, borderRadius: 18, background: edge >= 0 ? C.win : C.loss, transform: 'translateX(-9px)', boxShadow: '0 0 0 4px rgba(0,0,0,.35)' }}>
            <span style={{ position: 'absolute', top: 22, ...(s.winrate > 80 ? { right: -6 } : { left: -10 }), whiteSpace: 'nowrap', fontSize: 12, fontWeight: 600, color: edge >= 0 ? C.win : C.loss }}>you {s.winrate.toFixed(1)}%</span></motion.div>
        </div>
        <div className="note" style={{ marginTop: 18 }}>With your average win / loss of {payoff.toFixed(2)} you need {be.toFixed(1)}% winners to break even. You're <b className={edge >= 0 ? 'pos' : 'neg'}>{edge >= 0 ? '+' : ''}{edge.toFixed(1)} pp</b> {edge >= 0 ? 'above' : 'below'} it.</div>
      </div>
      <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <div><div className="note">EV per trade</div><b className={mean >= 0 ? 'pos' : 'neg'} style={{ fontSize: 22, fontWeight: 600 }}>{money(mean)}</b><div className="note">{rs.length ? `${(rs.reduce((a, b) => a + b, 0) / rs.length).toFixed(2)}R avg` : 'fill R for EV in R'}</div></div>
        <div><div className="note">Edge per $1 risked</div><b className={mean >= 0 ? 'pos' : 'neg'} style={{ fontSize: 22, fontWeight: 600 }}>{s.avgLoss ? (mean / Math.abs(s.avgLoss)).toFixed(2) : '—'}</b><div className="note">EV ÷ avg loss</div></div>
        <div><div className="note">Confidence (t-stat)</div><b style={{ fontSize: 22, fontWeight: 600 }}>{t.toFixed(2)}</b><div className="note">≥ 2 ≈ not luck</div></div>
        <div><div className="note">Trades to prove it</div><b style={{ fontSize: 22, fontWeight: 600 }}>{need == null ? '—' : need <= n ? '✓' : need}</b><div className="note">{need == null ? 'needs positive EV' : need <= n ? `proven with ${n}` : `you have ${n}`}</div></div>
      </div>
    </div></motion.div>
}

function Spark({ curve }) {
  const v = curve.map(c => c.v); if (v.length < 2) return null
  const lo = Math.min(0, ...v), hi = Math.max(...v), W = 100, H = 30
  const pts = v.map((y, i) => [(i / (v.length - 1)) * W, H - ((y - lo) / (hi - lo || 1)) * H])
  const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(2) + ' ' + p[1].toFixed(2)).join(' ')
  return <svg className="spark" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none">
    <defs><linearGradient id="sp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".16" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient></defs>
    <path d={d + ` L${W} ${H} L0 ${H} Z`} fill="url(#sp)" /><path d={d} fill="none" stroke="rgba(255,255,255,.85)" strokeWidth="1.4" vectorEffect="non-scaling-stroke" /></svg>
}

// ink-style "Last 30 days": daily P&L as white pills above the line, grey below
function Last30({ trades }) {
  const days = {}; for (const t of trades) days[t.date] = (days[t.date] || 0) + (+t.pnl || 0)
  const keys = Object.keys(days).sort().slice(-30), v = keys.map(k => days[k])
  const max = Math.max(1, ...v.map(Math.abs)), wins = v.filter(x => x > 0).length
  const best = keys[v.indexOf(Math.max(...v))]
  return <div className="l30">
    <div className="l30-h"><span>Last {keys.length || 30} days</span><span>{keys.length ? `${wins}/${keys.length} green days` : 'no trades yet'}</span></div>
    <div className="l30-bars">{v.map((x, i) => <i key={keys[i]} title={`${keys[i]}: ${money(x)}`} className={x >= 0 ? 'up' : 'dn'} style={{ height: Math.max(4, Math.abs(x) / max * 50) + '%' }} />)}</div>
    <div className="l30-f"><span>{keys[0] || ''}</span>{best && <span>best day {best.slice(5)} · {money(Math.max(...v))}</span>}<span>{keys[keys.length - 1] || ''}</span></div>
  </div>
}

function Hero({ s, trades }) {
  let peak = 0, dd = 0
  for (const c of s.curve) { peak = Math.max(peak, c.v); dd = Math.max(dd, peak - c.v) }
  const rough = dd / (Math.abs(s.total) + dd || 1) * 0.3
  const up = s.total >= 0
  const chips = [
    ['Win rate', s.winrate.toFixed(1) + '%', `${s.wins}W · ${s.losses}L`],
    ['Profit factor', isFinite(s.pf) ? s.pf.toFixed(2) : '∞', `+${plain(s.avgWin)} / −${plain(s.avgLoss)}`],
    ['Expectancy', money(s.expectancy), `avg R ${s.avgR.toFixed(2)}`],
    ['Max drawdown', money(-dd), `${s.n} trades`],
  ]
  return <div className="card hero">
    <div className="hero-l">
      <div className="eyebrow"><i className={up ? 'dot pos' : 'dot neg'} />Net P&L</div>
      <div className="big">{money(s.total)}</div>
      <Spark curve={s.curve} />
      <div className="chips">{chips.map(([l, v, sub]) => <div key={l} className="chip"><small>{l}</small><b className={l === 'Expectancy' ? (s.expectancy >= 0 ? 'pos' : 'neg') : l === 'Max drawdown' ? 'neg' : ''}>{v}</b><span>{sub}</span></div>)}</div>
    </div>
    <div className="hero-r"><Last30 trades={trades || []} /></div>
  </div>
}

export default function Dashboard({ trades }) {
  const s = stats(trades)
  if (!trades.length) return <div className="card empty">No trades yet. Add your first trade or load demo data in Data.</div>
  const up = s.total >= 0
  const wd = WD.map((n, i) => ({ ...groupSum(trades.filter(t => dow(t.date) === i), () => n)[0], name: n })).filter(x => x.pnl !== undefined && x.n)
  const pie = [{ name: 'Win', v: s.wins, c: C.win }, { name: 'Loss', v: s.losses, c: C.loss }]
  const setups = groupSum(trades, t => (t.sT && t.sM ? t.sT + '+' + t.sM : t.setup)).sort((a, b) => b.pnl - a.pnl).slice(0, 9)
  const instr = groupSum(trades, t => t.instr)
  const mistakes = groupSum(trades.filter(t => t.mistake && t.mistake !== 'None'), t => t.mistake).sort((a, b) => a.pnl - b.pnl)
  return (
    <div>
      <Hero s={s} trades={trades} />
      <Edge trades={trades} s={s} />
      <div className="grid g21 mt">
        <motion.div className="card"><h3>Equity curve</h3>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={s.curve}>
              <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={C.acc} stopOpacity={.18} /><stop offset="100%" stopColor={C.acc} stopOpacity={0} /></linearGradient></defs>
              <CartesianGrid stroke={C.grid} vertical={false} /><XAxis dataKey="label" {...axis} minTickGap={40} tickFormatter={v => v ? v.slice(5) : ''} /><YAxis {...axis} width={55} tickFormatter={v => plain(v)} />
              <Tooltip content={<Tip />} /><ReferenceLine y={0} stroke="rgba(255,255,255,.2)" strokeDasharray="4 4" />
              <Area type="monotone" dataKey="v" stroke={C.acc} strokeWidth={2.2} fill="url(#g)" isAnimationActive={false} />
            </AreaChart></ResponsiveContainer></motion.div>
        <motion.div className="card"><h3>Win / Loss</h3>
          <ResponsiveContainer width="100%" height={200}><PieChart><Pie data={pie} dataKey="v" innerRadius={58} outerRadius={80} paddingAngle={3} stroke="none" isAnimationActive={false}>
            {pie.map((p, i) => <Cell key={i} fill={p.c} />)}</Pie></PieChart></ResponsiveContainer>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: 12, color: C.mut }}>
            <div>Max drawdown<br /><b className="neg" style={{ fontSize: 15 }}>{plain(s.maxDD)}</b></div>
            <div>Streak W / L<br /><b style={{ fontSize: 15, color: '#f4f4f5' }}>{s.bestStreak} / {s.worstStreak}</b></div>
            <div>Best trade<br /><b className="pos" style={{ fontSize: 15 }}>{money(s.best)}</b></div>
            <div>Worst trade<br /><b className="neg" style={{ fontSize: 15 }}>{money(s.worst)}</b></div>
          </div></motion.div>
      </div>
      <div className="grid g3 mt">
        <motion.div className="card"><h3>By weekday</h3><PnlBars data={wd} /></motion.div>
        <motion.div className="card"><h3>By instrument</h3><PnlBars data={instr} /></motion.div>
        <motion.div className="card"><h3>By theory + model</h3><PnlBars data={setups} /></motion.div>
      </div>
      {mistakes.length > 0 && <motion.div className="card mt"><h3>Cost of mistakes</h3>
        <div className="grid g4">{mistakes.map(m => (
          <div key={m.name}><div style={{ display: 'flex', justifyContent: 'space-between' }}><span>{m.name}</span><b className={m.pnl < 0 ? 'neg' : 'pos'}>{money(m.pnl)}</b></div>
            <div className="bar" style={{ marginTop: 6 }}><div style={{ width: Math.min(100, Math.abs(m.pnl) / Math.abs(mistakes[0].pnl || 1) * 100) + '%', background: C.loss }} /></div>
            <small style={{ color: C.mut }}>{m.n} trades</small></div>))}</div></motion.div>}
    </div>)
}
