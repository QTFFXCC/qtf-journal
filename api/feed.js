// Market-data feed for the strategy lab (owner only). Source: Dukascopy 1-minute candles, free, no key.
//   GET  /api/feed?cron=1   — Vercel Cron (Authorization: Bearer $CRON_SECRET): append the days since the last stored one
//   POST /api/feed {sym, from, to}  — backfill up to 31 days per call (Authorization: Bearer <owner's Supabase access token>)
//   GET  /api/feed?status=1 — the owner: what is stored per feed (same auth as POST)
import { day, FEEDS } from './_dukascopy.js'
import { packDays, tradingDay, ymd } from '../src/stratEngine.js'
import { SB, KEY } from './_ai.js'

export const config = { maxDuration: 60 }
const OWNER = 'qtf52219@gmail.com', AUTO = ['XAUUSD', 'USA100', 'XAGUSD'], DAY = 86400000

async function rpc(action, p) {
  const r = await fetch(`${SB}/rest/v1/rpc/strat_feed`, { method: 'POST', headers: { apikey: KEY, authorization: 'Bearer ' + KEY, 'content-type': 'application/json' }, body: JSON.stringify({ p_secret: process.env.NOTIFY_SECRET, p_action: action, p }) })
  if (!r.ok) throw new Error(`strat_feed ${action}: ${r.status} ${(await r.text()).slice(0, 160)}`)
  return r.json()
}
async function isOwner(req) {
  const tok = (req.headers.authorization || '').replace(/^Bearer\s+/i, ''); if (!tok) return false
  const r = await fetch(`${SB}/auth/v1/user`, { headers: { apikey: KEY, authorization: 'Bearer ' + tok } }); if (!r.ok) return false
  const u = await r.json(); return (u.email || '').toLowerCase() === OWNER
}
const utcDay = s => new Date(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)))

// fetch UTC days [from-1 … to] (a trading day starts 18:00 NY the evening before), keep only finished trading days in [from, to]
async function pull(sym, from, to) {
  const start = utcDay(from).getTime() - DAY, end = utcDay(to).getTime(), days = []
  for (let t = start; t <= end; t += DAY) { const wd = new Date(t).getUTCDay(); if (wd !== 6) days.push(new Date(t)) }   // no Saturday sessions
  const bars = []
  for (let i = 0; i < days.length; i += 6) (await Promise.all(days.slice(i, i + 6).map(d => day(sym, d)))).forEach(b => { for (const x of b) bars.push(x) })
  bars.sort((a, b) => a[0] - b[0])
  const today = tradingDay(Date.now())
  const rows = packDays(bars, sym).filter(r => r.d >= from && r.d <= to && r.d < today && r.n >= 60)
  return { rows, bars: rows.reduce((a, r) => a + r.n, 0) }
}
async function store(sym, rows) { for (let i = 0; i < rows.length; i += 40) await rpc('put', { sym, tf: 1, rows: rows.slice(i, i + 40) }) }

export default async function handler(req, res) {
  res.setHeader('cache-control', 'no-store')
  try {
    if (req.method === 'GET' && req.query?.cron) {
      if (!process.env.CRON_SECRET || req.headers.authorization !== `Bearer ${process.env.CRON_SECRET}`) return res.status(401).json({ error: 'unauthorized' })
      const out = {}, yesterday = ymd(Date.now() - DAY)
      for (const sym of AUTO) {
        try { const last = await rpc('last', { sym, tf: 1 })
          const from = last ? ymd(utcDay(last).getTime() + DAY) : ymd(Date.now() - 14 * DAY), capped = from < ymd(Date.now() - 20 * DAY) ? ymd(Date.now() - 20 * DAY) : from
          if (capped > yesterday) { out[sym] = { upToDate: true, last }; continue }
          const r = await pull(sym, capped, yesterday); await store(sym, r.rows); out[sym] = { added: r.rows.length, bars: r.bars, from: capped }
        } catch (e) { out[sym] = { error: e.message } }
      }
      console.log('feed cron', JSON.stringify(out)); return res.status(200).json(out)
    }
    if (!(await isOwner(req))) return res.status(401).json({ error: 'owner only' })
    if (req.method === 'GET' && req.query?.status) {
      const out = {}; for (const sym of Object.keys(FEEDS)) out[sym] = await rpc('last', { sym, tf: 1 }); return res.status(200).json({ feeds: Object.keys(FEEDS), auto: AUTO, last: out })
    }
    if (req.method === 'POST') {
      let b = req.body; if (typeof b === 'string') b = JSON.parse(b || '{}')
      const sym = String(b.sym || ''), from = String(b.from || ''), to0 = String(b.to || '')
      if (!FEEDS[sym] || !/^\d{4}-\d\d-\d\d$/.test(from) || !/^\d{4}-\d\d-\d\d$/.test(to0)) return res.status(400).json({ error: 'sym, from, to (YYYY-MM-DD) required' })
      const lim = ymd(utcDay(from).getTime() + 30 * DAY), to = to0 < lim ? to0 : lim
      const r = await pull(sym, from, to); await store(sym, r.rows)
      return res.status(200).json({ sym, from, to, days: r.rows.length, bars: r.bars, next: to < to0 ? ymd(utcDay(to).getTime() + DAY) : null })
    }
    return res.status(405).json({ error: 'method not allowed' })
  } catch (e) { console.error('feed', e); return res.status(e.blocked ? 503 : 500).json({ error: e.message }) }
}
