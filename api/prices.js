// Price reaction around a release: 5-minute bars (1-hour for older dates) for EURUSD, Gold and Nasdaq futures
// from Yahoo Finance's public chart endpoint. GET /api/prices?at=ISO&before=30&after=120
const SYMS = { EURUSD: 'EURUSD=X', XAUUSD: 'GC=F', NQ: 'NQ=F' }
export default async function handler(req, res) {
  const at = Date.parse(req.query.at || ''), before = Math.min(240, +req.query.before || 30), after = Math.min(480, +req.query.after || 120)
  if (!at) return res.status(400).json({ error: 'at' })
  const age = (Date.now() - at) / 864e5, interval = age < 58 ? '5m' : age < 720 ? '60m' : null
  if (!interval) return res.status(200).json({ interval: null, series: {} })
  const p1 = Math.floor((at - before * 6e4) / 1000), p2 = Math.floor(Math.min(Date.now(), at + after * 6e4) / 1000)
  const series = {}
  await Promise.all(Object.entries(SYMS).map(async ([k, s]) => {
    try {
      const r = await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(s)}?interval=${interval}&period1=${p1}&period2=${p2}`, { headers: { 'user-agent': 'Mozilla/5.0' } })
      if (!r.ok) return
      const j = await r.json(), x = j.chart?.result?.[0]; if (!x?.timestamp) return
      const q = x.indicators.quote[0]
      series[k] = x.timestamp.map((t, i) => [t * 1000, q.open[i], q.high[i], q.low[i], q.close[i]]).filter(b => b[4] != null)
    } catch { /* skip */ }
  }))
  const done = Date.now() > at + after * 6e4 + 6e5
  res.setHeader('Cache-Control', done ? 's-maxage=604800' : 's-maxage=120')
  res.status(200).json({ interval, series })
}
