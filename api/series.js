// History of a US release: first-print values with their release dates (FRED API, needs FRED_API_KEY),
// plus how EURUSD / Gold / Nasdaq moved in the hour after each release (Yahoo 60-minute bars, ~2 years).
// GET /api/series?t=<ForexFactory title>
const MAP = [
  [/non-farm employment change/i, 'PAYEMS', 'chg', 'K', '08:30'],
  [/unemployment rate/i, 'UNRATE', 'lin', '%', '08:30'],
  [/average hourly earnings/i, 'CES0500000003', 'pch', '%', '08:30'],
  [/core cpi m\/m/i, 'CPILFESL', 'pch', '%', '08:30'], [/core cpi y\/y/i, 'CPILFESL', 'pc1', '%', '08:30'],
  [/^cpi m\/m/i, 'CPIAUCSL', 'pch', '%', '08:30'], [/^cpi y\/y/i, 'CPIAUCSL', 'pc1', '%', '08:30'],
  [/^ppi m\/m/i, 'PPIFIS', 'pch', '%', '08:30'], [/core ppi m\/m/i, 'PPIFES', 'pch', '%', '08:30'],
  [/core pce price index m\/m/i, 'PCEPILFE', 'pch', '%', '08:30'], [/^pce price index m\/m/i, 'PCEPI', 'pch', '%', '08:30'],
  [/core retail sales m\/m/i, 'RSFSXMV', 'pch', '%', '08:30'], [/^retail sales m\/m/i, 'RSAFS', 'pch', '%', '08:30'],
  [/unemployment claims/i, 'ICSA', 'lin', 'K', '08:30'],
  [/jolts job openings/i, 'JTSJOL', 'lin', 'M', '10:00'],
  [/gdp q\/q/i, 'A191RL1Q225SBEA', 'lin', '%', '08:30'],
  [/federal funds rate/i, 'DFEDTARU', 'lin', '%', '14:00'],
  [/uom consumer sentiment/i, 'UMCSENT', 'lin', '', '10:00'],
  [/durable goods orders m\/m/i, 'DGORDER', 'pch', '%', '08:30'],
  [/building permits/i, 'PERMIT', 'lin', 'M', '08:30'], [/housing starts/i, 'HOUST', 'lin', 'M', '08:30'],
]
const SYMS = { EURUSD: 'EURUSD=X', XAUUSD: 'GC=F', NQ: 'NQ=F' }

// ET wall-clock → UTC ms (handles daylight saving)
function etToUtc(date, hm) {
  const [y, m, d] = date.split('-').map(Number), [H, M] = hm.split(':').map(Number)
  const guess = Date.UTC(y, m - 1, d, H + 5, M)
  const off = new Date(guess).toLocaleString('en-US', { timeZone: 'America/New_York', hour: '2-digit', hour12: false })
  return guess - ((+off % 24) - H) * 36e5
}

async function bars(sym) {
  try {
    const r = await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?interval=60m&range=730d`, { headers: { 'user-agent': 'Mozilla/5.0' } })
    const x = (await r.json()).chart?.result?.[0]; if (!x?.timestamp) return []
    const c = x.indicators.quote[0].close; return x.timestamp.map((t, i) => [t * 1000, c[i]]).filter(b => b[1] != null)
  } catch { return [] }
}
// bars are stamped with their start; a bar's close is known one hour later
const move = (b, t) => { if (!b.length || t < b[0][0]) return null; const pre = b.filter(x => x[0] + 36e5 <= t).pop(), post = b.find(x => x[0] + 36e5 >= t + 60 * 6e4); return pre && post && post[0] - t < 3 * 36e5 ? +((post[1] - pre[1]) / pre[1] * 100).toFixed(3) : null }

export default async function handler(req, res) {
  const t = String(req.query.t || ''), m = MAP.find(([re]) => re.test(t))
  if (!m) return res.status(200).json({ supported: false })
  const key = process.env.FRED_API_KEY
  if (!key) return res.status(200).json({ supported: true, needKey: true })
  const [, id, units, unit, hm] = m
  const F = q => fetch(`https://api.stlouisfed.org/fred/series/observations?series_id=${id}&api_key=${key}&file_type=json&${q}`).then(r => r.ok ? r.json() : Promise.reject(r.status))
  // 1) release date of every observation = when it first appeared (initial release, plain levels)
  let first
  try { first = await F(`output_type=4&realtime_start=1776-07-04&realtime_end=9999-12-31&observation_start=${new Date(Date.now() - 3.2 * 365 * 864e5).toISOString().slice(0, 10)}`) } catch (e) { return res.status(502).json({ error: 'fred ' + e }) }
  const scale = id === 'ICSA' ? 1e-3 : unit === 'M' ? 1e-3 : 1
  const seen = new Set()
  let rel = (first.observations || []).filter(o => o.value !== '.').map(o => ({ period: o.date, released: o.realtime_start, v: +o.value }))
    .sort((a, b) => a.released.localeCompare(b.released)).filter(x => !seen.has(x.released) && seen.add(x.released)).slice(-24)
  // 2) changes and % changes: take the value exactly as it was published that day (first print), not today's revision
  if (units !== 'lin') {
    const out = []
    for (let i = 0; i < rel.length; i += 6) out.push(...await Promise.all(rel.slice(i, i + 6).map(x => F(`units=${units}&realtime_start=${x.released}&realtime_end=${x.released}&observation_start=${x.period}&observation_end=${x.period}`).then(j => j.observations?.[0]?.value).catch(() => null))))
    rel = rel.map((x, i) => ({ ...x, v: out[i] == null || out[i] === '.' ? null : +out[i] }))
  }
  rel = rel.map(x => ({ ...x, v: x.v == null ? null : +(x.v * (units === 'lin' || units === 'chg' ? scale : 1)).toFixed(3) }))
  const B = Object.fromEntries(await Promise.all(Object.entries(SYMS).map(async ([k, s]) => [k, await bars(s)])))
  for (const x of rel) { x.at = new Date(etToUtc(x.released, hm)).toISOString(); x.mv = Object.fromEntries(Object.keys(SYMS).map(k => [k, move(B[k], Date.parse(x.at))])) }
  res.setHeader('Cache-Control', 's-maxage=21600, stale-while-revalidate=86400')
  res.status(200).json({ supported: true, id, unit, units, rel })
}
