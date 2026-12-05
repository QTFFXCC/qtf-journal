import { useEffect, useMemo, useState } from 'react'
import { useNews } from './news'
import { uid, ymd } from './utils'
import { Info, VHead } from './Viz'

// Services: tools that sit next to the journal. First one — a full economic calendar (ForexFactory feed).
const CUR = ['USD', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD', 'NZD', 'CHF', 'CNY', 'All']
const IMP = [['High', 'High'], ['Medium', 'Medium'], ['Low', 'Low'], ['Holiday', 'Holiday']]
const fmt = (iso, tz, o) => new Date(iso).toLocaleString('en-US', { timeZone: tz, ...o })
const dayKey = (iso, tz) => new Date(iso).toLocaleDateString('en-CA', { timeZone: tz })
const left = ms => { if (ms <= 0) return ''; const m = Math.floor(ms / 6e4), d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60); return d ? `${d}d ${h}h` : h ? `${h}h ${m % 60}m` : `${m}m` }

function Calendar({ settings, setSettings, setPlans }) {
  const ev = useNews(), C = { cur: ['USD'], imp: ['High', 'Medium'], zone: 'ny', week: 'this', ...(settings.cal || {}) }
  const setC = p => setSettings(s => ({ ...s, cal: { ...C, ...(s.cal || {}), ...p } }))
  const [q, setQ] = useState(''), [, tick] = useState(0), [added, setAdded] = useState({})
  useEffect(() => { const i = setInterval(() => tick(x => x + 1), 1000); return () => clearInterval(i) }, [])
  const tz = C.zone === 'ny' ? 'America/New_York' : Intl.DateTimeFormat().resolvedOptions().timeZone
  const now = Date.now()
  const mondayNY = (() => { const d = new Date(dayKey(new Date().toISOString(), 'America/New_York') + 'T12:00'); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d })()
  const wFrom = new Date(mondayNY); if (C.week === 'next') wFrom.setDate(wFrom.getDate() + 7); const wTo = new Date(wFrom); wTo.setDate(wTo.getDate() + 6)
  const inWeek = e => { const k = dayKey(e.at, 'America/New_York'); return k >= ymd(wFrom) && k <= ymd(wTo) }
  const list = useMemo(() => (ev || []).filter(e => inWeek(e) && (C.cur.includes(e.c) || !C.cur.length) && C.imp.includes(e.i) && (!q || e.t.toLowerCase().includes(q.toLowerCase()))), [ev, C.cur.join(), C.imp.join(), q, C.week])
  const days = useMemo(() => { const g = {}; list.forEach(e => (g[dayKey(e.at, tz)] ||= []).push(e)); return Object.entries(g).sort((a, b) => a[0].localeCompare(b[0])) }, [list, tz])
  const next = list.find(e => new Date(e.at).getTime() > now && e.i !== 'Holiday')
  const todayK = dayKey(new Date().toISOString(), tz)
  const toggle = (k, v) => setC({ [k]: C[k].includes(v) ? C[k].filter(x => x !== v) : [...C[k], v] })
  const remind = e => { if (!setPlans) return; const d = new Date(e.at), date = ymd(d), time = d.toTimeString().slice(0, 5)
    setPlans(l => [...l, { id: uid(), kind: 'count', title: `${e.c} ${e.t}`, date, time }]); setAdded(a => ({ ...a, [e.t + e.at]: true })) }
  const nextMs = next ? new Date(next.at).getTime() - now : 0
  return <div className="svc-cal">
    {next && <div className={'card cbig' + (nextMs < 30 * 6e4 ? ' svc-soon' : '')}><small>Next{next.i === 'High' ? ' high-impact' : ''} · {next.c}</small><b className="svc-next">{next.t}</b>
      <div className="cparts">{[Math.floor(nextMs / 864e5), Math.floor(nextMs / 36e5) % 24, Math.floor(nextMs / 6e4) % 60, Math.floor(nextMs / 1e3) % 60].map((v, i) => <div key={i}><b>{String(v).padStart(2, '0')}</b><span>{['days', 'hours', 'min', 'sec'][i]}</span></div>)}</div>
      <span className="note">{fmt(next.at, tz, { weekday: 'long', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false })} {C.zone === 'ny' ? 'ET' : 'your time'}{next.f ? ` · forecast ${next.f}` : ''}{next.p ? ` · previous ${next.p}` : ''}</span></div>}
    <div className="card svc-filters">
      <div className="seg">{[['this', 'This week'], ['next', 'Next week']].map(([k, l]) => <button key={k} className={C.week === k ? 'on' : ''} onClick={() => setC({ week: k })}>{l}</button>)}</div>
      <div className="seg">{[['ny', 'New York time'], ['local', 'My time']].map(([k, l]) => <button key={k} className={C.zone === k ? 'on' : ''} onClick={() => setC({ zone: k })}>{l}</button>)}</div>
      <input className="inp svc-q" placeholder="Search: CPI, FOMC, NFP…" value={q} onChange={e => setQ(e.target.value)} aria-label="Search events" />
      <div className="board-chips">{IMP.map(([k, l]) => <button key={k} className={'chipbtn imp-' + k + (C.imp.includes(k) ? ' on' : '')} aria-pressed={C.imp.includes(k)} onClick={() => toggle('imp', k)}><i />{l}</button>)}</div>
      <div className="board-chips">{CUR.map(c => <button key={c} className={'chipbtn' + (C.cur.includes(c) ? ' on' : '')} aria-pressed={C.cur.includes(c)} onClick={() => toggle('cur', c)}>{c}</button>)}</div>
    </div>
    {!ev ? <div className="card note">Loading the calendar…</div> : !ev.length ? <div className="card note">The calendar feed is unavailable right now — try again in a few minutes.</div>
      : !days.length ? <div className="card note">{C.week === 'next' && !(ev || []).some(e => inWeek(e)) ? 'Next week’s calendar is usually published at the end of this week.' : 'No events match these filters.'}</div>
      : days.map(([d, es]) => <div key={d} className={'card vcard svc-day' + (d === todayK ? ' today' : '') + (d < todayK ? ' past' : '')}>
        <VHead title={new Date(d + 'T12:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })} right={d === todayK ? 'today' : `${es.length} event${es.length > 1 ? 's' : ''}`} />
        <div className="svc-rows">
          <div className="svc-row svc-hd"><span>Time</span><span>Cur.</span><span /><span>Event</span><span>Forecast</span><span>Previous</span><span /></div>
          {es.map(e => { const t = new Date(e.at).getTime(), past = t < now, isNext = next === e
            return <div key={e.t + e.at} className={'svc-row' + (past ? ' past' : '') + (isNext ? ' next' : '')}>
              <span className="svc-t">{e.i === 'Holiday' ? 'All day' : fmt(e.at, tz, { hour: '2-digit', minute: '2-digit', hour12: false })}</span>
              <span className="svc-c">{e.c}</span><i className={'svc-i imp-' + e.i} title={e.i + ' impact'} />
              <span className="svc-e">{e.t}{!past && e.i !== 'Holiday' && <small>{left(t - now)}</small>}</span>
              <span className="svc-n">{e.f || '—'}</span><span className="svc-n">{e.p || '—'}</span>
              <span>{!past && setPlans && e.i !== 'Holiday' && <button className="lk-x" title="Add a countdown in Planner" aria-label={'Remind me: ' + e.t} onClick={() => remind(e)}>{added[e.t + e.at] ? '✓' : '◷'}</button>}</span>
            </div> })}
        </div></div>)}
    <div className="note">Source: ForexFactory public calendar, refreshed every 30 minutes. Actual values aren’t in this feed — check your platform at release. ◷ adds the event to Planner → Countdown.</div>
  </div>
}

export default function Services(props) {
  return <div>
    <div className="seg pviews" role="tablist" style={{ width: "fit-content" }}><button role="tab" aria-selected="true" className="on" style={{ padding: "6px 16px" }}>Economic calendar</button></div>
    <Calendar {...props} />
  </div>
}
