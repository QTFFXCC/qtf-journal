// edgeful proxy — the API key never leaves the server.
// Guard rails (so the plan limits can't be eaten):
//  • only signed-in admins and mentors (checked in the database by edgeful_begin)
//  • only whitelisted reports, tickers and lookbacks — nothing free-form reaches edgeful
//  • shared 12-hour cache: the same question costs one call per day for everyone
//  • de-duplication: while a call is running, identical requests get "busy" instead of a second call
//  • budgets: 300 calls/hour for the whole site, 40/hour and 250/day per person (edgeful allows 1,500/hour)
//  • a failed call is remembered for 10 minutes and never retried automatically; a 429 pauses everything
// POST /api/edgeful  { report, ticker, months }   Authorization: Bearer <supabase access token>
const SB = 'https://nyyidbwfxzvfnxghgpdf.supabase.co', KEY = 'sb_publishable_xjeRDm_pFePNGbaGdzlh6w_y3K3YZpF'
const R = (kind, extra = {}) => ({ kind, ...extra })
export const REPORTS = {
  'gap-fill-standard': R('report_calculation'), 'gap-fill-by-weekday': R('report_calculation'), 'gap-fill-by-size': R('report_calculation'),
  'initial-balance-breakout-standard': R('intraday_calculation', { session: true, q: { ib_period: '60min', timeframe: '5min', breakout_criteria: 'wick' } }),
  'opening-range-breakout-standard': R('intraday_calculation', { session: true }),
  'overnight-range-breakout-standard': R('intraday_calculation', { session: true }),
  'ICT-opening-retracement-standard': R('intraday_calculation', { session: true }),
  'adr-average-daily-range-standard': R('report_calculation'), 'previous-days-range-standard': R('report_calculation'),
  'green-and-red-days-by-weekday-standard': R('report_calculation'), 'performance-by-weekday-standard': R('report_calculation'),
  'cpi-reaction-standard': R('report_calculation'), 'cpi-performance-standard': R('report_calculation'),
  'fomc-performance-standard': R('report_calculation'), 'nfp-performance-standard': R('report_calculation'),
}
export const TICKERS = { NQ: 'futures', ES: 'futures', YM: 'futures', RTY: 'futures', GC: 'futures', SI: 'futures', CL: 'futures', EURUSD: 'forex', GBPUSD: 'forex', BTCUSD: 'crypto' }
const MONTHS = [3, 6, 12, 24, 60, 96]
const SESSION = { futures: ['09:30:00', '16:00:00'], forex: ['08:00:00', '17:00:00'], crypto: ['09:30:00', '16:00:00'] }

const rpc = (fn, body, token) => fetch(`${SB}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: KEY, authorization: 'Bearer ' + (token || KEY), 'content-type': 'application/json' }, body: JSON.stringify(body) })
const ymdNY = d => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(d)

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' })
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '')
  const { report, ticker, months } = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {})
  const spec = REPORTS[report], market = TICKERS[ticker], m = +months
  if (!token) return res.status(401).json({ error: 'sign in' })
  if (!spec || !market || !MONTHS.includes(m)) return res.status(400).json({ error: 'not allowed' })
  if (!process.env.EDGEFUL_API_KEY || !process.env.EDGEFUL_GATE_SECRET) return res.status(503).json({ error: 'edgeful is not connected yet' })

  const end = new Date(Date.now() - 864e5), start = new Date(end); start.setMonth(start.getMonth() - m)
  const q = { start_date: ymdNY(start), end_date: ymdNY(end), timezone: 'America/New_York', ...(spec.q || {}) }
  if (spec.session) [q.start_time, q.end_time] = SESSION[market]
  const key = [report, market, ticker, q.start_date, q.end_date].join('|')

  // 1) ask the database whether this call may go out
  let gate
  try { const r = await rpc('edgeful_begin', { p_secret: process.env.EDGEFUL_GATE_SECRET, p_key: key }, token); gate = await r.json(); if (!r.ok) return res.status(r.status === 401 ? 401 : 403).json({ error: 'not allowed' }) }
  catch { return res.status(503).json({ error: 'guard unavailable' }) }
  if (gate.deny) return res.status(403).json({ error: 'admins and mentors only' })
  if (gate.cached) return res.status(200).json({ ...gate.cached, cached: true, at: gate.at })
  if (gate.busy) return res.status(202).json({ busy: true })
  if (gate.error) return res.status(502).json({ error: gate.error, cooldown: true })
  if (gate.limited) return res.status(429).json({ limited: gate.limited, until: gate.until || null })
  if (!gate.go) return res.status(503).json({ error: 'guard said no' })

  // 2) one call to edgeful, no retries
  let data = null, err = null, pause = 0
  const ac = new AbortController(), timer = setTimeout(() => ac.abort(), 25000)
  try {
    const url = `https://api.edgeful.com/${spec.kind}/${report}/${market}/${ticker}?` + new URLSearchParams(q)
    const r = await fetch(url, { headers: { authorization: 'Bearer ' + process.env.EDGEFUL_API_KEY }, signal: ac.signal })
    const body = await r.json().catch(() => null)
    if (r.status === 429) { err = 'edgeful rate limit'; pause = Math.max(60, +(body?.retry_after_seconds || r.headers.get('retry-after') || 300)) }
    else if (!r.ok) err = `edgeful ${r.status}${body?.detail ? ': ' + (typeof body.detail === 'string' ? body.detail : JSON.stringify(body.detail)).slice(0, 160) : ''}`
    else {
      // keep up to 400 most recent day rows for the charts, without ids, short strings only
      const rows = (Array.isArray(body?.detailed) ? body.detailed : []).map(r => Object.fromEntries(Object.entries(r || {}).filter(([k, v]) => !/instrument_id|contract/i.test(k) && (typeof v !== 'string' || v.length < 40) && typeof v !== 'object')))
      data = { report, ticker, market, startDate: body?.startDate || q.start_date, endDate: body?.endDate || q.end_date, summary: body?.summary ?? null, rows: rows.slice(-400), recent: rows.slice(-15), days: rows.length, notice: body?.accessNotice || null }
    }
  } catch (e) { err = e?.name === 'AbortError' ? 'edgeful timed out' : 'edgeful unreachable' }
  clearTimeout(timer)

  // 3) remember the outcome (success for 12 h, failure for 10 min)
  await rpc('edgeful_finish', { p_secret: process.env.EDGEFUL_GATE_SECRET, p_key: key, p_data: data, p_err: err, p_pause_sec: pause }).catch(() => {})
  if (err) return res.status(pause ? 429 : 502).json({ error: err, ...(pause ? { limited: 'paused' } : {}) })
  return res.status(200).json({ ...data, cached: false, at: new Date().toISOString() })
}
