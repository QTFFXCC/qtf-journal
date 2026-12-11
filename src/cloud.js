import { createClient } from '@supabase/supabase-js'

export const SUPABASE_URL = 'https://nyyidbwfxzvfnxghgpdf.supabase.co'
export const SUPABASE_KEY = 'sb_publishable_xjeRDm_pFePNGbaGdzlh6w_y3K3YZpF'   // publishable key — safe in the browser, data is protected by RLS
export const sb = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true } })

const BUCKET = 'screenshots'
// fingerprint of a record as stored in the cloud (images travel separately via Storage)
const strip = x => { const { img, ...rest } = x; return Array.isArray(rest.shots) ? { ...rest, shots: rest.shots.map(({ img, ...s }) => s) } : rest }
export const hashOf = x => JSON.stringify(strip(x))

async function uploadImg(uid, t, suffix = '') {
  const blob = await (await fetch(t.img)).blob()
  const path = `${uid}/${t.id}${suffix}.jpg`
  const { error } = await sb.storage.from(BUCKET).upload(path, blob, { upsert: true, contentType: blob.type || 'image/jpeg' })
  if (error) throw error
  return path
}
export async function downloadImg(path) {
  const { data, error } = await sb.storage.from(BUCKET).download(path)
  if (error) throw error
  return await new Promise(res => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(data) })
}

// Upload images that are new locally; returns updated list (imgPath filled) or null if nothing changed
export async function uploadPendingImages(uid, trades) {
  let changed = false
  const out = []
  for (let t of trades) {
    if (t.img && t.img.startsWith('data:') && !t.imgPath) { try { t = { ...t, imgPath: await uploadImg(uid, t) }; changed = true } catch (e) { console.warn('image upload failed', e) } }
    if (Array.isArray(t.shots) && t.shots.some(s => s.img?.startsWith('data:') && !s.imgPath)) {
      const shots = []
      for (const s of t.shots) {
        if (s.img?.startsWith('data:') && !s.imgPath) { try { shots.push({ ...s, imgPath: await uploadImg(uid, { id: t.id, img: s.img }, '_' + s.id) }); changed = true; continue } catch (e) { console.warn('image upload failed', e) } }
        shots.push(s)
      }
      t = { ...t, shots }
    }
    out.push(t)
  }
  return changed ? out : null
}

async function pullAll(table, uid) {
  const rows = []; let from = 0
  for (;;) {
    const { data, error } = await sb.from(table).select('id,data,deleted,updated_at').eq('user_id', uid).range(from, from + 999)
    if (error) throw error
    rows.push(...data); if (data.length < 1000) break; from += 1000
  }
  return rows
}
async function upsert(table, rows) {
  for (let i = 0; i < rows.length; i += 500) {
    const { error } = await sb.from(table).upsert(rows.slice(i, i + 500), { onConflict: 'user_id,id' })
    if (error) throw error
  }
}

// Snapshot of what the cloud holds: { id: { h } }. Edits are diffed against it and pushed.
export function diffCollection(local, snap) {
  const toPush = [], next = { ...snap }, ids = new Set(local.map(x => x.id))
  for (const l of local) { const h = hashOf(l); if (!snap[l.id] || snap[l.id].h !== h) { toPush.push({ id: l.id, data: strip(l), deleted: false }); next[l.id] = { h } } }
  for (const id of Object.keys(snap)) if (!ids.has(id)) { toPush.push({ id, data: {}, deleted: true }); delete next[id] }
  return { toPush, snap: next }
}

export const COLLECTIONS = ['trades', 'accounts', 'days', 'certs', 'expenses', 'habits', 'plans']
// Life apps get their own private tables (no mentor access). Until those tables exist, their data rides
// inside your settings row instead, and moves into the tables automatically once they appear.
const LIFE = new Set(['expenses', 'habits', 'plans'])
const isMissing = e => e && (e.code === '42P01' || e.code === 'PGRST205' || /does not exist|schema cache/i.test(e.message || ''))

// Everything for the signed-in user, straight from the cloud (RLS limits rows to this user).
export async function loadAll(uid) {
  const missing = []
  const remote = await Promise.all(COLLECTIONS.map(c => pullAll(c, uid).catch(e => { if (LIFE.has(c) && isMissing(e)) { missing.push(c); return [] } throw e })))
  const rs = await sb.from('settings').select('data').eq('user_id', uid).maybeSingle()
  if (rs.error) throw rs.error
  const stored = rs.data?.data || null, life = stored?.life || {}
  const out = {}, snap = { missing }
  COLLECTIONS.forEach((c, i) => {
    out[c] = remote[i].filter(r => !r.deleted).map(r => ({ ...r.data, id: r.id, img: '' }))
    snap[c] = Object.fromEntries(out[c].map(x => [x.id, { h: hashOf(x) }]))
    if (life[c]?.length) { const have = new Set(out[c].map(x => x.id)); out[c] = [...out[c], ...life[c].filter(x => !have.has(x.id))] }   // fallback copy → pushed to the table on next save
  })
  if (stored) { const { life: _l, ...rest } = stored; out.settings = rest } else out.settings = null
  snap.settings = JSON.stringify(stored)
  return { data: out, snap }
}

// Push local edits; returns the new snapshot.
export async function pushChanges(uid, cols, settings, snap) {
  const stamp = new Date().toISOString(), next = { ...snap }
  const missing = new Set(snap.missing || [])
  for (const c of COLLECTIONS) {
    if (missing.has(c)) continue
    const D = diffCollection(cols[c] || [], snap[c] || {})
    if (D.toPush.length) await upsert(c, D.toPush.map(r => ({ ...r, user_id: uid, updated_at: stamp })))
    if (c === 'trades' || c === 'certs') { const gone = D.toPush.filter(r => r.deleted).map(r => `${uid}/${r.id}.jpg`); if (gone.length) sb.storage.from(BUCKET).remove(gone).catch(() => {}) }
    next[c] = D.snap
  }
  if (missing.size) settings = { ...settings, life: Object.fromEntries([...missing].map(c => [c, cols[c] || []])) }
  const sh = JSON.stringify(settings)
  if (sh !== snap.settings) { const { error } = await sb.from('settings').upsert({ user_id: uid, data: settings, updated_at: stamp }); if (error) throw error; next.settings = sh }
  return next
}

// any picture of yours (playbook examples, backgrounds…) → resized JPEG in your private folder
export async function uploadUserImage(uid, file, folder) {
  const bmp = await createImageBitmap(file), s = Math.min(1, 2000 / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s)
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height)
  const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .85))
  const path = `${uid}/${folder}/${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}.jpg`
  const { error } = await sb.storage.from(BUCKET).upload(path, blob, { contentType: 'image/jpeg', upsert: true })
  if (error) throw error
  return path
}
export const removeUserImage = path => sb.storage.from(BUCKET).remove([path])
