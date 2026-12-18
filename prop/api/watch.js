// The rules robot. Supabase pg_cron calls it every 6 hours with the secret in x-watch-secret; this function never
// stores the secret, it only passes it back to the database, which checks it (prop_watch).
// For every page a firm lists in data.js: read it, keep its visible text, and when the text differs from the
// last confirmed one on two checks in a row, write a change (pairs before → after, added, removed).
import { FIRMS, CATALOG_FIRMS } from '../data.js'
import { pageText, diffText } from './_diff.js'

const SB = 'https://nyyidbwfxzvfnxghgpdf.supabase.co', KEY = 'sb_publishable_xjeRDm_pFePNGbaGdzlh6w_y3K3YZpF'
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'

const rpc = async (secret, action, p) => {
  const r = await fetch(`${SB}/rest/v1/rpc/prop_watch`, { method: 'POST', headers: { apikey: KEY, authorization: 'Bearer ' + KEY, 'content-type': 'application/json' }, body: JSON.stringify({ p_secret: secret, p_action: action, p: p || {} }) })
  const j = await r.json().catch(() => null)
  if (!r.ok) throw Object.assign(new Error('db ' + r.status), { status: r.status, body: j })
  return j
}

async function read(url) {
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), 12000)
  try {
    const r = await fetch(url, { signal: ac.signal, redirect: 'follow', headers: { 'user-agent': UA, accept: 'text/html,application/xhtml+xml', 'accept-language': 'en-US,en;q=0.9' } })
    if (!r.ok) return { status: r.status, err: 'HTTP ' + r.status }
    const text = pageText(await r.text())
    if (text.length < 200) return { status: r.status, err: 'page text too short (' + text.length + ' chars): rendered by script or blocked' }
    return { status: r.status, text }
  } catch (e) { return { status: 0, err: e.name === 'AbortError' ? 'timeout' : String(e.message || e).slice(0, 120) } }
  finally { clearTimeout(t) }
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  const secret = req.headers['x-watch-secret']
  if (!secret) return res.status(401).json({ error: 'unauthorized' })
  let state
  try { state = await rpc(secret, 'get') } catch (e) { return res.status(e.status === 400 ? 401 : 502).json({ error: 'unauthorized or db' }) }
  const prev = Object.fromEntries((state || []).map(x => [x.url, x]))
  // every firm: its rules pages where listed, else the program home pages; due = never read or read over 5.5 hours ago
  const seenUrl = new Set(), all = []
  for (const f of [...FIRMS, ...CATALOG_FIRMS]) {
    const list = f.watch?.length ? f.watch : f.programs.filter(p => p.site && p.offered !== false).map(p => ({ label: p.name, url: p.site }))
    for (const w of list) if (!seenUrl.has(w.url)) { seenUrl.add(w.url); all.push({ ...w, firm: f.name }) }
  }
  const checked = Object.fromEntries((state || []).map(x => [x.url, x.checked_at ? Date.parse(x.checked_at) : 0]))
  const pages = all.filter(p => !checked[p.url] || Date.now() - checked[p.url] > 5.5 * 3600e3).sort((a, b) => (checked[a.url] || 0) - (checked[b.url] || 0)).slice(0, 16)
  const log = []
  for (let i = 0; i < pages.length; i += 4) {
    await Promise.all(pages.slice(i, i + 4).map(async pg => {
      const got = await read(pg.url), was = prev[pg.url]
      const base = { url: pg.url, firm: pg.firm, label: pg.label, status: got.status, err: got.err || null }
      let put
      if (!got.text) put = { ...base, pending: was?.pending ?? null }
      else if (!was?.confirmed) put = { ...base, confirmed: got.text, pending: null }
      else if (got.text === was.confirmed) put = { ...base, pending: null }
      else if (got.text === was.pending) {
        const change = diffText(was.confirmed, got.text)
        put = { ...base, confirmed: got.text, pending: null, changed: !!change, ...(change ? { change } : {}) }
      } else put = { ...base, pending: got.text }
      try { await rpc(secret, 'put', put) } catch (e) { put.err = 'db ' + e.status }
      log.push({ url: pg.url, status: got.status, err: put.err, change: put.change?.kind || (put.pending ? 'pending' : null) })
    }))
  }
  console.log('watch', JSON.stringify(log))
  res.status(200).json({ ok: true, pages: log.length, total: all.length, log })
}
