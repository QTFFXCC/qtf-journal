import { motion } from 'framer-motion'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis, ReferenceLine } from 'recharts'
import { Tile, Tip, fadeUp } from './ui'
import { C } from './theme'
import { dow, groupSum, money, plain, stats, WD } from './utils'

const axis = { stroke: C.axis, fontSize: 10, tickLine: false, axisLine: false }
const PnlBars = ({ data, h = 200 }) => (
  <ResponsiveContainer width="100%" height={h}>
    <BarChart data={data}><CartesianGrid stroke={C.grid} vertical={false} />
      <XAxis dataKey="name" {...axis} /><YAxis {...axis} width={50} tickFormatter={v => plain(v)} />
      <Tooltip content={<Tip />} cursor={{ fill: 'rgba(255,255,255,.04)' }} /><ReferenceLine y={0} stroke="#444" />
      <Bar dataKey="pnl" radius={[6, 6, 0, 0]} animationDuration={900}>
        {data.map((d, i) => <Cell key={i} fill={d.pnl >= 0 ? C.win : C.loss} />)}</Bar>
    </BarChart></ResponsiveContainer>)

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
      <div className="grid g4">
        <Tile i={0} label="Net P&L" value={s.total} fmt={v => money(v)} color={up ? 'pos' : 'neg'} sub={`${s.n} trades`} />
        <Tile i={1} label="Win rate" value={s.winrate} fmt={v => v.toFixed(1) + '%'} sub={`${s.wins}W / ${s.losses}L`} />
        <Tile i={2} label="Profit factor" value={isFinite(s.pf) ? s.pf : 99} fmt={v => v >= 99 ? '∞' : v.toFixed(2)} sub={`Avg + ${plain(s.avgWin)} / − ${plain(s.avgLoss)}`} />
        <Tile i={3} label="Expectancy / trade" value={s.expectancy} fmt={v => money(v)} color={s.expectancy >= 0 ? 'pos' : 'neg'} sub={`Avg R: ${s.avgR.toFixed(2)}`} />
      </div>
      <div className="grid g21 mt">
        <motion.div className="card" {...fadeUp(4)}><h3>Equity curve</h3>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={s.curve}>
              <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={C.acc} stopOpacity={.18} /><stop offset="100%" stopColor={C.acc} stopOpacity={0} /></linearGradient></defs>
              <CartesianGrid stroke={C.grid} vertical={false} /><XAxis dataKey="label" {...axis} minTickGap={40} tickFormatter={v => v ? v.slice(5) : ''} /><YAxis {...axis} width={55} tickFormatter={v => plain(v)} />
              <Tooltip content={<Tip />} /><ReferenceLine y={0} stroke="rgba(255,255,255,.2)" strokeDasharray="4 4" />
              <Area type="monotone" dataKey="v" stroke={C.acc} strokeWidth={2.2} fill="url(#g)" animationDuration={1600} />
            </AreaChart></ResponsiveContainer></motion.div>
        <motion.div className="card" {...fadeUp(5)}><h3>Win / Loss</h3>
          <ResponsiveContainer width="100%" height={200}><PieChart><Pie data={pie} dataKey="v" innerRadius={58} outerRadius={80} paddingAngle={3} stroke="none" animationDuration={1000}>
            {pie.map((p, i) => <Cell key={i} fill={p.c} />)}</Pie></PieChart></ResponsiveContainer>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: 12, color: C.mut }}>
            <div>Max drawdown<br /><b className="neg" style={{ fontSize: 15 }}>{plain(s.maxDD)}</b></div>
            <div>Streak W / L<br /><b style={{ fontSize: 15, color: '#f4f4f5' }}>{s.bestStreak} / {s.worstStreak}</b></div>
            <div>Best trade<br /><b className="pos" style={{ fontSize: 15 }}>{money(s.best)}</b></div>
            <div>Worst trade<br /><b className="neg" style={{ fontSize: 15 }}>{money(s.worst)}</b></div>
          </div></motion.div>
      </div>
      <div className="grid g3 mt">
        <motion.div className="card" {...fadeUp(6)}><h3>By weekday</h3><PnlBars data={wd} /></motion.div>
        <motion.div className="card" {...fadeUp(7)}><h3>By instrument</h3><PnlBars data={instr} /></motion.div>
        <motion.div className="card" {...fadeUp(8)}><h3>By theory + model</h3><PnlBars data={setups} /></motion.div>
      </div>
      {mistakes.length > 0 && <motion.div className="card mt" {...fadeUp(9)}><h3>Cost of mistakes</h3>
        <div className="grid g4">{mistakes.map(m => (
          <div key={m.name}><div style={{ display: 'flex', justifyContent: 'space-between' }}><span>{m.name}</span><b className={m.pnl < 0 ? 'neg' : 'pos'}>{money(m.pnl)}</b></div>
            <div className="bar" style={{ marginTop: 6 }}><motion.div initial={{ width: 0 }} animate={{ width: Math.min(100, Math.abs(m.pnl) / Math.abs(mistakes[0].pnl || 1) * 100) + '%' }} transition={{ duration: 1 }} style={{ background: C.loss }} /></div>
            <small style={{ color: C.mut }}>{m.n} trades</small></div>))}</div></motion.div>}
    </div>)
}
