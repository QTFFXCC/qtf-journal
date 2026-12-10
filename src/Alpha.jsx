import { motion } from 'framer-motion'
import { StippleLines } from './Viz'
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
  if (a.eDllOver) items.push(`Your challenge sizing ${cur('e')} is bigger than the daily loss limit (${plain(a.eDll)}) — one losing trade breaks the DLL. Keep risk per trade under it.`)
  else if (a.eOver) items.push(`Your challenge sizing ${cur('e')} breaks the safety limit (${a.limitNote}) — it's a coin-flip on the account.`)
  if (a.fDllOver) items.push(`Your funded sizing ${cur('f')} is bigger than the funded daily loss limit (${plain(a.fDll)}) — one losing trade breaks the DLL.`)
  else if (a.fOver) items.push(`Your funded sizing ${cur('f')} risks more than ⅓ of the funded drawdown per trade — a short losing streak ends the account.`)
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
  const leverData = !journal && a.levers ? [...a.levers, ...(a.perDay || []).map(x => ({ ...x, d: x.ev - base.evAttempt }))] : []
  // speed: which sizing turns money over fastest
  const speed = (arr, key) => ms.map(m => { const x = arr.find(y => y.m === m); return x ? (x[key] == null ? null : +(+x[key]).toFixed(key === 'evPerDay' ? 2 : 1)) : null })
  const fastF = [...a.fS].filter(x => x.ok && x.evPerDay != null).sort((x, y) => y.evPerDay - x.evPerDay)[0], curF = a.fS.find(x => x.m === 1)
  if (fastF && curF && fastF.m !== 1 && fastF.evPerDay > curF.evPerDay * 1.05 && fastF.evPerDay > 0)
    items.push(`Speed: funded ${lbl('f', fastF.v)} makes the most per trading day — ${money(fastF.evPerDay)}/day vs ${money(curF.evPerDay)} now${fastF.cycleDays != null && curF.cycleDays != null ? `, first payout in ${fastF.cycleDays.toFixed(0)} days instead of ${curF.cycleDays.toFixed(0)}` : ''}${fastF.ev < curF.ev ? ` — but ${money(curF.ev - fastF.ev)} less per attempt` : ''}.`)
  const fastE = [...a.eS].filter(x => x.ok && x.cycleDays != null).sort((x, y) => x.cycleDays - y.cycleDays)[0], curE = a.eS.find(x => x.m === 1)
  if (c.steps !== 0 && fastE && curE && fastE.m !== 1 && curE.cycleDays != null && fastE.cycleDays < curE.cycleDays * .9)
    items.push(`Challenge ${lbl('e', fastE.v)} gets to the first payout fastest (${fastE.cycleDays.toFixed(0)} vs ${curE.cycleDays.toFixed(0)} days) — pass rate ${pct(fastE.pPass)} vs ${pct(curE.pPass)}.`)
  return <motion.div className="card mt" style={{ borderColor: a.profitableAny ? 'rgba(74,222,128,.28)' : 'rgba(248,113,113,.35)' }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
      <h3 style={{ margin: 0, color: 'var(--tx)', fontSize: 15, fontWeight: 600 }}>Alpha — what to change</h3>
      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
        {!a.recommend ? <span className="note">{a.profitableAny ? 'Your sizing is already the best of the tested options' : 'No profitable sizing found'} · EV {money(base.evAttempt)} per attempt</span> : <span className="note">Same random paths: EV per attempt now {money(base.evAttempt)} → optimal <b className={bestRun.evAttempt >= 0 ? 'pos' : 'neg'}>{money(bestRun.evAttempt)}</b> ({money(gain)})</span>}
        {a.recommend && <button className="btn primary sm" onClick={() => apply({ ...eBest.v, ...fBest.v })}>Apply optimal sizing</button>}</div></div>
    <div style={{ display: 'grid', gap: 8 }}>{items.map((t, i) => <motion.div key={i} style={{ display: 'flex', gap: 10, fontSize: 14 }}><span style={{ color: C.win }}>→</span><span>{t}</span></motion.div>)}</div>
    <div className="grid g2 mt">
      <div><div className="note" style={{ marginBottom: 6 }}>EV per trading day vs sizing — speed of money</div>
        <StippleLines height={200} labels={chart.map(c => c.m)} fmt={v => money(v)} series={[{ name: 'Challenge', data: speed(a.eS, 'evPerDay'), main: true }, { name: 'Funded', data: speed(a.fS, 'evPerDay'), dashed: true, alpha: .7 }]} /></div>
      <div><div className="note" style={{ marginBottom: 6 }}>Days from fee to first payout vs sizing — lower is faster</div>
        <StippleLines height={200} labels={chart.map(c => c.m)} fmt={v => v.toFixed(0) + ' d'} series={[{ name: 'Challenge', data: speed(a.eS, 'cycleDays'), main: true }, { name: 'Funded', data: speed(a.fS, 'cycleDays'), dashed: true, alpha: .7 }]} /></div>
    </div>
    <div className="grid g2 mt">
      <div><div className="note" style={{ marginBottom: 6 }}>EV per attempt vs sizing (× your current {journal ? 'size multiplier' : 'risk'})</div>
        <StippleLines height={230} labels={chart.map(c => c.m)} series={[{ name: 'Challenge', data: chart.map(c => c.challenge), main: true }, { name: 'Funded', data: chart.map(c => c.funded), dashed: true, alpha: .7 }]} /></div>
      {!journal && a.levers ? <div><div className="note" style={{ marginBottom: 10 }}>What each change does — money, speed and odds (vs now: {money(a.baseSpeed?.evPerDay ?? 0)}/day{a.baseSpeed?.cycleDays != null ? `, ${a.baseSpeed.cycleDays.toFixed(0)}d to first payout` : ''})</div>
        <div className="lev-t"><div className="lev-h"><span /><span>EV / attempt</span><span>EV / day</span><span>To payout</span><span>Gets paid</span></div>
          {leverData.map((x, i) => { const b = a.baseSpeed || {}, dd = x.cycleDays != null && b.cycleDays != null ? x.cycleDays - b.cycleDays : null, dp = x.pPayout != null && b.pPayout != null ? x.pPayout - b.pPayout : null, dday = x.evPerDay != null && b.evPerDay != null ? x.evPerDay - b.evPerDay : null
            return <div key={i} className="lev-r"><span className="note">{x.l}</span>
              <b className={x.d >= 0 ? 'pos' : 'neg'}>{Math.abs(x.d) < 0.5 ? '—' : money(x.d)}</b>
              <b className={dday == null ? '' : dday >= 0 ? 'pos' : 'neg'}>{dday == null || Math.abs(dday) < .05 ? '—' : money(dday)}</b>
              <b className={dd == null ? '' : dd <= 0 ? 'pos' : 'neg'}>{dd == null || Math.abs(dd) < .3 ? '—' : `${dd > 0 ? '+' : '−'}${Math.abs(dd).toFixed(0)}d`}</b>
              <b className={dp == null ? '' : dp >= 0 ? 'pos' : 'neg'}>{dp == null || Math.abs(dp) < .002 ? '—' : `${dp > 0 ? '+' : '−'}${Math.abs(dp * 100).toFixed(1)}pp`}</b></div> })}</div>
        <div style={{ display: 'none' }}>
        <div style={{ display: 'grid', gap: 9 }}>{leverData.map((x, i) => { const mx = Math.max(1, ...leverData.map(y => Math.abs(y.d)))
          return <div key={i} style={{ display: 'grid', gridTemplateColumns: '120px 1fr 80px', alignItems: 'center', gap: 10, fontSize: 13 }}>
            <span className="note" style={{ fontSize: 12 }}>{x.l}</span>
            <div style={{ position: 'relative', height: 8, background: 'rgba(255,255,255,.06)', borderRadius: 6 }}>
              <div style={{ position: 'absolute', left: '50%', top: -3, bottom: -3, width: 1, background: 'rgba(255,255,255,.25)' }} />
              <motion.div
                style={{ position: 'absolute', top: 0, bottom: 0, borderRadius: 6, background: x.d >= 0 ? C.win : C.loss, ...(x.d >= 0 ? { left: '50%' } : { right: '50%' }) }} /></div>
            <b className={x.d >= 0 ? 'pos' : 'neg'} style={{ textAlign: 'right', fontWeight: 600 }}>{Math.abs(x.d) < 0.5 ? '—' : money(x.d)}</b></div> })}</div></div></div>
        : <div className="note" style={{ alignSelf: 'center' }}>In “Replay my journal days” mode sizing is a multiplier on your real P&L. Switch to Parameters to see win-rate / RR levers and the break-even win rate.</div>}
    </div>
    <div className="note" style={{ marginTop: 8 }}>Searched {a.eS.length + a.fS.length} sizings on shared random paths (limited to {a.limitNote}), then re-checked on fresh paths — a change is suggested only if it is clearly better and profitable. Results are model estimates: never size above what your stop distance and the firm's contract limits allow.</div>
  </motion.div>
}

