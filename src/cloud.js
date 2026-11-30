import { createClient } from '@supabase/supabase-js'

export const SUPABASE_URL = 'https://nyyidbwfxzvfnxghgpdf.supabase.co'
export const SUPABASE_KEY = 'sb_publishable_xjeRDm_pFePNGbaGdzlh6w_y3K3YZpF'   // publishable key — safe in the browser, data is protected by RLS
export const sb = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true } })

const BUCKET = 'screenshots'
// fingerprint of a record as stored in the cloud (images travel separately via Storage)
const strip = x => { const { img, ...rest } = x; return rest }
export const hashOf = x => JSON.stringify(strip(x))

async function uploadImg(uid, t) {
  const blob = await (await fetch(t.img)).blob()
  const path = `${uid}/${t.id}.jpg`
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
  for (const t of trades) {
    if (t.img && t.img.startsWith('data:') && !t.imgPath) { try { out.push({ ...t, imgPath: await uploadImg(uid, t) }); changed = true; continue } catch (e) { console.warn('image upload failed', e) } }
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

export const COLLECTIONS = ['trades', 'accounts', 'days', 'certs']

// Everything for the signed-in user, straight from the cloud (RLS limits rows to this user).
export async function loadAll(uid) {
  const remote = await Promise.all(COLLECTIONS.map(c => pullAll(c, uid)))
  const rs = await sb.from('settings').select('data').eq('user_id', uid).maybeSingle()
  if (rs.error) throw rs.error
  const out = {}, snap = {}
  COLLECTIONS.forEach((c, i) => {
    out[c] = remote[i].filter(r => !r.deleted).map(r => ({ ...r.data, id: r.id, img: '' }))
    snap[c] = Object.fromEntries(out[c].map(x => [x.id, { h: hashOf(x) }]))
  })
  out.settings = rs.data?.data || null
  snap.settings = JSON.stringify(out.settings)
  return { data: out, snap }
}

// Push local edits; returns the new snapshot.
export async function pushChanges(uid, cols, settings, snap) {
  const stamp = new Date().toISOString(), next = { ...snap }
  for (const c of COLLECTIONS) {
    const D = diffCollection(cols[c] || [], snap[c] || {})
    if (D.toPush.length) await upsert(c, D.toPush.map(r => ({ ...r, user_id: uid, updated_at: stamp })))
    if (c === 'trades' || c === 'certs') { const gone = D.toPush.filter(r => r.deleted).map(r => `${uid}/${r.id}.jpg`); if (gone.length) sb.storage.from(BUCKET).remove(gone).catch(() => {}) }
    next[c] = D.snap
  }
  const sh = JSON.stringify(settings)
  if (sh !== snap.settings) { const { error } = await sb.from('settings').upsert({ user_id: uid, data: settings, updated_at: stamp }); if (error) throw error; next.settings = sh }
  return next
}
