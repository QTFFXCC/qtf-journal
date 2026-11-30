import { useCallback, useEffect, useState } from 'react'
import { loadAll, sb } from './cloud'

const ok = r => { if (r.error) throw r.error; return r.data }

export const getProfile = async uid => ok(await sb.from('profiles').select('*').eq('user_id', uid).maybeSingle())
export const listProfiles = async () => ok(await sb.from('profiles').select('*').order('created_at'))
export const setRole = async (target, role) => ok(await sb.rpc('admin_set_role', { target, new_role: role }))
export const setMentor = async (target, mentor) => ok(await sb.rpc('admin_set_mentor', { target, mentor: mentor || null }))
export const touch = () => sb.rpc('touch').then(() => {}, () => {})

// a student's journal, read-only (RLS decides whether this user may see it)
export const loadStudent = async uid => (await loadAll(uid)).data

// light stats for the roster: trades + journal days only
export async function rosterData(ids) {
  if (!ids.length) return {}
  const pull = async t => { const rows = []; let from = 0
    for (;;) { const d = ok(await sb.from(t).select('user_id,data').in('user_id', ids).eq('deleted', false).range(from, from + 999)); rows.push(...d); if (d.length < 1000) break; from += 1000 }
    return rows }
  const [tr, dy, un] = await Promise.all([pull('trades'), pull('days'),
    sb.from('comments').select('student_id,author_id').is('read_at', null).then(ok)])
  const out = Object.fromEntries(ids.map(id => [id, { trades: [], days: [], unread: 0 }]))
  for (const r of tr) out[r.user_id]?.trades.push(r.data)
  for (const r of dy) out[r.user_id]?.days.push(r.data)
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
    setList(l => [...l, row]); return row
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
