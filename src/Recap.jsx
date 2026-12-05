import { useMemo, useState } from 'react'
import { setupCode } from './setup'
import { DEFAULT_RULES } from './risk'
import { MONTHS, money, stats, todayStr, ymd } from './utils'
import { Info, StippleBars, VHead } from './Viz'

// Weekly / monthly recap: the period vs the one before, daily P&L, best and worst setups,
// rules, mistakes, auto takeaways, your own note — and a share card for the channel.
const monday = d => { const x = new Date(d + 'T12:00'); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return ymd(x) }
const add = (d, n) => { const x = new Date(d + 'T12:00'); x.setDate(x.getDate() + n); return ymd(x) }
const weekNo = d => { const x = new Date(d + 'T12:00'); x.setDate(x.getDate() + 3 - (x.getDay() + 6) % 7); const w1 = new Date(x.getFullYear(), 0, 4); return 1 + Math.round(((x - w1) / 864e5 - 3 + (w1.getDay() + 6) % 7) / 7) }
export function rangeOf(kind, offset) {
  const t = todayStr()
  if (kind === 'week') { const from = add(monday(t), offset * 7), to = add(from, 6); return { from, to, label: `Week ${weekNo(from)} · ${new Date(from + 'T12:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${new Date(to + 'T12:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}` } }
  const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + offset); const from = ymd(d), e = new Date(d.getFullYear(), d.getMonth() + 1, 0)
  return { from, to: ymd(e), label: `${MONTHS[d.getMonth()]} ${d.getFullYear()}` }
}
const pctCh = (a, b) => b ? Math.round((a - b) / Math.abs(b) * 100) : null
const combo = t => [t.sT, t.sM].filter(Boolean).join('+') || setupCode(t) || ''

export default function Recap({ allTrades = [], trades = [], days = [], settings, setSettings, go }) {
  const all = allTrades.length ? allTrades : trades
  const [kind, setKind] = useState('week'), [off, setOff] = useState(0)
  const R = rangeOf(kind, off), P = rangeOf(kind, off - 1)
  const inR = (r, l) => l.filter(t => t.date >= r.from && t.date <= r.to)
  const cur = useMemo(() => inR(R, all), [all, R.from]), prev = useMemo(() => inR(P, all), [all, P.from])
  const s = stats(cur), p = stats(prev)
  const byDay = {}; cur.forEach(t => { byDay[t.date] = (byDay[t.date] || 0) + (+t.pnl || 0) })
  const dayList = []; for (let d = R.from; d <= R.to; d = add(d, 1)) if (kind === 'month' || ![0, 6].includes(new Date(d + 'T12:00').getDay()) || byDay[d]) dayList.push(d)
  const bars = dayList.map(d => ({ name: kind === 'week' ? new Date(d + 'T12:00').toLocaleDateString('en-US', { weekday: 'short' }) : String(+d.slice(8)), pnl: byDay[d] || 0, n: cur.filter(t => t.date === d).length }))
  const dv = Object.values(byDay), green = dv.filter(v => v > 0).length
  // setups
  const plays = settings.playbook || []
  const groups = {}; cur.forEach(t => { const k = combo(t); if (k) (groups[k] ||= []).push(t) })
  const setups = Object.entries(groups).map(([k, l]) => ({ k, play: plays.find(p => [p.sT, p.sM].filter(Boolean).join('+') === k)?.name, ...stats(l) })).sort((a, b) => b.total - a.total)
  // rules & mistakes
  const rules = settings.rules?.length ? settings.rules : DEFAULT_RULES
  const jd = days.filter(d => d.date >= R.from && d.date <= R.to && Object.keys(d.rules || {}).length)
  const kept = jd.filter(d => rules.every(r => d.rules?.[r.id])), broke = jd.filter(d => !rules.every(r => d.rules?.[r.id]))
  const pnlOf = l => l.reduce((a, d) => a + (byDay[d.date] || 0), 0)
  const mistakes = {}; cur.filter(t => t.mistake && t.mistake !== 'None').forEach(t => { mistakes[t.mistake] = (mistakes[t.mistake] || 0) + (+t.pnl || 0) })
  const mList = Object.entries(mistakes).sort((a, b) => a[1] - b[1])
  // hour window
  const hours = {}; cur.forEach(t => { if (t.time) { const h = t.time.slice(0, 2) + ':' + (+t.time.slice(3, 5) < 30 ? '00' : '30'); hours[h] = (hours[h] || 0) + (+t.pnl || 0) } })
  const hBest = Object.entries(hours).sort((a, b) => b[1] - a[1])[0], hWorst = Object.entries(hours).sort((a, b) => a[1] - b[1])[0]
  // after-loss behaviour
  const sorted = [...cur].sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')))
  let afterTwo = 0, afterTwoN = 0; sorted.forEach((t, i) => { if (i >= 2 && sorted[i - 1].date === t.date && sorted[i - 2].date === t.date && +sorted[i - 1].pnl < 0 && +sorted[i - 2].pnl < 0) { afterTwo += +t.pnl || 0; afterTwoN++ } })

  const takeaways = []
  if (!cur.length) takeaways.push('No trades in this period.')
  else {
    if (prev.length) takeaways.push(`Net ${money(s.total)} vs ${money(p.total)} the ${kind} before; win rate ${s.winrate.toFixed(0)}% (${s.winrate >= p.winrate ? '+' : ''}${(s.winrate - p.winrate).toFixed(0)} pts).`)
    if (setups[0] && setups[0].n >= 2) takeaways.push(`Best setup: ${setups[0].play || setups[0].k} — ${money(setups[0].total)} over ${setups[0].n} trades.`)
    if (setups.length > 1 && setups[setups.length - 1].total < 0) { const w = setups[setups.length - 1]; takeaways.push(`Weakest: ${w.play || w.k} — ${money(w.total)}. Take it only with every rule in place, or pause it.`) }
    if (hBest && hBest[1] > 0) takeaways.push(`Best window ${hBest[0]} NY (${money(hBest[1])})${hWorst && hWorst[1] < 0 ? `; worst ${hWorst[0]} (${money(hWorst[1])})` : ''}.`)
    if (mList[0] && mList[0][1] < 0) takeaways.push(`Biggest leak: “${mList[0][0]}” cost ${money(mList[0][1])}.`)
    if (afterTwoN >= 2 && afterTwo < 0) takeaways.push(`Trades taken after two losses in a row: ${afterTwoN}, ${money(afterTwo)}. A hard stop after 2 losses would have saved that.`)
    if (kept.length && broke.length) takeaways.push(`Days with every rule kept: ${money(pnlOf(kept) / kept.length)} on average vs ${money(pnlOf(broke) / broke.length)} when a rule broke.`)
  }
  const key = kind + ':' + R.from, note = (settings.recapNotes || {})[key] || ''
  const card = () => { setSettings(x => ({ ...x, share: { ...(x.share || {}), type: 'recap', recap: { from: R.from, to: R.to, label: R.label } } })); go?.('share') }
  const ch = (a, b, fmt = money) => { const c = pctCh(a, b); return b ? <span className={'rc-ch' + (a >= b ? ' up' : ' dn')}>{a >= b ? '▲' : '▼'} {c != null && isFinite(c) ? Math.abs(c) + '%' : fmt(Math.abs(a - b))}</span> : <span className="rc-ch">—</span> }
  return <div className="recap">
    <div className="rc-top"><div className="seg">{[['week', 'Week'], ['month', 'Month']].map(([k, l]) => <button key={k} className={kind === k ? 'on' : ''} onClick={() => { setKind(k); setOff(0) }}>{l}</button>)}</div>
      <button className="btn sm" aria-label="Previous" onClick={() => setOff(off - 1)}>←</button><b className="rc-label">{R.label}</b><button className="btn sm" aria-label="Next" disabled={off >= 0} onClick={() => setOff(off + 1)}>→</button>
      <button className="btn primary rc-card" onClick={card} disabled={!cur.length}>Make a card for the channel</button></div>
    <div className="card kstrip">
      <div className="kc kbig"><small>Net P&L</small><b>{money(s.total)}</b><span>{ch(s.total, p.total)} vs previous</span></div>
      <div className="kc"><small>Win rate</small><b>{cur.length ? s.winrate.toFixed(0) + '%' : '—'}</b><span>{prev.length ? `was ${p.winrate.toFixed(0)}%` : ''}</span></div>
      <div className="kc"><small>Trades</small><b>{s.n}</b><span>{prev.length ? `was ${p.n}` : ''}</span></div>
      <div className="kc"><small>Profit factor</small><b>{cur.length ? (isFinite(s.pf) ? s.pf.toFixed(2) : '∞') : '—'}</b><span>{prev.length ? `was ${isFinite(p.pf) ? p.pf.toFixed(2) : '∞'}` : ''}</span></div>
      <div className="kc"><small>Green days</small><b>{dv.length ? `${green} of ${dv.length}` : '—'}</b><span>best {money(Math.max(0, ...dv, 0))}</span></div>
    </div>
    <div className="grid g21 mt">
      <div className="card vcard"><VHead title="Daily P&L" right={money(s.total)} /><StippleBars data={bars} height={240} /></div>
      <div className="card vcard"><VHead title="Takeaways" info="Generated from your trades, setups, mistakes and journal for this period." />
        <ol className="insights">{takeaways.map((t, i) => <li key={i}>{t}</li>)}</ol>
        <div className="rc-note"><small>Your takeaway</small><textarea className="inp" rows={3} placeholder="What will you do differently next week?" value={note} onChange={e => setSettings(x => ({ ...x, recapNotes: { ...(x.recapNotes || {}), [key]: e.target.value } }))} /></div></div>
    </div>
    <div className="grid g3 mt">
      <div className="card vcard"><VHead title="Setups" />{setups.length ? <div className="budgets">{setups.slice(0, 8).map(x => <div key={x.k} className="bud" style={{ gridTemplateColumns: '1fr auto auto' }}><span>{x.play || x.k}</span><small className="note">{x.n} · {x.winrate.toFixed(0)}%</small><b>{money(x.total)}</b></div>)}</div> : <div className="note" style={{ padding: '12px 18px' }}>No setup codes on this period’s trades.</div>}</div>
      <div className="card vcard"><VHead title="Rules" info="From the Journal checklist." />{jd.length ? <div className="budgets">
        <div className="bud" style={{ gridTemplateColumns: '1fr auto' }}><span>Days with every rule kept</span><b>{kept.length} of {jd.length}</b></div>
        {kept.length > 0 && <div className="bud" style={{ gridTemplateColumns: '1fr auto' }}><span>Avg P&L, rules kept</span><b>{money(pnlOf(kept) / kept.length)}</b></div>}
        {broke.length > 0 && <div className="bud" style={{ gridTemplateColumns: '1fr auto' }}><span>Avg P&L, a rule broken</span><b>{money(pnlOf(broke) / broke.length)}</b></div>}
        {rules.map(r => { const n = jd.filter(d => d.rules?.[r.id]).length; return <div key={r.id} className="bud" style={{ gridTemplateColumns: '1fr auto' }}><span className="note">{r.text}</span><small className="note">{n}/{jd.length}</small></div> })}</div>
        : <div className="note" style={{ padding: '12px 18px' }}>Tick your rules in the Journal and this shows how they paid off.</div>}</div>
      <div className="card vcard"><VHead title="Mistakes" right={mList.length ? money(mList.reduce((a, m) => a + m[1], 0)) : ''} />{mList.length ? <div className="budgets">{mList.map(([m, v]) => <div key={m} className="bud" style={{ gridTemplateColumns: '1fr auto' }}><span>{m}</span><b>{money(v)}</b></div>)}</div> : <div className="note" style={{ padding: '12px 18px' }}>No mistakes tagged. Clean {kind} — or untagged ones.</div>}</div>
    </div>
  </div>
}
