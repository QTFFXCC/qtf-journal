import { useEffect, useState } from 'react'
import { sb } from './cloud'

// edgeful market statistics — admins and mentors only.
// Calls go out only when you press a button; nothing loads or retries by itself.
// Answers are cached here (this tab) and on the server (12 h, shared), so repeating a question is free.
export const EDGE_TICKERS = ['NQ', 'ES', 'GC', 'SI', 'CL', 'YM', 'RTY', 'EURUSD', 'GBPUSD', 'BTCUSD']
export const EDGE_MONTHS = [[6, '6M'], [12, '1Y'], [24, '2Y'], [60, '5Y'], [96, '8Y']]
export const EDGE_REPORTS = [
  ['gap-fill-standard', 'Gap fill'], ['initial-balance-breakout-standard', 'Initial balance (60m)'], ['opening-range-breakout-standard', 'Opening range breakout'],
  ['adr-average-daily-range-standard', 'ADR'], ['previous-days-range-standard', 'Previous day range'], ['overnight-range-breakout-standard', 'Overnight range'],
  ['ICT-opening-retracement-standard', 'ICT opening retracement'], ['gap-fill-by-weekday', 'Gap fill by weekday'], ['green-and-red-days-by-weekday-standard', 'Green / red days by weekday'],
  ['cpi-reaction-standard', 'CPI reaction'], ['fomc-performance-standard', 'FOMC performance'], ['nfp-performance-standard', 'NFP performance'],
]
const PACK = ['gap-fill-standard', 'initial-balance-breakout-standard', 'opening-range-breakout-standard', 'adr-average-daily-range-standard']
export const isStaff = role => role === 'admin' || role === 'mentor'

const memo = new Map(), inflight = new Map()
export async function edgeCall(report, ticker, months) {
  const k = `${report}|${ticker}|${months}`
  if (memo.has(k)) return memo.get(k)
  if (inflight.has(k)) return inflight.get(k)            // same question already on its way — share it
  const p = (async () => {
    const { data } = await sb.auth.getSession(); const tok = data?.session?.access_token
    if (!tok) return { error: 'Sign in first.' }
    let r, j
    try { r = await fetch('/api/edgeful', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + tok }, body: JSON.stringify({ report, ticker, months }) }); j = await r.json().catch(() => ({})) }
    catch { return { error: 'No connection.' } }
    if (r.ok && j.summary !== undefined) { memo.set(k, j); return j }
    if (r.status === 202) return { error: 'Someone just asked the same — press again in a minute.' }
    if (r.status === 429) return { error: j.limited === 'paused' ? `edgeful asked to slow down — paused${j.until ? ' until ' + new Date(j.until).toLocaleTimeString() : ''}.` : j.limited === 'user_hour' ? 'Your hourly limit is used up (40/hour).' : j.limited === 'user_day' ? 'Your daily limit is used up (250/day).' : 'The site’s hourly limit is used up — try later.' }
    if (r.status === 403) return { error: 'Only admins and mentors can request edgeful data.' }
    return { error: j.error ? `${j.error}${j.cooldown ? ' (will be retried no sooner than in 10 min)' : ''}` : 'Something went wrong.' }
  })().finally(() => inflight.delete(k))
  inflight.set(k, p); return p
}

const pretty = s => String(s).replace(/_/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase()
function Summary({ s }) {
  if (Array.isArray(s) && s.length && s[0] && 'category' in s[0]) return <div className="eg-rows">{s.map((x, i) => <div key={i} className="eg-row">
    <span>{x.category}</span><i className="eg-bar"><em style={{ width: Math.max(0, Math.min(100, +x.percentage || 0)) + '%' }} /></i><b>{x.percentage != null ? Math.round(x.percentage) + '%' : '—'}</b><small>{x.frequency ?? ''}</small></div>)}</div>
  if (Array.isArray(s)) return <div className="eg-kv">{s.slice(0, 20).map((x, i) => <div key={i}>{typeof x === 'object' ? Object.entries(x).map(([k, v]) => <span key={k}><small>{pretty(k)}</small> {typeof v === 'number' ? +v.toFixed(2) : String(v)} </span>) : String(x)}</div>)}</div>
  if (s && typeof s === 'object') return <div className="eg-kv">{Object.entries(s).slice(0, 24).map(([k, v]) => <div key={k}><small>{pretty(k)}</small><b>{typeof v === 'number' ? +v.toFixed(2) : typeof v === 'object' ? JSON.stringify(v).slice(0, 80) : String(v)}</b></div>)}</div>
  return <div className="note">No summary in this report.</div>
}

export function EdgeCard({ d, title }) {
  const [open, setOpen] = useState(false)
  return <div className="card eg-card">
    <div className="eg-h"><b>{title}</b><span>{d.ticker} · {d.startDate} → {d.endDate} · {d.days} days{d.cached ? ' · cached' : ''}</span></div>
    {d.notice && <div className="note">{typeof d.notice === 'string' ? d.notice : 'Some rows are hidden by the plan.'}</div>}
    <Summary s={d.summary} />
    {d.recent?.length > 0 && <><button className="more-btn" onClick={() => setOpen(!open)}><span>{open ? '− Hide last days' : '+ Last days'}</span></button>
      {open && <div className="eg-recent">{d.recent.slice().reverse().map((r, i) => <div key={i}>{Object.entries(r).filter(([k]) => !/instrument_id|contract/.test(k)).map(([k, v]) => <span key={k}><small>{pretty(k)}</small> {String(v)}</span>)}</div>)}</div>}</>}
  </div>
}

export default function EdgeStats({ role }) {
  const [ticker, setTicker] = useState('NQ'), [months, setMonths] = useState(24), [report, setReport] = useState('gap-fill-standard')
  const [res, setRes] = useState({}), [busy, setBusy] = useState(false), [st, setSt] = useState(null)
  const refreshStatus = () => Promise.resolve(sb.rpc('edgeful_status')).then(({ data }) => setSt(data)).catch(() => {})
  useEffect(() => { if (isStaff(role)) refreshStatus() }, [role])
  if (!isStaff(role)) return null
  const run = async list => {
    if (busy) return; setBusy(true)
    for (const rep of list) {                               // one after another, never in parallel
      const k = `${rep}|${ticker}|${months}`
      setRes(p => ({ ...p, [k]: { loading: true } }))
      const d = await edgeCall(rep, ticker, months)
      setRes(p => ({ ...p, [k]: d }))
      if (d.error && /limit|paused/.test(d.error)) break     // stop the pack as soon as a limit is hit
    }
    setBusy(false); refreshStatus()
  }
  const shown = Object.entries(res).filter(([k]) => k.endsWith(`|${ticker}|${months}`))
  return <div className="svc-hb eg">
    <h3>Market statistics · edgeful</h3>
    <div className="card eg-ctl">
      <div className="eg-line"><label>Ticker</label><div className="quick-t">{EDGE_TICKERS.map(t => <button key={t} type="button" className={'qt' + (ticker === t ? ' on' : '')} onClick={() => setTicker(t)}>{t}</button>)}</div></div>
      <div className="eg-line"><label>History</label><div className="quick-t">{EDGE_MONTHS.map(([m, l]) => <button key={m} type="button" className={'qt' + (months === m ? ' on' : '')} onClick={() => setMonths(m)}>{l}</button>)}</div></div>
      <div className="eg-line"><label>Report</label><select className="sel" value={report} onChange={e => setReport(e.target.value)}>{EDGE_REPORTS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        <button className="btn sm primary" disabled={busy} onClick={() => run([report])}>{busy ? 'Loading…' : 'Load'}</button>
        <button className="btn sm" disabled={busy} onClick={() => run(PACK)} title="Gap fill, initial balance, opening range and ADR — 4 calls, one after another">Pre-session pack</button></div>
      <div className="note">Visible to admins and mentors only. Each new question is one edgeful call; the same question within 12 hours is free for everyone.{st && ` Used: you ${st.mine_hour}/40 this hour, ${st.mine_day}/250 today · site ${st.global_hour}/300 this hour.`}{st?.paused_until && new Date(st.paused_until) > new Date() && ` Paused by edgeful until ${new Date(st.paused_until).toLocaleTimeString()}.`}</div>
    </div>
    <div className="eg-grid">{shown.map(([k, d]) => { const name = EDGE_REPORTS.find(r => k.startsWith(r[0] + '|'))?.[1] || k
      return d.loading ? <div key={k} className="card eg-card"><b>{name}</b><div className="note">Loading…</div></div>
        : d.error ? <div key={k} className="card eg-card"><b>{name}</b><div className="note neg">{d.error}</div></div>
        : <EdgeCard key={k} d={d} title={name} /> })}</div>
  </div>
}
