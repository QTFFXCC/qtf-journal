// Minimal Dukascopy client: one JSON request per instrument per UTC day of 1-minute candles (bid side).
// Format reverse-engineered by the open-source dukascopy-node project: base candle + integer deltas in price units.
const ROOT = 'https://jetta.dukascopy.com/v1', REF = 'https://chart.dukascopy.com'
export const FEEDS = { XAUUSD: 'XAU-USD', XAGUSD: 'XAG-USD', USA100: 'USATECH.IDX-USD', USA500: 'USA500.IDX-USD' }

export async function day(sym, date, side = 'BID') {           // date: Date (UTC day) → [[ms,o,h,l,c,v], …] without flat gap-fill bars
  const code = FEEDS[sym]; if (!code) throw new Error('unknown feed ' + sym)
  const url = `${ROOT}/candles/minute/${code}/${side}/${date.getUTCFullYear()}/${date.getUTCMonth() + 1}/${date.getUTCDate()}`
  const r = await fetch(url, { headers: { referer: REF, origin: REF, accept: 'application/json', 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36' } })
  const waf = r.headers.get('x-amzn-waf-action')
  if (waf || r.status === 202 || r.status === 403) throw Object.assign(new Error(`dukascopy blocked (${r.status}${waf ? ', waf ' + waf : ''})`), { blocked: true })
  if (r.status === 404) return []
  if (!r.ok) throw new Error(`dukascopy HTTP ${r.status}`)
  if (!(r.headers.get('content-type') || '').includes('json')) throw Object.assign(new Error('dukascopy returned non-JSON (likely a bot check)'), { blocked: true })
  const d = await r.json()
  if (!d || !Array.isArray(d.times) || !d.times.length) return []
  const m = d.multiplier, dec = Math.max(0, -Math.floor(Math.log10(m) + 1e-9)), px = u => +(u * m).toFixed(dec)
  let t = d.timestamp, o = Math.round(d.open / m), h = Math.round(d.high / m), l = Math.round(d.low / m), c = Math.round(d.close / m)
  const out = []
  for (let i = 0; i < d.times.length; i++) {
    t += d.times[i] * d.shift; o += d.opens[i]; h += d.highs[i]; l += d.lows[i]; c += d.closes[i]
    out.push([t, px(o), px(h), px(l), px(c), Math.round(d.volumes?.[i] || 0)])
  }
  return out
}
