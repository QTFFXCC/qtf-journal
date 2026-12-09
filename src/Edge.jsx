import { useEffect, useState } from 'react'
import { sb } from './cloud'
import { StippleBars } from './Viz'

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

const pretty = s => String(s).replace(/_/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/(fomc|cpi|nfp|adr|atr|ib|orb)(performance|reaction|range|break)/gi, '$1 $2').replace(/\s+/g, ' ').trim().toLowerCase()
function Summary({ s }) {
  if (Array.isArray(s) && s.length && s[0] && 'category' in s[0]) return <div className="eg-list">{s.map((x, i) => <div key={i} className="eg-li"><div><span>{x.category}</span><b>{x.percentage != null ? Math.round(x.percentage) + '%' : '—'}</b><small>{x.frequency ?? ''}</small></div><i className="eg-bar"><Specks pct={+x.percentage || 0} h={8} /></i></div>)}</div>
  if (Array.isArray(s)) return <div className="eg-kv">{s.slice(0, 20).map((x, i) => <div key={i}>{typeof x === 'object' ? Object.entries(x).map(([k, v]) => <span key={k}><small>{pretty(k)}</small> {typeof v === 'number' ? +v.toFixed(2) : String(v)} </span>) : String(x)}</div>)}</div>
  if (s && typeof s === 'object') return <div className="eg-kv">{Object.entries(s).slice(0, 24).map(([k, v]) => <div key={k}><small>{pretty(k)}</small><b>{typeof v === 'number' ? (Number.isInteger(v) ? v : v.toFixed(2)) : typeof v === 'object' ? JSON.stringify(v).slice(0, 80) : String(v)}</b></div>)}</div>
  return <div className="note">No summary in this report.</div>
}

// ——— visuals ———
// summary rows like "gap up" + "gap up filled" + "gap up not filled" become one group with a split bar
function groups(sum) {
  if (!Array.isArray(sum) || !sum.length || !('category' in (sum[0] || {}))) return null
  const cats = sum.map(x => ({ c: String(x.category), f: +x.frequency || 0, p: +x.percentage || 0 })), used = new Set(), out = []
  for (const x of cats) {
    if (used.has(x.c)) continue
    const kids = cats.filter(y => y.c !== x.c && y.c.toLowerCase().startsWith(x.c.toLowerCase() + ' '))
    if (kids.length) { kids.forEach(k => used.add(k.c)); used.add(x.c); out.push({ ...x, kids: kids.map(k => ({ ...k, l: k.c.slice(x.c.length + 1) })) }) }
  }
  const rest = cats.filter(x => !used.has(x.c))
  return { out, rest }
}

function Specks({ pct, bright = true, h = 14 }) {   // a dust-filled bar segment
  return <i className={'eg-specks' + (bright ? '' : ' dim')} style={{ width: Math.max(0, Math.min(100, pct)) + '%', height: h }} />
}

// object summaries come in two kinds:
//  counts   {bothBroken: 90, singleBreak: 400, totalDays: 515} or {exceeded: {frequency, percentage}} → a distribution
//  metrics  {preFomcPerformance: 0.63, postFomcPerformance: 1.10} (averages, returns) → compared on one signed scale
const isMetricKey = k => /perf|return|change|move|avg|average|mean|median|reaction|pct|percent/i.test(k)
function classify(s) {
  if (!s || Array.isArray(s) || typeof s !== 'object') return null
  const ent = Object.entries(s)
  const nums = ent.filter(([, v]) => typeof v === 'number')
  if (nums.length >= 2 && nums.length === ent.length && (nums.some(([k]) => isMetricKey(k)) || nums.some(([, v]) => !Number.isInteger(v) || v < 0)))
    return { kind: 'metric', items: nums.map(([k, v]) => ({ k, c: pretty(k), v })) }
  const totK = ent.find(([k, v]) => /^total/i.test(k) && typeof v === 'number')
  const items = ent.filter(([k]) => !/^total/i.test(k)).map(([k, v]) => typeof v === 'number' ? { c: pretty(k).replace(/ count$| occurred$/, ''), f: v } : v && typeof v === 'object' && 'frequency' in v ? { c: pretty(k), f: +v.frequency || 0, p: +v.percentage } : null).filter(Boolean)
  if (items.length < 2) return null
  const tot = totK ? +totK[1] : items.reduce((a, x) => a + x.f, 0)
  return { kind: 'dist', items: items.map(x => ({ ...x, p: x.p ?? (tot ? x.f / tot * 100 : 0) })).sort((a, b) => b.p - a.p) }
}

// short names for the comparison chart: drop words every label shares ("fomc", "performance")
function shortNames(labels) {
  const words = labels.map(l => l.split(' ')), common = words[0].filter(w => words.every(ws => ws.includes(w)))
  return labels.map(l => { const r = l.split(' ').filter(w => !common.includes(w)).join(' '); return r || 'day of' })
}
const sign = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(2)

function MetricViz({ items }) {
  const pctLike = items.some(x => isMetricKey(x.k)), u = pctLike ? '%' : ''
  const names = shortNames(items.map(x => x.c))
  const order = ['pre', 'before', 'day of', 'day', 'during', 'post', 'after']
  const rows = items.map((x, i) => ({ ...x, n: names[i] })).sort((a, b) => { const ia = order.findIndex(o => a.n.startsWith(o)), ib = order.findIndex(o => b.n.startsWith(o)); return (ia < 0 ? 9 : ia) - (ib < 0 ? 9 : ib) })
  return <div className="eg-sum">
    <div className="eg-big eg-wrap">{rows.map(x => <div key={x.k}><strong className={x.v > 0 ? 'pos' : x.v < 0 ? 'neg' : ''}>{sign(x.v)}{u}</strong><small>{x.n}</small></div>)}</div>
    <div className="eg-viz"><div className="eg-vt">Average move, compared</div>
      <StippleBars data={rows.map(x => ({ name: x.n, pnl: +x.v.toFixed(4), n: 1 }))} height={170} best fmt={v => sign(v) + u} /></div>
  </div>
}

function Distribution({ items }) {
  return <div className="eg-sum"><div className="eg-grp">
    <div className="eg-big eg-wrap">{items.slice(0, 3).map((k, i) => <div key={k.c} className={i ? 'dim' : ''}><strong>{Math.round(k.p)}%</strong><small>{k.c}</small></div>)}</div>
    <div className="eg-split">{items.map((k, i) => <Specks key={k.c} pct={k.p} bright={i === 0} />)}</div>
    <div className="eg-list">{items.map(x => <div key={x.c} className="eg-li"><div><span>{x.c}</span><b>{Math.round(x.p)}%</b><small>{x.f} days</small></div><i className="eg-bar"><Specks pct={x.p} h={8} /></i></div>)}</div>
  </div></div>
}

function SummaryViz({ s }) {
  const cl = classify(s)
  if (cl?.kind === 'metric') return <MetricViz items={cl.items} />
  if (cl?.kind === 'dist') return <Distribution items={cl.items} />
  const g = groups(s)
  if (!g) return <Summary s={s} />
  return <div className="eg-sum">
    {g.out.map(x => <div key={x.c} className="eg-grp">
      <div className="eg-gh"><b>{x.c}</b><span>{x.f} days · {Math.round(x.p)}%</span></div>
      <div className="eg-big">{x.kids.map((k, i) => <div key={k.c} className={i ? 'dim' : ''}><strong>{Math.round(k.p)}%</strong><small>{k.l}</small></div>)}</div>
      <div className="eg-split">{x.kids.map((k, i) => <Specks key={k.c} pct={k.p} bright={i === 0} />)}</div>
    </div>)}
    {g.rest.length > 0 && <div className="eg-list">{g.rest.map((x, i) => <div key={i} className="eg-li"><div><span>{x.c}</span><b>{Math.round(x.p)}%</b><small>{x.f} days</small></div><i className="eg-bar"><Specks pct={x.p} h={8} /></i></div>)}</div>}
  </div>
}

// figure out which day-row fields to chart: an outcome (few text values) and a size (a number)
function fieldsOf(rows) {
  if (!rows?.length) return {}
  const keys = Object.keys(rows[0]).filter(k => k !== 'date')
  const num = keys.filter(k => rows.every(r => r[k] == null || typeof r[k] === 'number')), txt = keys.filter(k => !num.includes(k))
  const card = k => new Set(rows.map(r => r[k])).size
  const cat = txt.filter(k => card(k) >= 2 && card(k) <= 6)
  const outcome = cat.find(k => /fill|break|result|hit|reach|retest|close|outcome|green|color|continu|reject/i.test(k)) || cat[0]
  const size = num.find(k => /size|range|gap|move|points|extension|pct|percent/i.test(k)) || num[0]
  let good = null
  if (outcome) { const vals = [...new Set(rows.map(r => r[outcome]))]; good = vals.find(v => /^(filled|yes|true|broken|hit|reached|green|up|high|continued|retested)/i.test(String(v))) ?? vals.sort((a, b) => rows.filter(r => r[outcome] === b).length - rows.filter(r => r[outcome] === a).length)[0] }
  const side = cat.find(k => k !== outcome && /type|direction|side|break$/i.test(k))
  return { outcome, size, good, side }
}
const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']

function Weekday({ rows, f }) {
  if (!f.outcome || !rows[0]?.date) return null
  const data = DOW.map((d, i) => { const day = rows.filter(r => new Date(r.date + 'T12:00').getDay() === i + 1); const hit = day.filter(r => r[f.outcome] === f.good).length
    return { name: d, pnl: day.length ? Math.round(hit / day.length * 100) : 0, n: day.length } })
  if (!data.some(d => d.n)) return null
  return <div className="eg-viz"><div className="eg-vt">{`“${f.good}” by weekday`}</div>
    <StippleBars data={data} height={150} best fmt={v => v + '%'} /></div>
}

function Timeline({ rows, f }) {
  if (!f.size || rows.length < 5) return null
  const W = 640, H = 150, T = 10, B = 18, vals = rows.map(r => Math.abs(+r[f.size] || 0)), mx = Math.max(...vals, 1e-9)
  const step = W / rows.length, Y = v => H - B - Math.sqrt(v / mx) * (H - T - B)
  let seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280
  const ticks = [0, Math.floor(rows.length / 2), rows.length - 1]
  return <div className="eg-viz"><div className="eg-vt">{`${f.size.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase()} by day${f.outcome ? ` · bright = ${f.good}` : ''}`}</div>
    <svg viewBox={`0 0 ${W} ${H}`} className="eg-tl" preserveAspectRatio="none" role="img" aria-label="day by day chart">
      <line x1="0" x2={W} y1={H - B} y2={H - B} className="eg-axis" />
      {rows.map((r, i) => { const on = !f.outcome || r[f.outcome] === f.good, x = step * (i + .5), y = Y(vals[i]), n = 2 + Math.round((H - B - y) / 14)
        return <g key={i} className={on ? 'on' : 'off'}>{Array.from({ length: n }, (_, k) => <rect key={k} x={x + (rnd() - .5) * Math.max(1, step * .7)} y={y + rnd() * (H - B - y)} width="1.1" height="1.1" opacity={k === 0 ? 1 : .25 + rnd() * .5} />)}
          <rect x={x - .9} y={y - .9} width="1.8" height="1.8" /><title>{`${r.date || ''} · ${r[f.size]}${f.outcome ? ' · ' + r[f.outcome] : ''}`}</title></g> })}
      {rows[0].date && ticks.map(i => <text key={i} x={step * (i + .5)} y={H - 4} className="eg-ax" textAnchor={i === 0 ? 'start' : i === rows.length - 1 ? 'end' : 'middle'}>{rows[i].date}</text>)}
    </svg></div>
}

export function EdgeCard({ d, title }) {
  const [open, setOpen] = useState(false)
  const rows = d.rows || [], f = fieldsOf(rows)
  return <div className="card eg-card">
    <div className="eg-h"><b>{title}</b><span>{[d.ticker, `${d.startDate} → ${d.endDate}`, d.days ? `${d.days} days` : null, d.cached ? 'cached' : null].filter(Boolean).join(' · ')}</span></div>
    {d.notice && <div className="note">{typeof d.notice === 'string' ? d.notice : 'Some rows are hidden by the plan.'}</div>}
    <SummaryViz s={d.summary} />
    <Weekday rows={rows} f={f} />
    <Timeline rows={rows} f={f} />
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
