import { useEffect, useRef, useState } from 'react'
import { getLang } from './i18n'

// Shared pieces for the Basics lessons: dust drawing, the 640×400 stage, sliders, mind maps and the ==highlighter==.
export const W = 640, H = 400, GOLD = '#f5a524', WIN = '#3fcf8e', LOSS = '#f2555a'
export const X0 = 54, X1 = 610, Y0 = 46, Y1 = 352
export const L = (ru, en) => ({ ru, en })
export const tx = v => v == null ? '' : typeof v === 'string' ? v : (getLang() === 'ru' ? v.ru : v.en)
export const ru = () => getLang() === 'ru'

export function rng(seed) { let s = Math.max(1, Math.floor(seed)); return () => (s = (s * 16807) % 2147483647) / 2147483647 }
export const gauss = r => (r() + r() + r() - 1.5) / 1.5
export const fmt = (v, d = 1) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(d)
export const usd = v => (v < 0 ? '−$' : '$') + Math.round(Math.abs(v)).toLocaleString('en-US')
export const ease = p => 1 - Math.pow(1 - Math.max(0, Math.min(1, p)), 3)
export const seg = (p, a, b) => Math.max(0, Math.min(1, (p - a) / (b - a)))

// dust along a polyline (pixel coords). Seeded so every frame redraws the same grains.
export function dustLine(ctx, pts, { color = '#fff', seed = 3, gap = 2.6, per = 3, spread = 2.6, mul = 1 } = {}) {
  const r = rng(seed); ctx.fillStyle = color
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, y1] = pts[i], [x2, y2] = pts[i + 1], n = Math.max(1, Math.round(Math.hypot(x2 - x1, y2 - y1) / gap))
    for (let k = 0; k < n; k++) { const f = k / n
      for (let j = 0; j < per; j++) { const core = j === 0, s = core ? 1.3 + r() : .6 + r() * 1.1
        ctx.globalAlpha = Math.min(1, (core ? .55 + r() * .45 : .12 + r() * .4) * mul)
        ctx.fillRect(x1 + (x2 - x1) * f + gauss(r) * (core ? .8 : spread) - s / 2, y1 + (y2 - y1) * f + gauss(r) * (core ? .8 : spread) - s / 2, s, s) } }
  }
  ctx.globalAlpha = 1
}
export function dustBox(ctx, x, y, w, h, color, seed, mul = 1, dens = 9) {
  const r = rng(seed), n = Math.max(2, Math.round(Math.abs(w * h) / dens)); ctx.fillStyle = color
  for (let i = 0; i < n; i++) { const s = .6 + r() * 1.2; ctx.globalAlpha = Math.min(1, (.25 + r() * .6) * mul); ctx.fillRect(x + r() * w, y + r() * h, s, s) }
  ctx.globalAlpha = 1
}
// a polyline cut at fraction f of its length (for "drawing" a path)
export function cut(pts, f) {
  if (f >= 1) return pts; if (f <= 0 || pts.length < 2) return pts.slice(0, 1)
  const d = [0]; for (let i = 1; i < pts.length; i++) d.push(d[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
  const goal = d[d.length - 1] * f, out = [pts[0]]
  for (let i = 1; i < pts.length; i++) { if (d[i] <= goal) { out.push(pts[i]); continue }
    const k = (goal - d[i - 1]) / (d[i] - d[i - 1]); out.push([pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k]); break }
  return out
}
const BG = (() => { const r = rng(5); return Array.from({ length: 700 }, () => [r() * W, r() * H, .03 + r() * .12, .5 + r()]) })()

export function useWidth(ref) {
  const [w, setW] = useState(640)
  useEffect(() => { const el = ref.current; if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width || 640)); ro.observe(el); return () => ro.disconnect() }, [])
  return w
}
// canvas + svg overlay in the 640×400 box
export function Stage({ draw, children, label }) {
  const box = useRef(null), cv = useRef(null), w = useWidth(box)
  useEffect(() => {
    const c = cv.current, ctx = c?.getContext?.('2d'); if (!ctx || !ctx.fillRect) return
    const dpr = Math.min(2, window.devicePixelRatio || 1), k = w / W
    c.width = Math.round(w * dpr); c.height = Math.round(w * H / W * dpr); ctx.setTransform(dpr * k, 0, 0, dpr * k, 0, 0); ctx.clearRect(0, 0, W, H)
    ctx.fillStyle = '#fff'; for (const [x, y, a, s] of BG) { ctx.globalAlpha = a; ctx.fillRect(x, y, s, s) } ctx.globalAlpha = 1
    draw(ctx)
  })
  return <div ref={box} className="mt-scene" role="img" aria-label={label}><canvas ref={cv} className="mt-cv" /><svg viewBox={`0 0 ${W} ${H}`} className="mt-svg">{children}</svg></div>
}
export const T = ({ x, y, c = 'tag', a = 'middle', s, children }) => <text x={x} y={y} className={'mt-' + c} textAnchor={a} style={{ textAnchor: a, ...s }}>{children}</text>

export function Slider({ label, value, min, max, step = 1, onChange, show }) {
  return <label className="ls-sl"><span>{label}</span><input type="range" min={min} max={max} step={step} value={value} onChange={e => onChange(+e.target.value)} /><b>{show ? show(value) : value}</b></label>
}

// text with ==highlights== → <mark>
export function HL({ text }) {
  const parts = tx(text).split(/==(.+?)==/g)
  return <>{parts.map((s, i) => i % 2 ? <mark key={i} className="ls-hl">{s}</mark> : s)}</>
}

// mind map: centre → branches (left / right / bottom row) → leaves. Lines draw in with p.
export function MindMap({ p, center, sub, nodes, formula, note }) {
  const C = [320, 200], lp = i => seg(p, .1 + i * .15, .4 + i * .15)
  return <Stage label="mind map" draw={ctx => { nodes.forEach((n, i) => { const t = lp(i); if (!t) return
      dustLine(ctx, [C, [C[0] + (n.at[0] - C[0]) * t, C[1] + (n.at[1] - C[1]) * t]], { seed: 70 + i, gap: 3, per: 2, spread: 1.6, color: n.c, mul: .8 }) }) }}>
    <g><circle cx={C[0]} cy={C[1]} r="52" fill="#0b0b0c" stroke="#fff" strokeOpacity=".5" /><T x={C[0]} y={C[1] - 2} c="pt" s={{ fontSize: 14 }}>{tx(center)}</T>
      {sub && <T x={C[0]} y={C[1] + 16} c="fib">{tx(sub)}</T>}</g>
    {nodes.map((n, i) => { const t = lp(i); if (!t) return null; const side = n.at[0] < 320 ? 'end' : n.at[0] > 320 ? 'start' : 'middle', label = tx(n.k) + (n.mult ? ' ×' : ''), bw = Math.max(104, label.length * 8.4 + 26)
      return <g key={i} style={{ opacity: t }}>
        <rect x={n.at[0] - bw / 2} y={n.at[1] - 16} width={bw} height="30" rx="15" fill="#0b0b0c" stroke={n.c} strokeOpacity=".8" />
        <T x={n.at[0]} y={n.at[1] + 4} c="pt" s={{ fontSize: 14, fill: n.c }}>{label}</T>
        {n.sub.map((s, j) => { const row = side === 'middle', [x, y] = row ? [n.at[0] - (n.sub.length - 1) * 75 + j * 150, n.at[1] + 42] : [n.at[0] + (side === 'end' ? 50 : -50), n.at[1] + 40 + j * 19]
          return <T key={j} x={x} y={y} a={row ? 'middle' : side === 'end' ? 'end' : 'start'} s={{ opacity: seg(t, .5, 1) }}>· {tx(s)}</T> })}
      </g> })}
    {p > .85 && <g style={{ opacity: seg(p, .85, 1) }}><T x={C[0]} y={34} c="gold" s={{ fontSize: 15 }}>{tx(formula)}</T>
      {note && <T x={C[0]} y={52} c="fib">{tx(note)}</T>}</g>}
  </Stage>
}

// split text into lines of at most n characters
export const wrap = (t, n = 14) => tx(t).split(' ').reduce((rows, w) => { const l = rows[rows.length - 1]; if (l && (l + ' ' + w).length <= n) rows[rows.length - 1] = l + ' ' + w; else rows.push(w); return rows }, [])

// a checklist scene: items = [[title, sub?], ...]
export function Checklist({ p, items, title, foot, color = GOLD }) {
  const y0 = 80, rh = Math.min(46, 280 / items.length)
  return <Stage label="checklist" draw={ctx => items.forEach((_, i) => { const t = seg(p, .08 + i * .12, .2 + i * .12); dustBox(ctx, 90, y0 + i * rh - 10, 16, 16, t >= 1 ? color : '#555', 10 + i, t >= 1 ? 1.6 : .6, 1.3) })}>
    {items.map(([a, b], i) => <g key={i}><T x={120} y={y0 + i * rh + 3} a="start" c="tag" s={{ fill: '#fff', fontSize: 13 }}>{tx(a)}</T>{b && <T x={120} y={y0 + i * rh + 19} a="start" c="fib">{tx(b)}</T>}</g>)}
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{tx(title)}</T>{foot && <T x={W / 2} y={376} c="fib">{tx(foot)}</T>}
  </Stage>
}
// a small table scene: cols = [header...], rows = [[cell...]...]; first column left-aligned
export function Table({ p, cols, rows, title, foot, x = [70], colors = [] }) {
  const n = cols.length, xs = x.length === n ? x : cols.map((_, i) => i ? 70 + 170 + (i - 1) * ((560 - 170) / Math.max(1, n - 1)) + 40 : 70), y0 = 96, rh = Math.min(36, 260 / rows.length)
  return <Stage label="table" draw={ctx => rows.forEach((_, i) => { const t = seg(p, .05 + i * .08, .2 + i * .08); if (t) dustBox(ctx, 56, y0 + i * rh - 14, 4, 18, colors[i] || GOLD, 10 + i, t * 1.6, 1.4) })}>
    {cols.map((c, i) => <T key={i} x={xs[i]} y={y0 - 22} a={i ? 'middle' : 'start'} c="fib">{tx(c)}</T>)}
    {rows.map((r, i) => <g key={i} style={{ opacity: seg(p, .05 + i * .08, .2 + i * .08) }}>{r.map((c, j) => <T key={j} x={xs[j]} y={y0 + i * rh} a={j ? 'middle' : 'start'} c="tag" s={{ fill: j ? undefined : '#fff', fontWeight: j ? 400 : 600, fontSize: 12.5 }}>{tx(c)}</T>)}</g>)}
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{tx(title)}</T>{foot && <T x={W / 2} y={376} c="fib">{tx(foot)}</T>}
  </Stage>
}
