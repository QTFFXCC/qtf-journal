// Precomputed market statistics for the strategy lab (owner only), stored in strat_stats so the page opens instantly.
//   GET  /api/stats?cron=1&sym=USA100   — Vercel Cron (Authorization: Bearer $CRON_SECRET), nightly after the bar feed
//   POST /api/stats {sym}               — recompute now (Authorization: Bearer <owner's Supabase access token>)
import { buildSnapshots, halfYears, pool, seriesFromRows } from '../src/stratEngine.js'
import { SB, KEY } from './_ai.js'

export const config = { maxDuration: 60 }
const OWNER = 'qtf52219@gmail.com'
async function rpc(action, p, retry = 1) {
  const r = await fetch(`${SB}/rest/v1/rpc/strat_feed`, { method: 'POST', headers: { apikey: KEY, authorization: 'Bearer ' + KEY, 'content-type': 'application/json' }, body: JSON.stringify({ p_secret: process.env.NOTIFY_SECRET, p_action: action, p }) })
  if (!r.ok) { const t = await r.text(); if (retry && t.includes('57014')) return rpc(action, p, retry - 1); throw new Error(`strat_feed ${action}: ${r.status} ${t.slice(0, 160)}`) }
  return r.json()
}
async function isOwner(req) {
  const tok = (req.headers.authorization || '').replace(/^Bearer\s+/i, ''); if (!tok) return false
  const r = await fetch(`${SB}/auth/v1/user`, { headers: { apikey: KEY, authorization: 'Bearer ' + tok } }); if (!r.ok) return false
  return ((await r.json()).email || '').toLowerCase() === OWNER
}
export async function recompute(sym) {
  const t0 = Date.now(), rg = await rpc('range', { sym, tf: 1 }); if (!rg?.from) throw new Error('no bars for ' + sym)
  const parts = await pool(halfYears(rg.from, rg.to), ([f, t]) => rpc('bars', { sym, tf: 1, from: f, to: t }))
  const S = seriesFromRows(parts.flat(), sym), t1 = Date.now(), snaps = buildSnapshots(S), t2 = Date.now()
  for (let i = 0; i < snaps.length; i += 4) await rpc('stats_put', { sym, rows: snaps.slice(i, i + 4) })
  return { sym, snapshots: snaps.length, loadMs: t1 - t0, computeMs: t2 - t1, saveMs: Date.now() - t2 }
}
export default async function handler(req, res) {
  res.setHeader('cache-control', 'no-store')
  try {
    let sym = req.query?.sym
    if (req.method === 'GET' && req.query?.cron) {
      if (!process.env.CRON_SECRET || req.headers.authorization !== `Bearer ${process.env.CRON_SECRET}`) return res.status(401).json({ error: 'unauthorized' })
    } else {
      if (!(await isOwner(req))) return res.status(401).json({ error: 'owner only' })
      if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' })
      let b = req.body; if (typeof b === 'string') b = JSON.parse(b || '{}'); sym = b?.sym
    }
    if (!/^[A-Z0-9.]{2,12}$/.test(String(sym || ''))) return res.status(400).json({ error: 'sym required' })
    const out = await recompute(sym); console.log('stats', JSON.stringify(out)); return res.status(200).json(out)
  } catch (e) { console.error('stats', e); return res.status(500).json({ error: e.message }) }
}
