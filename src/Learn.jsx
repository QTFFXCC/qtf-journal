import { safeUrl } from './safeUrl'
import { useEffect, useMemo, useRef, useState } from 'react'
import { sfx } from './sfx'
import { api, useComments } from './mentor'
import { Thread } from './Thread'
import { Feedback } from './Mentor'
import { StudentRecordings } from './Recordings'
import { money, resizeImage, todayStr, ymd } from './utils'

const STATUS = { assigned: ['To do', 'st-eval'], submitted: ['Submitted', 'st-passed'], revision: ['Needs revision', 'st-blown'], reviewed: ['Reviewed', 'st-funded'] }
const dueLabel = (due, status) => {
  if (!due) return ''
  const d = Math.round((Date.parse(due) - Date.parse(todayStr())) / 864e5)
  if (status === 'reviewed' || status === 'submitted') return 'due ' + due
  return d < 0 ? `overdue ${-d}d` : d === 0 ? 'due today' : d === 1 ? 'due tomorrow' : `due in ${d}d`
}
const isLate = (due, status) => due && (status === 'assigned' || status === 'revision') && due < todayStr()
const linkify = t => (t || '').split(/(https?:\/\/\S+)/g).map((p, i) => /^https?:\/\//.test(p) ? <a key={i} href={p} target="_blank" rel="noreferrer">{p.replace(/^https?:\/\/(www\.)?/, '').slice(0, 48)}{p.length > 56 ? '…' : ''}</a> : p)
const Status = ({ s }) => <span className={'badge ' + STATUS[s][1]}>{STATUS[s][0]}</span>
const DriveIcon = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 3h7v7M10 14 21 3M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5" /></svg>

// pasted / dropped / picked screenshots for homework (Ctrl/⌘+V while the form is open)
const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)
function ImagePaste({ items, setItems }) {
  const ref = useRef(), [over, setOver] = useState(false)
  const add = async files => {
    const imgs = [...files].filter(f => f?.type?.startsWith('image/')); if (!imgs.length) return
    const data = await Promise.all(imgs.map(f => resizeImage(f, 1800, 0.85)))
    setItems(cur => [...cur, ...data.map(d => ({ data: d }))].slice(0, 10))
  }
  useEffect(() => {
    const h = e => { const fs = [...(e.clipboardData?.items || [])].filter(i => i.type.startsWith('image/')).map(i => i.getAsFile()); if (fs.length) { e.preventDefault(); add(fs) } }
    window.addEventListener('paste', h); return () => window.removeEventListener('paste', h)
  }, [])
  return <div className={'imgpaste' + (over ? ' over' : '')} onDragOver={e => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)} onDrop={e => { e.preventDefault(); setOver(false); add(e.dataTransfer.files) }}>
    {items.map((it, i) => <div key={i} className="thumb"><HwThumb it={it} /><button className="x" title="Remove" onClick={() => setItems(cur => cur.filter((_, j) => j !== i))}>×</button></div>)}
    <button type="button" className="thumb add" onClick={() => ref.current.click()}><b>+</b><span>Paste <kbd>{isMac ? '⌘' : 'Ctrl'}</kbd><kbd>V</kbd><br />or drop images</span></button>
    <input ref={ref} type="file" accept="image/*" multiple hidden onChange={e => { add(e.target.files); e.target.value = '' }} />
  </div>
}
function HwThumb({ it }) {
  const [src, setSrc] = useState(it.data || '')
  useEffect(() => { if (it.path) api.signed([it.path]).then(u => u[0] && setSrc(u[0]), () => {}) }, [it.path])
  return src ? <img src={src} alt="" /> : <i />
}
export function HwImages({ paths = [] }) {
  const [urls, setUrls] = useState([])
  useEffect(() => { if (paths.length) api.signed(paths).then(setUrls, () => {}) }, [paths.join()])
  if (!paths.length) return null
  return <div className="hwimgs">{urls.map(u => <a key={u} href={u} target="_blank" rel="noreferrer"><img src={u} alt="" loading="lazy" /></a>)}{urls.length < paths.length && <span className="note">loading images…</span>}</div>
}

// ——— student side ———
export function StudentLearn({ L, me, comments, readOnlyFor, trades = [], students = [] }) {
  // readOnlyFor = a student's id when a mentor is looking at this student's page
  const who = readOnlyFor || me
  const recs = L.recordings.filter(r => r.student_ids.includes(who)), unseen = recs.filter(r => !L.views.some(v => v.recording_id === r.id && v.user_id === who)).length
  const [tab, setTab] = useState(() => unseen && !readOnlyFor ? 'rec' : 'hw')
  const mine = L.submissions.filter(s => s.student_id === who)
  const byA = Object.fromEntries(L.assignments.map(a => [a.id, a]))
  const hw = mine.map(s => ({ s, a: byA[s.assignment_id] })).filter(x => x.a)
    .sort((x, y) => (rank(x.s.status) - rank(y.s.status)) || (x.a.due || '9').localeCompare(y.a.due || '9'))
  const open = hw.filter(x => x.s.status === 'assigned' || x.s.status === 'revision').length
  const done = new Set(L.progress.filter(p => p.user_id === who).map(p => p.lesson_id))
  const graded = mine.filter(s => s.grade != null)
  return <div>
    <div className="learn-top">
      <div className="seg">{[['rec', `Recordings${unseen && !readOnlyFor ? ' · ' + unseen + ' new' : recs.length ? ' · ' + recs.length : ''}`], ['hw', `Homework${open ? ' · ' + open : ''}`], ['lessons', `Library · ${done.size}/${L.lessons.length}`], ['chat', `Chat${comments?.unread ? ' · ' + comments.unread : ''}`]].map(([k, l]) =>
        <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}</div>
      <div className="learn-k">
        <div><small>Open homework</small><b className={open ? '' : 'pos'}>{open}</b></div>
        <div><small>Avg grade</small><b>{graded.length ? (graded.reduce((a, s) => a + s.grade, 0) / graded.length).toFixed(1) : '—'}</b></div>
        <div><small>Lessons done</small><b>{L.lessons.length ? Math.round(done.size / L.lessons.length * 100) + '%' : '—'}</b></div>
      </div>
    </div>
    {tab === 'hw' && (!hw.length ? <div className="card empty">No homework yet. When your mentor assigns something it shows up here.</div>
      : <div className="hwlist">{hw.map(({ s, a }) => <HomeworkCard key={a.id} a={a} s={s} readOnly={!!readOnlyFor} onDone={L.reload} trades={trades} comments={comments} rec={L.recordings.find(r => r.id === a.recording_id)} goRec={() => setTab('rec')} />)}</div>)}
    {tab === 'rec' && <StudentRecordings L={L} who={who} comments={comments} mentorView={!!readOnlyFor} students={students} />}
    {tab === 'lessons' && <LessonList lessons={L.lessons} done={done} readOnly={!!readOnlyFor} onToggle={async (id, v) => { await api.setDone(id, v); L.reload() }} />}
    {tab === 'chat' && <Feedback c={comments} trades={trades} coach={!!readOnlyFor} />}
  </div>
}
const rank = s => ({ revision: 0, assigned: 1, submitted: 2, reviewed: 3 })[s]

// steps checklist — the student ticks as they go (saved right away), the mentor sees progress
function Steps({ a, s, readOnly, onDone }) {
  const [done, setDone] = useState(s.steps_done || [])
  if (!a.steps?.length) return null
  const flip = async i => { if (readOnly) return; const n = done.includes(i) ? done.filter(x => x !== i) : [...done, i].sort(); setDone(n); try { await api.saveSteps(a.id, n); onDone?.() } catch { /* keep local */ } }
  return <div className="hw-steps"><div className="hw-sh"><small>Steps</small><span>{done.length}/{a.steps.length}</span></div>
    <i className="hw-sbar"><em style={{ width: done.length / a.steps.length * 100 + '%' }} /></i>
    {a.steps.map((t, i) => <button key={i} type="button" className={'hw-step' + (done.includes(i) ? ' on' : '')} disabled={readOnly || s.status === 'reviewed'} onClick={() => flip(i)}><i>{done.includes(i) ? '✓' : ''}</i><span>{t}</span></button>)}</div>
}

const tradeLine = t => `${t.date} ${t.time || ''} · ${t.instr} ${t.side || ''} · ${money(+t.pnl || 0)}${t.r !== '' && t.r != null ? ` · ${(+t.r > 0 ? '+' : '') + t.r}R` : ''}`
export function AttachedTrades({ student, ids, local }) {
  const [list, setList] = useState(local ? local.filter(t => ids.includes(t.id)) : null)
  useEffect(() => { if (!local && ids?.length) api.tradesByIds(student, ids).then(setList, () => setList([])) }, [student, ids?.join()])
  if (!ids?.length) return null
  return <div className="hw-trades"><small>Trades attached · {ids.length}</small>{!list ? <span className="note">loading…</span> : list.map(t => <div key={t.id} className="hw-tr"><span>{tradeLine(t)}</span>{t.note && <em>{t.note.slice(0, 120)}</em>}</div>)}</div>
}

function TradePicker({ trades, value, onChange }) {
  const [q, setQ] = useState(''), [all, setAll] = useState(false)
  const list = [...trades].sort((x, y) => (y.date + (y.time || '')).localeCompare(x.date + (x.time || ''))).filter(t => !q || JSON.stringify({ ...t, img: '' }).toLowerCase().includes(q.toLowerCase())).slice(0, all ? 200 : 12)
  return <div className="hw-pick">
    <div className="hw-pick-h"><small>Attach trades from your journal{value.length ? ` · ${value.length} picked` : ''}</small><input className="inp" placeholder="Search: NQ, 2026-12, IB…" value={q} onChange={e => setQ(e.target.value)} /></div>
    <div className="hw-pick-l">{list.map(t => <button key={t.id} type="button" className={'hw-tr pickable' + (value.includes(t.id) ? ' on' : '')} onClick={() => onChange(value.includes(t.id) ? value.filter(x => x !== t.id) : [...value, t.id])}><i>{value.includes(t.id) ? '✓' : ''}</i><span>{tradeLine(t)}</span></button>)}
      {!all && trades.length > 12 && <button type="button" className="linkbtn" onClick={() => setAll(true)}>Show more</button>}</div>
  </div>
}

function HomeworkCard({ a, s, readOnly, onDone, trades = [], comments, rec, goRec }) {
  const editable = !readOnly && (s.status === 'assigned' || s.status === 'revision' || s.status === 'submitted')
  const [openForm, setOpen] = useState(s.status === 'revision')
  const [answer, setAnswer] = useState(s.answer), [links, setLinks] = useState(s.links), [imgs, setImgs] = useState((s.images || []).map(path => ({ path }))), [tids, setTids] = useState(s.trade_ids || [])
  const [busy, setBusy] = useState(false), [err, setErr] = useState(''), [chat, setChat] = useState(false)
  const send = async () => { setBusy(true); setErr(''); try { await api.submit(a.id, answer, links, imgs, tids); sfx('done'); setOpen(false); await onDone() } catch (e) { setErr(e.message) } setBusy(false) }
  const msgs = comments ? comments.of('hw', a.id).length : 0
  return <div className={'card hw' + (isLate(a.due, s.status) ? ' late' : '')}>
    <div className="hw-h"><b>{a.title}</b><Status s={s.status} /></div>
    <div className="hw-meta">{a.due && <span className={isLate(a.due, s.status) ? 'neg' : ''}>{dueLabel(a.due, s.status)}</span>}<span>assigned {a.created_at.slice(0, 10)}</span>
      {rec && <button className="linkbtn" onClick={goRec}>from lesson: {rec.title}</button>}</div>
    {a.body && <div className="hw-body">{linkify(a.body)}</div>}
    <HwImages paths={a.images} />
    {safeUrl(a.url) && <a className="btn sm drive" href={safeUrl(a.url)} target="_blank" rel="noreferrer"><DriveIcon /> Materials</a>}
    <Steps a={a} s={s} readOnly={readOnly} onDone={onDone} />
    {(s.status === 'reviewed' || s.status === 'revision') && <div className={'hw-review ' + s.status}>
      <div className="hw-grade">{s.grade != null && <b>{s.grade}<small>/10</small></b>}<span>{s.status === 'reviewed' ? 'Mentor review' : 'Sent back for revision'}</span></div>
      {s.review && <div className="hw-body">{linkify(s.review)}</div>}</div>}
    {s.answer && !openForm && <div className="hw-answer"><small>{readOnly ? 'Their answer' : 'Your answer'}{s.submitted_at ? ' · ' + s.submitted_at.slice(0, 10) : ''}</small><div className="hw-body">{linkify(s.answer)}</div>{s.links && <div className="hw-body">{linkify(s.links)}</div>}<HwImages paths={s.images} />
      <AttachedTrades student={s.student_id} ids={s.trade_ids} local={trades.length ? trades : null} /></div>}
    {editable && (openForm ? <div className="hw-form">
      <textarea className="inp" rows={5} placeholder="Your answer — what you did, what you found, questions…" value={answer} onChange={e => setAnswer(e.target.value)} autoFocus />
      {trades.length > 0 && <TradePicker trades={trades} value={tids} onChange={setTids} />}
      <input className="inp" placeholder="Links (Google Drive, TradingView, screenshots…)" value={links} onChange={e => setLinks(e.target.value)} />
      <ImagePaste items={imgs} setItems={setImgs} />
      {err && <div className="note" style={{ color: 'var(--loss)' }}>{err}</div>}
      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}><button className="btn" onClick={() => setOpen(false)}>Cancel</button>
        <button className="btn primary" disabled={busy || (!answer.trim() && !imgs.length && !tids.length)} onClick={send}>{busy ? 'Uploading…' : s.status === 'submitted' ? 'Update submission' : 'Submit'}</button></div>
    </div> : <div className="hw-btns"><button className={'btn' + (s.status !== 'submitted' ? ' primary' : '')} onClick={() => setOpen(true)}>{s.status === 'submitted' ? 'Edit submission' : s.status === 'revision' ? 'Resubmit' : 'Submit homework'}</button>
      {comments && <button className="btn" onClick={() => setChat(!chat)}>{chat ? 'Hide discussion' : `Ask about this${msgs ? ' · ' + msgs : ''}`}</button>}</div>)}
    {!editable && comments && <div className="hw-btns"><button className="btn sm" onClick={() => setChat(!chat)}>{chat ? 'Hide discussion' : `Discussion${msgs ? ' · ' + msgs : ''}`}</button></div>}
    {chat && comments && <Thread c={comments} type="hw" id={a.id} title="" compact placeholder={readOnly ? 'Reply to the student…' : 'A question about this homework…'} />}
  </div>
}

function LessonList({ lessons, done, onToggle, readOnly, manage }) {
  const groups = useMemo(() => { const g = {}; for (const l of lessons) (g[l.module || 'Lessons'] ||= []).push(l); return Object.entries(g) }, [lessons])
  if (!lessons.length) return <div className="card empty">{manage ? 'No lessons yet — add the first one above.' : 'The lesson library is empty for now.'}</div>
  return <div className="lessons">{groups.map(([m, list]) => { const d = list.filter(l => done?.has(l.id)).length
    return <div key={m} className="card lmod">
      <div className="lmod-h"><b>{m}</b>{done && <span className="note">{d}/{list.length}</span>}</div>
      {done && <div className="bar" style={{ marginBottom: 6 }}><div style={{ width: (d / list.length * 100) + '%', background: 'var(--win)' }} /></div>}
      {list.map(l => <div key={l.id} className={'lesson' + (done?.has(l.id) ? ' done' : '')}>
        {done && <button className="check" disabled={readOnly} aria-label="Mark done" onClick={() => onToggle(l.id, !done.has(l.id))}>{done.has(l.id) ? '✓' : ''}</button>}
        <div className="lesson-t"><b>{l.title}</b>{l.body && <span>{l.body}</span>}</div>
        {safeUrl(l.url) && <a className="btn sm drive" href={safeUrl(l.url)} target="_blank" rel="noreferrer"><DriveIcon /> Open</a>}
        {manage && manage(l)}
      </div>)}
    </div> })}</div>
}

// ——— mentor side ———
const name = p => (p?.email || '').split('@')[0]
const TEMPLATES = [
  ['Weekly review', 'Weekly review', 'Go through every trade of the week in your journal.', ['Tag each trade by setup', 'Mark which ones were by plan', 'Write the one mistake you repeated most', 'Write one rule for next week']],
  ['Backtest 20 setups', 'Backtest 20 setups', 'Find 20 examples of the setup in history and log them as trades in the journal.', ['Find 20 examples', 'Log entry, stop and target for each', 'Calculate win rate and average R', 'Attach the trades to this homework']],
  ['Trade breakdown', 'Break down your best and worst trade', 'Pick your best and worst trade of the week.', ['Attach both trades', 'Screenshot of the entry for each', 'What you would do differently']],
  ['Protocol case', 'Break down a mistake with the protocol', 'Open Journal → Protocol, pick the problem that happened this week and log it as a case. Turn on “Show my cases to my mentor” so I can comment.', ['Pick the problem and link the trades', 'Tick the outside factors that were there', 'Write the chain: trigger → thought → action → result', 'One rule you add — and send it to “My rules”']],
  ['Rules check', 'Write your trading rules', 'Write down your rules as you actually trade them today.', ['Risk per trade and daily stop', 'Which setups you trade and when', 'When you stop for the day']],
]
export function MentorHomework({ L, students, me, prefill, clearPrefill }) {
  const [form, setForm] = useState(null), [busy, setBusy] = useState(false), [err, setErr] = useState('')
  const [open, setOpen] = useState(null), [filter, setFilter] = useState('review')
  useEffect(() => { if (prefill) { setForm({ title: '', body: '', url: '', due: '', images: [], steps: [''], to: prefill.student_ids || students.map(s => s.user_id), recording_id: prefill.id }); clearPrefill?.() } }, [prefill])
  const blank = () => ({ title: '', body: '', url: '', due: '', images: [], steps: [''], to: students.map(s => s.user_id), recording_id: '' })
  const edit = a => { const subs = L.submissions.filter(s => s.assignment_id === a.id); setForm({ ...a, images: (a.images || []).map(path => ({ path })), steps: [...(a.steps || []), ''], to: subs.map(s => s.student_id), was: subs.map(s => s.student_id), recording_id: a.recording_id || '' }) }
  const ids = new Set(students.map(s => s.user_id))
  const mine = L.assignments.filter(a => L.submissions.some(s => s.assignment_id === a.id && ids.has(s.student_id)) || a.author_id === me)
  const subsOf = id => L.submissions.filter(s => s.assignment_id === id && ids.has(s.student_id))
  const toReview = L.submissions.filter(s => s.status === 'submitted' && ids.has(s.student_id)).length
  const shown = mine.filter(a => filter === 'all' || subsOf(a.id).some(s => s.status === 'submitted'))
  const create = async () => {
    setBusy(true); setErr('')
    try {
      if (form.id) { const add = form.to.filter(x => !form.was.includes(x)), rem = form.was.filter(x => !form.to.includes(x))
        if (rem.length && !confirm(`Remove this homework from ${rem.length} student${rem.length === 1 ? '' : 's'}? Their answers to it will be deleted.`)) { setBusy(false); return }
        await api.updateAssignment(form, add, rem) }
      else await api.createAssignment(form, form.to)
      setForm(null); await L.reload() } catch (e) { setErr(e.message) }
    setBusy(false)
  }
  return <div>
    <div className="toolbar">
      <button className="btn primary" onClick={() => setForm(blank())}>+ New homework</button>
      <div className="seg">{[['review', `To review · ${toReview}`], ['all', `All · ${mine.length}`]].map(([k, l]) => <button key={k} className={filter === k ? 'on' : ''} onClick={() => setFilter(k)}>{l}</button>)}</div>
    </div>
    {form && <div className="card hwnew">
      <h3>{form.id ? 'Edit homework' : 'New homework'}</h3>
      {!form.id && <div className="chips-row" style={{ marginBottom: 8 }}><span className="note">Templates</span>{TEMPLATES.map(([k, t, b, st]) => <button key={k} className="pick" onClick={() => setForm({ ...form, title: t, body: b, steps: [...st, ''] })}>{k}</button>)}</div>}
      <input className="inp" placeholder="Title — e.g. Backtest 20 NQ opening-range setups" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} autoFocus />
      <textarea className="inp" rows={3} placeholder="What exactly to do, how to submit, what you'll check…" value={form.body} onChange={e => setForm({ ...form, body: e.target.value })} />
      <div className="note" style={{ margin: '8px 0 4px' }}>Steps — the student ticks them off as they go</div>
      <div className="hw-stepsedit">{form.steps.map((t, i) => <input key={i} className="inp" placeholder={i === 0 ? 'e.g. Find 10 examples in your history' : 'Next step'} value={t}
        onChange={e => { const st = [...form.steps]; st[i] = e.target.value; if (i === st.length - 1 && e.target.value) st.push(''); setForm({ ...form, steps: st }) }} />)}</div>
      {L.recordings.length > 0 && <div className="chips-row" style={{ marginTop: 8 }}><span className="note">From lesson</span><select className="sel" style={{ maxWidth: 320 }} value={form.recording_id || ''} onChange={e => setForm({ ...form, recording_id: e.target.value })}><option value="">—</option>{L.recordings.map(r => <option key={r.id} value={r.id}>{r.held_on} · {r.title}</option>)}</select></div>}
      <ImagePaste items={form.images} setItems={f => setForm(cur => ({ ...cur, images: typeof f === 'function' ? f(cur.images) : f }))} />
      <div className="qb-row"><input className="inp" placeholder="Materials link (Google Drive)" value={form.url} onChange={e => setForm({ ...form, url: e.target.value })} />
        <div className="chips-row"><span className="note">Due</span><input className="inp" type="date" style={{ width: 160 }} value={form.due} onChange={e => setForm({ ...form, due: e.target.value })} />
          {[1, 3, 7].map(n => <button key={n} className="pick" onClick={() => { const d = new Date(); d.setDate(d.getDate() + n); setForm({ ...form, due: ymd(d) }) }}>+{n}d</button>)}</div></div>
      <div className="note" style={{ margin: '10px 0 6px' }}>Assign to</div>
      <div className="chips-row">
        <button className={'pick' + (form.to.length === students.length ? ' on' : '')} onClick={() => setForm({ ...form, to: form.to.length === students.length ? [] : students.map(s => s.user_id) })}>Everyone ({students.length})</button>
        {students.map(s => <button key={s.user_id} className={'pick' + (form.to.includes(s.user_id) ? ' on' : '')} onClick={() => setForm({ ...form, to: form.to.includes(s.user_id) ? form.to.filter(x => x !== s.user_id) : [...form.to, s.user_id] })}>{name(s)}</button>)}
      </div>
      {err && <div className="note" style={{ color: 'var(--loss)', marginTop: 8 }}>{err}</div>}
      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 14 }}><button className="btn" onClick={() => setForm(null)}>Cancel</button>
        <button className="btn primary" disabled={busy || !form.title.trim() || !form.to.length} onClick={create}>{busy ? 'Saving…' : form.id ? 'Save changes' : `Assign to ${form.to.length} student${form.to.length === 1 ? '' : 's'}`}</button></div>
    </div>}
    {!shown.length ? <div className="card empty">{filter === 'review' ? 'Nothing waiting for review.' : 'No homework yet.'}</div> :
      <div className="hwlist">{shown.map(a => { const subs = subsOf(a.id), c = k => subs.filter(s => s.status === k).length
        const isOpen = open === a.id || filter === 'review'
        return <div key={a.id} className="card hw">
          <div className="hw-h" onClick={() => setOpen(open === a.id ? null : a.id)} style={{ cursor: 'pointer' }}><b>{a.title}</b>
            <span className="note">{c('reviewed')} reviewed · {c('submitted')} to check · {c('assigned') + c('revision')} open</span></div>
          <div className="hw-meta">{a.due && <span>due {a.due}</span>}<span>{subs.length} student{subs.length === 1 ? '' : 's'}</span>
            {a.steps?.length > 0 && <span>{a.steps.length} steps</span>}
            {(a.author_id === me) && <><button className="linkbtn" onClick={() => edit(a)}>Edit</button><button className="linkbtn" onClick={async () => { if (confirm('Delete this homework and all submissions?')) { await api.deleteAssignment(a.id); L.reload() } }}>Delete</button></>}</div>
          <HwImages paths={a.images} />
          <div className="progress3"><i style={{ flex: c('reviewed'), background: 'var(--win)' }} /><i style={{ flex: c('submitted'), background: '#e4e4e7' }} /><i style={{ flex: c('assigned') + c('revision'), background: 'rgba(255,255,255,.12)' }} /></div>
          {isOpen && <div className="subs">{subs.filter(s => filter === 'all' || s.status === 'submitted').map(s =>
            <Review key={s.student_id} a={a} s={s} student={students.find(x => x.user_id === s.student_id)} onDone={L.reload} me={me} />)}</div>}
        </div> })}</div>}
  </div>
}

function HwChat({ student, me, aid }) {
  const c = useComments(student, me)
  return <Thread c={c} type="hw" id={aid} title="" compact placeholder="Reply about this homework…" />
}
function Review({ a, s, student, onDone, me }) {
  const [grade, setGrade] = useState(s.grade ?? ''), [txt, setTxt] = useState(s.review), [busy, setBusy] = useState(false), [err, setErr] = useState(''), [chat, setChat] = useState(false)
  const go = async approve => { setBusy(true); setErr(''); try { await api.review(a.id, s.student_id, grade, txt, approve); await onDone() } catch (e) { setErr(e.message) } setBusy(false) }
  return <div className="sub">
    <div className="hw-h"><b>{name(student) || 'student'}</b><Status s={s.status} />{s.submitted_at && <span className="note">{s.submitted_at.slice(0, 10)}</span>}</div>
    {s.answer ? <div className="hw-body">{linkify(s.answer)}</div> : <div className="note">Not submitted yet.</div>}
    {s.links && <div className="hw-body">{linkify(s.links)}</div>}
    <HwImages paths={s.images} />
    {a.steps?.length > 0 && <div className="note">Steps done: {(s.steps_done || []).length}/{a.steps.length}</div>}
    <AttachedTrades student={s.student_id} ids={s.trade_ids} />
    <button className="linkbtn" onClick={() => setChat(!chat)}>{chat ? 'Hide discussion' : 'Discussion with the student'}</button>
    {chat && <HwChat student={s.student_id} me={me} aid={a.id} />}
    {s.status !== 'assigned' && <div className="rev">
      <div className="chips-row grades">{Array.from({ length: 11 }, (_, i) => <button key={i} className={'pick g' + (grade === i ? ' on' : '')} onClick={() => setGrade(grade === i ? '' : i)}>{i}</button>)}</div>
      <textarea className="inp" rows={2} placeholder="Feedback for the student…" value={txt} onChange={e => setTxt(e.target.value)} />
      {err && <div className="note" style={{ color: 'var(--loss)' }}>{err}</div>}
      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
        <button className="btn" disabled={busy} onClick={() => go(false)}>↺ Needs revision</button>
        <button className="btn primary" disabled={busy} onClick={() => go(true)}>✓ Approve{grade !== '' ? ` · ${grade}/10` : ''}</button></div>
    </div>}
  </div>
}

export function MentorLessons({ L, students }) {
  const [f, setF] = useState(null), [err, setErr] = useState('')
  const modules = [...new Set(L.lessons.map(l => l.module).filter(Boolean))]
  const ids = new Set(students.map(s => s.user_id))
  const doneBy = id => L.progress.filter(p => p.lesson_id === id && ids.has(p.user_id)).length
  const save = async () => { setErr(''); try { await api.saveLesson(f); setF(null); L.reload() } catch (e) { setErr(e.message) } }
  return <div>
    <div className="toolbar"><button className="btn primary" onClick={() => setF({ module: modules[0] || '', title: '', body: '', url: '', position: L.lessons.length })}>+ Lesson</button>
      <span className="note">Every student sees the library and ticks lessons off; you see who finished what.</span></div>
    {f && <div className="card hwnew">
      <h3>{f.id ? 'Edit lesson' : 'New lesson'}</h3>
      <div className="qb-row"><div><input className="inp" list="modules" placeholder="Module — e.g. 1. Foundations" value={f.module} onChange={e => setF({ ...f, module: e.target.value })} /><datalist id="modules">{modules.map(m => <option key={m} value={m} />)}</datalist></div>
        <input className="inp" placeholder="Title" value={f.title} onChange={e => setF({ ...f, title: e.target.value })} autoFocus /></div>
      <input className="inp" placeholder="Google Drive link" value={f.url} onChange={e => setF({ ...f, url: e.target.value })} />
      <textarea className="inp" rows={2} placeholder="Short description (optional)" value={f.body} onChange={e => setF({ ...f, body: e.target.value })} />
      {err && <div className="note" style={{ color: 'var(--loss)' }}>{err}</div>}
      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}><button className="btn" onClick={() => setF(null)}>Cancel</button><button className="btn primary" disabled={!f.title.trim()} onClick={save}>Save lesson</button></div>
    </div>}
    <LessonList lessons={L.lessons} manage={l => <div className="lesson-a"><span className="note" title="Students who finished">{doneBy(l.id)}/{students.length} done</span>
      <button className="linkbtn" onClick={() => setF(l)}>Edit</button>
      <button className="linkbtn" onClick={async () => { if (confirm('Delete this lesson?')) { await api.deleteLesson(l.id); L.reload() } }}>Delete</button></div>} />
  </div>
}
