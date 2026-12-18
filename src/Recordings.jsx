import { safeUrl } from './safeUrl'
import { useMemo, useState } from 'react'
import { api } from './mentor'
import { Thread } from './Thread'
import { todayStr } from './utils'

// Recordings of 1-on-1 lessons. Each one belongs to one or several students; only they, their mentor and admins see it.
// The video stays where it is (YouTube unlisted, Google Drive, Loom, Vimeo) — here it gets a player, chapters, notes,
// linked homework and a chat about the lesson.

const name = p => (p?.email || '').split('@')[0] || 'student'
const linkify = t => (t || '').split(/(https?:\/\/\S+)/g).map((p, i) => /^https?:\/\//.test(p) ? <a key={i} href={p} target="_blank" rel="noreferrer">{p.replace(/^https?:\/\/(www\.)?/, '').slice(0, 48)}{p.length > 56 ? '…' : ''}</a> : p)

// "12:30 Entry review" / "1:02:15 — Homework" → { s: 750, t: '12:30', label }
export const parseChapters = txt => (txt || '').split('\n').map(l => l.trim()).filter(Boolean).map(l => {
  const m = l.match(/^(\d{1,2}(?::\d{2}){1,2})\s*[—–-]?\s*(.*)$/); if (!m) return null
  const s = m[1].split(':').map(Number).reduce((a, x) => a * 60 + x, 0); return { s, t: m[1], label: m[2] || '' }
}).filter(Boolean)
const chaptersText = ch => (ch || []).map(c => `${c.t} ${c.label}`).join('\n')

// a player for the common video hosts; anything else opens in a new tab
export function embedOf(url, at = 0) {
  const u = String(url || '').trim(); let m
  if ((m = u.match(/(?:youtu\.be\/|v=|\/embed\/|\/live\/|\/shorts\/)([\w-]{11})/))) return { kind: 'YouTube', src: `https://www.youtube-nocookie.com/embed/${m[1]}?rel=0${at ? `&start=${at}&autoplay=1` : ''}`, seek: true }
  if ((m = u.match(/loom\.com\/(?:share|embed)\/([\w]+)/))) return { kind: 'Loom', src: `https://www.loom.com/embed/${m[1]}${at ? `?t=${at}&autoplay=1` : ''}`, seek: true }
  if ((m = u.match(/vimeo\.com\/(?:video\/)?(\d+)/))) return { kind: 'Vimeo', src: `https://player.vimeo.com/video/${m[1]}${at ? `?autoplay=1#t=${at}s` : ''}`, seek: true }
  if ((m = u.match(/drive\.google\.com\/(?:file\/d\/|open\?id=)([\w-]+)/))) return { kind: 'Google Drive', src: `https://drive.google.com/file/d/${m[1]}/preview`, seek: false }
  return null
}

function Player({ url, at }) {
  const [on, setOn] = useState(false), e = embedOf(url, at)
  if (!url) return <div className="rec-noplayer note">No video link yet.</div>
  if (!e) return safeUrl(url) ? <a className="btn sm" href={safeUrl(url)} target="_blank" rel="noreferrer">Open the recording ↗</a> : <div className="rec-noplayer note">No video link yet.</div>
  if (!on && !at) return <button className="rec-cover" onClick={() => setOn(true)} aria-label="Play the recording"><span className="rec-play">▶</span><small>{e.kind}</small></button>
  return <div className="rec-frame"><iframe key={e.src} src={e.src} title="Lesson recording" allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowFullScreen /></div>
}

export function RecordingCard({ r, students = [], comments, studentView, watched, onWatched, homework = [], onEdit, onDelete, onHomework, views = [] }) {
  const [at, setAt] = useState(0), [chat, setChat] = useState(false)
  const e = embedOf(r.url)
  const who = r.student_ids.map(id => students.find(s => s.user_id === id)).filter(Boolean)
  const seen = r.student_ids.filter(id => views.some(v => v.recording_id === r.id && v.user_id === id)).length
  const msgs = comments ? comments.of('rec', r.id).length : 0
  return <div className={'card rec' + (studentView && !watched ? ' new' : '')}>
    <div className="rec-h">
      <div style={{ minWidth: 0 }}><b>{r.title}</b>
        <div className="rec-meta"><span>{new Date(r.held_on + 'T12:00').toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}</span>
          {!studentView && who.length > 0 && <span>{who.map(name).join(', ')}</span>}
          {!studentView && <span>{seen}/{r.student_ids.length} watched</span>}
          {studentView && !watched && <span className="pos">new</span>}</div></div>
      {onEdit && <div className="rec-act"><button className="linkbtn" onClick={() => onEdit(r)}>Edit</button>{onHomework && <button className="linkbtn" onClick={() => onHomework(r)}>+ Homework</button>}<button className="linkbtn" onClick={() => confirm('Delete this recording? The video itself stays where it is.') && onDelete(r.id)}>Delete</button></div>}
    </div>
    <Player url={r.url} at={at} />
    {r.chapters?.length > 0 && <div className="rec-ch">{r.chapters.map((c, i) => <button key={i} disabled={!e?.seek} title={e?.seek ? 'Jump to this moment' : 'Jumping works for YouTube, Loom and Vimeo'} onClick={() => setAt(c.s || 0.01)}><b>{c.t}</b><span>{c.label}</span></button>)}</div>}
    {r.notes && <div className="rec-notes">{linkify(r.notes)}</div>}
    {homework.length > 0 && <div className="rec-hw"><small>Homework from this lesson</small>{homework.map(h => <span key={h.id} className="tag">{h.title}{h.status ? ` · ${h.status}` : ''}</span>)}</div>}
    <div className="rec-foot">
      {studentView && onWatched && <button className={'btn sm' + (watched ? '' : ' primary')} onClick={() => onWatched(!watched)}>{watched ? '✓ Watched' : 'Mark as watched'}</button>}
      {comments && <button className="btn sm" onClick={() => setChat(!chat)}>{chat ? 'Hide discussion' : `Discuss this lesson${msgs ? ' · ' + msgs : ''}`}</button>}
    </div>
    {chat && comments && <Thread c={comments} type="rec" id={r.id} title="" compact placeholder={studentView ? 'A question about this lesson…' : 'A note for the student about this lesson…'} />}
  </div>
}

export function RecordingForm({ init, students, onSave, onCancel }) {
  const [f, setF] = useState(() => ({ title: '', held_on: todayStr(), url: '', notes: '', student_ids: [], ...init, chaptersTxt: chaptersText(init?.chapters) }))
  const [hw, setHw] = useState(null), [busy, setBusy] = useState(false), [err, setErr] = useState('')
  const e = embedOf(f.url), chs = parseChapters(f.chaptersTxt)
  const toggle = id => setF(x => ({ ...x, student_ids: x.student_ids.includes(id) ? x.student_ids.filter(y => y !== id) : [...x.student_ids, id] }))
  const save = async () => {
    setBusy(true); setErr('')
    try {
      const row = await api.saveRecording({ ...f, chapters: chs })
      if (hw?.title?.trim()) await api.createAssignment({ title: hw.title, body: hw.body, due: hw.due, steps: hw.steps.split('\n'), recording_id: row.id }, f.student_ids)
      await onSave(row)
    } catch (x) { setErr(x.message || String(x)) }
    setBusy(false)
  }
  return <div className="card hwnew">
    <h3>{f.id ? 'Edit recording' : 'New lesson recording'}</h3>
    <div className="qb-row"><input className="inp" placeholder="Title — e.g. Lesson 4: entries at the IB" value={f.title} onChange={x => setF({ ...f, title: x.target.value })} autoFocus />
      <input className="inp" type="date" style={{ maxWidth: 170 }} value={f.held_on} onChange={x => setF({ ...f, held_on: x.target.value })} /></div>
    <input className="inp" placeholder="Video link — YouTube (unlisted), Google Drive, Loom or Vimeo" value={f.url} onChange={x => setF({ ...f, url: x.target.value })} />
    {f.url && <div className="note">{e ? `${e.kind}: plays right in the journal${e.seek ? ', chapters jump to the moment' : ''}.` : 'Unknown host — students will get an “Open” button.'}{e?.kind === 'Google Drive' && ' In Drive, share the file as “Anyone with the link — Viewer”, or with the student’s Google account.'}</div>}
    <div className="note" style={{ margin: '10px 0 6px' }}>For</div>
    <div className="chips-row">{students.map(s => <button key={s.user_id} className={'pick' + (f.student_ids.includes(s.user_id) ? ' on' : '')} onClick={() => toggle(s.user_id)}>{name(s)}</button>)}</div>
    <div className="qb-row" style={{ marginTop: 10, alignItems: 'stretch' }}>
      <textarea className="inp" rows={5} placeholder={'Chapters, one per line:\n02:10 Review of last week\n14:30 Entry at the IB high\n41:05 Homework'} value={f.chaptersTxt} onChange={x => setF({ ...f, chaptersTxt: x.target.value })} />
      <textarea className="inp" rows={5} placeholder="Key takeaways, rules discussed, links…" value={f.notes} onChange={x => setF({ ...f, notes: x.target.value })} /></div>
    {chs.length > 0 && <div className="note">{chs.length} chapter{chs.length === 1 ? '' : 's'} recognised.</div>}
    {!f.id && (!hw ? <button className="linkbtn" style={{ marginTop: 8 }} onClick={() => setHw({ title: '', body: '', due: '', steps: '' })}>+ Give homework from this lesson</button>
      : <div className="rec-hwform"><input className="inp" placeholder="Homework title" value={hw.title} onChange={x => setHw({ ...hw, title: x.target.value })} />
        <textarea className="inp" rows={3} placeholder={'Steps, one per line:\nFind 10 IB breaks in your history\nMark entry, stop, target on each'} value={hw.steps} onChange={x => setHw({ ...hw, steps: x.target.value })} />
        <div className="chips-row"><span className="note">Due</span><input className="inp" type="date" style={{ width: 160 }} value={hw.due} onChange={x => setHw({ ...hw, due: x.target.value })} /><button className="linkbtn" onClick={() => setHw(null)}>Remove</button></div></div>)}
    {err && <div className="note neg">{err}</div>}
    <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 12 }}><button className="btn" onClick={onCancel}>Cancel</button>
      <button className="btn primary" disabled={busy || !f.title.trim() || !f.student_ids.length} onClick={save}>{busy ? 'Saving…' : f.id ? 'Save' : `Share with ${f.student_ids.length || '…'} student${f.student_ids.length === 1 ? '' : 's'}`}</button></div>
  </div>
}

// mentor center tab: every recording, filter by student
export function MentorRecordings({ L, students, onHomework }) {
  const [form, setForm] = useState(null), [who, setWho] = useState('')
  const ids = new Set(students.map(s => s.user_id))
  const list = useMemo(() => L.recordings.filter(r => r.student_ids.some(id => ids.has(id)) && (!who || r.student_ids.includes(who))), [L.recordings, who, students])
  const hwOf = r => L.assignments.filter(a => a.recording_id === r.id)
  return <div>
    <div className="toolbar">
      <button className="btn primary" onClick={() => setForm({ student_ids: who ? [who] : [] })}>+ Lesson recording</button>
      <div className="chips-row"><button className={'pick' + (!who ? ' on' : '')} onClick={() => setWho('')}>All</button>
        {students.map(s => <button key={s.user_id} className={'pick' + (who === s.user_id ? ' on' : '')} onClick={() => setWho(s.user_id)}>{name(s)} · {L.recordings.filter(r => r.student_ids.includes(s.user_id)).length}</button>)}</div>
    </div>
    {form && <RecordingForm init={form} students={students} onCancel={() => setForm(null)} onSave={async () => { setForm(null); await L.reload() }} />}
    {!list.length ? <div className="card empty">No recordings yet. Upload the call to YouTube (unlisted), Google Drive or Loom, then add the link here — the student gets it with chapters and notes.</div>
      : <div className="rec-list">{list.map(r => <RecordingCard key={r.id} r={r} students={students} views={L.views} homework={hwOf(r)}
          onEdit={x => setForm(x)} onDelete={async id => { await api.deleteRecording(id); L.reload() }} onHomework={x => onHomework?.(x)} />)}</div>}
  </div>
}

// student side (and the mentor looking at one student): that student's recordings
export function StudentRecordings({ L, who, comments, mentorView, students = [] }) {
  const [form, setForm] = useState(null)
  const list = L.recordings.filter(r => r.student_ids.includes(who))
  const watched = id => L.views.some(v => v.recording_id === id && v.user_id === who)
  const subs = L.submissions.filter(s => s.student_id === who)
  const hwOf = r => L.assignments.filter(a => a.recording_id === r.id).map(a => ({ ...a, status: subs.find(s => s.assignment_id === a.id)?.status }))
  return <div>
    {mentorView && <div className="toolbar"><button className="btn primary" onClick={() => setForm({ student_ids: [who] })}>+ Lesson recording for this student</button></div>}
    {form && <RecordingForm init={form} students={students} onCancel={() => setForm(null)} onSave={async () => { setForm(null); await L.reload() }} />}
    {!list.length ? <div className="card empty">{mentorView ? 'No recordings for this student yet.' : 'Recordings of your lessons with your mentor will appear here.'}</div>
      : <div className="rec-list">{list.map(r => <RecordingCard key={r.id} r={r} students={students} comments={comments} studentView={!mentorView} watched={watched(r.id)} homework={hwOf(r)} views={L.views}
          onWatched={mentorView ? null : async v => { await api.setWatched(r.id, v); L.reload() }}
          onEdit={mentorView ? x => setForm(x) : null} onDelete={async id => { await api.deleteRecording(id); L.reload() }} />)}</div>}
  </div>
}
