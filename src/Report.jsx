import { useMemo, useState } from 'react'
import { api } from './mentor'
import { fmtU, insights, weeklyReport } from './insights'

const pct = x => x == null ? '—' : Math.round(x * 100) + '%'

function Kpi({ l, v, prev, good = 'up', fmt = x => x }) {
  const d = typeof v === 'number' && typeof prev === 'number' ? v - prev : null
  const cls = d == null || d === 0 || good === 'none' ? '' : (d > 0) === (good === 'up') ? 'pos' : 'neg'
  return <div className="rp-k"><small>{l}</small><b>{fmt(v)}</b>{d != null && d !== 0 && <span className={cls}>{d > 0 ? '▲' : '▼'} vs {fmt(prev)}</span>}</div>
}

// auto-insights block — used for yourself (Analytics) and for a student (mentor report)
export function Insights({ trades, title = 'What works and what doesn’t', who = 'you' }) {
  const r = useMemo(() => insights(trades), [trades])
  if (!r.list.length) return <div className="card rp-card"><div className="rp-h"><b>{title}</b></div>
    <div className="note">{r.need ? `Insights appear after ${r.need} more trade${r.need === 1 ? '' : 's'} — they need enough history to be honest.` : 'Nothing stands out yet — results are even across times, setups and days. Keep logging.'}</div></div>
  return <div className="card rp-card"><div className="rp-h"><b>{title}</b><span>{r.n} trades · in {r.unit === 'R' ? 'R' : '$'} · average {fmtU(r.base, r.unit)}</span></div>
    <div className="ins-list">{r.list.map((x, i) => <div key={i} className={'ins ' + x.kind}><i>{x.kind === 'bad' ? '−' : '+'}</i>
      <div><b>{x.title}</b><p>{x.text}</p><em>{who === 'you' ? x.act : x.act.replace(/^Consider /, 'Suggest ').replace(/your /g, 'their ')}</em></div></div>)}</div></div>
}

export function StudentReport({ d, p, L, me, goTab }) {
  const name = (p?.email || '').split('@')[0]
  const hw = L.submissions.filter(s => s.student_id === p.user_id).map(s => ({ ...s, due: L.assignments.find(a => a.id === s.assignment_id)?.due }))
  const r = useMemo(() => weeklyReport(d, { name, hw, assignments: L.assignments }), [d, L.submissions, L.assignments])
  const [copied, setCopied] = useState(false), [made, setMade] = useState(''), [busy, setBusy] = useState(false)
  const copy = async () => { try { await navigator.clipboard.writeText(r.text) } catch { prompt('Copy the report', r.text) } setCopied(true); setTimeout(() => setCopied(false), 1500) }
  const mistake = r.cur.topMistake?.[0]
  const makeHw = async () => {
    if (!mistake || busy) return; setBusy(true)
    try {
      await api.createAssignment({ title: `Work on: ${mistake}`, body: `This week “${mistake}” happened ${r.cur.topMistake[1]} times. Find each of those trades and break them down.`,
        steps: ['Attach every trade with this mistake', 'For each: what you saw, what you did, what the plan said', 'Write one rule that would have prevented it', 'Add that rule to your daily checklist'], due: (() => { const x = new Date(); x.setDate(x.getDate() + 3); return x.toISOString().slice(0, 10) })() }, [p.user_id])
      await L.reload(); setMade(mistake)
    } catch (e) { alert(e.message) }
    setBusy(false)
  }
  const c = r.cur, pv = r.prev, u = r.unit
  return <div className="rp">
    <div className="card rp-card">
      <div className="rp-h"><b>This week</b><span>last 7 days vs the 7 before</span>
        <div className="rp-act"><button className="btn sm primary" onClick={copy}>{copied ? '✓ Copied' : 'Copy report for Telegram'}</button>
          {mistake && <button className="btn sm" disabled={busy || made === mistake} onClick={makeHw}>{made === mistake ? '✓ Homework given' : `Homework on “${mistake}”`}</button>}</div></div>
      <div className="rp-kpis">
        <Kpi l="Trades" v={c.n} prev={pv.n} good="none" />
        <Kpi l={`Result, ${u}`} v={c.res} prev={pv.res} fmt={x => fmtU(x, u)} />
        <Kpi l="Win rate" v={c.win} prev={pv.win} fmt={pct} />
        <Kpi l="By plan" v={c.onPlan} prev={pv.onPlan} fmt={pct} />
        <Kpi l="Journal days" v={c.journaled} prev={pv.journaled} fmt={x => `${x}/${c.tradeDays}`} />
        {c.kept != null && <Kpi l="Rules kept" v={c.kept} prev={pv.kept} fmt={pct} />}
      </div>
      <div className="rp-cols">
        <div><div className="rp-lab">Talking points</div><ul className="rp-pts">{r.pts.map((x, i) => <li key={i}>{x}</li>)}</ul></div>
        <div><div className="rp-lab">Flags</div>{!r.flags.length ? <div className="note">No red flags this week.</div>
          : <div className="flags col">{r.flags.map((f, i) => <span key={i} className={'flag s' + f.sev}>{f.t}</span>)}</div>}
          <div className="rp-lab" style={{ marginTop: 14 }}>Homework</div>
          {!r.open.length && !r.done.length ? <div className="note">Nothing open.</div> : <div className="note">{r.open.length} open · {r.done.length} done this week <button className="linkbtn" onClick={() => goTab('fb')}>open →</button></div>}</div>
      </div>
    </div>
    <Insights trades={d.trades} title={`What works for ${name} and what doesn’t`} who="student" />
  </div>
}

// your own week (Analytics → Insights): same numbers a mentor sees, without the mentor buttons
export function MyWeek({ trades, days, settings }) {
  const r = useMemo(() => weeklyReport({ trades, days, settings }), [trades, days, settings])
  const c = r.cur, pv = r.prev, u = r.unit
  return <div className="card rp-card">
    <div className="rp-h"><b>Your week</b><span>last 7 days vs the 7 before</span></div>
    <div className="rp-kpis">
      <Kpi l="Trades" v={c.n} prev={pv.n} good="none" />
      <Kpi l={`Result, ${u}`} v={c.res} prev={pv.res} fmt={x => fmtU(x, u)} />
      <Kpi l="Win rate" v={c.win} prev={pv.win} fmt={pct} />
      <Kpi l="By plan" v={c.onPlan} prev={pv.onPlan} fmt={pct} />
      <Kpi l="Journal days" v={c.journaled} prev={pv.journaled} fmt={x => `${x}/${c.tradeDays}`} />
      {c.kept != null && <Kpi l="Rules kept" v={c.kept} prev={pv.kept} fmt={pct} />}
    </div>
    <div className="rp-cols"><div><div className="rp-lab">Summary</div><ul className="rp-pts">{r.pts.map((x, i) => <li key={i}>{x}</li>)}</ul></div>
      <div><div className="rp-lab">Watch out</div>{!r.flags.length ? <div className="note">Nothing to worry about this week.</div> : <div className="flags col">{r.flags.map((f, i) => <span key={i} className={'flag s' + f.sev}>{f.t}</span>)}</div>}</div></div>
  </div>
}
