import { motion } from 'framer-motion'
import { CartesianGrid, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { C } from './theme'
import { fadeUp } from './ui'
import { money, plain } from './utils'

const pct = v => (v * 100).toFixed(1) + '%'
const tip = { contentStyle: { background: 'rgba(24,24,27,.92)', border: '1px solid rgba(255,255,255,.16)', borderRadius: 10, fontSize: 12 }, cursor: { fill: 'rgba(255,255,255,.04)' } }

export default function Alpha({ a, c, apply }) {
  const { base, eBest, fBest, bestRun, journal } = a
  const lbl = (k, v) => journal ? `×${v[k + 'Scale']}` : `$${v[k + 'Risk']}`
  const cur = k => journal ? `×${c[k + 'Scale']}` : `$${c[k + 'Risk']}`
  const gain = bestRun.evAttempt - base.evAttempt
  const items = []
  if (!a.profitableAny) items.push(`No sizing makes this account profitable with these stats — EV is negative at every tested size. Skip it, or improve win rate / RR first.`)
  else if (!a.currentProfitable && !a.recommend) items.push(`Your current setup loses money here, and no safe sizing change fixes it reliably.`)
  if (a.eOver) items.push(`Your challenge sizing ${cur('e')} breaks the safety limit (${a.limitNote}) — it's a coin-flip on the account.`)
  if (a.fOver) items.push(`Your funded sizing ${cur('f')} risks more than ⅓ of the funded drawdown per trade — a short losing streak ends the account.`)
  if (c.steps !== 0 && a.eS.length) items.push(eBest.m === 1 ? `Challenge sizing ${cur('e')} is already about optimal (pass ${pct(eBest.pPass)}).`
    : `Challenge: use ${lbl('e', eBest.v)} instead of ${cur('e')} per trade → pass ${pct(eBest.pPass)} (now ${pct(a.eS.find(x => x.m === 1)?.pPass ?? 0)}).`)
  items.push(fBest.m === 1 ? `Funded sizing ${cur('f')} is already about optimal (gets paid ${pct(fBest.pPay)} of the time).`
    : `Funded: use ${lbl('f', fBest.v)} instead of ${cur('f')} → gets paid ${pct(fBest.pPay)} of the time (now ${pct(a.fS.find(x => x.m === 1)?.pPay ?? 0)}).`)
  if (!journal && a.perDay && a.profitableAny) { const b0 = a.perDay.reduce((x, y) => y.ev > x.ev ? y : x), curPD = a.perDay.find(x => x.n === Math.round(c.ePerDay)), b = curPD && b0.ev - curPD.ev < Math.max(15, Math.abs(curPD.ev) * .03) ? curPD : b0; items.push(b.n === Math.round(c.ePerDay) ? `${b.n} trade(s) per day is the best of 1–4.` : `${b.n} trade(s) per day beats your ${c.ePerDay}: EV ${money(b.ev)} vs ${money(a.perDay.find(x => x.n === Math.round(c.ePerDay))?.ev ?? base.evAttempt)} per attempt — only if your extra trades keep the same win rate and RR.`) }
  if (!journal && a.levers) { const top = [...a.levers.slice(0, 2)].sort((x, y) => y.d - x.d)[0]; items.push(`Biggest lever: ${top.l.toLowerCase()} adds ${money(top.d)} EV per attempt. Losing 5 pp of win rate costs ${money(a.levers[2].d)}.`) }
  if (!journal) items.push(a.breakeven == null ? 'No win rate makes this account profitable with these rules and RR.'
    : a.breakeven <= -98 ? 'Profitable even at very low win rates — the rules are generous for your RR.'
    : a.breakeven <= 0 ? `Your win rates can drop ${(-a.breakeven).toFixed(1)} pp (challenge ${c.steps === 0 ? '—' : (c.eWinrate + a.breakeven).toFixed(1) + '%'}, funded ${(c.fWinrate + a.breakeven).toFixed(1)}%) before EV turns negative.`
    : `You need ${a.breakeven.toFixed(1)} pp higher win rates (challenge ${c.steps === 0 ? '—' : (c.eWinrate + a.breakeven).toFixed(1) + '%'}, funded ${(c.fWinrate + a.breakeven).toFixed(1)}%) to break even.`)
  const ms = [...new Set([...a.eS, ...a.fS].map(x => x.m))].sort((x, y) => x - y)
  const chart = ms.map(m => ({ m: '×' + m, challenge: a.eS.find(x => x.m === m) ? Math.round(a.eS.find(x => x.m === m).ev) : null, funded: a.fS.find(x => x.m === m) ? Math.round(a.fS.find(x => x.m === m).ev) : null }))
  const leverData = !journal && a.levers ? [...a.levers, ...(a.perDay || []).map(x => ({ l: `${x.n} trade${x.n > 1 ? 's' : ''}/day`, d: x.ev - base.evAttempt }))] : []
  return <motion.div className="card mt" {...fadeUp(10)} style={{ borderColor: a.profitableAny ? 'rgba(74,222,128,.28)' : 'rgba(248,113,113,.35)' }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
      <h3 style={{ margin: 0, color: 'var(--tx)', fontSize: 15, fontWeight: 600 }}>Alpha — what to change</h3>
      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
        {!a.recommend ? <span className="note">{a.profitableAny ? 'Your sizing is already the best of the tested options' : 'No profitable sizing found'} · EV {money(base.evAttempt)} per attempt</span> : <span className="note">Same random paths: EV per attempt now {money(base.evAttempt)} → optimal <b className={bestRun.evAttempt >= 0 ? 'pos' : 'neg'}>{money(bestRun.evAttempt)}</b> ({money(gain)})</span>}
        {a.recommend && <button className="btn primary sm" onClick={() => apply({ ...eBest.v, ...fBest.v })}>Apply optimal sizing</button>}</div></div>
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
    <div className="note" style={{ marginTop: 8 }}>Searched {a.eS.length + a.fS.length} sizings on shared random paths (limited to {a.limitNote}), then re-checked on fresh paths — a change is suggested only if it is clearly better and profitable. Results are model estimates: never size above what your stop distance and the firm's contract limits allow.</div>
  </motion.div>
}

