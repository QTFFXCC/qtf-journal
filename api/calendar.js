// Economic calendar proxy: this week's and next week's events from the public ForexFactory feed,
// trimmed to what a futures trader needs. Cached at the edge for 30 minutes.
const FEEDS = ['https://nfs.faireconomy.media/ff_calendar_thisweek.json', 'https://nfs.faireconomy.media/ff_calendar_nextweek.json']

export default async function handler(req, res) {
  const out = []
  for (const url of FEEDS) {
    try {
      const r = await fetch(url, { headers: { 'user-agent': 'qtf-journal' } })
      if (!r.ok) continue
      const list = await r.json()
      for (const e of Array.isArray(list) ? list : []) {
        if (!['High', 'Medium', 'Holiday'].includes(e.impact)) continue
        if (!['USD', 'All'].includes(e.country) && e.impact !== 'High') continue
        out.push({ t: e.title, c: e.country, at: e.date, i: e.impact, f: e.forecast || '', p: e.previous || '' })
      }
    } catch { /* one feed failing is fine */ }
  }
  const seen = new Set(), events = out.filter(e => { const k = e.t + e.at; if (seen.has(k)) return false; seen.add(k); return true }).sort((a, b) => a.at.localeCompare(b.at))
  res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=3600')
  res.status(events.length ? 200 : 502).json({ events, at: new Date().toISOString() })
}
