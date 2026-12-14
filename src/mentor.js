import { useCallback, useEffect, useState } from 'react'
import { loadAll, sb } from './cloud'
import { splitBacktest } from './utils'

const ok = r => { if (r.error) throw r.error; return r.data }

export const getProfile = async uid => ok(await sb.from('profiles').select('*').eq('user_id', uid).maybeSingle())
export const listProfiles = async () => ok(await sb.from('profiles').select('*').order('created_at'))
export const setRole = async (target, role) => ok(await sb.rpc('admin_set_role', { target, new_role: role }))
export const setMentor = async (target, mentor) => ok(await sb.rpc('admin_set_mentor', { target, mentor: mentor || null }))
// ——— invitations (sign-up is invite-only) ———
export const invites = {
  list: async () => ok(await sb.from('invites').select('*').order('created_at', { ascending: false })),
  create: async ({ email, note, max_uses, days, mentor_id }) => ok(await sb.from('invites').insert({ email: email?.trim() || null, note: note || '', max_uses: +max_uses || 1, expires_at: days ? new Date(Date.now() + days * 864e5).toISOString() : null, mentor_id: mentor_id || null }).select().single()),
  revoke: async code => ok(await sb.from('invites').update({ revoked: true }).eq('code', code)),
}
export const touch = () => sb.rpc('touch').then(() => {}, () => {})

// a student's journal, read-only (RLS decides whether this user may see it)
export const loadStudent = async uid => (await loadAll(uid)).data

// light stats for the roster: trades + journal days only
export async function rosterData(ids) {
  if (!ids.length) return {}
  const pull = async t => { const rows = []; let from = 0
    for (;;) { const d = ok(await sb.from(t).select('user_id,data').in('user_id', ids).eq('deleted', false).range(from, from + 999)); rows.push(...d); if (d.length < 1000) break; from += 1000 }
    return rows }
  const [tr, dy, ce, un, se, ac] = await Promise.all([pull('trades'), pull('days'), pull('certs'),
    sb.from('comments').select('student_id,author_id').is('read_at', null).then(ok),
    sb.from('settings').select('user_id,data').in('user_id', ids).then(ok).catch(() => []), pull('accounts').catch(() => [])])
  const out = Object.fromEntries(ids.map(id => [id, { trades: [], days: [], unread: 0, paid: 0, payouts: 0, settings: {} }]))
  for (const r of se) if (out[r.user_id]) out[r.user_id].settings = r.data || {}
  for (const r of ce) if (out[r.user_id] && +r.data.amount) { out[r.user_id].paid += +r.data.amount; out[r.user_id].payouts++ }
  for (const r of tr) out[r.user_id]?.trades.push(r.data)
  for (const r of dy) out[r.user_id]?.days.push(r.data)
  // backtest trades stay out of the roster stats, flags and reports
  const accBy = {}; for (const r of ac) (accBy[r.user_id] ||= []).push(r.data)
  for (const id of ids) { const sp = splitBacktest(out[id].trades, accBy[id] || []); out[id].trades = sp.live; out[id].btCount = sp.bt.length }
  const me = (await sb.auth.getUser()).data.user?.id
  for (const c of un) if (c.author_id !== me && out[c.student_id]) out[c.student_id].unread++
  return out
}

// feedback threads for one student's journal
export function useComments(studentId, me) {
  const [list, setList] = useState([])
  const load = useCallback(async () => {
    if (!studentId) return
    try { setList(ok(await sb.from('comments').select('*').eq('student_id', studentId).order('created_at'))) } catch {}
  }, [studentId])
  useEffect(() => {
    setList([]); load()
    const t = setInterval(load, 30000), f = () => document.visibilityState === 'visible' && load()
    document.addEventListener('visibilitychange', f)
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', f) }
  }, [load])
  const add = async (type, targetId, body) => {
    const row = ok(await sb.from('comments').insert({ student_id: studentId, target_type: type, target_id: targetId || '', body }).select().single())
    setList(l => [...l, row]); notify('comment', row.id); return row
  }
  const remove = async id => { ok(await sb.from('comments').delete().eq('id', id)); setList(l => l.filter(c => c.id !== id)) }
  const markRead = async () => {
    if (!list.some(c => !c.read_at && c.author_id !== me)) return
    await sb.rpc('mark_read', { student: studentId }); setList(l => l.map(c => c.author_id !== me && !c.read_at ? { ...c, read_at: new Date().toISOString() } : c))
  }
  const of = (type, id = '') => list.filter(c => c.target_type === type && c.target_id === (id || ''))
  const unread = list.filter(c => !c.read_at && c.author_id !== me).length
  return { list, of, add, remove, markRead, unread, reload: load, me, studentId }
}

// email notifications: fire-and-forget; the server decides who gets what (and never errors the UI)
export async function notify(kind, ref, student) {
  try {
    const t = (await sb.auth.getSession()).data.session?.access_token; if (!t || !ref) return
    fetch('/api/notify', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + t }, body: JSON.stringify({ kind, ref, ...(student ? { student } : {}) }), keepalive: true }).catch(() => {})
  } catch {}
}

export async function testEmail() {
  const t = (await sb.auth.getSession()).data.session?.access_token; if (!t) return { error: 'sign in' }
  const r = await fetch('/api/notify', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + t }, body: JSON.stringify({ kind: 'test', ref: 'test' }) })
  return r.json().catch(() => ({ error: 'HTTP ' + r.status }))
}

// ——— lessons & homework ———
const signedCache = {}
// items: [{ path }] already stored, or [{ data }] pasted data URLs → returns storage paths
async function uploadHw(aid, folder, items) {
  const out = []
  for (const it of items) {
    if (it.path) { out.push(it.path); continue }
    const path = `${aid}/${folder}/${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}.jpg`
    const blob = await (await fetch(it.data)).blob()
    const { error } = await sb.storage.from('homework').upload(path, blob, { contentType: 'image/jpeg', upsert: false })
    if (error) throw error
    out.push(path)
  }
  return out
}
export const api = {
  lessons: async () => ok(await sb.from('lessons').select('*').order('module').order('position').order('created_at')),
  saveLesson: async l => ok(await sb.from('lessons').upsert({ id: l.id, module: l.module || '', title: l.title, body: l.body || '', url: l.url || '', position: +l.position || 0 }).select().single()),
  deleteLesson: async id => ok(await sb.from('lessons').delete().eq('id', id)),
  progress: async () => ok(await sb.from('lesson_progress').select('*')),
  setDone: async (lesson_id, done) => done ? ok(await sb.from('lesson_progress').insert({ lesson_id })) : ok(await sb.from('lesson_progress').delete().eq('lesson_id', lesson_id).eq('user_id', (await sb.auth.getUser()).data.user.id)),
  assignments: async () => ok(await sb.from('assignments').select('*').order('created_at', { ascending: false })),
  submissions: async () => ok(await sb.from('submissions').select('*')),
  createAssignment: async (a, students) => {
    let row = ok(await sb.from('assignments').insert({ title: a.title, body: a.body || '', url: a.url || '', due: a.due || null, steps: (a.steps || []).filter(x => x.trim()), recording_id: a.recording_id || null }).select().single())
    if (a.images?.length) { const images = await uploadHw(row.id, 'm', a.images); row = ok(await sb.from('assignments').update({ images }).eq('id', row.id).select().single()) }
    if (students.length) ok(await sb.from('submissions').insert(students.map(student_id => ({ assignment_id: row.id, student_id }))))
    notify('assignment', row.id); return row
  },
  deleteAssignment: async id => ok(await sb.from('assignments').delete().eq('id', id)),
  submit: async (aid, answer, links, images = [], trade_ids = [], steps_done = null) => {
    const me = (await sb.auth.getUser()).data.user.id
    const r = ok(await sb.rpc('submit_homework', { aid, answer, links, images: await uploadHw(aid, me, images), trade_ids, ...(steps_done ? { steps_done } : {}) }))
    notify('submission', aid); return r
  },
  saveSteps: async (aid, steps_done) => ok(await sb.rpc('homework_steps', { aid, steps_done })),
  // edit an assignment after it was given; add or remove students
  updateAssignment: async (a, addTo = [], removeFrom = []) => {
    let row = ok(await sb.from('assignments').update({ title: a.title, body: a.body || '', url: a.url || '', due: a.due || null, steps: (a.steps || []).filter(x => x.trim()), recording_id: a.recording_id || null }).eq('id', a.id).select().single())
    const fresh = (a.images || []).filter(i => !i.path)
    if (fresh.length || (a.images || []).length !== (row.images || []).length) { const images = await uploadHw(a.id, 'm', a.images || []); row = ok(await sb.from('assignments').update({ images }).eq('id', a.id).select().single()) }
    if (addTo.length) ok(await sb.from('submissions').insert(addTo.map(student_id => ({ assignment_id: a.id, student_id }))))
    if (removeFrom.length) ok(await sb.from('submissions').delete().eq('assignment_id', a.id).in('student_id', removeFrom))
    if (addTo.length) notify('assignment', a.id)
    return row
  },
  // a few trades of one student by id (attached to a homework answer)
  tradesByIds: async (student, ids) => ids?.length ? ok(await sb.from('trades').select('id,data').eq('user_id', student).in('id', ids)).map(r => r.data) : [],
  // ——— lesson recordings ———
  recordings: async () => ok(await sb.from('recordings').select('*').order('held_on', { ascending: false }).order('created_at', { ascending: false })),
  views: async () => ok(await sb.from('recording_views').select('*')),
  saveRecording: async r => {
    const row = { title: r.title, held_on: r.held_on || null, url: r.url || '', notes: r.notes || '', chapters: r.chapters || [], student_ids: r.student_ids || [] }
    const saved = r.id ? ok(await sb.from('recordings').update(row).eq('id', r.id).select().single()) : ok(await sb.from('recordings').insert(row).select().single())
    notify('recording', saved.id); return saved
  },
  deleteRecording: async id => ok(await sb.from('recordings').delete().eq('id', id)),
  setWatched: async (recording_id, v) => v ? ok(await sb.from('recording_views').upsert({ recording_id })) : ok(await sb.from('recording_views').delete().eq('recording_id', recording_id).eq('user_id', (await sb.auth.getUser()).data.user.id)),
  signed: async paths => {
    const need = paths.filter(p => !signedCache[p]); if (need.length) {
      const d = ok(await sb.storage.from('homework').createSignedUrls(need, 3600))
      for (const x of d) if (x.signedUrl) signedCache[x.path] = x.signedUrl
    }
    return paths.map(p => signedCache[p]).filter(Boolean)
  },
  review: async (aid, student, grade, review, approve) => { const r = ok(await sb.rpc('review_homework', { aid, student, grade: grade === '' || grade == null ? null : +grade, review, approve })); notify('review', aid, student); return r },
}

export function useLearning() {
  const [s, set] = useState({ lessons: [], progress: [], assignments: [], submissions: [], recordings: [], views: [], loaded: false })
  const load = useCallback(async () => {
    try {
      const [lessons, progress, assignments, submissions, recordings, views] = await Promise.all([api.lessons(), api.progress(), api.assignments(), api.submissions(), api.recordings().catch(() => []), api.views().catch(() => [])])
      set({ lessons, progress, assignments, submissions, recordings, views, loaded: true })
    } catch (e) { set(x => ({ ...x, loaded: true, error: e.message })) }
  }, [])
  useEffect(() => {
    load(); const t = setInterval(load, 60000), f = () => document.visibilityState === 'visible' && load()
    document.addEventListener('visibilitychange', f); return () => { clearInterval(t); document.removeEventListener('visibilitychange', f) }
  }, [load])
  return { ...s, reload: load }
}
