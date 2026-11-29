import { createClient } from '@supabase/supabase-js'
import { idbGet, idbSet } from './db'

export const SUPABASE_URL = 'https://nyyidbwfxzvfnxghgpdf.supabase.co'
export const SUPABASE_KEY = 'sb_publishable_xjeRDm_pFePNGbaGdzlh6w_y3K3YZpF'   // publishable key — safe in the browser, data is protected by RLS
export const sb = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true } })

const BUCKET = 'screenshots'
// fingerprint of a record as stored in the cloud (images travel separately via Storage)
const strip = x => { const { img, ...rest } = x; return rest }
export const hashOf = x => JSON.stringify(strip(x))

// meta: { trades: { id: { h, u } }, accounts: {...}, settingsH, lastSync }
const META = 'qtf-sync-meta'
export const loadMeta = async uid => (await idbGet(META + ':' + uid)) || { trades: {}, accounts: {}, days: {}, certs: {}, settingsH: '', lastSync: 0 }
export const saveMeta = (uid, m) => idbSet(META + ':' + uid, m)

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

async function pullAll(table) {
  const rows = []; let from = 0
  for (;;) {
    const { data, error } = await sb.from(table).select('id,data,deleted,updated_at').range(from, from + 999)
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

// Two-way merge of one collection. Local edits since last sync win; otherwise the newer cloud row wins.
export function mergeCollection(local, remote, metaMap, now = Date.now()) {
  const byId = new Map(local.map(x => [x.id, x])), result = new Map(byId), toPush = [], nextMeta = { ...metaMap }
  const remoteIds = new Set()
  for (const r of remote) {
    remoteIds.add(r.id)
    const l = byId.get(r.id), m = metaMap[r.id], ru = Date.parse(r.updated_at)
    const localDirty = l ? (!m || hashOf(l) !== m.h) : (m && !m.del ? true /* deleted locally after last sync */ : false)
    if (localDirty) {
      if (l) { toPush.push({ id: l.id, data: strip(l), deleted: false }); nextMeta[l.id] = { h: hashOf(l), u: now } }
      else { toPush.push({ id: r.id, data: r.data, deleted: true }); nextMeta[r.id] = { h: '', u: now, del: true } }
    } else if (r.deleted) { result.delete(r.id); nextMeta[r.id] = { h: '', u: ru, del: true } }
    else { const merged = { ...r.data, img: l && l.imgPath === r.data.imgPath ? l.img : '' }; result.set(r.id, merged); nextMeta[r.id] = { h: hashOf(merged), u: ru } }
  }
  for (const l of local) if (!remoteIds.has(l.id)) { toPush.push({ id: l.id, data: strip(l), deleted: false }); nextMeta[l.id] = { h: hashOf(l), u: now } }
  return { list: [...result.values()], toPush, meta: nextMeta }
}

// Incremental push after local edits: compare against meta, push changes and deletions
export function diffCollection(local, metaMap, now = Date.now()) {
  const toPush = [], nextMeta = { ...metaMap }, ids = new Set(local.map(x => x.id))
  for (const l of local) { const h = hashOf(l); if (!metaMap[l.id] || metaMap[l.id].h !== h || metaMap[l.id].del) { toPush.push({ id: l.id, data: strip(l), deleted: false }); nextMeta[l.id] = { h, u: now } } }
  for (const [id, m] of Object.entries(metaMap)) if (!m.del && !ids.has(id)) { toPush.push({ id, data: {}, deleted: true }); nextMeta[id] = { h: '', u: now, del: true } }
  return { toPush, meta: nextMeta }
}

export const COLLECTIONS = ['trades', 'accounts', 'days', 'certs']

// cols: { trades: [...], accounts: [...], days: [...] }
export async function fullSync(uid, cols, settings) {
  const meta = await loadMeta(uid)
  const remote = await Promise.all(COLLECTIONS.map(pullAll))
  const rs = await sb.from('settings').select('data,updated_at').maybeSingle()
  if (rs.error) throw rs.error
  const out = {}, nextMeta = { settingsH: '', lastSync: Date.now() }
  const stamp = new Date().toISOString()
  for (let i = 0; i < COLLECTIONS.length; i++) {
    const c = COLLECTIONS[i], M = mergeCollection(cols[c] || [], remote[i], meta[c] || {})
    await upsert(c, M.toPush.map(r => ({ ...r, user_id: uid, updated_at: stamp })))
    out[c] = M.list; nextMeta[c] = M.meta
  }
  let s = settings
  const sh = JSON.stringify(settings)
  if (rs.data && (meta.settingsH === sh || !meta.settingsH)) s = { ...settings, ...rs.data.data }          // cloud settings win unless edited locally
  else { const { error } = await sb.from('settings').upsert({ user_id: uid, data: settings, updated_at: stamp }); if (error) throw error }
  nextMeta.settingsH = JSON.stringify(s)
  await saveMeta(uid, nextMeta)
  return { ...out, settings: s }
}

export async function pushChanges(uid, cols, settings) {
  const meta = await loadMeta(uid)
  const stamp = new Date().toISOString(), nextMeta = { lastSync: Date.now() }
  let n = 0
  for (const c of COLLECTIONS) {
    const D = diffCollection(cols[c] || [], meta[c] || {})
    if (D.toPush.length) await upsert(c, D.toPush.map(r => ({ ...r, user_id: uid, updated_at: stamp })))
    if (c === 'trades' || c === 'certs') { const gone = D.toPush.filter(r => r.deleted).map(r => `${uid}/${r.id}.jpg`); if (gone.length) sb.storage.from(BUCKET).remove(gone).catch(() => {}) }
    nextMeta[c] = D.meta; n += D.toPush.length
  }
  const sh = JSON.stringify(settings)
  if (sh !== meta.settingsH) { const { error } = await sb.from('settings').upsert({ user_id: uid, data: settings, updated_at: stamp }); if (error) throw error }
  nextMeta.settingsH = sh
  await saveMeta(uid, nextMeta)
  return n
}
