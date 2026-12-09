// USD exchange rates for the Money tracker (payouts in $ → your currency). Free source, cached for 12 hours.
const OK = new Set(['UZS', 'EUR', 'RUB', 'MYR', 'GBP', 'KZT'])
export default async function handler(req, res) {
  const to = String(req.query.to || '').toUpperCase()
  if (!OK.has(to)) return res.status(400).json({ error: 'currency' })
  try {
    const r = await fetch('https://open.er-api.com/v6/latest/USD'), j = await r.json()
    const rate = j?.rates?.[to]
    if (!rate) return res.status(502).json({ error: 'no rate' })
    res.setHeader('Cache-Control', 's-maxage=43200, stale-while-revalidate=86400')
    return res.status(200).json({ to, rate, at: j.time_last_update_utc || null })
  } catch { return res.status(502).json({ error: 'unreachable' }) }
}
