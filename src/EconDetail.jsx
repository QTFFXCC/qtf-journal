import { useEffect, useState } from 'react'
import { sb } from './cloud'
import { ASSETS, describe, lookup, num } from './econ'
import { StippleBars } from './Viz'
import { EdgeCard, edgeCall, isStaff } from './Edge'

// One release opened in the calendar: what it is, the numbers, how EURUSD / Gold / Nasdaq moved, and past releases.
const priceCache = new Map()
export function usePrices(at) {
  const [d, setD] = useState(() => priceCache.get(at) || null)
  useEffect(() => {
    if (!at || Date.parse(at) > Date.now()) return setD(null)
    if (priceCache.has(at)) return setD(priceCache.get(at))
    let on = true; setD('loading')
    fetch(`/api/prices?at=${encodeURIComponent(at)}&before=30&after=120`).then(r => r.ok ? r.json() : null).catch(() => null)
      .then(j => { const v = j && Object.keys(j.series || {}).length ? j : 'none'; if (j && Date.parse(at) + 2.2 * 36e5 < Date.now()) priceCache.set(at, v); if (on) setD(v) })
    return () => { on = false }
  }, [at])
  return d
}

const dec = k => k === 'EURUSD' ? 5 : 2
// move after N minutes: from the close of the last bar before the release
export function moveAfter(bars, at, min) {
  if (!bars?.length) return null
  const t0 = Date.parse(at), pre = bars.filter(b => b[0] < t0).pop() || bars[0], post = bars.filter(b => b[0] <= t0 + min * 6e4 - 1).pop()
  if (!post || post[0] < t0) return null
  return { pts: post[4] - pre[4], pct: (post[4] - pre[4]) / pre[4] * 100 }
}
const fmtMove = (k, m) => m == null ? '—' : k === 'EURUSD' ? `${m.pts >= 0 ? '+' : ''}${Math.round(m.pts * 1e4 * 10) / 10} pips` : `${m.pts >= 0 ? '+' : ''}${m.pts.toFixed(k === 'NQ' ? 1 : 1)} (${m.pct >= 0 ? '+' : ''}${m.pct.toFixed(2)}%)`

const pfmt = (k, v) => k === 'EURUSD' ? v.toFixed(4) : v >= 1000 ? Math.round(v).toLocaleString('en-US') : v.toFixed(1)
function Candles({ k, bars, at }) {
  const W = 340, H = 190, L = 6, R = 52, T = 22, B = 20, t0 = Date.parse(at)
  if (!bars?.length) return <div className="ed-empty">No data</div>
  const lo = Math.min(...bars.map(b => b[3] ?? b[4])), hi = Math.max(...bars.map(b => b[2] ?? b[4])), pad = (hi - lo) * .08 || hi * .0005
  const y0 = lo - pad, y1 = hi + pad, n = bars.length, step = (W - L - R) / n, cw = Math.max(1.5, step * .62)
  const X = i => L + step * (i + .5), Y = v => T + (1 - (v - y0) / (y1 - y0)) * (H - T - B)
  const iRel = Math.max(0, bars.findIndex(b => b[0] >= t0)), xRel = L + step * iRel
  const pre = bars[Math.max(0, iRel - 1)][4], last = bars[n - 1][4], ch = last - pre, chp = ch / pre * 100
  const grid = [y0 + (y1 - y0) * .15, (y0 + y1) / 2, y1 - (y1 - y0) * .15]
  const tl = t => new Date(t).toLocaleTimeString('en-US', { timeZone: 'America/New_York', hour: '2-digit', minute: '2-digit', hour12: false })
  const ticks = [0, iRel, Math.min(n - 1, iRel + Math.round(60 / ((bars[1]?.[0] - bars[0][0]) / 6e4 || 5))), n - 1].filter((v, i, a) => a.indexOf(v) === i && v >= 0)
  return <svg viewBox={`0 0 ${W} ${H}`} className="ed-chart" role="img" aria-label={`${k}: ${ch >= 0 ? '+' : ''}${chp.toFixed(2)}% from release to the last bar`}>
    <rect x={xRel} y={T} width={W - R - xRel} height={H - T - B} className="ed-after" />
    {grid.map(g => <g key={g}><line x1={L} x2={W - R} y1={Y(g)} y2={Y(g)} className="ed-grid" /><text x={W - R + 6} y={Y(g) + 3.5} className="ed-ax">{pfmt(k, g)}</text></g>)}
    <line x1={xRel} x2={xRel} y1={T - 4} y2={H - B} className="ed-rel" />
    <line x1={L} x2={W - R} y1={Y(pre)} y2={Y(pre)} className="ed-pre" />
    {bars.map((b, i) => { const o = b[1] ?? b[4], c = b[4], up = c >= o, yh = Y(b[2] ?? Math.max(o, c)), yl = Y(b[3] ?? Math.min(o, c)), bt = Y(Math.max(o, c)), bb = Math.max(bt + 1.2, Y(Math.min(o, c)))
      let seed = (i + 1) * 9301 + Math.round(b[0] / 6e4) % 49297; const r = () => (seed = (seed * 9301 + 49297) % 233280) / 233280
      const specks = [], bw = Math.max(1.6, cw), nb = Math.min(160, Math.max(6, Math.round(bw * (bb - bt) * 1.1))), nw = Math.max(2, Math.round((yl - yh) * .55))
      for (let k = 0; k < nb; k++) specks.push(<rect key={'b' + k} x={X(i) - bw / 2 + r() * bw} y={bt + r() * (bb - bt)} width=".9" height=".9" opacity={(up ? .55 : .25) + r() * .45} />)
      for (let k = 0; k < nw; k++) specks.push(<rect key={'w' + k} x={X(i) - .45 + (r() - .5) * .8} y={yh + r() * (yl - yh)} width=".8" height=".8" opacity={.2 + r() * .35} />)
      return <g key={i} className={'ed-dust' + (bars[i][0] >= t0 ? ' post' : '')}>{specks}</g> })}
    <g className="ed-last"><line x1={X(n - 1)} x2={W - R} y1={Y(last)} y2={Y(last)} /><rect x={W - R + 2} y={Y(last) - 8} width={R - 4} height={16} rx="3" /><text x={W - R + 6} y={Y(last) + 4}>{pfmt(k, last)}</text></g>
    <text x={L} y={13} className={'ed-chg ' + (ch >= 0 ? 'pos' : 'neg')}>{ch >= 0 ? '▲' : '▼'} {k === 'EURUSD' ? `${ch >= 0 ? '+' : ''}${(ch * 1e4).toFixed(1)} pips` : `${ch >= 0 ? '+' : ''}${ch.toFixed(1)}`} · {chp >= 0 ? '+' : ''}{chp.toFixed(2)}%</text>
    <text x={xRel + 4} y={T + 9} className="ed-ax">release</text>
    {ticks.map(i => <text key={i} x={Math.min(W - R - 2, Math.max(L, X(i)))} y={H - 5} className="ed-ax" textAnchor={i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}>{tl(bars[i][0])}</text>)}
  </svg>
}

export function Reaction({ at }) {
  const d = usePrices(at)
  if (Date.parse(at) > Date.now()) return <div className="note">The price reaction appears here right after the release. Until then, pick an earlier release below.</div>
  if (d === 'loading' || d == null) return <div className="note">Loading prices…</div>
  if (d === 'none' || !d.interval) return <div className="note">No price data for this date (5-minute bars go back about 60 days, hourly — two years).</div>
  return <div className="ed-assets">{ASSETS.filter(([k]) => k !== 'USD').map(([k, l]) => { const bars = d.series[k]
    return <div key={k} className="ed-asset"><div className="ed-ah"><b>{l}</b><span>{d.interval === '5m' ? '5-min candles' : '1-hour candles'} · NY time</span></div>
      <Candles k={k} bars={bars} at={at} />
      <div className="ed-moves">{[5, 15, 60].map(m => { const mv = moveAfter(bars, at, m); return <div key={m}><small>+{m} min</small><b className={mv ? mv.pts >= 0 ? 'pos' : 'neg' : ''}>{fmtMove(k, mv)}</b></div> })}</div>
    </div> })}</div>
}

// ——— the number over time and how price answered it ———
const seriesCache = new Map()
function useSeries(t, c) {
  const [d, setD] = useState(() => seriesCache.get(t) || null)
  useEffect(() => {
    if (c !== 'USD') return setD({ supported: false })
    if (seriesCache.has(t)) return setD(seriesCache.get(t))
    let on = true; setD(null)
    fetch('/api/series?t=' + encodeURIComponent(t)).then(r => r.ok ? r.json() : { error: 1 }).catch(() => ({ error: 1 })).then(j => { if (!j.error) seriesCache.set(t, j); on && setD(j) })
    return () => { on = false } }, [t, c])
  return d
}

function NumberHistory({ e }) {
  const d = useSeries(e.t, e.c), [asset, setAsset] = useState('NQ')
  if (e.c !== 'USD' || d?.supported === false) return null
  if (!d) return <div className="note">Loading the history…</div>
  if (d.needKey) return <div className="note">History of this number turns on once the free FRED key is added to the site settings.</div>
  if (d.error || !d.rel?.length) return <div className="note">History is unavailable right now.</div>
  const rel = d.rel.slice(-24), u = d.unit, fv = v => v == null ? '—' : (Math.abs(v) >= 100 ? Math.round(v).toLocaleString('en-US') : +v.toFixed(2)) + (u === 'K' ? 'K' : u === 'M' ? 'M' : u)
  const weeklyS = d.id === 'ICSA', lab = rel.map(r => new Date((weeklyS ? r.released : r.period) + 'T12:00').toLocaleDateString('en-US', weeklyS ? { month: 'short', day: 'numeric' } : { month: 'short', year: '2-digit' }))
  const up = !Date.parse(e.at) || Date.parse(e.at) > Date.now(), mark = up ? num(e.f) : null
  // what did price do when the number rose vs the previous release?
  const pairs = rel.map((r, i) => i ? { dv: r.v - rel[i - 1].v, m: r.mv?.[asset] } : null).filter(p => p && p.m != null && p.dv !== 0)
  const upN = pairs.filter(p => p.dv > 0), dnN = pairs.filter(p => p.dv < 0)
  const avg = l => l.length ? l.reduce((a, p) => a + p.m, 0) / l.length : null, share = l => l.length ? Math.round(l.filter(p => p.m > 0).length / l.length * 100) : null
  const name = ASSETS.find(a => a[0] === asset)[1]
  return <div className="ed-hist2">
    <div className="ed-lab">{`The number over the last ${rel.length} releases${mark != null ? ' · fcst = forecast for this one' : ''}`}</div>
    <StippleBars height={170} best={false} fmt={fv} data={[...rel.map((r, i) => ({ name: (rel.length - 1 - i) % 3 ? '' : lab[i], pnl: r.v ?? 0, n: 1 })), ...(mark != null ? [{ name: 'fcst', pnl: mark, n: 1 }] : [])]} />
    <div className="ed-lab ed-lab2"><span>{`How ${name} moved in the hour after each release`}</span>
      <div className="seg sm">{ASSETS.filter(a => a[0] !== 'USD').map(([k, l]) => <button key={k} className={asset === k ? 'on' : ''} onClick={() => setAsset(k)}>{l}</button>)}</div></div>
    <StippleBars height={140} best={false} fmt={v => (v > 0 ? '+' : '') + v.toFixed(2) + '%'} data={rel.map((r, i) => ({ name: (rel.length - 1 - i) % 3 ? '' : lab[i], pnl: r.mv?.[asset] ?? 0, n: 1 }))} />
    {pairs.length >= 4 && <div className="ed-sum">
      <div><small>{`Number rose vs previous (${upN.length}×)`}</small><b>{`${name} up ${share(upN) ?? '—'}% of times`}</b><span>{`avg ${avg(upN) == null ? '—' : (avg(upN) > 0 ? '+' : '') + avg(upN).toFixed(2) + '%'}`}</span></div>
      <div><small>{`Number fell vs previous (${dnN.length}×)`}</small><b>{`${name} up ${share(dnN) ?? '—'}% of times`}</b><span>{`avg ${avg(dnN) == null ? '—' : (avg(dnN) > 0 ? '+' : '') + avg(dnN).toFixed(2) + '%'}`}</span></div>
    </div>}
    <div className="note">First-print values and release dates from FRED (St. Louis Fed). Moves: hourly bars from about 30 min before to 90 min after the release.</div>
  </div>
}

const arrow = v => v > 0 ? '↑' : v < 0 ? '↓' : '·'
const EDGE_EVENT = [[/\bcpi\b/i, 'cpi-reaction-standard', 'CPI reaction'], [/federal funds rate|fomc statement/i, 'fomc-performance-standard', 'FOMC performance'], [/non-farm employment change/i, 'nfp-performance-standard', 'NFP performance']]
function EdgeEvent({ e }) {
  const hit = e.c === 'USD' && EDGE_EVENT.find(([re]) => re.test(e.t)), [tk, setTk] = useState('NQ'), [d, setD] = useState(null), [busy, setBusy] = useState(false)
  if (!hit) return null
  const go = async t => { if (busy) return; setTk(t); setBusy(true); setD(await edgeCall(hit[1], t, 96)); setBusy(false) }
  return <div className="ed-edge">
    <div className="ed-lab ed-lab2"><span>{`8 years of ${hit[2]} · edgeful`}</span>
      <div className="quick-t">{['NQ', 'ES', 'GC', 'EURUSD'].map(t => <button key={t} type="button" disabled={busy} className={'qt' + (d && tk === t ? ' on' : '')} onClick={() => go(t)}>{busy && tk === t ? '…' : t}</button>)}</div></div>
    {!d ? <div className="note">Pick an instrument to load (one edgeful call, then cached for 12 hours).</div> : d.error ? <div className="note neg">{d.error}</div> : <EdgeCard d={d} title={hit[2]} />}
  </div>
}

export default function EconDetail({ e, tz, role }) {
  const h = lookup(e), [hist, setHist] = useState(null), [sel, setSel] = useState(e.at)
  const weekly = /claims|crude oil inventories|natural gas storage/i.test(e.t), prevWeek = new Date(Date.parse(e.at) - 7 * 864e5).toISOString()
  useEffect(() => { setSel(Date.parse(e.at) > Date.now() && weekly ? prevWeek : e.at); let on = true
    Promise.resolve(sb.from('econ_events').select('t,c,at,f,p,a').eq('c', e.c).eq('t', e.t).lt('at', new Date(Date.parse(e.at) - 6e4).toISOString()).order('at', { ascending: false }).limit(12))
      .then(({ data }) => on && setHist(data || [])).catch(() => on && setHist([]))
    return () => { on = false } }, [e.t, e.c, e.at])
  const a = num(e.a), f = num(e.f), diff = a != null && f != null ? a - f : null
  const day = iso => new Date(iso).toLocaleString('en-US', { timeZone: tz, month: 'short', day: 'numeric', year: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false })
  return <div className="ed">
    <div className="ed-top">
      <div className="ed-about">
        <b>{h?.name || e.t}</b>
        <p>{describe(h) || 'No handbook note for this one yet. Low and medium events usually move the market only when the number is far from the forecast.'}</p>
        {h?.up && <div className="ed-tend"><span>Higher than forecast usually:</span>{ASSETS.map(([k, l], i) => <i key={k} className={h.up[i] > 0 ? 'pos' : h.up[i] < 0 ? 'neg' : ''}>{l} {arrow(h.up[i])}</i>)}</div>}
      </div>
      <div className="ed-nums">
        <div><small>Actual</small><b className={diff == null ? '' : diff > 0 ? 'pos' : diff < 0 ? 'neg' : ''}>{e.a || '—'}</b></div>
        <div><small>Forecast</small><b>{e.f || '—'}</b></div>
        <div><small>Previous</small><b>{e.p || '—'}</b></div>
        <div><small>vs forecast</small><b>{diff == null ? '—' : (diff > 0 ? 'above' : diff < 0 ? 'below' : 'in line')}</b></div>
      </div>
    </div>
    <NumberHistory e={e} />
    {isStaff(role) && <EdgeEvent e={e} />}
    <div className="ed-lab">How price reacted{sel !== e.at ? ` · ${day(sel)}` : ''}</div>
    <Reaction at={sel} />
    <div className="ed-lab">Past releases</div>
    {hist == null ? <div className="note">Loading…</div> : !hist.length && !weekly ? <div className="note">No earlier releases saved yet — the archive started in December 2026 and grows with every release.</div>
      : <div className="ed-hist">
        <div className="ed-hr ed-hh"><span>Date</span><span>Actual</span><span>Forecast</span><span>Previous</span><span /></div>
        {[e, ...hist, ...(weekly && !hist.some(x => Math.abs(Date.parse(x.at) - Date.parse(prevWeek)) < 864e5) ? [{ at: prevWeek, a: '', f: '', p: '' }] : [])].map(x => <button key={x.at} className={'ed-hr' + (sel === x.at ? ' on' : '')} onClick={() => setSel(x.at)} disabled={Date.parse(x.at) > Date.now()}>
          <span>{day(x.at)}</span><span className={num(x.a) != null && num(x.f) != null ? num(x.a) > num(x.f) ? 'pos' : num(x.a) < num(x.f) ? 'neg' : '' : ''}>{x.a || '—'}</span><span>{x.f || '—'}</span><span>{x.p || '—'}</span><span className="mut">{Date.parse(x.at) > Date.now() ? '' : 'chart →'}</span></button>)}
      </div>}
  </div>
}
