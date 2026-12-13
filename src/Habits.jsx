import { useMemo, useState } from 'react'
import { sfx } from './sfx'
import { todayStr, uid, ymd } from './utils'
import { Info, VHead } from './Viz'

// Habits: daily check-ins, streaks, a 16-week dot map, and how your trading goes on days you keep them.
const SUGGEST = ['Wrote a plan before the open', 'Journaled after the session', 'No trades outside my setups', 'Workout', 'Read 20 minutes', 'Asleep by 23:00', 'No phone first hour']
const WDS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']
const dayIdx = d => (new Date(d + 'T12:00').getDay() + 6) % 7          // Monday = 0
const back = (n, from = new Date()) => { const d = new Date(from); d.setDate(d.getDate() - n); return ymd(d) }
const due = (h, d) => !h.days || h.days.length === 7 || h.days.includes(dayIdx(d))

export function streaks(h) {
  const log = h.log || {}; let cur = 0, best = 0, run = 0
  for (let i = 0; i < 400; i++) { const d = back(i); if (!due(h, d)) continue; if (log[d]) cur++; else if (i > 0 || d !== todayStr()) break }
  const start = h.created || back(365)
  for (let i = 365; i >= 0; i--) { const d = back(i); if (d < start || !due(h, d)) continue; if (log[d]) { run++; best = Math.max(best, run) } else if (d !== todayStr()) run = 0 }
  return { cur, best }
}

export default function Habits({ habits = [], setHabits, trades = [] }) {
  const today = todayStr(), [name, setName] = useState(''), [days, setDays] = useState([0, 1, 2, 3, 4, 5, 6])
  const add = n => { const t = (n ?? name).trim(); if (!t) return; sfx('add'); setHabits(l => [...l, { id: uid(), name: t, days: [...days].sort(), log: {}, created: today }]); setName('') }
  const toggle = (id, d) => { const h0 = habits.find(h => h.id === id); if (!(h0?.log || {})[d]) sfx('habit'); setHabits(l => l.map(h => h.id !== id ? h : { ...h, log: { ...(h.log || {}), [d]: !(h.log || {})[d] } })) }
  const del = id => setHabits(l => l.filter(h => h.id !== id))
  const week = Array.from({ length: 7 }, (_, i) => back(6 - i))
  const dueToday = habits.filter(h => due(h, today)), doneToday = dueToday.filter(h => h.log?.[today]).length

  // completion per day for the last 30 days, and trading P&L on "kept" vs "missed" days
  const link = useMemo(() => {
    const pnl = {}; trades.forEach(t => { pnl[t.date] = (pnl[t.date] || 0) + (+t.pnl || 0) })
    const kept = [], missed = []
    for (let i = 0; i < 120; i++) { const d = back(i), hs = habits.filter(h => due(h, d) && (h.created || '') <= d); if (!hs.length || pnl[d] == null) continue; (hs.every(h => h.log?.[d]) ? kept : missed).push(pnl[d]) }
    const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null
    return { kept: avg(kept), missed: avg(missed), nk: kept.length, nm: missed.length }
  }, [habits, trades])
  const rate30 = (() => { let due30 = 0, done = 0; for (let i = 0; i < 30; i++) { const d = back(i); habits.forEach(h => { if (due(h, d) && ((h.created || '') <= d || h.log?.[d])) { due30++; if (h.log?.[d]) done++ } }) } return due30 ? done / due30 : 0 })()

  return <div className="habits">
    <div className="card kstrip">
      <div className="kc kbig"><small>Today</small><b>{doneToday} of {dueToday.length}</b><span>{dueToday.length && doneToday === dueToday.length ? 'all done — nice' : 'habits checked'}</span>
        <i className="kbar"><i style={{ width: (dueToday.length ? doneToday / dueToday.length * 100 : 0) + '%' }} /></i></div>
      <div className="kc"><small>Last 30 days<Info text="Share of due check-ins you completed over the last 30 days." /></small><b>{Math.round(rate30 * 100)}%</b><span>completion</span></div>
      <div className="kc"><small>Best streak</small><b>{Math.max(0, ...habits.map(h => streaks(h).best))}</b><span>days in a row</span></div>
      <div className="kc"><small>Trading on kept days<Info text="Average daily P&L on days you kept every habit vs days you missed one. Needs a few weeks of both to mean anything." /></small>
        <b>{link.kept == null ? '—' : (link.kept >= 0 ? '+$' : '−$') + Math.abs(Math.round(link.kept)).toLocaleString()}</b>
        <span>{link.missed == null ? `${link.nk} days so far` : `missed days ${(link.missed >= 0 ? '+$' : '−$') + Math.abs(Math.round(link.missed)).toLocaleString()} · ${link.nk}/${link.nm}d`}</span></div>
    </div>

    <div className="card vcard mt"><VHead title="This week" info="Tap a dot to check a day in or out. Dim days aren't scheduled for that habit." right={`${new Date(week[0] + 'T12:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – today`} />
      {habits.length ? <div className="hweek">
        <div className="hrow hhead"><span /><span className="hdays">{week.map(d => <small key={d} className={d === today ? 'now' : ''}>{WDS[dayIdx(d)]}<em>{+d.slice(8)}</em></small>)}</span><small>streak</small><span /></div>
        {habits.map(h => { const s = streaks(h); return <div key={h.id} className="hrow">
          <span className="hname">{h.name}{h.days && h.days.length < 7 && <small>{h.days.map(i => WDS[i]).join(' ')}</small>}</span>
          <span className="hdays">{week.map(d => <button key={d} className={'hdot' + (h.log?.[d] ? ' on' : '') + (due(h, d) ? '' : ' off') + (d === today ? ' now' : '')}
            aria-label={`${h.name} ${d} ${h.log?.[d] ? 'done' : 'not done'}`} aria-pressed={!!h.log?.[d]} onClick={() => toggle(h.id, d)} />)}</span>
          <b className="hstreak">{s.cur}<small>/{s.best}</small></b>
          <button className="lk-x" aria-label={'Delete ' + h.name} onClick={() => { if (confirm(`Delete “${h.name}” and its history?`)) del(h.id) }}>×</button></div> })}
      </div> : <div className="note" style={{ padding: '14px 18px' }}>No habits yet. Add one below or pick a suggestion — start with two or three, not ten.</div>}
      <form className="hadd" onSubmit={e => { e.preventDefault(); add() }}>
        <input className="inp" placeholder="New habit, e.g. Workout" value={name} onChange={e => setName(e.target.value)} aria-label="New habit" />
        <span className="seg hds">{WDS.map((l, i) => <button type="button" key={i} className={days.includes(i) ? 'on' : ''} aria-label={['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i]} aria-pressed={days.includes(i)} onClick={() => setDays(d => d.includes(i) ? d.filter(x => x !== i) : [...d, i])}>{l}</button>)}</span>
        <button className="btn primary" type="submit">Add habit</button>
      </form>
      <div className="hsug">{SUGGEST.filter(s => !habits.some(h => h.name === s)).map(s => <button key={s} className="chipbtn" onClick={() => add(s)}>+ {s}</button>)}</div>
    </div>

    {habits.length > 0 && <div className="card vcard mt"><VHead title="16 weeks" info="Each dot is a day: bright = done, faint = missed, empty = not scheduled." />
      <div className="hmaps">{habits.map(h => <div key={h.id} className="hmap"><span>{h.name}</span>
        <div className="hgrid">{Array.from({ length: 16 }, (_, w) => <span key={w} className="hcol">{Array.from({ length: 7 }, (_, k) => { const d = back((15 - w) * 7 + (6 - k)); const on = h.log?.[d], dd = due(h, d) && (h.created || '') <= d
          return <b key={d} title={d} className={on ? 'on' : dd ? 'miss' : ''} /> })}</span>)}</div></div>)}</div></div>}
  </div>
}
