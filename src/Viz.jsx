import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { money, plain } from './utils'
import { getLang, tr } from './i18n'

// ——— shared ———
const reduce = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
const played = new Set()                       // entrance runs once per page load, not on every tab switch
const fmtK = v => (v < 0 ? '−' : '') + '$' + (Math.abs(v) >= 1000 ? (Math.abs(v) / 1000).toFixed(Math.abs(v) >= 10000 ? 0 : 1) + 'k' : Math.round(Math.abs(v)))
// (i) hint: hover, focus or tap shows a short explanation; rendered on top of everything so cards never clip it
export function Info({ text }) {
  const [box, setBox] = useState(null), ref = useRef()
  const show = () => { const r = ref.current.getBoundingClientRect(); setBox({ x: Math.min(Math.max(12, r.left + r.width / 2), innerWidth - 12), y: r.bottom + 8, up: r.bottom > innerHeight - 160, top: r.top - 8 }) }
  useEffect(() => { if (!box) return; const off = () => setBox(null); addEventListener('scroll', off, true); return () => removeEventListener('scroll', off, true) }, [box])
  return <><button type="button" ref={ref} className="vi" aria-label={text} onMouseEnter={show} onMouseLeave={() => setBox(null)} onFocus={show} onBlur={() => setBox(null)}
    onClick={e => { e.stopPropagation(); show() }}>i</button>
    {box && createPortal(<div className="tip" role="tooltip" style={{ left: box.x, top: box.up ? undefined : box.y, bottom: box.up ? innerHeight - box.top : undefined }}>{text}</div>, document.body)}</>
}
export function VHead({ title, info, right, children }) {
  return <div className="vh"><div className="vh-l"><b>{title}</b>{children}{info && <Info text={info} />}</div>{right && <div className="vh-r">{right}</div>}</div>
}

// Monte Carlo: replay the next n trades by resampling your own results
export function replay(pnls, start, n = 50, paths = 400, seed = 7, target = null, floor = null) {
  const r = rng(seed), out = [], src = pnls.length ? pnls : [0]
  let hit = 0, touch = 0
  for (let p = 0; p < paths; p++) {
    let v = start, path = [v], done = false, touched = false
    for (let i = 0; i < n; i++) {
      v += src[Math.floor(r() * src.length)]; path.push(v)
      if (!done && target != null && v >= target) { hit++; done = true }
      if (!touched && floor != null && v <= floor) { touch++; touched = true; if (!done) done = true }
    }
    out.push(path)
  }
  return { paths: out, pass: target != null ? hit / paths : null, touch: floor != null ? touch / paths : null }
}

// ——— 3D equity: stippled history + fan of replayed futures; drag to turn ———
export function Equity3D({ hist, futures, target, floor, height = 420 }) {
  const ref = useRef(), wrap = useRef()
  const view = useRef({ yaw: -0.42, pitch: 0.32, vy: 0, vp: 0, prog: 1 })
  const geo = useMemo(() => {
    const H = hist.length ? hist : [0], N = futures[0]?.length || 1
    const sorted = futures.map(p => p[p.length - 1]).sort((a, b) => a - b)
    const lo = Math.min(...H, sorted[Math.floor(sorted.length * .03)] ?? 0, floor ?? Infinity)
    const hi = Math.max(...H, sorted[Math.floor(sorted.length * .97)] ?? 0, target ?? -Infinity)
    const Y = v => -0.5 + (v - lo) / (hi - lo || 1)                          // -0.5 .. 0.5
    const hx = i => -1 + (i / Math.max(1, H.length - 1)) * 1.15               // history: -1 .. 0.15
    const fx = i => 0.15 + (i / Math.max(1, N - 1)) * 0.85                     // future: 0.15 .. 1
    const r = rng(11), dots = []
    const dense = Math.min(9000, 2600 + H.length * 45)
    for (let k = 0; k < dense; k++) {                                          // stipple under the curve, denser near it
      const t = r() * (H.length - 1), i = Math.floor(t), f = t - i
      const v = H[i] + ((H[i + 1] ?? H[i]) - H[i]) * f
      const depth = Math.pow(r(), 2.2) * (Y(v) - Y(lo))
      dots.push([hx(t), Y(v) - depth, (r() - .5) * .08, 1 - depth * 1.2, (r() - .5) * 2.4, (r() - .5) * 1.6, (r() - .5) * 1.4, r() * .35])  // + start position & delay for the dust entrance
    }
    const fan = []                                                             // stipple cloud under the replayed paths
    for (let k = 0; k < 5200 && futures.length; k++) {
      const pi = Math.floor(r() * futures.length), p = futures[pi], i = 1 + Math.floor(r() * (p.length - 1))
      const zs = (pi / Math.max(1, futures.length - 1) - .5) * .9 * (i / (p.length - 1)), dep = Math.pow(r(), 3) * .22
      fan.push([fx(i), Y(p[i]) - dep, zs, 1 - dep * 4])
    }
    const median = [...futures].sort((a, b) => a[a.length - 1] - b[b.length - 1])[Math.floor(futures.length / 2)] || []
    const show = futures.filter((_, i) => i % Math.max(1, Math.floor(futures.length / 46)) === 0).slice(0, 46)
    let hiI = 0, loI = 0; H.forEach((v, i) => { if (v > H[hiI]) hiI = i; if (v < H[loI]) loI = i })
    return { H, N, Y, hx, fx, dots, fan, show, median, lo, hi, hiI, loI }
  }, [hist, futures, target, floor])

  useEffect(() => {
    const cv = ref.current, ctx = cv.getContext('2d'); let raf = 0, alive = true, w = 0, h = 0
    const size = () => { const b = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); w = b.width; h = b.height; cv.width = w * d; cv.height = h * d; ctx.setTransform(d, 0, 0, d, 0, 0) }
    const P = ([x, y, z]) => {
      const { yaw, pitch } = view.current
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch)
      const x1 = x * cy - z * sy, z1 = x * sy + z * cy, y1 = y * cp - z1 * sp, z2 = y * sp + z1 * cp
      const f = 3.2 / (3.2 + z2), S = Math.min(w * .44, h * .95)
      return [w / 2 + x1 * S * f, h * .54 - y1 * S * f, f]
    }
    let placed = []
    const label = (pt, text, sub, dx = 8, dy = -8) => {
      const [x, y] = P(pt); ctx.font = '600 12px "Geist Variable",Inter,sans-serif'
      const m = ctx.measureText(text).width; ctx.font = '11px "Geist Mono Variable",monospace'; const ms = sub ? ctx.measureText(sub).width + 6 : 0
      let lx = x + dx; const tw = m + ms; if (lx + tw > w - 8) lx = Math.max(8, x - tw - 8); if (lx < 8) lx = 8
      const box = [lx - 9, y + dy - 17, lx + tw + 9, y + dy + 8]
      if (placed.some(b => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1])) return
      placed.push(box)
      ctx.fillStyle = 'rgba(12,12,13,.88)'; ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.lineWidth = 1
      ctx.beginPath(); ctx.roundRect(lx - 7, y + dy - 15, tw + 14, 21, 6); ctx.fill(); ctx.stroke()
      ctx.font = '600 12px "Geist Variable",Inter,sans-serif'; ctx.fillStyle = '#f4f4f5'; ctx.fillText(text, lx, y + dy)
      if (sub) { ctx.font = '11px "Geist Mono Variable",monospace'; ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fillText(sub, lx + m + 6, y + dy) }
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, 2.6, 0, 7); ctx.fill()
    }
    const draw = () => {
      const g = geo, prog = view.current.prog; placed = []
      ctx.clearRect(0, 0, w, h)
      const floorY = g.Y(g.lo)
      ctx.strokeStyle = 'rgba(255,255,255,.045)'; ctx.lineWidth = 1                    // floor grid for depth
      for (let i = 0; i <= 10; i++) { const x = -1 + i * .2, a = P([x, floorY, -.45]), b = P([x, floorY, .45]); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke() }
      for (let i = 0; i <= 4; i++) { const z = -.45 + i * .225, a = P([-1, floorY, z]), b = P([1, floorY, z]); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke() }
      for (const d of g.dots) {                     // dust flies in and settles into the stipple
        const k = prog >= 1 ? 1 : Math.max(0, Math.min(1, (prog - d[7]) / .65)), e = 1 - Math.pow(1 - k, 3)
        const pt = k >= 1 ? d : [d[4] + (d[0] - d[4]) * e, d[5] + (d[1] - d[5]) * e, d[6] + (d[2] - d[6]) * e]
        const [x, y, f] = P(pt); ctx.fillStyle = `rgba(255,255,255,${(.18 + d[3] * .5) * Math.min(1, f) * (.35 + .65 * e)})`; ctx.fillRect(x, y, 1.15, 1.15) }
      const lineK = Math.max(0, (prog - .55) / .45), xMax = -1 + 1.15 * lineK
      if (lineK > 0) { ctx.beginPath(); g.H.forEach((v, i) => { const x = g.hx(i); if (x > xMax) return; const [px, py] = P([x, g.Y(v), 0]); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py) })
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6; ctx.stroke() }
      const fade = Math.max(0, (prog - .75) / .25)
      if (fade > 0) {
        const last = g.H[g.H.length - 1]
        for (const d of g.fan) { const [x, y, f] = P(d); ctx.fillStyle = `rgba(255,255,255,${(.08 + d[3] * .3) * Math.min(1, f) * fade})`; ctx.fillRect(x, y, 1.1, 1.1) }
        g.show.forEach((p, k) => {
          const zSpread = (k / Math.max(1, g.show.length - 1) - .5) * .9
          ctx.beginPath(); p.forEach((v, i) => { const [px, py] = P([g.fx(i), g.Y(v), zSpread * (i / (p.length - 1))]); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py) })
          ctx.strokeStyle = `rgba(255,255,255,${.16 * fade})`; ctx.lineWidth = 1; ctx.stroke()
        })
        ctx.beginPath(); g.median.forEach((v, i) => { const [px, py] = P([g.fx(i), g.Y(v), 0]); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py) })
        ctx.strokeStyle = `rgba(255,255,255,${.9 * fade})`; ctx.lineWidth = 1.4; ctx.stroke()
        const line = (v, name) => { const a = P([-1, g.Y(v), 0]), b = P([1, g.Y(v), 0]); ctx.setLineDash([3, 4]); ctx.strokeStyle = `rgba(255,255,255,${.35 * fade})`; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); ctx.setLineDash([]) }
        label([g.hx(g.H.length - 1), g.Y(last), 0], `${tr('Today')} ${money(last)}`, null, -20, -14)
        if (target != null) { line(target); label([1, g.Y(target), 0], tr('Target'), fmtK(target), -60, -8) }
        if (floor != null) { line(floor); label([1, g.Y(floor), 0], tr('Floor'), fmtK(floor), -56, 16) }
        const mEnd = g.median[g.median.length - 1]; if (mEnd != null) label([1, g.Y(mEnd), 0], `+${g.N - 1} ${tr('trades')} · ${money(mEnd - last)}`, tr('middle'), 10, 4)
        if (g.H.length > 3) { label([g.hx(g.hiI), g.Y(g.H[g.hiI]), 0], `${getLang() === 'ru' ? 'Пик' : 'High'} ${money(g.H[g.hiI])}`, null, -40, -12); if (g.H[g.loI] < 0) label([g.hx(g.loI), g.Y(g.H[g.loI]), 0], `${getLang() === 'ru' ? 'Минимум' : 'Low'} ${money(g.H[g.loI])}`, null, 8, 18) }
      }
    }
    const loop = () => {
      const v = view.current
      if (!drag.on && (Math.abs(v.vy) > 1e-4 || Math.abs(v.vp) > 1e-4)) { v.yaw += v.vy; v.pitch = Math.max(-.15, Math.min(1.1, v.pitch + v.vp)); v.vy *= .92; v.vp *= .92 }
      draw()
      if (alive && (drag.on || Math.abs(v.vy) > 1e-4 || Math.abs(v.vp) > 1e-4 || v.prog < 1)) raf = requestAnimationFrame(loop)
    }
    const kick = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(loop) }
    const drag = { on: false, x: 0, y: 0 }
    const down = e => { drag.on = true; drag.x = e.clientX; drag.y = e.clientY; cv.setPointerCapture(e.pointerId); kick() }
    const move = e => { if (!drag.on) return; const v = view.current, dx = (e.clientX - drag.x) * .006, dy = (e.clientY - drag.y) * .006
      v.yaw += dx; v.pitch = Math.max(-.15, Math.min(1.1, v.pitch + dy)); v.vy = dx; v.vp = dy; drag.x = e.clientX; drag.y = e.clientY }
    const up = () => { drag.on = false; kick() }
    const reset = () => { Object.assign(view.current, { yaw: -0.42, pitch: 0.32, vy: 0, vp: 0 }); kick() }
    cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('dblclick', reset)
    const ro = new ResizeObserver(() => { size(); kick() }); ro.observe(cv); size()
    // entrance: the line draws left to right once per page load
    if (!played.has('eq') && !reduce()) { played.add('eq'); const t0 = performance.now(); view.current.prog = 0
      const step = now => { const p = Math.min(1, (now - t0) / 1100); view.current.prog = p; if (p < 1 && alive) requestAnimationFrame(step); kick() }; requestAnimationFrame(step) }
    else view.current.prog = 1
    kick()
    return () => { alive = false; cancelAnimationFrame(raf); ro.disconnect(); cv.removeEventListener('pointerdown', down); cv.removeEventListener('pointermove', move); cv.removeEventListener('pointerup', up); cv.removeEventListener('pointercancel', up); cv.removeEventListener('dblclick', reset) }
  }, [geo])
  return <div ref={wrap} className="eq3d" style={{ height }}><canvas ref={ref} className="eq3d-cv" /></div>
}

// ——— stippled bars on canvas: each bar is made of dust that flies in and settles ———
export function StippleBars({ data, height = 220, gapAfter = -1, groups, best = true, fmt = money }) {
  const ref = useRef(), st = useRef({ hov: -1, prog: 1, dots: [], bars: [], w: 0 })
  const key = data.map(d => d.name + ':' + Math.round(d.pnl)).join('|')
  useEffect(() => {
    const cv = ref.current; if (!cv) return
    const ctx = cv.getContext('2d'); let alive = true, raf = 0, w = 0, h = height
    const layout = () => {
      const b = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1); w = b.width; cv.width = w * dpr; cv.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const top = 24, bot = groups ? 40 : 22, vals = data.map(d => d.pnl), mx = Math.max(0, ...vals), mn = Math.min(0, ...vals), rngV = (mx - mn) || 1
      const zero = top + (h - top - bot) * (mx / rngV), gap = gapAfter >= 0 ? 18 : 0, bw = (w - gap) / data.length, r = rng(5)
      const bars = data.map((d, i) => { const x0 = i * bw + (gapAfter >= 0 && i > gapAfter ? gap : 0), hh = Math.max(1.5, Math.abs(d.pnl) / rngV * (h - top - bot))
        return { x: x0 + bw * .2, w: bw * .6, y: d.pnl >= 0 ? zero - hh : zero, h: hh, cx: x0 + bw / 2, slot: [x0, x0 + bw], d } })
      const dots = []
      bars.forEach((bar, i) => { const n = Math.min(900, Math.max(14, Math.round(bar.w * bar.h * .42)))
        for (let k = 0; k < n; k++) dots.push({ i, x: bar.x + r() * bar.w, y: bar.y + r() * bar.h, a: (bar.d.pnl >= 0 ? .55 : .26) + r() * .45, sx: r() * w, sy: r() * h, del: (i / Math.max(1, bars.length)) * .3 + r() * .25 }) })
      Object.assign(st.current, { bars, dots, zero, w, top, bot })
    }
    const draw = () => {
      const S = st.current, { bars, dots, zero, hov, prog } = S
      ctx.clearRect(0, 0, w, h)
      ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.fillRect(0, zero, w, 1)
      for (const d of dots) { const k = prog >= 1 ? 1 : Math.max(0, Math.min(1, (prog - d.del) / .5)), e = 1 - Math.pow(1 - k, 3)
        const dim = hov >= 0 && hov !== d.i ? .45 : 1
        ctx.fillStyle = `rgba(255,255,255,${d.a * dim * (.3 + .7 * e)})`; ctx.fillRect(d.sx + (d.x - d.sx) * e, d.sy + (d.y - d.sy) * e, 1.2, 1.2) }
      const done = Math.max(0, (prog - .7) / .3)
      ctx.textAlign = 'center'; ctx.font = '11px "Geist Mono Variable",monospace'
      const bi = bars.reduce((b, x, i) => x.d.pnl > bars[b].d.pnl ? i : b, 0), wi = bars.reduce((b, x, i) => x.d.pnl < bars[b].d.pnl ? i : b, 0)
      bars.forEach((b, i) => {
        if (b.d.pnl >= 0 && done) { ctx.fillStyle = `rgba(255,255,255,${(hov >= 0 && hov !== i ? .45 : 1) * done})`; ctx.fillRect(b.x, b.y, b.w, 1.6) }
        ctx.fillStyle = i === bi ? 'rgba(255,255,255,.85)' : 'rgba(255,255,255,.4)'; ctx.fillText(b.d.name, b.cx, h - (groups ? 24 : 6))
        if (done && (hov === i || (hov < 0 && best && ((i === bi && b.d.pnl > 0) || (i === wi && b.d.pnl < 0))))) {
          ctx.font = '600 12px "Geist Variable",Inter,sans-serif'; ctx.fillStyle = `rgba(245,245,247,${done})`
          ctx.fillText(fmt(b.d.pnl) + (hov === i && b.d.n ? ` · ${b.d.n}` : ''), b.cx, b.d.pnl >= 0 ? b.y - 7 : b.y + b.h + 15); ctx.font = '11px "Geist Mono Variable",monospace' }
      })
      if (gapAfter >= 0 && bars[gapAfter + 1]) { ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillText('//', (bars[gapAfter].slot[1] + bars[gapAfter + 1].slot[0]) / 2, zero + 4) }
      if (groups) { ctx.font = '600 12px "Geist Variable",Inter,sans-serif'; ctx.fillStyle = 'rgba(255,255,255,.7)'; groups.forEach(g => ctx.fillText(g.label, g.x * w, h - 5)) }
    }
    const loop = () => { draw(); if (alive && st.current.prog < 1) raf = requestAnimationFrame(loop) }
    const ro = new ResizeObserver(() => { layout(); draw() }); ro.observe(cv); layout()
    const move = e => { const x = e.clientX - cv.getBoundingClientRect().left; const i = st.current.bars.findIndex(b => x >= b.slot[0] && x < b.slot[1]); if (i !== st.current.hov) { st.current.hov = i; draw() } }
    const leave = () => { st.current.hov = -1; draw() }
    cv.addEventListener('pointermove', move); cv.addEventListener('pointerleave', leave)
    if (!played.has('bars:' + key) && !reduce()) { played.add('bars:' + key); const t0 = performance.now(); st.current.prog = 0
      const step = now => { st.current.prog = Math.min(1, (now - t0) / 1000); if (alive && st.current.prog < 1) requestAnimationFrame(step) }; requestAnimationFrame(step); raf = requestAnimationFrame(loop) }
    else { st.current.prog = 1; draw() }
    return () => { alive = false; cancelAnimationFrame(raf); ro.disconnect(); cv.removeEventListener('pointermove', move); cv.removeEventListener('pointerleave', leave) }
  }, [key, height, gapAfter])
  if (!data.length) return <div className="note">No data yet.</div>
  return <canvas ref={ref} className="sbars" style={{ height, width: '100%', display: 'block' }} />
}

// ——— result scatter: filled = win, hollow = loss; shades the zone where you do worst ———
export function ResultScatter({ points, xLabel, xFmt, yFmt, height = 300 }) {
  const [hov, setHov] = useState(null)
  const [dust] = useState(() => !played.has('scatter') && !reduce()); useEffect(() => { played.add('scatter') }, [])
  const jit = useMemo(() => { const r = rng(21); return points.map(() => [(r() - .5) * 700, (r() - .5) * 260, r() * 380]) }, [points.length])
  const W = 900, H = height, L = 52, R = 10, T = 14, B = 26
  const xs = points.map(p => p.x), ys = points.map(p => p.y)
  const x0 = Math.min(...xs), x1 = Math.max(...xs) || 1, yM = Math.max(1, ...ys.map(Math.abs))
  const X = v => L + (v - x0) / (x1 - x0 || 1) * (W - L - R), Y = v => T + (1 - (v + yM) / (2 * yM)) * (H - T - B)
  const zone = useMemo(() => {                                                    // split with the biggest win-rate gap
    const s = [...points].sort((a, b) => a.x - b.x); let best = null
    const m = Math.max(6, Math.ceil(s.length * .15)); for (let i = m; i < s.length - m; i++) {
      const a = s.slice(0, i), b = s.slice(i), wa = a.filter(p => p.y > 0).length / a.length, wb = b.filter(p => p.y > 0).length / b.length
      if (!best || Math.abs(wa - wb) > best.d) best = { d: Math.abs(wa - wb), x: s[i].x, after: wb < wa, w: (wb < wa ? b : a).filter(p => p.y > 0).length, l: (wb < wa ? b : a).filter(p => p.y <= 0).length }
    }
    return best && best.d >= .12 ? best : null
  }, [points])
  if (points.length < 3) return <div className="note">Not enough trades yet.</div>
  const ticks = 5, yt = [yM, yM / 2, 0, -yM / 2, -yM]
  return <div className="scat"><svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" style={{ height }}>
    {yt.map(v => <g key={v}><line x1={L} x2={W - R} y1={Y(v)} y2={Y(v)} stroke={v === 0 ? 'rgba(255,255,255,.18)' : 'rgba(255,255,255,.05)'} /><text x={L - 8} y={Y(v) + 4} textAnchor="end" className="sb-x">{yFmt ? yFmt(v) : fmtK(v)}</text></g>)}
    {zone && <g><rect x={zone.after ? X(zone.x) : L} y={T} width={zone.after ? W - R - X(zone.x) : X(zone.x) - L} height={H - T - B} fill="rgba(255,255,255,.045)" />
      <line x1={X(zone.x)} x2={X(zone.x)} y1={T} y2={H - B} stroke="rgba(255,255,255,.35)" />
      <text x={X(zone.x) + (zone.after ? 10 : -10)} y={T + 16} textAnchor={zone.after ? 'start' : 'end'} className="sb-v">{zone.after ? 'Past ' : 'Before '}{xFmt(zone.x)}</text>
      <text x={X(zone.x) + (zone.after ? 10 : -10)} y={T + 31} textAnchor={zone.after ? 'start' : 'end'} className="sb-x">won {zone.w}, lost {zone.l}</text></g>}
    {Array.from({ length: ticks + 1 }, (_, i) => x0 + (x1 - x0) * i / ticks).map(v => <text key={v} x={X(v)} y={H - 6} textAnchor="middle" className="sb-x">{xFmt(v)}</text>)}
    {points.map((p, i) => <circle key={i} cx={X(p.x)} cy={Y(p.y)} r={hov === i ? 5 : 3.2} className={(p.y > 0 ? 'dw' : 'dl') + (dust ? ' dust' : '')}
      style={dust ? { '--dx': jit[i][0] + 'px', '--dy': jit[i][1] + 'px', animationDelay: jit[i][2] + 'ms' } : undefined} onMouseEnter={() => setHov(i)} onMouseLeave={() => setHov(null)} />)}
  </svg>
    {hov != null && <div className="scat-tip" style={{ left: X(points[hov].x) / W * 100 + '%', top: Y(points[hov].y) / H * 100 + '%' }}>{points[hov].label} · <b>{yFmt ? yFmt(points[hov].y) : money(points[hov].y)}</b> · {xFmt(points[hov].x)}</div>}
    <div className="scat-k"><span><i className="dw" />win</span><span><i className="dl" />loss</span><span>{xLabel}</span></div>
    {zone && <div className="zone-note">{`${zone.after ? 'Past' : 'Before'} ${xFmt(zone.x)} · won ${zone.w}, lost ${zone.l}`}</div>}
  </div>
}

// ——— stippled lines: any number of series, the main one gets a dot fill that gathers from dust ———
// series: [{ name, data: (number|null)[], main?, dashed?, alpha? }]; labels: x labels (same length)
export function StippleLines({ series, labels = [], height = 220, fmt = money, refs = [], zero = true }) {
  const ref = useRef(), st = useRef({ hov: -1, prog: 1 })
  const key = series.map(s => s.name + s.data.length + Math.round(s.data.reduce((a, v) => a + (v || 0), 0))).join('|') + height
  useEffect(() => {
    const cv = ref.current; if (!cv) return
    const ctx = cv.getContext('2d'); let alive = true, w = 0, geo = null
    const N = Math.max(...series.map(s => s.data.length)), vals = series.flatMap(s => s.data.filter(v => v != null)).concat(refs.map(r => r.y), zero ? [0] : [])
    let mn = Math.min(...vals), mx = Math.max(...vals); const L = 52, T = 14, B = 22
    if (!zero) { const pad = Math.max((mx - mn) * .25, Math.abs(mx) * .02, 1); mn -= pad; mx += pad }
    const base = zero ? 0 : mn
    const layout = () => {
      const b = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); w = b.width; cv.width = w * d; cv.height = height * d; ctx.setTransform(d, 0, 0, d, 0, 0)
      const X = i => L + (N <= 1 ? 0 : i / (N - 1)) * (w - L - 8), Y = v => T + (1 - (v - mn) / ((mx - mn) || 1)) * (height - T - B)
      const r = rng(9), dots = []
      series.filter(s => s.main).forEach(s => {
        const n = Math.min(5000, Math.round(w * 6))
        for (let k = 0; k < n; k++) {
          const t = r() * (N - 1), i = Math.floor(t), f = t - i, a = s.data[i], c = s.data[i + 1] ?? a; if (a == null || c == null) continue
          const v = a + (c - a) * f, y0 = Y(v), z = Y(base), y = y0 + (z - y0) * Math.pow(r(), 1.8)
          dots.push({ x: X(t), y, a: .2 + .55 * (1 - Math.abs(y - y0) / (Math.abs(z - y0) || 1)), sx: r() * w, sy: r() * height, del: r() * .35 })
        }
      })
      geo = { X, Y, dots }
    }
    const draw = () => {
      const { X, Y, dots } = geo, { hov, prog } = st.current
      ctx.clearRect(0, 0, w, height)
      ctx.font = '10px "Geist Mono Variable",monospace'; ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.textAlign = 'right'
      ;[mx, (mx + mn) / 2, mn].forEach(v => { ctx.fillText(fmtK(v), L - 8, Y(v) + 3); ctx.fillStyle = 'rgba(255,255,255,.05)'; ctx.fillRect(L, Y(v), w - L, 1); ctx.fillStyle = 'rgba(255,255,255,.35)' })
      if (mn < 0 && mx > 0) { ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(L, Y(0), w - L, 1) }
      refs.forEach(r => { ctx.setLineDash([4, 4]); ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.beginPath(); ctx.moveTo(L, Y(r.y)); ctx.lineTo(w, Y(r.y)); ctx.stroke(); ctx.setLineDash([]); ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillText(r.label, L + 4, Y(r.y) - 4) })
      for (const d of dots) { const k = prog >= 1 ? 1 : Math.max(0, Math.min(1, (prog - d.del) / .55)), e = 1 - Math.pow(1 - k, 3); ctx.fillStyle = `rgba(255,255,255,${d.a * (.3 + .7 * e)})`; ctx.fillRect(d.sx + (d.x - d.sx) * e, d.sy + (d.y - d.sy) * e, 1.15, 1.15) }
      const lk = Math.max(0, (prog - .45) / .55)
      series.forEach(s => {
        ctx.beginPath(); let on = false
        s.data.forEach((v, i) => { if (v == null || i > (N - 1) * lk) return; const x = X(i), y = Y(v); on ? ctx.lineTo(x, y) : ctx.moveTo(x, y); on = true })
        ctx.setLineDash(s.dashed ? [4, 4] : []); ctx.strokeStyle = `rgba(255,255,255,${s.alpha ?? (s.main ? 1 : .55)})`; ctx.lineWidth = s.main ? 1.8 : 1.2; ctx.stroke(); ctx.setLineDash([])
      })
      ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255,255,255,.35)'
      const every = Math.max(1, Math.ceil(labels.length / Math.max(2, Math.floor((w - L) / 70))))
      labels.forEach((l, i) => { if (i % every === 0) ctx.fillText(l, X(i), height - 6) })
      if (hov >= 0 && prog >= 1) {
        ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(X(hov), T, 1, height - T - B)
        const rows = series.filter(s => s.name && s.data[hov] != null).slice(0, 4).map(s => `${s.name} ${fmt(s.data[hov])}`)
        if (labels[hov] != null) rows.unshift(String(labels[hov]))
        ctx.font = '12px "Geist Variable",sans-serif'; const tw = Math.max(...rows.map(t => ctx.measureText(t).width)) + 16, th = rows.length * 16 + 8
        let bx = X(hov) + 10; if (bx + tw > w) bx = X(hov) - tw - 10
        ctx.fillStyle = 'rgba(14,14,15,.94)'; ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.beginPath(); ctx.roundRect(bx, T, tw, th, 6); ctx.fill(); ctx.stroke()
        ctx.textAlign = 'left'; rows.forEach((t, i) => { ctx.fillStyle = i === 0 && labels[hov] != null ? 'rgba(255,255,255,.5)' : '#f5f5f7'; ctx.fillText(t, bx + 8, T + 18 + i * 16) })
      }
    }
    const loop = () => { draw(); if (alive && st.current.prog < 1) requestAnimationFrame(loop) }
    const ro = new ResizeObserver(() => { layout(); draw() }); ro.observe(cv); layout()
    const move = e => { const x = e.clientX - cv.getBoundingClientRect().left; let i = Math.round((x - 52) / ((w - 60) || 1) * (N - 1)); i = Math.max(0, Math.min(N - 1, i)); if (i !== st.current.hov) { st.current.hov = i; draw() } }
    const leave = () => { st.current.hov = -1; draw() }
    cv.addEventListener('pointermove', move); cv.addEventListener('pointerleave', leave)
    if (!played.has('lines:' + key) && !reduce()) { played.add('lines:' + key); const t0 = performance.now(); st.current.prog = 0
      const step = now => { st.current.prog = Math.min(1, (now - t0) / 1000); if (alive && st.current.prog < 1) requestAnimationFrame(step) }; requestAnimationFrame(step); requestAnimationFrame(loop) }
    else { st.current.prog = 1; draw() }
    return () => { alive = false; ro.disconnect(); cv.removeEventListener('pointermove', move); cv.removeEventListener('pointerleave', leave) }
  }, [key])
  if (!series.length || !series[0].data.length) return <div className="note">No data yet.</div>
  return <canvas ref={ref} className="slines" style={{ height, width: '100%', display: 'block' }} />
}
