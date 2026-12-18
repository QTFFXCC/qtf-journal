import { useEffect, useMemo, useRef, useState } from 'react'
import { sfx } from './sfx'
import { MONTHS, todayStr, uid, ymd } from './utils'
import { Info, StippleBars, VHead } from './Viz'
import { startTicker, tick, timer } from './focusTimer'
import { askNotify } from './taskReminders'

// Planner: one app for tasks, a calendar, the Eisenhower matrix, goals, a focus timer and countdowns.
// Everything is one private collection; each item has a kind: task | goal | count | focus.
const VIEWS = [['tasks', 'Tasks'], ['cal', 'Calendar'], ['matrix', 'Matrix'], ['goals', 'Goals'], ['focus', 'Focus'], ['count', 'Countdown']]
const addDays = (d, n) => { const x = new Date(d + 'T12:00'); x.setDate(x.getDate() + n); return ymd(x) }
const nice = d => { if (!d) return ''; const t = todayStr(); if (d === t) return 'Today'; if (d === addDays(t, 1)) return 'Tomorrow'; if (d === addDays(t, -1)) return 'Yesterday'; return new Date(d + 'T12:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) }
const daysTo = d => Math.round((new Date(d + 'T12:00') - new Date(todayStr() + 'T12:00')) / 864e5)
const Q = [['do', 'Do now', 'Important · urgent', true, true], ['plan', 'Schedule', 'Important · not urgent', true, false], ['dele', 'Delegate', 'Urgent · not important', false, true], ['drop', 'Drop', 'Neither', false, false]]
const quadOf = t => Q.find(q => !!t.imp === q[3] && !!t.urg === q[4])[0]

// quick add understands: "!" important, "!!" important + urgent, "today", "tomorrow", "fri", "12/20"
export function parseQuick(text) {
  let t = text, imp = false, urg = false, due = ''
  if (/(^|\s)!!(\s|$)/.test(t)) { imp = urg = true; t = t.replace(/(^|\s)!!(\s|$)/, ' ') } else if (/(^|\s)!(\s|$)/.test(t)) { imp = true; t = t.replace(/(^|\s)!(\s|$)/, ' ') }
  const today = todayStr(), wd = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']
  // time: "8:00", "в 8:30", "at 14:15", "8am", "9pm", "в 8" (Russian "at 8") — parsed before dates so "12/20" stays a date
  let time = ''
  const hm = (h, m = 0) => (h >= 0 && h < 24 && m >= 0 && m < 60) ? `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}` : ''
  t = t.replace(/(?:^|\s)(?:в|at|@)?\s*([01]?\d|2[0-3]):([0-5]\d)(?=\s|$)/i, (_, h, m) => { time = hm(+h, +m); return ' ' })
  if (!time) t = t.replace(/(?:^|\s)(?:at\s*)?(1[0-2]|0?[1-9])(?::([0-5]\d))?\s*(am|pm)(?=\s|$)/i, (_, h, m, ap) => { time = hm((+h % 12) + (/pm/i.test(ap) ? 12 : 0), +(m || 0)); return ' ' })
  if (!time) t = t.replace(/(?:^|\s)в\s+([01]?\d|2[0-3])(?=\s|$)/i, (_, h) => { time = hm(+h); return ' ' })
  t = t.replace(/(^|\s)(послезавтра)(?=\s|$)/i, () => { due = addDays(today, 2); return ' ' }).replace(/(^|\s)(сегодня)(?=\s|$)/i, () => { due = today; return ' ' }).replace(/(^|\s)(завтра)(?=\s|$)/i, () => { due = addDays(today, 1); return ' ' })
  t = t.replace(/\b(today|сегодня)\b/i, () => { due = today; return '' }).replace(/\b(tomorrow|завтра)\b/i, () => { due = addDays(today, 1); return '' })
  t = t.replace(/(^|\s)(пн|вт|ср|чт|пт|сб|вс)(?=\s|$)/i, (_, sp, m) => { const k = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'].indexOf(m.toLowerCase()), now = new Date().getDay(); due = addDays(today, ((k - now + 7) % 7) || 7); return ' ' })
  t = t.replace(/\b(sun|mon|tue|wed|thu|fri|sat)\b/i, m => { const k = wd.indexOf(m.toLowerCase()), now = new Date().getDay(); due = addDays(today, ((k - now + 7) % 7) || 7); return '' })
  // "12/20" = month/day, "20.12" = day.month (as written in Russian)
  t = t.replace(/\b(\d{1,2})([./])(\d{1,2})\b/, (_, a, sep, b) => { const y = new Date().getFullYear(), [mo, dd] = sep === '.' ? [b, a] : [a, b]; due = `${y}-${String(mo).padStart(2, '0')}-${String(dd).padStart(2, '0')}`; return '' })
  // a time without a date: today if it hasn't passed yet, otherwise tomorrow
  if (time && !due) { const n = new Date(), cur = `${String(n.getHours()).padStart(2, '0')}:${String(n.getMinutes()).padStart(2, '0')}`; due = time > cur ? today : addDays(today, 1) }
  return { title: t.replace(/\s+/g, ' ').trim(), imp, urg, due, time }
}

function useTimer() { const [, f] = useState(0); useEffect(() => { const s = () => f(x => x + 1); timer.subs.add(s); return () => timer.subs.delete(s) }, []); return timer }

export default function Planner({ plans = [], setPlans, settings, setSettings }) {
  const [view, setView] = useState(settings.plannerView || 'tasks')
  const go = v => { setView(v); setSettings(s => ({ ...s, plannerView: v })) }
  const tasks = plans.filter(p => p.kind === 'task'), goals = plans.filter(p => p.kind === 'goal'), counts = plans.filter(p => p.kind === 'count'), focus = plans.filter(p => p.kind === 'focus')
  const put = item => setPlans(l => l.some(x => x.id === item.id) ? l.map(x => x.id === item.id ? item : x) : [...l, item])
  const patch = (id, ch) => setPlans(l => l.map(x => x.id === id ? { ...x, ...ch } : x))
  const del = id => setPlans(l => l.filter(x => x.id !== id))
  const lead = settings.taskLead ?? 15
  const addTask = (t) => { sfx('add'); if (t.time && t.remind !== '') askNotify()
    return put({ id: uid(), kind: 'task', title: t.title, due: t.due || '', time: t.time || '', remind: t.time ? (t.remind ?? lead) : '', imp: !!t.imp, urg: !!t.urg, goalId: t.goalId || '', done: false, created: todayStr() }) }
  const toggle = t => { if (!t.done) sfx('done'); patch(t.id, { done: !t.done, doneAt: !t.done ? todayStr() : '' }) }
  const today = todayStr(), open = tasks.filter(t => !t.done)
  const C = { tasks, goals, counts, focus, put, patch, del, addTask, toggle, go, settings, setSettings, lead }
  return <div className="planner">
    <div className="card kstrip">
      <div className="kc kbig"><small>Today</small><b>{tasks.filter(t => t.done && t.doneAt === today).length} done · {open.filter(t => t.due && t.due <= today).length} left</b><span>{open.filter(t => t.due && t.due < today).length ? `${open.filter(t => t.due && t.due < today).length} overdue` : 'nothing overdue'}</span></div>
      <div className="kc"><small>Focus today</small><b>{focus.filter(f => f.date === today).reduce((a, f) => a + f.minutes, 0)} min</b><span>{focus.filter(f => f.date === today).length} sessions</span></div>
      <div className="kc"><small>Do now<Info text="Open tasks that are both important and urgent (top-left of the Eisenhower matrix)." /></small><b>{open.filter(t => t.imp && t.urg).length}</b><span>important · urgent</span></div>
      <div className="kc"><small>Goals</small><b>{goals.filter(g => !g.done).length} active</b><span>{goals.filter(g => g.done).length} reached</span></div>
      <div className="kc"><small>Next countdown</small>{(() => { const n = counts.filter(c => daysTo(c.date) >= 0).sort((a, b) => a.date.localeCompare(b.date))[0]; return n ? <><b>{daysTo(n.date)} days</b><span>{n.title}</span></> : <><b>—</b><span>add one in Countdown</span></> })()}</div>
    </div>
    <div className="seg pviews" role="tablist">{VIEWS.map(([k, l]) => <button key={k} role="tab" aria-selected={view === k} className={view === k ? 'on' : ''} onClick={() => go(k)}>{l}</button>)}</div>
    {view === 'tasks' && <Tasks {...C} />}
    {view === 'cal' && <Cal {...C} />}
    {view === 'matrix' && <Matrix {...C} />}
    {view === 'goals' && <Goals {...C} />}
    {view === 'focus' && <Focus {...C} />}
    {view === 'count' && <Counts {...C} />}
  </div>
}

// remind options: minutes before the task time ('' = no reminder)
const LEADS = [['', 'No reminder'], [0, 'At the time'], [5, '5 min before'], [10, '10 min before'], [15, '15 min before'], [30, '30 min before'], [60, '1 hour before'], [120, '2 hours before'], [1440, '1 day before']]
const leadLabel = m => m === '' || m == null ? '' : +m === 0 ? 'at the time' : +m >= 1440 ? `${+m / 1440} d before` : +m >= 60 ? `${+m / 60} h before` : `${m} min before`

function QuickAdd({ addTask, goals, lead = 15, preset = {}, placeholder = 'Add a task — try “Call broker tomorrow 8:00 !”' }) {
  const [v, setV] = useState(''), [due, setDue] = useState(preset.due || ''), [imp, setImp] = useState(!!preset.imp), [urg, setUrg] = useState(!!preset.urg), [goalId, setGoal] = useState('')
  const [time, setTime] = useState(''), [remind, setRemind] = useState(lead)
  const live = parseQuick(v), t0 = live.time || time
  const submit = e => { e.preventDefault(); const p = parseQuick(v); if (!p.title) return; const tm = p.time || time
    addTask({ ...p, due: p.due || due || (tm ? (p.due || todayStr()) : ''), time: tm, remind: tm ? remind : '', imp: p.imp || imp, urg: p.urg || urg, goalId }); setV(''); setTime('') }
  return <form className="tqadd" onSubmit={submit}>
    <input className="inp" value={v} onChange={e => setV(e.target.value)} placeholder={placeholder} aria-label="New task" />
    <input className="inp tdate" type="date" value={live.due || due} onChange={e => setDue(e.target.value)} aria-label="Due date" />
    <input className="inp ttime" type="time" value={t0} onChange={e => setTime(e.target.value)} aria-label="Time" />
    {t0 && <select className="sel tremind" value={remind} onChange={e => setRemind(e.target.value === '' ? '' : +e.target.value)} aria-label="Reminder">{LEADS.map(([k, l]) => <option key={l} value={k}>{l}</option>)}</select>}
    <button type="button" className={'chipbtn' + (imp ? ' on' : '')} aria-pressed={imp} onClick={() => setImp(!imp)}>Important</button>
    <button type="button" className={'chipbtn' + (urg ? ' on' : '')} aria-pressed={urg} onClick={() => setUrg(!urg)}>Urgent</button>
    {goals.filter(g => !g.done).length > 0 && <select className="sel tgoal" value={goalId} onChange={e => setGoal(e.target.value)} aria-label="Goal"><option value="">No goal</option>{goals.filter(g => !g.done).map(g => <option key={g.id} value={g.id}>{g.title}</option>)}</select>}
    <button className="btn primary" type="submit">Add</button>
  </form>
}

function TaskRow({ t, toggle, del, patch, goals, go, compact, lead = 15 }) {
  const today = todayStr(), g = goals.find(x => x.id === t.goalId), [ed, setEd] = useState(false)
  return <><div className={'trow' + (t.done ? ' done' : '')}>
    <button className={'tchk' + (t.done ? ' on' : '')} aria-label={(t.done ? 'Undo: ' : 'Done: ') + t.title} aria-pressed={t.done} onClick={() => toggle(t)}>{t.done ? '✓' : ''}</button>
    <span className="ttitle">{t.title}{g && <small>↳ {g.title}</small>}</span>
    {!compact && t.imp && <i className="tb">I</i>}{!compact && t.urg && <i className="tb">U</i>}
    {t.due && <span className={'tdue' + (!t.done && t.due < today ? ' late' : '')}>{nice(t.due)}{t.time ? ' · ' + t.time : ''}</span>}
    {t.time && t.remind !== '' && t.remind != null && !t.done && <span className="tbell" title={'Reminder ' + leadLabel(t.remind)} aria-label={'Reminder ' + leadLabel(t.remind)}><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0" /></svg>{!compact && <small>{leadLabel(t.remind)}</small>}</span>}
    {!t.done && <button className="lk-x" title="Date, time and reminder" aria-label={'Time and reminder for ' + t.title} aria-expanded={ed} onClick={() => setEd(!ed)}>⋯</button>}
    {!compact && !t.done && <button className="lk-x" title="Focus on this" aria-label={'Focus on ' + t.title} onClick={() => { timer.taskId = t.id; tick(); go('focus') }}>◷</button>}
    <button className="lk-x" aria-label={'Delete ' + t.title} onClick={() => del(t.id)}>×</button>
  </div>
  {ed && <div className="tedit">
    <input className="inp" type="date" value={t.due || ''} onChange={e => patch(t.id, { due: e.target.value })} aria-label="Date" />
    <input className="inp" type="time" value={t.time || ''} onChange={e => { const v = e.target.value; patch(t.id, { time: v, remind: v ? (t.remind === '' || t.remind == null ? lead : t.remind) : '', ...(v && !t.due ? { due: todayStr() } : {}) }); if (v) askNotify() }} aria-label="Time" />
    <select className="sel" value={t.remind ?? ''} disabled={!t.time} onChange={e => { patch(t.id, { remind: e.target.value === '' ? '' : +e.target.value }); askNotify() }} aria-label="Reminder">{LEADS.map(([k, l]) => <option key={l} value={k}>{l}</option>)}</select>
    {t.time && <button className="btn sm" onClick={() => patch(t.id, { time: '', remind: '' })}>Clear time</button>}
    <button className="btn sm" onClick={() => setEd(false)}>Done</button></div>}</>
}

function Tasks(C) {
  const { tasks } = C, today = todayStr(), [showDone, setShowDone] = useState(false)
  const open = tasks.filter(t => !t.done).sort((a, b) => (a.due || '9').localeCompare(b.due || '9') || (a.time || '99').localeCompare(b.time || '99') || (b.imp - a.imp))
  const groups = [['Overdue', open.filter(t => t.due && t.due < today)], ['Today', open.filter(t => t.due === today)], ['Next 7 days', open.filter(t => t.due > today && t.due <= addDays(today, 7))],
    ['Later', open.filter(t => t.due > addDays(today, 7))], ['No date', open.filter(t => !t.due)]].filter(g => g[1].length)
  const done = tasks.filter(t => t.done).sort((a, b) => (b.doneAt || '').localeCompare(a.doneAt || ''))
  return <div className="card vcard"><VHead title="Tasks" info="Type and press Enter. “!” = important, “!!” = important + urgent, “today”, “tomorrow”, “fri” or “12/20” set the date; “8:00”, “at 14:30” or “9pm” set the time and a reminder (change it with ⋯ on the task)." right={`${open.length} open`} />
    <QuickAdd {...C} />
    <div className="tlist2">{groups.length ? groups.map(([l, xs]) => <div key={l}><div className="tgrp">{l}<span>{xs.length}</span></div>{xs.map(t => <TaskRow key={t.id} t={t} {...C} />)}</div>)
      : <div className="note" style={{ padding: '8px 0 14px' }}>Nothing open. Add what you need to get done — start with today.</div>}
      {done.length > 0 && <button className="tgrp tgbtn" onClick={() => setShowDone(!showDone)}>Done<span>{done.length} {showDone ? '−' : '+'}</span></button>}
      {showDone && done.slice(0, 50).map(t => <TaskRow key={t.id} t={t} {...C} />)}</div>
  </div>
}

function Cal(C) {
  const { tasks, goals, counts } = C, now = new Date(), [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() }), [sel, setSel] = useState(todayStr())
  const go = d => setYm(({ y, m }) => { const n = new Date(y, m + d, 1); return { y: n.getFullYear(), m: n.getMonth() } })
  const key = d => `${ym.y}-${String(ym.m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
  const start = (new Date(ym.y, ym.m, 1).getDay() + 6) % 7, dim = new Date(ym.y, ym.m + 1, 0).getDate()
  const cells = []; for (let i = 0; i < start; i++) cells.push(null); for (let d = 1; d <= dim; d++) cells.push(d); while (cells.length % 7) cells.push(null)
  const on = d => ({ t: tasks.filter(t => t.due === d).sort((a, b) => (a.time || '99').localeCompare(b.time || '99')), g: goals.filter(g => g.deadline === d), c: counts.filter(c => c.date === d) })
  const S = on(sel), today = todayStr()
  return <div className="grid g21">
    <div className="card vcard"><div className="vh"><div className="vh-l"><button className="btn sm" aria-label="Previous month" onClick={() => go(-1)}>←</button><b style={{ minWidth: 130, textAlign: 'center' }}>{MONTHS[ym.m]} {ym.y}</b><button className="btn sm" aria-label="Next month" onClick={() => go(1)}>→</button></div>
      <button className="btn sm" onClick={() => { setYm({ y: now.getFullYear(), m: now.getMonth() }); setSel(today) }}>Today</button></div>
      <div className="pcal">{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => <small key={d} className="dcal-h">{d}</small>)}
        {cells.map((d, i) => { if (!d) return <div key={i} className="pc empty" />; const k = key(d), x = on(k)
          return <button key={i} className={'pc' + (k === sel ? ' sel' : '') + (k === today ? ' now' : '')} onClick={() => setSel(k)} aria-label={`${k}: ${x.t.length} tasks`}>
            <small>{d}</small>
            {x.c.map(c => <em key={c.id} className="pce c">◷ {c.title}</em>)}{x.g.map(g => <em key={g.id} className="pce g">◎ {g.title}</em>)}
            {x.t.slice(0, 3).map(t => <em key={t.id} className={'pce' + (t.done ? ' d' : '')}>{t.time ? t.time + ' ' : ''}{t.title}</em>)}{x.t.length > 3 && <em className="pce more">+{x.t.length - 3}</em>}
          </button> })}</div></div>
    <div className="card vcard"><VHead title={new Date(sel + 'T12:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })} right={daysTo(sel) === 0 ? 'today' : daysTo(sel) > 0 ? `in ${daysTo(sel)} days` : `${-daysTo(sel)} days ago`} />
      <QuickAdd {...C} key={sel} preset={{ due: sel }} placeholder="Add a task for this day" />
      <div className="tlist2">{S.c.map(c => <div key={c.id} className="trow"><span className="tchk ghost">◷</span><span className="ttitle">{c.title}<small>countdown</small></span></div>)}
        {S.g.map(g => <div key={g.id} className="trow"><span className="tchk ghost">◎</span><span className="ttitle">{g.title}<small>goal deadline</small></span></div>)}
        {S.t.map(t => <TaskRow key={t.id} t={t} {...C} compact />)}
        {!S.t.length && !S.g.length && !S.c.length && <div className="note" style={{ padding: '6px 0 14px' }}>Free day.</div>}</div></div>
  </div>
}

function Matrix(C) {
  const { tasks, patch } = C, open = tasks.filter(t => !t.done), [drag, setDrag] = useState(null)
  const moveTo = (id, q) => { const Qd = Q.find(x => x[0] === q); patch(id, { imp: Qd[3], urg: Qd[4] }) }
  return <div className="matrix">
    <div className="mx-axis"><span>Urgent</span><span>Not urgent</span></div>
    {[Q[0], Q[1], Q[2], Q[3]].map(([k, name, sub, imp, urg]) => { const xs = open.filter(t => quadOf(t) === k)
      return <div key={k} className={'card vcard mq q-' + k + (drag ? ' drop' : '')} onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); if (drag) moveTo(drag, k); setDrag(null) }}>
        <VHead title={name} right={<span className="note">{sub} · {xs.length}</span>} />
        <div className="tlist2">{xs.map(t => <div key={t.id} draggable onDragStart={() => setDrag(t.id)} onDragEnd={() => setDrag(null)} className="mqi">
          <TaskRow t={t} {...C} compact />
          <select className="sel mqsel" value={k} onChange={e => moveTo(t.id, e.target.value)} aria-label={'Move ' + t.title}>{Q.map(q => <option key={q[0]} value={q[0]}>{q[1]}</option>)}</select></div>)}
          {!xs.length && <div className="note" style={{ padding: '4px 0 10px' }}>{k === 'do' ? 'Nothing on fire.' : k === 'plan' ? 'This is where the real progress lives — goals, learning, health.' : k === 'dele' ? 'Things someone else could do.' : 'Things to stop doing.'}</div>}</div>
        <QuickAdd {...C} preset={{ imp, urg }} placeholder={'Add to ' + name} />
      </div> })}
  </div>
}

function Goals(C) {
  const { goals, tasks, put, patch, del } = C, [f, setF] = useState({ title: '', target: '', unit: '', deadline: '' })
  const add = e => { e.preventDefault(); if (!f.title.trim()) return; sfx('add'); put({ id: uid(), kind: 'goal', title: f.title.trim(), target: +f.target || 0, unit: f.unit.trim(), current: 0, deadline: f.deadline, done: false, created: todayStr() }); setF({ title: '', target: '', unit: '', deadline: '' }) }
  const prog = g => { const ts = tasks.filter(t => t.goalId === g.id); if (g.target) return Math.min(1, (+g.current || 0) / g.target); return ts.length ? ts.filter(t => t.done).length / ts.length : g.done ? 1 : 0 }
  return <div>
    <form className="card gadd" onSubmit={add}>
      <input className="inp" placeholder="Goal, e.g. $10k in payouts" value={f.title} onChange={e => setF({ ...f, title: e.target.value })} aria-label="Goal" />
      <input className="inp" inputMode="decimal" placeholder="Target (optional)" value={f.target} onChange={e => setF({ ...f, target: e.target.value })} aria-label="Target" />
      <input className="inp" placeholder="Unit ($, books, kg)" value={f.unit} onChange={e => setF({ ...f, unit: e.target.value })} aria-label="Unit" />
      <input className="inp" type="date" value={f.deadline} onChange={e => setF({ ...f, deadline: e.target.value })} aria-label="Deadline" />
      <button className="btn primary" type="submit">Add goal</button>
      <div className="note gnote">With a target, update the number as you go. Without one, progress comes from the tasks you link to it.</div>
    </form>
    <div className="glist">{goals.sort((a, b) => a.done - b.done || (a.deadline || '9').localeCompare(b.deadline || '9')).map(g => { const p = prog(g), ts = tasks.filter(t => t.goalId === g.id), dl = g.deadline ? daysTo(g.deadline) : null
      return <div key={g.id} className={'card goal' + (g.done ? ' done' : '')}>
        <div className="ghead"><b>{g.title}</b><button className="lk-x" aria-label={'Delete ' + g.title} onClick={() => confirm(`Delete goal “${g.title}”?`) && del(g.id)}>×</button></div>
        <div className="gring"><Ring p={p} /><div><b>{Math.round(p * 100)}%</b>
          <span>{g.target ? `${(+g.current || 0).toLocaleString()} / ${g.target.toLocaleString()} ${g.unit}` : `${ts.filter(t => t.done).length} of ${ts.length} tasks`}</span>
          <span>{dl == null ? 'no deadline' : dl > 0 ? `${dl} days left` : dl === 0 ? 'due today' : `${-dl} days over`}</span></div></div>
        {g.target > 0 && !g.done && <div className="gupd"><input className="inp" inputMode="decimal" placeholder="Now at…" aria-label={'Progress for ' + g.title}
          onKeyDown={e => { if (e.key === 'Enter' && e.target.value) { const v = parseFloat(e.target.value); if (isFinite(v)) patch(g.id, { current: v, done: v >= g.target }); e.target.value = '' } }} />
          <button className="btn sm" onClick={() => { sfx((+g.current || 0) + 1 >= g.target ? 'habit' : 'add'); patch(g.id, { current: (+g.current || 0) + 1, done: (+g.current || 0) + 1 >= g.target }) }}>+1</button></div>}
        <button className={'btn sm' + (g.done ? '' : ' primary')} onClick={() => { if (!g.done) sfx('habit'); patch(g.id, { done: !g.done }) }}>{g.done ? 'Reopen' : 'Mark reached'}</button>
      </div> })}
      {!goals.length && <div className="card note">No goals yet. Two or three for this quarter is plenty.</div>}</div>
  </div>
}

function Ring({ p, size = 64 }) {   // dotted progress ring, like the logo
  const n = 28
  return <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">{Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2 - Math.PI / 2
    return <circle key={i} cx={32 + 26 * Math.cos(a)} cy={32 + 26 * Math.sin(a)} r={i / n < p ? 2.6 : 1.6} fill={i / n < p ? '#f5f5f7' : 'rgba(255,255,255,.22)'} /> })}</svg>
}

function Focus(C) {
  const { tasks, focus, put, settings, setSettings } = C, T = useTimer(), F = settings.focus || { focus: 25, short: 5, long: 15 }
  const setLen = (mode, min) => { if (T.running) return; T.mode = mode; T.len = T.left = min * 60; tick() }
  useEffect(() => { if (!T.running && T.left === T.len) { T.len = T.left = (F[T.mode] || 25) * 60; tick() } }, [F.focus, F.short, F.long])
  // one finished session (now, or one that ran out while the page was closed): log focus time, then move to the next phase
  const complete = info => {
    if (info.mode === 'focus') { put({ id: uid(), kind: 'focus', date: info.date || todayStr(), at: info.at || new Date().toTimeString().slice(0, 5), minutes: info.minutes, taskId: info.taskId }); const n = focus.filter(f => f.date === todayStr()).length + 1; T.mode = n % 4 === 0 ? 'long' : 'short' } else T.mode = 'focus'
    T.pending = null; T.len = T.left = (F[T.mode] || 5) * 60; tick() }
  const ref = useRef(complete); ref.current = complete
  useEffect(() => { T.onDone = info => ref.current(info); if (T.pending) ref.current(T.pending) }, [])
  const done = () => complete({ mode: T.mode, minutes: Math.round(T.len / 60), taskId: T.taskId })
  const start = () => { if (T.left <= 0) T.left = T.len; T.end = Date.now() + T.left * 1000; T.running = true; startTicker(); tick(); if (window.Notification?.permission === 'default') Notification.requestPermission().catch(() => {}) }
  const pause = () => { T.running = false; T.left = Math.max(0, Math.round((T.end - Date.now()) / 1000)); document.title = 'QTF Journal'; tick() }
  const reset = () => { T.running = false; T.left = T.len; document.title = 'QTF Journal'; tick() }
  const mm = String(Math.floor(T.left / 60)).padStart(2, '0'), ss = String(T.left % 60).padStart(2, '0'), p = 1 - T.left / T.len
  const today = todayStr(), week = Array.from({ length: 14 }, (_, i) => { const d = addDays(today, i - 13); const m = focus.filter(f => f.date === d).reduce((a, f) => a + f.minutes, 0); return { name: new Date(d + 'T12:00').toLocaleDateString('en-US', { weekday: 'narrow' }), pnl: m, n: m } })
  const byTask = useMemo(() => { const m = {}; focus.filter(f => f.taskId).forEach(f => { m[f.taskId] = (m[f.taskId] || 0) + f.minutes }); return Object.entries(m).map(([id, v]) => [tasks.find(t => t.id === id)?.title || 'Deleted task', v]).sort((a, b) => b[1] - a[1]).slice(0, 6) }, [focus, tasks])
  return <div className="grid g21">
    <div className="card vcard fcard">
      <div className="seg">{[['focus', 'Focus'], ['short', 'Short break'], ['long', 'Long break']].map(([k, l]) => <button key={k} className={T.mode === k ? 'on' : ''} disabled={T.running && T.mode !== k} onClick={() => setLen(k, F[k] || 5)}>{l}</button>)}</div>
      <div className="fring"><BigRing p={p} /><div className="ftime" aria-live="off"><b>{mm}:{ss}</b><span>{T.mode === 'focus' ? 'focus' : 'break'}{T.taskId && tasks.find(t => t.id === T.taskId) ? ' · ' + tasks.find(t => t.id === T.taskId).title : ''}</span></div></div>
      <div className="fbtns">{T.running ? <button className="btn primary" onClick={pause}>Pause</button> : <button className="btn primary" onClick={start}>{T.left < T.len ? 'Resume' : 'Start'}</button>}<button className="btn" onClick={reset}>Reset</button>{!T.running && T.mode === 'focus' && <button className="btn" onClick={() => { T.left = 0; done() }}>Skip</button>}</div>
      <div className="fset">
        <select className="sel" value={T.taskId} onChange={e => { T.taskId = e.target.value; tick() }} aria-label="Task for this session"><option value="">No task</option>{tasks.filter(t => !t.done).map(t => <option key={t.id} value={t.id}>{t.title}</option>)}</select>
        {['focus', 'short', 'long'].map(k => <label key={k}>{k === 'focus' ? 'Focus' : k === 'short' ? 'Short' : 'Long'}<input className="inp" inputMode="numeric" value={F[k]} onChange={e => setSettings(s => ({ ...s, focus: { ...F, [k]: Math.max(1, Math.min(180, +e.target.value || 1)) } }))} aria-label={k + ' minutes'} /></label>)}
      </div>
      <div className="note">Keeps running when you switch pages — the time also shows in the browser tab. Every 4th break is a long one.</div>
    </div>
    <div>
      <div className="card vcard"><VHead title="Focus · last 14 days" right={`${focus.filter(f => f.date >= addDays(today, -6)).reduce((a, f) => a + f.minutes, 0)} min this week`} /><StippleBars data={week} height={200} best={false} fmt={v => v + ' min'} /></div>
      <div className="card vcard mt"><VHead title="Time by task" />{byTask.length ? <div className="budgets">{byTask.map(([t, v]) => <div key={t} className="bud" style={{ gridTemplateColumns: '1fr auto' }}><span>{t}</span><b>{v} min</b><i className="kbar"><i style={{ width: v / byTask[0][1] * 100 + '%' }} /></i></div>)}</div>
        : <div className="note" style={{ padding: '12px 18px 16px' }}>Pick a task before you start and its focus time adds up here.</div>}</div>
    </div>
  </div>
}

function BigRing({ p }) {
  const n = 72
  return <svg viewBox="0 0 240 240" className="bigring" aria-hidden="true">{Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2 - Math.PI / 2, on = i / n < p
    return <circle key={i} cx={120 + 108 * Math.cos(a)} cy={120 + 108 * Math.sin(a)} r={on ? 3.4 : 2} fill={on ? '#f5f5f7' : 'rgba(255,255,255,.18)'} /> })}</svg>
}

function Counts(C) {
  const { counts, put, del } = C, [f, setF] = useState({ title: '', date: '', time: '' }), [, f2] = useState(0)
  useEffect(() => { const i = setInterval(() => f2(x => x + 1), 1000); return () => clearInterval(i) }, [])
  const add = e => { e.preventDefault(); if (!f.title.trim() || !f.date) return; put({ id: uid(), kind: 'count', title: f.title.trim(), date: f.date, time: f.time || '00:00' }); setF({ title: '', date: '', time: '' }) }
  const left = c => Math.max(0, new Date(`${c.date}T${c.time || '00:00'}`) - Date.now())
  const list = [...counts].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)), next = list.find(c => left(c) > 0)
  const parts = ms => [Math.floor(ms / 864e5), Math.floor(ms / 36e5) % 24, Math.floor(ms / 6e4) % 60, Math.floor(ms / 1e3) % 60]
  return <div>
    {next && <div className="card cbig"><small>{next.title}</small><div className="cparts">{parts(left(next)).map((v, i) => <div key={i}><b>{String(v).padStart(2, '0')}</b><span>{['days', 'hours', 'min', 'sec'][i]}</span></div>)}</div>
      <span className="note">{new Date(`${next.date}T${next.time || '00:00'}`).toLocaleString('en-US', { weekday: 'long', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span></div>}
    <form className="card gadd" onSubmit={add}>
      <input className="inp" placeholder="Event, e.g. Payout request, NFP, flight home" value={f.title} onChange={e => setF({ ...f, title: e.target.value })} aria-label="Event" />
      <input className="inp" type="date" value={f.date} onChange={e => setF({ ...f, date: e.target.value })} aria-label="Event date" />
      <input className="inp" type="time" value={f.time} onChange={e => setF({ ...f, time: e.target.value })} aria-label="Event time" />
      <button className="btn primary" type="submit">Add countdown</button>
    </form>
    <div className="clist">{list.map(c => { const ms = left(c), [d, h, m] = parts(ms)
      return <div key={c.id} className={'card crow' + (ms ? '' : ' past')}><span><b>{c.title}</b><small>{nice(c.date)}{c.time && c.time !== '00:00' ? ' · ' + c.time : ''}</small></span>
        <b className="cleft">{ms ? (d ? `${d}d ${h}h` : `${h}h ${m}m`) : 'passed'}</b><button className="lk-x" aria-label={'Delete ' + c.title} onClick={() => del(c.id)}>×</button></div> })}
      {!list.length && <div className="card note">Add an event to count down to — payout dates, news, a trip.</div>}</div>
  </div>
}
