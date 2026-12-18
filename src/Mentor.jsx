import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { invites, listProfiles, loadStudent, rosterData, setMentor, setRole, useComments, useLearning } from './mentor'
import { MentorHomework, MentorLessons, StudentLearn } from './Learn'
import { MentorRecordings } from './Recordings'
import { flags as flagsOf } from './insights'
import { StudentReport } from './Report'
import { mergeSettings } from './settings'
import { Thread } from './Thread'
import { money, plain, splitBacktest, stats, todayStr, ymd } from './utils'

const Dashboard = lazy(() => import('./Dashboard'))
const Trades = lazy(() => import('./Trades'))
const Journal = lazy(() => import('./Journal'))
const Protocol = lazy(() => import('./Protocol'))
const Analytics = lazy(() => import('./Analytics'))
const Accounts = lazy(() => import('./Accounts'))
const Setups = lazy(() => import('./Setups'))
const Achievements = lazy(() => import('./Achievements'))

const noop = () => {}
const daysAgo = n => { const d = new Date(); d.setDate(d.getDate() - n); return ymd(d) }
const seen = iso => {
  if (!iso) return 'never'
  const h = (Date.now() - Date.parse(iso)) / 3.6e6
  return h < 1 ? 'online recently' : h < 24 ? Math.floor(h) + 'h ago' : Math.floor(h / 24) + 'd ago'
}
const name = p => (p?.email || '').split('@')[0] || 'user'
const initials = p => name(p).slice(0, 2).toUpperCase()

function studentStats(d) {
  const t = d?.trades || [], from30 = daysAgo(29), from7 = daysAgo(6)
  const t30 = t.filter(x => x.date >= from30), s = stats(t), s30 = stats(t30)
  const planned = t30.filter(x => x.onPlan), onPlan = planned.length ? planned.filter(x => x.onPlan === 'yes').length / planned.length : null
  const journaled = (d?.days || []).filter(x => x.id >= from30 && (x.plan || x.review || Object.keys(x.rules || {}).length)).length
  const tradeDays = new Set(t30.map(x => x.date)).size
  const last = t.map(x => x.date).sort().pop() || ''
  const spark = []; let cum = 0
  for (const x of [...t30].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))) { cum += +x.pnl || 0; spark.push(cum) }
  return { s, s30, onPlan, journaled, tradeDays, last, spark, active7: t.some(x => x.date >= from7) }
}

function Spark({ v }) {
  if (v.length < 2) return <div className="mspark" />
  const lo = Math.min(0, ...v), hi = Math.max(0, ...v), W = 100, H = 28
  const d = v.map((y, i) => `${i ? 'L' : 'M'}${(i / (v.length - 1)) * W} ${H - ((y - lo) / (hi - lo || 1)) * H}`).join(' ')
  return <svg className="mspark" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none"><path d={d} fill="none" stroke={v[v.length - 1] >= 0 ? 'var(--win)' : 'var(--loss)'} strokeWidth="1.5" vectorEffect="non-scaling-stroke" /></svg>
}

export default function Mentor({ me, profile }) {
  const isAdmin = profile?.role === 'admin'
  const [tab, setTab] = useState('students')
  const [people, setPeople] = useState(null), [data, setData] = useState({}), [err, setErr] = useState('')
  const [open, setOpen] = useState(null), [q, setQ] = useState(''), [sort, setSort] = useState('active'), [hwPrefill, setHwPrefill] = useState(null)
  const L = useLearning()
  const reload = async () => {
    try {
      const ps = await listProfiles(); setPeople(ps)
      const studs = ps.filter(p => p.user_id !== me && (isAdmin || p.mentor_id === me))
      setData(await rosterData(studs.map(p => p.user_id)))
    } catch (e) { setErr(e.message || String(e)) }
  }
  useEffect(() => { reload() }, [])
  const byId = useMemo(() => Object.fromEntries((people || []).map(p => [p.user_id, p])), [people])
  const students = useMemo(() => (people || []).filter(p => p.user_id !== me && (isAdmin || p.mentor_id === me))
    .map(p => ({ p, st: studentStats(data[p.user_id]), unread: data[p.user_id]?.unread || 0,
      fl: flagsOf(data[p.user_id] && { ...data[p.user_id], settings: mergeSettings(data[p.user_id].settings) }, { hw: L.submissions.filter(s => s.student_id === p.user_id).map(s => ({ ...s, due: L.assignments.find(a => a.id === s.assignment_id)?.due })), lastSeen: p.last_seen }) })), [people, data, L.submissions, L.assignments])
  const shown = students.filter(x => !q || (x.p.email || '').toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => sort === 'pnl' ? b.st.s30.total - a.st.s30.total : sort === 'flags' ? b.fl.reduce((s, f) => s + f.sev, 0) - a.fl.reduce((s, f) => s + f.sev, 0) : sort === 'unread' ? b.unread - a.unread : sort === 'plan' ? (a.st.onPlan ?? 2) - (b.st.onPlan ?? 2)
      : (b.st.last || b.p.last_seen || '').localeCompare(a.st.last || a.p.last_seen || ''))

  if (open) return <StudentView p={byId[open]} mentor={byId[byId[open]?.mentor_id]} me={me} L={L} students={students.map(x => x.p)} onBack={() => { setOpen(null); reload() }} />
  if (err) return <div className="card empty">Could not load students: {err}</div>
  if (!people) return <div className="card empty">Loading students…</div>

  const active = students.filter(x => x.st.active7).length
  const pnl30 = students.reduce((a, x) => a + x.st.s30.total, 0)
  const unread = students.reduce((a, x) => a + x.unread, 0)
  const offPlan = students.filter(x => x.st.onPlan != null && x.st.onPlan < 0.7).length
  const sIds = new Set(students.map(x => x.p.user_id))
  const toCheck = L.submissions.filter(x => x.status === 'submitted' && sIds.has(x.student_id)).length
  const hwOf = id => { const m = L.submissions.filter(x => x.student_id === id); return { check: m.filter(x => x.status === 'submitted').length, open: m.filter(x => x.status === 'assigned' || x.status === 'revision').length } }
  const overdue = L.submissions.filter(x => sIds.has(x.student_id) && (x.status === 'assigned' || x.status === 'revision') && (L.assignments.find(a => a.id === x.assignment_id)?.due || '9') < todayStr()).length
  const unwatched = L.recordings.reduce((n, r) => n + r.student_ids.filter(id => sIds.has(id) && !L.views.some(v => v.recording_id === r.id && v.user_id === id)).length, 0)
  const recsOf = id => L.recordings.filter(r => r.student_ids.includes(id))
  const lessonsOf = id => L.lessons.length ? Math.round(L.progress.filter(x => x.user_id === id).length / L.lessons.length * 100) : null
  return <div>
    <div className="seg" style={{ marginBottom: 14, width: 'fit-content', maxWidth: '100%', overflowX: 'auto' }}>
      {[['students', 'Students'], ['rec', `Recordings · ${L.recordings.length}`], ['homework', `Homework${toCheck ? ' · ' + toCheck : ''}`], ['lessons', `Library · ${L.lessons.length}`], ['invites', 'Invites'], ...(isAdmin ? [['users', 'Users & roles']] : [])].map(([k, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}
      </div>}
    {tab === 'invites' ? <Invites me={me} isAdmin={isAdmin} people={people} />
      : tab === 'users' && isAdmin ? <Users people={people} me={me} onChange={reload} />
      : tab === 'rec' ? <MentorRecordings L={L} students={students.map(x => x.p)} onHomework={r => { setHwPrefill(r); setTab('homework') }} />
      : tab === 'homework' ? <MentorHomework L={L} students={students.map(x => x.p)} me={me} prefill={hwPrefill} clearPrefill={() => setHwPrefill(null)} />
      : tab === 'lessons' ? <MentorLessons L={L} students={students.map(x => x.p)} /> : <>
      <div className="card inbox">
        <b>Today</b>
        {[[students.filter(x => x.fl.some(f => f.sev >= 2)).length, 'students with red flags', () => setSort('flags')], [toCheck, 'homework to check', () => setTab('homework')], [overdue, 'overdue homework', () => setTab('homework')], [unread, 'unread messages', () => setSort('unread')], [unwatched, 'recordings not watched yet', () => setTab('rec')]]
          .map(([n, l, go]) => <button key={l} className={'inbox-i' + (n ? ' on' : '')} onClick={go}><strong>{n}</strong><span>{l}</span></button>)}
        {!toCheck && !overdue && !unread && !students.some(x => x.fl.some(f => f.sev >= 2)) && <span className="note">All clear — nothing waiting for you.</span>}
      </div>
      <div className="grid g4 kpis" style={{ marginBottom: 14 }}>
        {[['Students', students.length, '', isAdmin ? 'everyone you can see as admin' : 'assigned to you'],
          ['Active this week', active, '', `${students.length - active} quiet for 7+ days`],
          ['Students P&L · 30d', money(pnl30), pnl30 >= 0 ? 'pos' : 'neg', 'sum across the roster'],
          ['Need attention', offPlan + (unread ? ` · ${unread} new` : ''), offPlan ? 'neg' : '', 'under 70% on-plan · unread replies']].map(([l, v, c, s]) =>
          <div key={l} className="card tile"><small>{l}</small><b className={c}>{v}</b><div><span>{s}</span></div></div>)}
      </div>
      <div className="toolbar">
        <input className="inp" style={{ maxWidth: 260 }} placeholder="Search students…" value={q} onChange={e => setQ(e.target.value)} />
        <div className="seg">{[['active', 'Recent'], ['flags', 'Flags first'], ['pnl', 'P&L 30d'], ['plan', 'Off-plan first'], ['unread', 'Unread']].map(([k, l]) => <button key={k} className={sort === k ? 'on' : ''} onClick={() => setSort(k)}>{l}</button>)}</div>
      </div>
      {!shown.length ? <div className="card empty">{students.length ? 'No match.' : isAdmin ? 'No other users yet.' : 'No students assigned to you yet — the admin assigns them in Users & roles.'}</div>
        : <div className="roster">{shown.map(({ p, st, unread, fl }) => <button key={p.user_id} className={'card stu' + (fl.some(f => f.sev >= 3) ? ' flagged' : '')} onClick={() => setOpen(p.user_id)}>
          <div className="stu-h"><i className="ava">{initials(p)}</i><div style={{ minWidth: 0 }}><b>{name(p)}</b><span>{p.email}</span></div>
            {unread > 0 && <em className="dotn">{unread}</em>}<span className={'badge st-' + (p.role === 'student' ? 'eval' : 'funded')}>{p.role}</span></div>
          <Spark v={st.spark} />
          {fl.length > 0 && <div className="flags">{fl.slice(0, 3).map((f, i) => <span key={i} className={'flag s' + f.sev}>{f.t}</span>)}{fl.length > 3 && <span className="note">+{fl.length - 3} more</span>}</div>}
          <div className="stu-g">
            <div><small>P&L 30d</small><b className={st.s30.total >= 0 ? 'pos' : 'neg'}>{money(st.s30.total)}</b></div>
            <div><small>Win rate</small><b>{st.s30.n ? st.s30.winrate.toFixed(0) + '%' : '—'}</b></div>
            <div><small>Profit factor</small><b>{st.s30.n ? (isFinite(st.s30.pf) ? st.s30.pf.toFixed(2) : '∞') : '—'}</b></div>
            <div><small>On plan</small><b className={st.onPlan == null ? '' : st.onPlan >= 0.8 ? 'pos' : st.onPlan < 0.6 ? 'neg' : ''}>{st.onPlan == null ? '—' : Math.round(st.onPlan * 100) + '%'}</b></div>
            <div><small>Journaled</small><b>{st.journaled}/{st.tradeDays || 0}<span className="note"> d</span></b></div>
            <div><small>Basics</small><b>{(ls => { const n = Object.values(ls).filter(r => r?.n && r.best >= Math.ceil(r.n * .8)).length; return n ? <>{n}<span className="note"> / 15</span></> : '—' })(data[p.user_id]?.settings?.lessons || {})}</b></div>
            <div><small>All-time payouts</small><b className={data[p.user_id]?.paid ? 'pos' : ''}>{data[p.user_id]?.paid ? plain(data[p.user_id].paid) : '—'}{data[p.user_id]?.payouts ? <span className="note"> · {data[p.user_id].payouts}</span> : ''}</b></div>
          </div>
          <div className="stu-f">{(h => <>{h.check > 0 && <span className="pos">{h.check} HW to check</span>}{h.open > 0 && <span>{h.open} HW open</span>}</>)(hwOf(p.user_id))}
            {recsOf(p.user_id).length > 0 && <span>{recsOf(p.user_id).length} recording{recsOf(p.user_id).length === 1 ? '' : 's'}</span>}
            {lessonsOf(p.user_id) != null && <span>Library {lessonsOf(p.user_id)}%</span>}<span>Last trade {st.last || '—'}</span><span>Seen {seen(p.last_seen)}</span>{isAdmin && p.mentor_id && <span>Mentor {name(byId[p.mentor_id])}</span>}</div>
        </button>)}</div>}
    </>}
  </div>
}

function Invites({ me, isAdmin, people }) {
  const [list, setList] = useState(null), [f, setF] = useState({ email: '', note: '', max_uses: 1, days: 14, mentor_id: me }), [busy, setBusy] = useState(false), [err, setErr] = useState(''), [copied, setCopied] = useState('')
  const mentors = people.filter(p => p.role === 'mentor' || p.role === 'admin')
  const load = () => invites.list().then(setList, e => setErr(e.message))
  useEffect(() => { load() }, [])
  const link = code => `${location.origin}/?invite=${code}`
  const copy = async code => { try { await navigator.clipboard.writeText(link(code)); setCopied(code); setTimeout(() => setCopied(''), 1500) } catch { prompt('Copy the link', link(code)) } }
  const create = async () => { setBusy(true); setErr(''); try { const r = await invites.create(f); await load(); copy(r.code); setF({ ...f, email: '', note: '' }) } catch (e) { setErr(e.message) } setBusy(false) }
  const state = i => i.revoked ? 'revoked' : i.uses >= i.max_uses ? 'used' : i.expires_at && Date.parse(i.expires_at) < Date.now() ? 'expired' : 'active'
  const byId = Object.fromEntries(people.map(p => [p.user_id, p]))
  return <div>
    <div className="card hwnew">
      <h3>Invite a student</h3>
      <div className="note" style={{ marginBottom: 10 }}>Sign-up is closed: only people with an invite can create an account. Send them the link — the code is filled in for them, and they’re assigned to the mentor you pick.</div>
      <div className="qb-row"><input className="inp" placeholder="Their email (optional — locks the invite to this email)" value={f.email} onChange={e => setF({ ...f, email: e.target.value })} />
        <input className="inp" placeholder="Note — e.g. Aziz, December cohort" value={f.note} onChange={e => setF({ ...f, note: e.target.value })} /></div>
      <div className="chips-row" style={{ marginTop: 10 }}>
        <span className="note">Uses</span>{[1, 5, 20].map(n => <button key={n} className={'pick' + (+f.max_uses === n ? ' on' : '')} onClick={() => setF({ ...f, max_uses: n })}>{n}</button>)}
        <span className="note" style={{ marginLeft: 10 }}>Valid</span>{[[2, '2 days'], [14, '2 weeks'], [60, '2 months']].map(([d, l]) => <button key={d} className={'pick' + (f.days === d ? ' on' : '')} onClick={() => setF({ ...f, days: d })}>{l}</button>)}
        {isAdmin && <><span className="note" style={{ marginLeft: 10 }}>Mentor</span><select className="sel" style={{ maxWidth: 220 }} value={f.mentor_id || ''} onChange={e => setF({ ...f, mentor_id: e.target.value })}><option value="">— none —</option>{mentors.map(m => <option key={m.user_id} value={m.user_id}>{name(m)}</option>)}</select></>}
      </div>
      {err && <div className="note neg">{err}</div>}
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 12 }}><button className="btn primary" disabled={busy} onClick={create}>{busy ? 'Creating…' : 'Create invite and copy link'}</button></div>
    </div>
    {!list ? <div className="card empty">Loading…</div> : !list.length ? <div className="card empty">No invites yet.</div> :
      <div className="card" style={{ padding: 0, overflowX: 'auto' }}><table><thead><tr><th>Code</th><th>For</th><th>Used</th><th>Valid until</th><th>Mentor</th><th>Status</th><th /></tr></thead>
        <tbody>{list.map(i => { const st = state(i)
          return <tr key={i.code} style={{ opacity: st === 'active' ? 1 : .55 }}><td><b style={{ fontFamily: 'ui-monospace, monospace', letterSpacing: '.06em' }}>{i.code}</b></td>
            <td>{i.email || <span className="note">anyone with the link</span>}{i.note && <div className="note">{i.note}</div>}</td>
            <td>{i.uses}/{i.max_uses}{i.used_by?.length ? <div className="note">{i.used_by.map(id => name(byId[id])).filter(Boolean).join(', ')}</div> : null}</td>
            <td>{i.expires_at ? i.expires_at.slice(0, 10) : '—'}</td><td>{i.mentor_id ? name(byId[i.mentor_id]) : '—'}</td>
            <td><span className={'badge ' + (st === 'active' ? 'st-funded' : 'st-blown')}>{st}</span></td>
            <td className="act">{st === 'active' && <><button className="btn sm" onClick={() => copy(i.code)}>{copied === i.code ? '✓ Copied' : 'Copy link'}</button><button className="btn sm" style={{ marginLeft: 4 }} onClick={async () => { if (confirm('Revoke this invite?')) { await invites.revoke(i.code); load() } }}>Revoke</button></>}</td></tr> })}</tbody></table></div>}
  </div>
}

function Users({ people, me, onChange }) {
  const [busy, setBusy] = useState(''), [err, setErr] = useState('')
  const mentors = people.filter(p => p.role === 'mentor' || p.role === 'admin')
  const act = async (id, fn) => { setBusy(id); setErr(''); try { await fn(); await onChange() } catch (e) { setErr(e.message || String(e)) } setBusy('') }
  return <div className="card" style={{ padding: 0, overflowX: 'auto' }}>
    {err && <div className="warnbox" style={{ margin: 12 }}>{err}</div>}
    <table><thead><tr><th>User</th><th>Role</th><th>Mentor</th><th>Joined</th><th>Last seen</th></tr></thead>
      <tbody>{people.map(p => <tr key={p.user_id} style={{ opacity: busy === p.user_id ? .5 : 1 }}>
        <td><b>{p.email}</b>{p.user_id === me && <span className="note"> · you</span>}</td>
        <td><select className="sel" style={{ width: 120 }} disabled={p.user_id === me || !!busy} value={p.role} onChange={e => act(p.user_id, () => setRole(p.user_id, e.target.value))}>
          {['student', 'mentor', 'admin'].map(r => <option key={r}>{r}</option>)}</select></td>
        <td>{p.role === 'student' ? <select className="sel" style={{ width: 200 }} disabled={!!busy} value={p.mentor_id || ''} onChange={e => act(p.user_id, () => setMentor(p.user_id, e.target.value))}>
          <option value="">— none —</option>{mentors.map(m => <option key={m.user_id} value={m.user_id}>{m.email}</option>)}</select> : <span className="note">—</span>}</td>
        <td>{(p.created_at || '').slice(0, 10)}</td><td>{seen(p.last_seen)}</td></tr>)}</tbody></table>
    <div className="note" style={{ padding: 14 }}>Everyone who signs up starts as a student. Mentors see only the students assigned to them; admins see everyone and manage roles. Mentors can read journals and leave feedback, never edit.</div>
  </div>
}

const TABS = [['report', 'Report'], ['dash', 'Overview'], ['trades', 'Trades'], ['journal', 'Journal'], ['protocol', 'Protocol'], ['an', 'Analytics'], ['setups', 'Setups'], ['acc', 'Accounts'], ['ach', 'Achievements'], ['fb', 'Mentoring']]

function StudentView({ p, mentor, me, L, onBack, students = [] }) {
  const [d, setD] = useState(null), [err, setErr] = useState(''), [tab, setTab] = useState('report')
  const c = useComments(p.user_id, me)
  useEffect(() => { loadStudent(p.user_id).then(x => { const sp = splitBacktest(x.trades || [], x.accounts || []); setD({ ...x, allTrades: x.trades, trades: sp.live, btTrades: sp.bt, settings: mergeSettings(x.settings) }) }, e => setErr(e.message || String(e))) }, [p.user_id])
  useEffect(() => { c.markRead() }, [c.list.length])
  useEffect(() => { // pull screenshots lazily so the gallery/drawers show them
    if (!d) return
    let alive = true
    ;(async () => { const { downloadImg } = await import('./cloud')
      const put = (id, f) => setD(x => { const m = l => (l || []).map(y => y.id === id ? f(y) : y); return { ...x, trades: m(x.trades), btTrades: m(x.btTrades), allTrades: m(x.allTrades), certs: m(x.certs) } })
      for (const k of ['certs', 'trades', 'btTrades']) for (const t of (d[k] || []).filter(t => t.imgPath && !t.img).slice(0, 300)) {
        try { const img = await downloadImg(t.imgPath); if (!alive) return; put(t.id, y => ({ ...y, img })) } catch {}
      }
      for (const k of ['trades', 'btTrades']) for (const t of (d[k] || []).filter(t => (t.shots || []).some(s => s.imgPath && !s.img)).slice(0, 200)) for (const sh of t.shots.filter(s => s.imgPath && !s.img)) {
        try { const img = await downloadImg(sh.imgPath); if (!alive) return; put(t.id, y => ({ ...y, shots: (y.shots || []).map(z => z.id === sh.id ? { ...z, img } : z) })) } catch {}
      } })()
    return () => { alive = false }
  }, [!!d])
  const props = d && { trades: d.trades, btTrades: d.btTrades, btAll: d.btTrades, allTrades: d.trades, setTrades: noop, accounts: d.accounts, setAccounts: noop, days: d.days, setDays: noop, settings: d.settings, setSettings: noop, readOnly: true, comments: c }
  const st = d && studentStats(d)
  return <div>
    <div className="card stuhead">
      <button className="btn" onClick={onBack}>← Students</button>
      <i className="ava big">{initials(p)}</i>
      <div style={{ minWidth: 0, flex: 1 }}><b style={{ fontSize: 18 }}>{name(p)}</b><div className="note">{p.email} · seen {seen(p.last_seen)}{mentor ? ` · mentor ${mentor.email}` : ''}</div></div>
      <span className="badge">read-only</span>
      {st && <div className="stuhead-k"><div><small>All-time</small><b className={st.s.total >= 0 ? 'pos' : 'neg'}>{money(st.s.total)}</b></div><div><small>30d</small><b className={st.s30.total >= 0 ? 'pos' : 'neg'}>{money(st.s30.total)}</b></div><div><small>Trades</small><b>{st.s.n}</b></div><div><small>All-time payouts</small><b className="pos">{plain((d.certs || []).reduce((a, c) => a + (+c.amount || 0), 0))}</b></div></div>}
    </div>
    <div className="seg stutabs">{TABS.map(([k, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}{k === 'fb' && c.list.length ? ` · ${c.list.length}` : ''}</button>)}</div>
    {err ? <div className="card empty">Could not open this journal: {err}</div> : !d ? <div className="card empty">Loading journal…</div> :
      <Suspense fallback={<div className="card empty">Loading…</div>}>
        {tab === 'report' && <StudentReport d={d} p={p} L={L} me={me} goTab={setTab} />}
        {tab === 'dash' && <Dashboard {...props} />}
        {tab === 'trades' && <Trades {...props} allTrades={d.allTrades} />}
        {tab === 'journal' && <Journal {...props} />}
        {tab === 'protocol' && <Protocol {...props} />}
        {tab === 'an' && <Analytics {...props} />}
        {tab === 'setups' && <Setups {...props} />}
        {tab === 'acc' && <Accounts {...props} />}
        {tab === 'ach' && <Achievements certs={d.certs} setCerts={noop} readOnly />}
        {tab === 'fb' && <StudentLearn L={L} me={me} comments={c} readOnlyFor={p.user_id} trades={d.allTrades} students={students} />}
      </Suspense>}
  </div>
}

// All feedback in one place: the general channel plus every comment on trades and days.
export function Feedback({ c, trades = [], coach }) {
  useEffect(() => { c.markRead() }, [c.list.length])
  const byTrade = Object.fromEntries(trades.map(t => [t.id, t]))
  const targeted = [...c.list].filter(m => m.target_type !== 'general').reverse()
  const label = m => m.target_type === 'day' ? `Journal · ${m.target_id}` : m.target_type === 'hw' ? 'Homework' : m.target_type === 'rec' ? 'Lesson recording' : m.target_type === 'case' ? 'Protocol case' : (t => t ? `Trade · ${t.date} ${t.instr} ${money(+t.pnl)}` : 'Trade (deleted)')(byTrade[m.target_id])
  return <div className="grid g2" style={{ alignItems: 'start' }}>
    <div className="card"><Thread c={c} type="general" title={coach ? 'General feedback' : 'Chat with your mentor'} placeholder={coach ? 'Overall feedback, homework, goals for next week…' : 'Ask your mentor anything…'} /></div>
    <div className="card"><div className="thread-h"><span>On trades and journal days</span><small>{targeted.length}</small></div>
      {!targeted.length && <div className="note">Comments left on individual trades and journal days show up here.</div>}
      {targeted.map(m => <div key={m.id} className={'msg' + (m.author_id === c.me ? ' mine' : '') + (m.author_role !== 'student' ? ' coach' : '')}>
        <div className="msg-h"><b>{m.author_id === c.me ? 'You' : (m.author_email || '').split('@')[0]}</b><span>{label(m)}</span><span>{new Date(m.created_at).toLocaleDateString()}</span></div>
        <div className="msg-b">{m.body}</div></div>)}
    </div>
  </div>
}
