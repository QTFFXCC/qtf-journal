// Economic calendar proxy.
//  • this week's and next week's events from the public ForexFactory feed (forecast, previous)
//  • actual values for fresh releases from the Myfxbook RSS feed, matched by time, country and words
//  • every event is archived in Supabase (econ_events), so past releases and their actuals build up a history
// Cached at the edge for 15 minutes.
const FEEDS = ['https://nfs.faireconomy.media/ff_calendar_thisweek.json', 'https://nfs.faireconomy.media/ff_calendar_nextweek.json']
const RSS = 'https://www.myfxbook.com/rss/forex-economic-calendar-events'
const SB = 'https://nyyidbwfxzvfnxghgpdf.supabase.co', KEY = 'sb_publishable_xjeRDm_pFePNGbaGdzlh6w_y3K3YZpF'
const COUNTRY = { 'united states': 'USD', 'euro area': 'EUR', 'eurozone': 'EUR', 'germany': 'EUR', 'france': 'EUR', 'italy': 'EUR', 'spain': 'EUR', 'united kingdom': 'GBP', 'japan': 'JPY', 'canada': 'CAD', 'australia': 'AUD', 'new zealand': 'NZD', 'switzerland': 'CHF', 'china': 'CNY' }
const STOP = new Set(['m/m', 'y/y', 'q/q', 'the', 'of', 'and', 'rate', 'index', 'final', 'prelim', 'flash', 'change', 's', 'sa', 'nsa', 'mom', 'yoy', 'qoq'])
const words = s => new Set(s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(w => w.length > 2 && !STOP.has(w)))
const ALIAS = [['non-farm employment change', 'nonfarm payrolls'], ['cpi', 'inflation rate'], ['unemployment claims', 'initial jobless claims'], ['federal funds rate', 'fed interest rate decision']]

async function actuals() {
  try {
    const r = await fetch(RSS, { headers: { 'user-agent': 'Mozilla/5.0 qtf-journal' } }); if (!r.ok) return []
    const x = await r.text(), out = []
    for (const m of x.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
      const it = m[1], title = (it.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || '', date = (it.match(/<pubDate>([\s\S]*?)<\/pubDate>/) || [])[1]
      const tds = [...it.matchAll(/<td>([\s\S]*?)<\/td>/g)].map(t => t[1].replace(/<[^>]+>/g, '').trim())
      const a = tds[4] || ''; if (!a || !date) continue
      const low = title.toLowerCase(), ctry = Object.keys(COUNTRY).find(k => low.startsWith(k))
      out.push({ at: new Date(date.replace(' GMT', ':00 GMT')).getTime(), c: ctry ? COUNTRY[ctry] : '', name: ctry ? title.slice(ctry.length).trim() : title, a })
    }
    return out
  } catch { return [] }
}

export default async function handler(req, res) {
  const out = []
  for (const url of FEEDS) {
    try {
      const r = await fetch(url, { headers: { 'user-agent': 'qtf-journal' } }); if (!r.ok) continue
      const list = await r.json()
      for (const e of Array.isArray(list) ? list : []) out.push({ t: e.title, c: e.country, at: e.date, i: e.impact, f: e.forecast || '', p: e.previous || '', a: '' })
    } catch { /* one feed failing is fine */ }
  }
  const seen = new Set(), events = out.filter(e => { const k = e.t + e.at; if (seen.has(k)) return false; seen.add(k); return true }).sort((a, b) => a.at.localeCompare(b.at))

  // actuals for fresh releases
  const act = await actuals()
  for (const e of events) {
    const t = new Date(e.at).getTime(); if (t > Date.now()) continue
    let name = e.t.toLowerCase(); for (const [ff, mf] of ALIAS) if (name.includes(ff)) name += ' ' + mf
    const W = words(name)
    const hit = act.filter(x => Math.abs(x.at - t) < 6e4 && (!x.c || x.c === e.c)).map(x => ({ x, s: [...words(x.name)].filter(w => W.has(w)).length })).sort((a, b) => b.s - a.s)[0]
    if (hit && hit.s > 0) e.a = hit.x.a
  }

  // archive (needs the ECON_SECRET env); then read back actuals we already know for past events of this week
  if (process.env.ECON_SECRET && events.length) {
    try {
      await fetch(`${SB}/rest/v1/rpc/econ_ingest`, { method: 'POST', headers: { apikey: KEY, 'content-type': 'application/json' }, body: JSON.stringify({ secret: process.env.ECON_SECRET, rows: events.filter(e => e.i !== 'Holiday') }) })
      const from = events[0].at, r = await fetch(`${SB}/rest/v1/econ_events?select=t,c,at,a&a=neq.&at=gte.${encodeURIComponent(from)}`, { headers: { apikey: KEY } })
      if (r.ok) { const known = await r.json(), m = new Map(known.map(k => [k.c + '|' + k.t + '|' + new Date(k.at).getTime(), k.a])); for (const e of events) if (!e.a) e.a = m.get(e.c + '|' + e.t + '|' + new Date(e.at).getTime()) || '' }
    } catch { /* archive is best-effort */ }
  }
  res.setHeader('Cache-Control', 's-maxage=900, stale-while-revalidate=1800')
  res.status(events.length ? 200 : 502).json({ events, at: new Date().toISOString() })
}
