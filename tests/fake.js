import { expect } from '@playwright/test'
// ——— in-memory fake of the Supabase API: auth, tables, profiles/roles, comments, RPCs, storage ———
// Admin emails start with "coach". Shared across pages of a test via the `db` object.
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url')
const jwt = (id, email) => `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: id, email, role: 'authenticated', aud: 'authenticated', exp: 4102444800 })}.sig`
export async function fakeSupabase(page, db = { tables: {}, profiles: {}, comments: [], files: {}, lessons: [], progress: [], assignments: [], submissions: [] }) {
  const userOf = req => { const t = (req.headers().authorization || '').split('.')[1]; try { return JSON.parse(Buffer.from(t, 'base64url').toString()).sub } catch { return null } }
  const can = (me, target) => { const p = db.profiles[me]; return me === target || p?.role === 'admin' || (p?.role === 'mentor' && db.profiles[target]?.mentor_id === me) }
  const filt = (rows, q) => rows.filter(r => [...q.entries()].every(([k, v]) => {
    if (['select', 'order', 'limit', 'offset', 'on_conflict', 'columns'].includes(k)) return true
    const [op, ...rest] = v.split('.'), val = rest.join('.')
    if (op === 'eq') return String(r[k]) === val
    if (op === 'in') return val.replace(/[()]/g, '').split(',').includes(String(r[k]))
    if (op === 'is') return r[k] == null
    return true }))
  await page.route(/supabase\.co\/auth\/v1\/.*/, async route => {
    const url = route.request().url()
    if (url.includes('/token')) {
      const { email } = route.request().postDataJSON(); const id = 'u-' + email.replace(/\W/g, '')
      db.profiles[id] ||= { user_id: id, email, role: email.startsWith('coach') ? 'admin' : 'student', mentor_id: null, created_at: new Date().toISOString(), last_seen: null }
      const user = { id, email, aud: 'authenticated', role: 'authenticated', app_metadata: {}, user_metadata: {}, created_at: new Date().toISOString() }
      return route.fulfill({ json: { access_token: jwt(id, email), token_type: 'bearer', expires_in: 36000, expires_at: Math.floor(Date.now() / 1000) + 36000, refresh_token: 'r-' + id, user } })
    }
    if (url.includes('/logout')) return route.fulfill({ status: 204, body: '' })
    return route.fulfill({ json: {} })
  })
  await page.route(/supabase\.co\/rest\/v1\/.*/, async route => {
    const req = route.request(), me = userOf(req), u = new URL(req.url()), name = u.pathname.split('/').pop(), q = u.searchParams
    const one = (req.headers().accept || '').includes('object')
    const send = rows => route.fulfill({ json: one ? rows[0] ?? null : rows })
    if (u.pathname.includes('/rpc/')) {
      const a = req.postDataJSON() || {}
      if (name === 'admin_set_role') { if (db.profiles[me]?.role !== 'admin') return route.fulfill({ status: 400, json: { message: 'Only an admin can change roles' } }); db.profiles[a.target].role = a.new_role }
      if (name === 'admin_set_mentor') db.profiles[a.target].mentor_id = a.mentor
      if (name === 'submit_homework') { const r = db.submissions.find(x => x.assignment_id === a.aid && x.student_id === me); Object.assign(r, { answer: a.answer, links: a.links, images: a.images || [], status: 'submitted', submitted_at: new Date().toISOString() }) }
      if (name === 'review_homework') { if (!['mentor', 'admin'].includes(db.profiles[me]?.role)) return route.fulfill({ status: 400, json: { message: 'Not your student' } })
        const r = db.submissions.find(x => x.assignment_id === a.aid && x.student_id === a.student); Object.assign(r, { grade: a.grade, review: a.review, status: a.approve ? 'reviewed' : 'revision', reviewed_at: new Date().toISOString() }) }
      if (name === 'mark_read') db.comments.forEach(c => { if (c.student_id === a.student && c.author_id !== me && can(me, a.student)) c.read_at = new Date().toISOString() })
      return route.fulfill({ status: 204, body: '' })
    }
    if (name === 'profiles') return send(filt(Object.values(db.profiles).filter(p => can(me, p.user_id) || p.user_id === db.profiles[me]?.mentor_id), q))
    const coach = ['mentor', 'admin'].includes(db.profiles[me]?.role)
    const learn = { lessons: [db.lessons, () => true], lesson_progress: [db.progress, r => can(me, r.user_id)],
      assignments: [db.assignments, r => r.author_id === me || db.profiles[me]?.role === 'admin' || db.submissions.some(x => x.assignment_id === r.id && x.student_id === me)],
      submissions: [db.submissions, r => can(me, r.student_id)] }[name]
    if (learn) {
      const [rows, vis] = learn
      if (req.method() === 'GET') return send(filt(rows.filter(vis), q))
      if (req.method() === 'PATCH') { const b = req.postDataJSON(); const hit = filt(rows.filter(vis), q); hit.forEach(r => Object.assign(r, b)); return route.fulfill({ status: 200, json: one ? hit[0] : hit }) }
      if (req.method() === 'DELETE') { const keep = rows.filter(r => !(vis(r) && filt([r], q).length)); rows.length = 0; rows.push(...keep); return route.fulfill({ status: 204, body: '' }) }
      if (name !== 'lesson_progress' && name !== 'submissions' && !coach) return route.fulfill({ status: 403, json: { message: 'denied' } })
      const out = []
      for (const b of [].concat(req.postDataJSON())) {
        const row = { id: b.id || 'x' + Math.random().toString(36).slice(2), created_at: new Date().toISOString(), author_id: me, user_id: me, status: 'assigned', answer: '', links: '', review: '', grade: null, ...b }
        const i = rows.findIndex(r => r.id && r.id === row.id); if (i >= 0) rows[i] = { ...rows[i], ...b }; else rows.push(row); out.push(i >= 0 ? rows[i] : row)
      }
      return route.fulfill({ status: 201, json: one ? out[0] : out })
    }
    if (name === 'comments') {
      if (req.method() === 'GET') return send(filt(db.comments.filter(c => can(me, c.student_id)), q))
      if (req.method() === 'DELETE') { const id = q.get('id').slice(3); db.comments = db.comments.filter(c => !(c.id === id && c.author_id === me)); return route.fulfill({ status: 204, body: '' }) }
      const b = req.postDataJSON(); if (!can(me, b.student_id)) return route.fulfill({ status: 403, json: { message: 'denied' } })
      const row = { ...b, id: 'c' + db.comments.length, author_id: me, author_email: db.profiles[me].email, author_role: db.profiles[me].role, created_at: new Date().toISOString(), read_at: null }
      db.comments.push(row); return route.fulfill({ status: 201, json: one ? row : [row] })
    }
    if ((db.missing || []).includes(name)) return route.fulfill({ status: 404, json: { code: 'PGRST205', message: `Could not find the table 'public.${name}' in the schema cache` } })
    const t = (db.tables[name] ||= {})
    if (req.method() === 'GET') return send(filt(Object.values(t).filter(r => can(me, r.user_id)), q))
    for (const r of [].concat(req.postDataJSON())) { const row = { user_id: me, ...r }; if (row.user_id !== me) return route.fulfill({ status: 403, json: { message: 'denied' } }); t[name === 'settings' ? me : me + ':' + r.id] = row }
    return route.fulfill({ status: 201, body: '' })
  })
  await page.route(/supabase\.co\/storage\/v1\/.*/, async route => {
    const req = route.request()
    if (req.url().includes('/object/sign/')) { const b = req.postDataJSON(); const px = 'data:image/gif;base64,R0lGODlhAQABAIAAAP///wAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw=='
      return route.fulfill({ json: (b.paths || []).map(path => ({ path, signedURL: px, signedUrl: px, error: null })) }) }
    if (req.method() === 'POST' || req.method() === 'PUT') { db.files[req.url()] = req.postDataBuffer(); return route.fulfill({ json: { Key: 'x' } }) }
    return route.fulfill({ json: [] })
  })
  return db
}
export const signIn = async (page, email = 'trader@test.dev') => {
  await page.getByLabel('Email').fill(email); await page.getByLabel('Password').fill('secret123')
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page.locator('aside')).toBeVisible()
}

