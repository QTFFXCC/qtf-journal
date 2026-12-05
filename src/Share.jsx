import { useEffect, useMemo, useRef, useState } from 'react'
import { drawScene } from './Backdrop'
import { MONTHS, stats, todayStr } from './utils'

// Share studio: P&L, stats and all-time payout cards rendered straight to a canvas → PNG for socials.
const FORMATS = { square: [1080, 1080, 'Square · post'], story: [1080, 1920, 'Story · 9:16'], wide: [1600, 900, 'Wide · X / Telegram'] }
const SCENES = [['none', 'Plain'], ['dust', 'Dust'], ['terrain', 'Terrain'], ['orbit', 'Orbit'], ['candles', 'Candles'], ['horizon', 'Horizon'], ['winter', 'Winter'], ['summer', 'Summer']]
const PERIODS = [['7', '7 days'], ['30', '30 days'], ['month', 'This month'], ['ytd', 'This year'], ['all', 'All time']]
const STAT_KEYS = [['winrate', 'Win rate'], ['pf', 'Profit factor'], ['n', 'Trades'], ['exp', 'Expectancy'], ['avgR', 'Avg R'], ['best', 'Best day'], ['green', 'Green days'], ['streak', 'Best win streak'], ['dd', 'Max drawdown']]

const usd = (n, sign = true) => (sign ? (n < 0 ? '−' : '+') : n < 0 ? '−' : '') + '$' + Math.abs(Math.round(n)).toLocaleString('en-US')
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }

function inPeriod(trades, p) {
  const t = todayStr(), d = new Date()
  if (p === 'all') return trades
  if (p === 'month') return trades.filter(x => x.date?.slice(0, 7) === t.slice(0, 7))
  if (p === 'ytd') return trades.filter(x => x.date?.slice(0, 4) === t.slice(0, 4))
  d.setDate(d.getDate() - (+p - 1)); const from = d.toISOString().slice(0, 10); return trades.filter(x => x.date >= from)
}
const periodLabel = (p, list) => p === 'month' ? MONTHS[new Date().getMonth()] + ' ' + new Date().getFullYear() : p === 'ytd' ? String(new Date().getFullYear()) : p === 'all' ? (list.length ? 'Since ' + list.map(t => t.date).sort()[0].slice(0, 7) : 'All time') : 'Last ' + p + ' days'

// ——— drawing ———
function logo(ctx, x, y, s) {
  ctx.fillStyle = '#f5f5f7'
  for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2 - Math.PI / 2; ctx.beginPath(); ctx.arc(x + s / 2 + s * .27 * Math.cos(a), y + s / 2 + s * .27 * Math.sin(a), s * .042, 0, 7); ctx.fill() }
  ctx.beginPath(); ctx.arc(x + s * .78, y + s * .78, s * .095, 0, 7); ctx.fill()
}
function stippleArea(ctx, pts, x, y, w, h, seed = 3) {
  if (pts.length < 2) return
  const mn = Math.min(0, ...pts), mx = Math.max(0, ...pts), Y = v => y + (1 - (v - mn) / ((mx - mn) || 1)) * h, X = i => x + i / (pts.length - 1) * w, r = rng(seed)
  const n = Math.round(w * h / 60)
  for (let k = 0; k < n; k++) { const t = r() * (pts.length - 1), i = Math.floor(t), v = pts[i] + ((pts[i + 1] ?? pts[i]) - pts[i]) * (t - i), y0 = Y(v), z = Y(0), d = Math.pow(r(), 1.7)
    ctx.fillStyle = `rgba(255,255,255,${.12 + .6 * (1 - d)})`; ctx.fillRect(X(t), y0 + (z - y0) * d, 1.6, 1.6) }
  ctx.beginPath(); pts.forEach((v, i) => i ? ctx.lineTo(X(i), Y(v)) : ctx.moveTo(X(i), Y(v))); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.stroke()
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(X(pts.length - 1), Y(pts[pts.length - 1]), 7, 0, 7); ctx.fill()
}
function stippleBars(ctx, vals, x, y, w, h, labels, seed = 5) {
  if (!vals.length) return
  const mx = Math.max(1, ...vals), bw = w / vals.length, r = rng(seed)
  ctx.font = `500 ${Math.max(16, bw * .22)}px "Geist Mono Variable", monospace`; ctx.textAlign = 'center'
  vals.forEach((v, i) => { const bh = Math.max(3, v / mx * h), bx = x + i * bw + bw * .18, bwi = bw * .64
    const n = Math.round(bwi * bh / 26); for (let k = 0; k < n; k++) { ctx.fillStyle = `rgba(255,255,255,${.4 + r() * .55})`; ctx.fillRect(bx + r() * bwi, y + h - r() * bh, 1.8, 1.8) }
    ctx.fillStyle = '#fff'; ctx.fillRect(bx, y + h - bh, bwi, 3)
    if (labels) { ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fillText(labels[i], bx + bwi / 2, y + h + 34) } })
}
function grain(ctx, W, H) { const r = rng(42); for (let i = 0; i < W * H / 90; i++) { ctx.fillStyle = r() < .5 ? `rgba(255,255,255,${r() * .07})` : `rgba(0,0,0,${r() * .18})`; ctx.fillRect(r() * W, r() * H, 1.5, 1.5) } }

function render(cv, o, D) {
  const [W, H] = FORMATS[o.format], ctx = cv.getContext('2d'); cv.width = W; cv.height = H
  if (o.scene === 'none') { ctx.fillStyle = '#060606'; ctx.fillRect(0, 0, W, H); const g = ctx.createRadialGradient(W * .8, H * .1, 0, W * .8, H * .1, W); g.addColorStop(0, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H) }
  else { drawScene(o.scene, ctx, W, H, 30); ctx.fillStyle = 'rgba(5,5,5,.45)'; ctx.fillRect(0, 0, W, H) }
  const s = W / 1080, pad = 80 * s, tall = H / W > 1.4, wide = W / H > 1.4
  const T = (txt, x, y, size, weight = 600, color = '#f5f5f7', font = '"Geist Variable", Inter, sans-serif', align = 'left') => { ctx.font = `${weight} ${size}px ${font}`; ctx.fillStyle = color; ctx.textAlign = align; ctx.fillText(txt, x, y) }
  const mono = '"Geist Mono Variable", monospace'
  const fit = (txt, size, maxW, weight = 700) => { let f = size; ctx.font = `${weight} ${f}px "Geist Variable", Inter, sans-serif`; while (f > 10 && ctx.measureText(txt).width > maxW) { f -= 2; ctx.font = `${weight} ${f}px "Geist Variable", Inter, sans-serif` } return f }
  // header
  logo(ctx, pad, pad - 6 * s, 56 * s); T(o.brand || 'QTF Journal', pad + 72 * s, pad + 32 * s, 30 * s, 600)
  T(o.type === 'payouts' ? 'ALL TIME' : o.type === 'recap' ? 'RECAP' : D.label.toUpperCase(), W - pad, pad + 30 * s, 24 * s, 500, 'rgba(255,255,255,.55)', mono, 'right')
  const top = pad + (tall ? 260 : wide ? 120 : 170) * s
  const hide = o.hide

  if (o.type === 'pnl') {
    T(o.title || 'NET P&L', pad, top, 28 * s, 500, 'rgba(255,255,255,.55)', mono)
    const big = hide ? (D.r != null ? (D.r >= 0 ? '+' : '−') + Math.abs(D.r).toFixed(1) + 'R' : (D.s.winrate.toFixed(0) + '% wins')) : usd(D.s.total)
    T(big, pad - 6 * s, top + (wide ? 150 : 190) * s, fit(big, (wide ? 150 : 190) * s, W - pad * 2), 700)
    const chartY = top + (wide ? 210 : tall ? 330 : 260) * s, chartH = (tall ? 620 : wide ? 260 : 330) * s
    stippleArea(ctx, D.curve, pad, chartY, W - pad * 2, chartH)
    const row = [['Win rate', D.s.winrate.toFixed(0) + '%'], ['Trades', String(D.s.n)], ['Profit factor', isFinite(D.s.pf) ? D.s.pf.toFixed(2) : '∞'], [hide ? 'Green days' : 'Best day', hide ? D.green : usd(D.bestDay)]]
    const ry = H - pad - (o.handle ? 110 : 40) * s, cw = (W - pad * 2) / 4
    row.forEach(([l, v], i) => { T(l.toUpperCase(), pad + i * cw, ry - 64 * s, 21 * s, 500, 'rgba(255,255,255,.5)', mono); T(v, pad + i * cw, ry, fit(v, 52 * s, cw - 20 * s, 600), 600) })
  }
  if (o.type === 'recap') {
    T(o.title || (D.recap?.label || 'RECAP').toUpperCase(), pad, top, 28 * s, 500, 'rgba(255,255,255,.55)', mono)
    const big = hide ? (D.r != null ? (D.r >= 0 ? '+' : '−') + Math.abs(D.r).toFixed(1) + 'R' : D.s.winrate.toFixed(0) + '% wins') : usd(D.s.total)
    T(big, pad - 6 * s, top + (wide ? 150 : 190) * s, fit(big, (wide ? 150 : 190) * s, W - pad * 2), 700)
    const by = top + (wide ? 200 : 250) * s, bh = (tall ? 600 : wide ? 220 : 300) * s
    const vals = D.days.map(d => d.v), mx = Math.max(1, ...vals.map(Math.abs)), bw = (W - pad * 2) / Math.max(1, vals.length), zero = by + bh * (Math.max(...vals, 0) / ((Math.max(...vals, 0) - Math.min(...vals, 0)) || 1)), r = rng(7)
    ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(pad, zero, W - pad * 2, 2)
    vals.forEach((v, i) => { const h = Math.abs(v) / mx * bh * .9, x = pad + i * bw + bw * .2, w = bw * .6, y = v >= 0 ? zero - h : zero
      for (let k = 0; k < w * h / 22; k++) { ctx.fillStyle = `rgba(255,255,255,${(v >= 0 ? .45 : .2) + r() * .45})`; ctx.fillRect(x + r() * w, y + r() * h, 1.8, 1.8) }
      if (v >= 0) { ctx.fillStyle = '#fff'; ctx.fillRect(x, y, w, 3) }
      T(D.days[i].l, x + w / 2, by + bh + 40 * s, Math.max(14, Math.min(22 * s, bw * .3)), 500, 'rgba(255,255,255,.45)', mono, 'center') })
    const row = [['Win rate', D.s.winrate.toFixed(0) + '%'], ['Trades', String(D.s.n)], ['Profit factor', isFinite(D.s.pf) ? D.s.pf.toFixed(2) : '∞'], [hide ? 'Green days' : 'Best day', hide ? D.green : usd(D.bestDay)]]
    const ry = H - pad - (o.handle ? 110 : 40) * s, cw = (W - pad * 2) / 4
    row.forEach(([l, v], i) => { T(l.toUpperCase(), pad + i * cw, ry - 64 * s, 21 * s, 500, 'rgba(255,255,255,.5)', mono); T(v, pad + i * cw, ry, fit(v, 52 * s, cw - 20 * s, 600), 600) })
  }
  if (o.type === 'stats') {
    T(o.title || 'TRADING STATS', pad, top, 28 * s, 500, 'rgba(255,255,255,.55)', mono)
    const pick = o.stats.slice(0, 6), cols = wide ? 3 : 2, rows = Math.ceil(pick.length / cols), gw = (W - pad * 2) / cols
    const gh = ((H - top - pad - (o.handle ? 120 : 40) * s) - 40 * s) / Math.max(rows, 1)
    pick.forEach((k, i) => { const x = pad + (i % cols) * gw, y = top + 50 * s + Math.floor(i / cols) * gh, [l, v] = D.stat(k, hide)
      ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(x, y, gw - 30 * s, 1.5)
      T(l.toUpperCase(), x, y + 52 * s, 22 * s, 500, 'rgba(255,255,255,.5)', mono); const fs = fit(v, Math.min(110 * s, gh * .42), gw - 40 * s); T(v, x - 3 * s, y + 70 * s + Math.min(110 * s, gh * .42), fs, 700) })
  }
  if (o.type === 'payouts') {
    T(o.title || 'ALL-TIME PAYOUTS', pad, top, 28 * s, 500, 'rgba(255,255,255,.55)', mono)
    const big = hide ? D.pay.n + ' payouts' : usd(D.pay.total, false)
    T(big, pad - 6 * s, top + (wide ? 150 : 200) * s, fit(big, (wide ? 150 : 200) * s, W - pad * 2), 700)
    const row = hide ? [['Payouts', String(D.pay.n)], ['Firms', String(D.pay.firms)], ['Months paid', String(D.pay.months)]] : [['Payouts', String(D.pay.n)], ['Biggest', usd(D.pay.best, false)], ['Firms', String(D.pay.firms)]]
    const rowY = top + (wide ? 250 : 320) * s, cw = (W - pad * 2) / 3
    row.forEach(([l, v], i) => { T(l.toUpperCase(), pad + i * cw, rowY, 21 * s, 500, 'rgba(255,255,255,.5)', mono); T(v, pad + i * cw, rowY + 64 * s, fit(v, 54 * s, cw - 20 * s, 600), 600) })
    const by = rowY + 130 * s, bh = H - by - pad - (o.handle ? 140 : 70) * s
    if (!D.pay.n) T('Log payouts on your funded accounts or upload certificates in Achievements.', pad, by + 40 * s, 24 * s, 500, 'rgba(255,255,255,.45)')
    if (bh > 80 * s) stippleBars(ctx, D.pay.monthly.map(m => m.v), pad, by, W - pad * 2, bh, D.pay.monthly.map(m => m.m))
  }
  if (o.handle) T(o.handle, pad, H - pad + 6 * s, 30 * s, 600, 'rgba(255,255,255,.85)')
  grain(ctx, W, H)
}

export default function Share({ trades = [], accounts = [], certs = [], settings, setSettings }) {
  const saved = settings.share || {}
  const [o, setO] = useState(() => ({ type: 'pnl', period: '30', format: 'square', scene: 'dust', hide: false, handle: '', title: '', brand: 'QTF Journal', stats: ['winrate', 'pf', 'n', 'exp', 'best', 'green'], ...saved }))
  const set = patch => { setO(x => ({ ...x, ...patch })); setSettings(s => ({ ...s, share: { ...(s.share || {}), ...patch } })) }
  const cv = useRef(), [msg, setMsg] = useState('')

  const D = useMemo(() => {
    const rc = o.type === 'recap' && o.recap
    const list = rc ? trades.filter(t => t.date >= rc.from && t.date <= rc.to) : inPeriod(trades, o.period), s = stats(list)
    const sorted = [...list].sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || ''))); let v = 0
    const curve = [0, ...sorted.map(t => (v += +t.pnl || 0))]
    const days = {}; list.forEach(t => { days[t.date] = (days[t.date] || 0) + (+t.pnl || 0) })
    const dv = Object.values(days), green = dv.length ? Math.round(dv.filter(x => x > 0).length / dv.length * 100) + '%' : '—'
    const rs = list.map(t => t.r).filter(x => x !== '' && x != null && isFinite(+x)).map(Number), r = rs.length >= list.length * .6 && rs.length ? rs.reduce((a, b) => a + b, 0) : null
    const evs = accounts.flatMap(a => (a.events || []).filter(e => e.type === 'payout' && +e.amount).map(e => ({ amount: +e.amount, date: e.date, firm: a.firm })))
    const src = certs.some(c => +c.amount) ? certs.filter(c => +c.amount).map(c => ({ amount: +c.amount, date: c.date, firm: c.firm })) : evs
    const mm = {}; src.forEach(p => { const k = (p.date || '').slice(0, 7); if (k) mm[k] = (mm[k] || 0) + p.amount })
    const monthly = Object.keys(mm).sort().slice(-12).map(k => ({ m: MONTHS[+k.slice(5) - 1].slice(0, 3), v: mm[k] }))
    const pay = { total: src.reduce((a, p) => a + p.amount, 0), n: src.length, best: Math.max(0, ...src.map(p => p.amount)), firms: new Set(src.map(p => p.firm).filter(Boolean)).size, months: Object.keys(mm).length, monthly }
    const stat = (k, hide) => ({
      winrate: ['Win rate', s.winrate.toFixed(0) + '%'], pf: ['Profit factor', isFinite(s.pf) ? s.pf.toFixed(2) : '∞'], n: ['Trades', String(s.n)],
      exp: hide ? ['Avg R', s.avgR.toFixed(2) + 'R'] : ['Expectancy', usd(s.expectancy)], avgR: ['Avg R', s.avgR.toFixed(2) + 'R'],
      best: hide ? ['Green days', green] : ['Best day', usd(Math.max(0, ...dv))], green: ['Green days', green], streak: ['Best win streak', String(s.bestStreak)],
      dd: hide ? ['Max drawdown', s.total ? Math.round(s.maxDD / Math.max(1, Math.abs(s.total)) * 100) + '% of P&L' : '—'] : ['Max drawdown', usd(-s.maxDD)],
    })[k]
    const dayBars = []; if (rc) for (let d = rc.from; d <= rc.to;) { const x = new Date(d + 'T12:00'); if (![0, 6].includes(x.getDay()) || days[d]) dayBars.push({ v: days[d] || 0, l: (rc.to.slice(0, 7) === rc.from.slice(0, 7) && (new Date(rc.to) - new Date(rc.from)) > 8 * 864e5) ? String(x.getDate()) : x.toLocaleDateString('en-US', { weekday: 'short' }) }); x.setDate(x.getDate() + 1); d = x.toISOString().slice(0, 10) }
    return { s, curve, green, bestDay: Math.max(0, ...dv), r, pay, stat, recap: rc, days: dayBars, label: rc ? rc.label : periodLabel(o.period, trades) }
  }, [trades, accounts, certs, o.period, o.type, o.recap?.from])

  useEffect(() => { if (cv.current) document.fonts?.ready.then(() => render(cv.current, o, D)) }, [o, D])

  const blob = () => new Promise(r => cv.current.toBlob(r, 'image/png'))
  const fname = `qtf-${o.type}-${todayStr()}.png`
  const download = async () => { const b = await blob(), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = fname; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000) }
  const share = async () => { const f = new File([await blob()], fname, { type: 'image/png' }); if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f], title: 'QTF Journal' }) } catch {} } else download() }
  const copy = async () => { try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob() })]); setMsg('Copied — paste it into Telegram, X or Discord.') } catch { setMsg('Copy isn’t supported here — use Download.') } setTimeout(() => setMsg(''), 3500) }
  const [W, H] = FORMATS[o.format]
  const Seg = ({ k, opts }) => <div className="seg">{opts.map(([v, l]) => <button key={v} className={o[k] === v ? 'on' : ''} onClick={() => set({ [k]: v })}>{l}</button>)}</div>

  return <div className="share">
    <div className="share-prev card"><canvas ref={cv} style={{ aspectRatio: `${W} / ${H}` }} aria-label="Share card preview" /></div>
    <div className="share-opts card">
      <div className="lk-lab">Card</div><Seg k="type" opts={[['pnl', 'P&L'], ['stats', 'Stats'], ['payouts', 'Payouts'], ...(o.recap ? [['recap', 'Recap']] : [])]} />
      {o.type === 'recap' && <div className="note">{o.recap?.label} — change it on the Recap page.</div>}
      {!['payouts', 'recap'].includes(o.type) && <><div className="lk-lab">Period</div><Seg k="period" opts={PERIODS} /></>}
      <div className="lk-lab">Format</div><Seg k="format" opts={Object.entries(FORMATS).map(([k, v]) => [k, v[2]])} />
      <div className="lk-lab">Background</div><Seg k="scene" opts={SCENES} />
      {o.type === 'stats' && <><div className="lk-lab">Stats · pick up to 6</div>
        <div className="board-chips">{STAT_KEYS.map(([k, l]) => <button key={k} className={'chipbtn' + (o.stats.includes(k) ? ' on' : '')} aria-pressed={o.stats.includes(k)}
          onClick={() => set({ stats: o.stats.includes(k) ? o.stats.filter(x => x !== k) : [...o.stats, k].slice(-6) })}>{l}</button>)}</div></>}
      <div className="lk-lab">Text</div>
      <div className="share-text">
        <input className="inp" placeholder="Headline (optional)" value={o.title} onChange={e => set({ title: e.target.value })} aria-label="Headline" />
        <input className="inp" placeholder="@handle or t.me/channel" value={o.handle} onChange={e => set({ handle: e.target.value })} aria-label="Handle" />
        <input className="inp" placeholder="Brand name" value={o.brand} onChange={e => set({ brand: e.target.value })} aria-label="Brand" />
      </div>
      <label className="share-hide"><input type="checkbox" checked={o.hide} onChange={e => set({ hide: e.target.checked })} /> Hide dollar amounts <span className="note">— show R, win rate and counts instead</span></label>
      <div className="share-btns"><button className="btn primary" onClick={share}>Share</button><button className="btn" onClick={download}>Download PNG</button><button className="btn" onClick={copy}>Copy image</button></div>
      {msg && <div className="note">{msg}</div>}
      <div className="note">{W}×{H}px. Your choices are remembered for next time.</div>
    </div>
  </div>
}
