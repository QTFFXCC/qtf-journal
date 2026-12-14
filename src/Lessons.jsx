import { useEffect, useMemo, useRef, useState } from 'react'
import { getLang } from './i18n'

// "Basics" — lessons drawn in the same dust style as Methods. Each slide is a small scene with its own canvas,
// an SVG overlay and (sometimes) controls. Lesson 0: how a trader actually makes money — repetition, EV, EV prop, execution.
const W = 640, H = 400, GOLD = '#f5a524', WIN = '#3fcf8e', LOSS = '#f2555a'
const L = (ru, en) => ({ ru, en })
const tx = v => v == null ? '' : typeof v === 'string' ? v : (getLang() === 'ru' ? v.ru : v.en)
const ru = () => getLang() === 'ru'
const X0 = 54, X1 = 610, Y0 = 46, Y1 = 352

function rng(seed) { let s = Math.max(1, Math.floor(seed)); return () => (s = (s * 16807) % 2147483647) / 2147483647 }
const gauss = r => (r() + r() + r() - 1.5) / 1.5
const fmt = (v, d = 1) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(d)
const usd = v => (v < 0 ? '−$' : '$') + Math.round(Math.abs(v)).toLocaleString('en-US')

// equity path in R: win w.p. wr → +rr, else −1
function path(seed, n, wr, rr, err = 0) {
  const r = rng(seed), e = rng(seed * 7 + 3), out = [0]
  for (let i = 0; i < n; i++) { const w = r() < wr, bad = e() < err
    out.push(out[i] + (bad ? (w ? rr * .6 : -1.5) : w ? rr : -1)) }
  return out
}
// a seed whose first 5 trades are red but 500 trades end near the expectation — the whole point of the lesson
const HERO = (() => { for (let s = 1; s < 4000; s++) { const p = path(s, 500, .55, 1); if (p[5] <= -1 && p[5] >= -3 && p[500] > 42 && p[500] < 58 && Math.min(...p.slice(0, 60)) < -4) return s } return 17 })()

// dust along a polyline (pixel coords). Seeded so a frame redraws the same grains.
function dustLine(ctx, pts, { color = '#fff', seed = 3, gap = 2.6, per = 3, spread = 2.6, mul = 1 } = {}) {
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
function dustBox(ctx, x, y, w, h, color, seed, mul = 1) {
  const r = rng(seed), n = Math.max(2, Math.round(Math.abs(w * h) / 9)); ctx.fillStyle = color
  for (let i = 0; i < n; i++) { const s = .6 + r() * 1.2; ctx.globalAlpha = (.25 + r() * .6) * mul; ctx.fillRect(x + r() * w, y + r() * h, s, s) }
  ctx.globalAlpha = 1
}
const BG = (() => { const r = rng(5); return Array.from({ length: 700 }, () => [r() * W, r() * H, .03 + r() * .12, .5 + r()]) })()

function useWidth(ref) {
  const [w, setW] = useState(640)
  useEffect(() => { const el = ref.current; if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width || 640)); ro.observe(el); return () => ro.disconnect() }, [])
  return w
}
// canvas + svg overlay in the 640×400 box
function Stage({ draw, children, label }) {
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
const T = ({ x, y, c = 'tag', a = 'middle', s, children }) => <text x={x} y={y} className={'mt-' + c} textAnchor={a} style={s}>{children}</text>
const ease = p => 1 - Math.pow(1 - Math.max(0, Math.min(1, p)), 3)
const seg = (p, a, b) => Math.max(0, Math.min(1, (p - a) / (b - a)))

// scales for an equity chart
function scale(n, lo, hi) { const sx = i => X0 + (X1 - X0) * i / n, sy = v => Y1 - (Y1 - Y0) * (v - lo) / (hi - lo); return { sx, sy } }
function Axis({ sy, lo, hi, n, step }) {
  const ticks = []; for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) ticks.push(v)
  return <g>{ticks.map(v => <g key={v}><line x1={X0} x2={X1} y1={sy(v)} y2={sy(v)} stroke="#fff" strokeOpacity={v === 0 ? .28 : .06} strokeDasharray={v === 0 ? '' : '2 4'} /><T x={X0 - 8} y={sy(v) + 4} c="fib" a="end">{v > 0 ? '+' + v : v}R</T></g>)}
    <T x={X1} y={Y1 + 22} c="fib" a="end">{ru() ? `сделки → ${n}` : `trades → ${n}`}</T></g>
}

// ——— slides ———
function S_Five({ p }) {
  const eq = useMemo(() => path(HERO, 5, .55, 1), []), { sx, sy } = scale(5, -4, 4), shown = 5 * ease(p)
  const pts = eq.map((v, i) => [sx(i), sy(v)]).filter((_, i) => i <= Math.ceil(shown))
  return <Stage label="five trades" draw={ctx => dustLine(ctx, pts.slice(0, Math.floor(shown) + 1).concat(shown % 1 && pts[Math.ceil(shown)] ? [[pts[Math.floor(shown)][0] + (pts[Math.ceil(shown)][0] - pts[Math.floor(shown)][0]) * (shown % 1), pts[Math.floor(shown)][1] + (pts[Math.ceil(shown)][1] - pts[Math.floor(shown)][1]) * (shown % 1)]] : []), { seed: 9, gap: 2.2, per: 5, spread: 3.2 })}>
    <Axis sy={sy} lo={-4} hi={4} n={5} step={1} />
    {eq.slice(1).map((v, i) => i + 1 <= shown && <g key={i}><T x={sx(i + 1)} y={sy(v) + (v > eq[i] ? -14 : 22)} c="pt" s={{ fill: v > eq[i] ? WIN : LOSS, fontSize: 15 }}>{v > eq[i] ? '+1R' : '−1R'}</T></g>)}
    {p > .8 && <g style={{ opacity: seg(p, .8, 1) }}><T x={W / 2} y={34} c="gold" s={{ fontSize: 14 }}>{ru() ? `5 сделок: ${fmt(eq[5], 0)}R. Система плохая? По 5 сделкам этого не узнать.` : `5 trades: ${fmt(eq[5], 0)}R. Is the system bad? Five trades can't tell you.`}</T></g>}
  </Stage>
}

function S_Many({ p }) {
  const N = 500, eq = useMemo(() => path(HERO, N, .55, 1), []), lo = Math.min(-6, ...eq) - 2, hi = Math.max(...eq) + 6
  const n = Math.round(5 + (N - 5) * ease(seg(p, 0, .75))), { sx, sy } = scale(n, lo, hi)
  const pts = eq.slice(0, n + 1).map((v, i) => [sx(i), sy(v)]), ev = seg(p, .75, 1)
  return <Stage label="500 trades" draw={ctx => { dustLine(ctx, pts, { seed: 9, gap: 2.4, per: 3, spread: 2.4 })
      if (ev) { ctx.setLineDash([3, 5]); ctx.strokeStyle = GOLD; ctx.globalAlpha = ev * .9; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(sx(0), sy(0)); ctx.lineTo(sx(n), sy(.1 * n)); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1 } }}>
    <Axis sy={sy} lo={lo} hi={hi} n={n} step={n > 100 ? 20 : n > 30 ? 5 : 2} />
    <rect x={sx(0)} y={sy(Math.max(...eq.slice(0, 6))) - 10} width={Math.max(4, sx(5) - sx(0))} height={sy(Math.min(...eq.slice(0, 6))) - sy(Math.max(...eq.slice(0, 6))) + 20} fill="none" stroke="#fff" strokeOpacity=".35" strokeDasharray="1 3" rx="4" />
    <T x={sx(5) + 8} y={sy(eq[5]) + 30} a="start">{ru() ? 'те самые 5 сделок' : 'those 5 trades'}</T>
    {ev > 0 && <g style={{ opacity: ev }}><T x={sx(n * .5) - 6} y={sy(.05 * n) - 12} c="gold" a="end" s={{ fontSize: 14 }}>{ru() ? `+0.1R × ${n} = ${fmt(.1 * n, 0)}R ожидание` : `+0.1R × ${n} = ${fmt(.1 * n, 0)}R expected`}</T>
      <T x={X1 - 4} y={sy(.1 * n) + 22} a="end">{ru() ? `факт: ${fmt(eq[n], 0)}R` : `actual: ${fmt(eq[n], 0)}R`}</T></g>}
  </Stage>
}

function S_Fan({ p }) {
  const N = 500, K = 48, all = useMemo(() => Array.from({ length: K }, (_, i) => path(1000 + i * 37, N, .55, 1)), [])
  const lo = Math.min(...all.map(a => Math.min(...a))) - 2, hi = Math.max(...all.map(a => Math.max(...a))) + 4, { sx, sy } = scale(N, lo, hi)
  const n = Math.round(N * ease(seg(p, 0, .8)))
  const at = k => all.map(a => a[k]), a20 = at(20), aN = at(N), pos = aN.filter(v => v > 0).length, pos20 = a20.filter(v => v > 0).length
  return <Stage label="many traders" draw={ctx => { all.forEach((a, i) => dustLine(ctx, a.slice(0, n + 1).map((v, j) => [sx(j), sy(v)]), { seed: 40 + i, gap: 4, per: 1, spread: 1, mul: .32 }))
      if (n >= 20) { a20.forEach((v, i) => dustBox(ctx, sx(20) - 3, sy(v) - 1, 6, 2, v > 0 ? WIN : LOSS, 300 + i, .9)) }
      if (p > .8) aN.forEach((v, i) => dustBox(ctx, sx(N) - 3, sy(v) - 1, 6, 2, v > 0 ? WIN : LOSS, 500 + i, seg(p, .8, 1))) }}>
    <Axis sy={sy} lo={lo} hi={hi} n={N} step={20} />
    {n >= 20 && <g><line x1={sx(20)} x2={sx(20)} y1={Y0} y2={Y1} stroke="#fff" strokeOpacity=".25" strokeDasharray="1 3" />
      <T x={sx(20) + 8} y={Y0 + 4} a="start">{ru() ? `через 20 сделок: в плюсе ${pos20} из ${K}` : `after 20 trades: ${pos20} of ${K} up`}</T>
      <T x={sx(20) + 8} y={Y0 + 20} a="start" c="fib">{ru() ? `разброс от ${fmt(Math.min(...a20), 0)}R до ${fmt(Math.max(...a20), 0)}R` : `range ${fmt(Math.min(...a20), 0)}R to ${fmt(Math.max(...a20), 0)}R`}</T></g>}
    {p > .8 && <g style={{ opacity: seg(p, .8, 1) }}><T x={X1 - 4} y={Y0 + 4} c="gold" a="end" s={{ fontSize: 14 }}>{ru() ? `через ${N}: в плюсе ${pos} из ${K}` : `after ${N}: ${pos} of ${K} up`}</T>
      <T x={W / 2} y={Y1 + 38} a="middle">{ru() ? 'одна система, разные трейдеры — разница только в дистанции' : 'one system, different traders — the only difference is distance'}</T></g>}
  </Stage>
}

function Slider({ label, value, min, max, step = 1, onChange, show }) {
  return <label className="ls-sl"><span>{label}</span><input type="range" min={min} max={max} step={step} value={value} onChange={e => onChange(+e.target.value)} /><b>{show ? show(value) : value}</b></label>
}

function S_EV({ p, st, set }) {
  const { wr, rr } = st, ev = wr / 100 * rr - (1 - wr / 100), sx = w => X0 + (X1 - X0) * (w - 20) / 60, lo = -1, hi = 2, sy = v => Y1 - (Y1 - Y0) * (v - lo) / (hi - lo)
  const curve = useMemo(() => { const o = []; for (let w = 20; w <= 80; w += .5) o.push([sx(w), sy(Math.max(lo, Math.min(hi, w / 100 * rr - (1 - w / 100))))]); return o }, [rr])
  const be = 100 / (1 + rr), d = ease(p)
  return <>
    <Stage label="EV" draw={ctx => { dustBox(ctx, sx(Math.max(20, be)), Y0, X1 - sx(Math.max(20, be)), sy(0) - Y0, WIN, 7, .18 * d)
      dustLine(ctx, curve.slice(0, Math.ceil(curve.length * d)), { seed: 4, gap: 2.4, per: 4, spread: 2.6 }) }}>
      {[-1, 0, 1, 2].map(v => <g key={v}><line x1={X0} x2={X1} y1={sy(v)} y2={sy(v)} stroke="#fff" strokeOpacity={v ? .06 : .3} strokeDasharray={v ? '2 4' : ''} /><T x={X0 - 8} y={sy(v) + 4} c="fib" a="end">{v > 0 ? '+' + v : v}R</T></g>)}
      {[20, 30, 40, 50, 60, 70, 80].map(w => <T key={w} x={sx(w)} y={Y1 + 20} c="fib">{w}%</T>)}
      <T x={X1} y={Y1 + 36} c="fib" a="end">{ru() ? 'винрейт →' : 'win rate →'}</T>
      {be >= 20 && be <= 80 && <g><line x1={sx(be)} x2={sx(be)} y1={Y0} y2={Y1} stroke={GOLD} strokeOpacity=".5" strokeDasharray="1 3" /><T x={sx(be) + 6} y={Y1 - 8} c="gold" a="start">{ru() ? `безубыток ${be.toFixed(0)}%` : `breakeven ${be.toFixed(0)}%`}</T></g>}
      {d > .6 && <g style={{ opacity: seg(p, .6, 1) }}><circle cx={sx(wr)} cy={sy(Math.max(lo, Math.min(hi, ev)))} r="7" fill="none" stroke="#fff" /><circle cx={sx(wr)} cy={sy(Math.max(lo, Math.min(hi, ev)))} r="2.5" fill="#fff" />
        <T x={sx(wr) + (wr > 62 ? -12 : 12)} y={sy(Math.max(lo, Math.min(hi, ev))) - 12} a={wr > 62 ? 'end' : 'start'} c="pt" s={{ fontSize: 15, fill: ev > 0 ? WIN : LOSS }}>EV {fmt(ev, 2)}R</T></g>}
      <T x={W / 2} y={30} c="gold" s={{ fontSize: 14 }}>EV = WR × RR − (1 − WR)</T>
    </Stage>
    <div className="ls-ctl">
      <Slider label={ru() ? 'Винрейт' : 'Win rate'} value={wr} min={25} max={75} onChange={v => set({ wr: v })} show={v => v + '%'} />
      <Slider label="RR" value={rr} min={.5} max={4} step={.1} onChange={v => set({ rr: v })} show={v => '1:' + v.toFixed(1)} />
      <div className="ls-out"><span>{ru() ? 'EV на сделку' : 'EV per trade'} <b className={ev > 0 ? 'pos' : 'neg'}>{fmt(ev, 2)}R</b></span><span>{ru() ? '× 100 сделок' : '× 100 trades'} <b className={ev > 0 ? 'pos' : 'neg'}>{fmt(ev * 100, 0)}R</b></span></div>
    </div>
  </>
}

const ERR_EV = .4 * .6 - .6 * 1.5        // an off-plan trade: cut winners, moved stops
function S_Exec({ p, st, set }) {
  const { wr, rr, ex } = st, N = 300, err = 1 - ex / 100
  const a = useMemo(() => path(HERO, N, wr / 100, rr), [wr, rr]), b = useMemo(() => path(HERO, N, wr / 100, rr, err), [wr, rr, err])
  const lo = Math.min(-8, ...a, ...b) - 2, hi = Math.max(8, ...a, ...b) + 4, { sx, sy } = scale(N, lo, hi), n = Math.round(N * ease(p))
  const ev = wr / 100 * rr - (1 - wr / 100), real = ev * (1 - err) + ERR_EV * err
  return <>
    <Stage label="execution" draw={ctx => {
      dustLine(ctx, a.slice(0, n + 1).map((v, i) => [sx(i), sy(v)]), { seed: 2, gap: 3, per: 2, spread: 1.6, mul: .55 })
      dustLine(ctx, b.slice(0, n + 1).map((v, i) => [sx(i), sy(v)]), { seed: 6, gap: 2.4, per: 3, spread: 2.4, color: err ? '#ffd9a0' : '#fff' })
      for (let i = 0; i <= n; i += 3) { const y1 = sy(a[i]), y2 = sy(b[i]); if (y2 > y1 + 2) dustBox(ctx, sx(i) - 1, y1, 2, y2 - y1, LOSS, 900 + i, .35) } }}>
      <Axis sy={sy} lo={lo} hi={hi} n={N} step={hi - lo > 80 ? 20 : 10} />
      {n > 20 && <g><T x={sx(n) - 4} y={sy(a[n]) - 10} a="end">{ru() ? `система: ${fmt(a[n], 0)}R` : `system: ${fmt(a[n], 0)}R`}</T>
        {err > 0 && <T x={sx(n) - 4} y={sy(b[n]) + 20} a="end" c="gold">{ru() ? `ты забрал: ${fmt(b[n], 0)}R` : `you took: ${fmt(b[n], 0)}R`}</T>}</g>}
    </Stage>
    <div className="ls-ctl">
      <Slider label="Execution" value={ex} min={50} max={100} onChange={v => set({ ex: v })} show={v => v + '%'} />
      <div className="ls-out"><span>{ru() ? 'EV системы' : 'System EV'} <b className={ev > 0 ? 'pos' : 'neg'}>{fmt(ev, 2)}R</b></span><span>{ru() ? 'твой EV' : 'your EV'} <b className={real > 0 ? 'pos' : 'neg'}>{fmt(real, 2)}R</b></span>
        <small>{ru() ? `${100 - ex}% сделок вне плана: сдвинутый стоп, ранний выход, пересайз` : `${100 - ex}% of trades off-plan: moved stop, early exit, oversize`}</small></div>
    </div>
  </>
}

function S_Live({ p, st, set }) {
  const { wr, rr, ex, dep, risk, tpm } = st, ev = wr / 100 * rr - (1 - wr / 100), err = 1 - ex / 100, real = ev * (1 - err) + ERR_EV * err
  const R = dep * risk / 100, month = real * tpm * R, N = tpm * 12, eq = useMemo(() => path(HERO + 3, N, wr / 100, rr, err).map(v => dep + v * R), [wr, rr, err, dep, R, N])
  const lo = Math.min(...eq), hi = Math.max(...eq), pad = (hi - lo) * .15 + R, n = Math.round(N * ease(p))
  const sx = i => X0 + (X1 - X0) * i / N, sy = v => Y1 - (Y1 - Y0) * (v - lo + pad) / (hi - lo + 2 * pad)
  let peak = eq[0], dd = 0; eq.forEach(v => { peak = Math.max(peak, v); dd = Math.max(dd, peak - v) })
  return <>
    <Stage label="live" draw={ctx => dustLine(ctx, eq.slice(0, n + 1).map((v, i) => [sx(i), sy(v)]), { seed: 12, gap: 2.4, per: 3, spread: 2.4 })}>
      <line x1={X0} x2={X1} y1={sy(dep)} y2={sy(dep)} stroke="#fff" strokeOpacity=".28" /><T x={X0 - 6} y={sy(dep) + 4} c="fib" a="end">{usd(dep)}</T>
      {[3, 6, 9, 12].map(m => <T key={m} x={sx(m * tpm)} y={Y1 + 20} c="fib">{ru() ? m + ' мес' : m + ' mo'}</T>)}
      <T x={W / 2} y={30} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Лайв: заработок = EV × сделки × $R × Execution' : 'Live: money = EV × trades × $R × Execution'}</T>
      {p > .9 && <g><T x={X1} y={Y0 - 2} a="end" c="gold">{ru() ? `за год: ${usd(eq[N] - dep)}` : `a year: ${usd(eq[N] - dep)}`}</T><T x={X1} y={Y0 + 14} a="end" c="fib">{ru() ? `макс. просадка ${usd(dd)} — твои деньги` : `max drawdown ${usd(dd)} — your money`}</T></g>}
    </Stage>
    <div className="ls-ctl">
      <Slider label={ru() ? 'Депозит' : 'Deposit'} value={dep} min={1000} max={100000} step={1000} onChange={v => set({ dep: v })} show={usd} />
      <Slider label={ru() ? 'Риск на сделку' : 'Risk per trade'} value={risk} min={.25} max={3} step={.25} onChange={v => set({ risk: v })} show={v => v + '%'} />
      <Slider label={ru() ? 'Сделок в месяц' : 'Trades a month'} value={tpm} min={5} max={60} onChange={v => set({ tpm: v })} />
      <div className="ls-out"><span>1R = <b>{usd(R)}</b></span><span>{ru() ? 'в месяц' : 'a month'} <b className={month > 0 ? 'pos' : 'neg'}>{usd(month)}</b></span><small>{ru() ? 'Лайв честный и медленный: рост ограничен твоим депозитом, а вся просадка — из твоего кармана.' : 'Live is honest and slow: growth is capped by your deposit and every drawdown is your own money.'}</small></div>
    </div>
  </>
}

function S_Prop({ p, st, set }) {
  const { fee, pass, pay } = st, K = 30, r = useMemo(() => rng(77), []), outcomes = useMemo(() => { const g = rng(77); return Array.from({ length: K }, () => g() < pass / 100) }, [pass])
  const evp = pass / 100 * pay - fee, net = []; let s = 0; outcomes.forEach(o => { s += (o ? pay : 0) - fee; net.push(s) })
  const lo = Math.min(0, ...net), hi = Math.max(1, ...net) * 1.1, sy = v => 262 - (262 - Y0 - 20) * (v - lo) / (hi - lo), bw = (X1 - X0) / K, n = Math.round(K * ease(p))
  const B0 = 322, by = v => B0 - 42 * v / Math.max(pay, fee), fh = Math.max(8, by(-fee) - B0)
  void r
  return <>
    <Stage label="prop EV" draw={ctx => { for (let i = 0; i < n; i++) { const x = X0 + i * bw + 3
        dustBox(ctx, x, B0, bw - 6, fh, LOSS, 20 + i, 1.4); dustBox(ctx, x, B0, bw - 6, fh, LOSS, 40 + i, 1.4)
        if (outcomes[i]) dustBox(ctx, x, by(pay), bw - 6, B0 - by(pay), WIN, 60 + i, 1) }
      dustLine(ctx, net.slice(0, n).map((v, i) => [X0 + (i + .5) * bw, sy(v)]), { seed: 3, gap: 2.4, per: 4, spread: 2.2, color: GOLD }) }}>
      <line x1={X0} x2={X1} y1={sy(0)} y2={sy(0)} stroke="#fff" strokeOpacity=".3" /><T x={X0 - 6} y={sy(0) + 4} c="fib" a="end">$0</T>
      <line x1={X0} x2={X1} y1={B0} y2={B0} stroke="#fff" strokeOpacity=".2" /><T x={X0 - 6} y={by(pay) + 4} c="fib" a="end" s={{ fill: WIN }}>+{usd(pay)}</T><T x={X0 - 6} y={B0 + fh + 4} c="fib" a="end" s={{ fill: LOSS }}>−{usd(fee)}</T>
      <T x={X1} y={Y1 + 20} c="fib" a="end">{ru() ? `попытки → ${K}` : `attempts → ${K}`}</T>
      <T x={W / 2} y={30} c="gold" s={{ fontSize: 14 }}>EV prop = P(funded→payout) × payout − fee</T>
      {p > .9 && <g><T x={X1} y={sy(net[K - 1]) - 12} a="end" c="gold">{ru() ? `итог ${K} попыток: ${usd(net[K - 1])}` : `${K} attempts net: ${usd(net[K - 1])}`}</T>
        <T x={X0 + 4} y={Y1 + 4} a="start">{ru() ? 'красное — максимум, что можно потерять: цена челленджа' : 'red is the most you can lose: the challenge fee'}</T></g>}
    </Stage>
    <div className="ls-ctl">
      <Slider label={ru() ? 'Цена челленджа' : 'Challenge fee'} value={fee} min={50} max={600} step={10} onChange={v => set({ fee: v })} show={usd} />
      <Slider label={ru() ? 'Доходят до выплаты' : 'Reach a payout'} value={pass} min={5} max={70} onChange={v => set({ pass: v })} show={v => v + '%'} />
      <Slider label={ru() ? 'Выплаты с аккаунта' : 'Payouts per account'} value={pay} min={200} max={8000} step={100} onChange={v => set({ pay: v })} show={usd} />
      <div className="ls-out"><span>EV prop <b className={evp > 0 ? 'pos' : 'neg'}>{usd(evp)}</b> {ru() ? 'на попытку' : 'per attempt'}</span><small>{ru() ? 'Риск обрезан ценой челленджа, а выплаты идут с капитала фирмы. Вероятность дойти до выплаты растёт от твоего EV, сайзинга (alpha, DLL) и исполнения — это считает Симулятор.' : 'Risk is capped at the fee and payouts come from the firm\'s capital. The odds of a payout grow with your EV, sizing (alpha, DLL) and execution — the Simulator computes it.'}</small></div>
    </div>
  </>
}

// mind map: center → three branches → leaves; lines draw in with p
function S_Map({ p, prop }) {
  const C = [320, 200], nodes = [
    { k: 'EV', at: [140, 96], c: '#fff', sub: [L('Винрейт', 'Win rate'), L('RR', 'RR'), L('Количество сделок', 'Number of trades'), L('Одинаковые сетапы', 'Same setups')] },
    ...(prop ? [{ k: 'EV prop', at: [500, 96], c: GOLD, sub: [L('Цена челленджа', 'Challenge fee'), L('Шанс дойти до выплаты', 'Odds of a payout'), L('Правила выплат', 'Payout rules'), L('Сайзинг: alpha, DLL', 'Sizing: alpha, DLL')] }]
      : [{ k: L('Капитал', 'Capital'), at: [500, 96], c: '#9ab', sub: [L('Депозит', 'Deposit'), L('Риск на сделку', 'Risk per trade'), L('Просадка — твоя', 'Drawdown is yours')] }]),
    { k: 'Execution', at: [320, 330], c: WIN, sub: [L('По плану', 'On plan'), L('Стоп на месте', 'Stop stays'), L('Без пересайза', 'No oversize'), L('Все сетапы взяты', 'Every setup taken')], mult: true },
  ]
  const lp = i => seg(p, .1 + i * .15, .4 + i * .15), leaf = (n, j) => { const side = n.at[0] < 320 ? -1 : n.at[0] > 320 ? 1 : 0
    return side ? [n.at[0] + side * 8, n.at[1] + 34 + j * 20] : [n.at[0] - 210 + j * 140, n.at[1] + 0] }
  return <Stage label="mind map" draw={ctx => { nodes.forEach((n, i) => { const t = lp(i); if (!t) return
      dustLine(ctx, [C, [C[0] + (n.at[0] - C[0]) * t, C[1] + (n.at[1] - C[1]) * t]], { seed: 70 + i, gap: 3, per: 2, spread: 1.6, color: n.c, mul: .8 }) }) }}>
    <g><circle cx={C[0]} cy={C[1]} r="52" fill="#0b0b0c" stroke="#fff" strokeOpacity=".5" /><T x={C[0]} y={C[1] - 2} c="pt" s={{ fontSize: 14 }}>{ru() ? 'Заработок' : 'Money'}</T>
      <T x={C[0]} y={C[1] + 16} c="fib">{prop ? (ru() ? 'проп' : 'prop') : (ru() ? 'лайв' : 'live')}</T></g>
    {nodes.map((n, i) => { const t = lp(i); if (!t) return null; const side = n.at[0] < 320 ? 'end' : n.at[0] > 320 ? 'start' : 'middle'
      return <g key={i} style={{ opacity: t }}>
        <rect x={n.at[0] - 52} y={n.at[1] - 16} width="104" height="30" rx="15" fill="#0b0b0c" stroke={n.c} strokeOpacity=".8" />
        <T x={n.at[0]} y={n.at[1] + 4} c="pt" s={{ fontSize: 14, fill: n.c }}>{tx(n.k)}{n.mult ? ' ×' : ''}</T>
        {n.sub.map((s, j) => { const [x, y] = n.mult ? [n.at[0] - 225 + j * 150, n.at[1] + 42] : [n.at[0] + (side === 'end' ? 50 : -50), n.at[1] + 40 + j * 19]
          return <T key={j} x={x} y={y} a={n.mult ? 'middle' : side === 'end' ? 'end' : 'start'} s={{ opacity: seg(t, .5, 1) }}>· {tx(s)}</T> })}
      </g> })}
    {p > .85 && <g style={{ opacity: seg(p, .85, 1) }}><T x={C[0]} y={34} c="gold" s={{ fontSize: 15 }}>{prop ? '(EV + EV prop) × Execution' : 'EV × N × $R × Execution'}</T>
      <T x={C[0]} y={52} c="fib">{ru() ? 'Execution — множитель: исполнение 0 → заработок 0' : 'Execution is a multiplier: zero execution → zero money'}</T></g>}
  </Stage>
}

// lesson 0
const BOTH = [
  { t: L('Пять сделок — это шум', 'Five trades are noise'), d: L('Результат пары сделок нам не интересен. Пять сделок могут уйти в минус даже у системы с перевесом — по ним нельзя судить ни о системе, ни о себе.', 'A handful of trades tells you nothing. Five trades can be red even for a system with an edge — you can judge neither the system nor yourself by them.'), C: S_Five },
  { t: L('Деньги — это повторение', 'Money is repetition'), d: L('Та же система на 500 сделках. Шум никуда не делся, но сквозь него проступает наклон: +0.1R на сделку × количество. Мы зарабатываем количеством одинаково исполненных сделок.', 'The same system over 500 trades. The noise is still there, but the slope shows through: +0.1R a trade × count. We earn by the number of identically executed trades.'), C: S_Many },
  { t: L('Одна система — разные судьбы на короткой дистанции', 'One system — different fates over a short run'), d: L('48 трейдеров торгуют одно и то же. Через 20 сделок часть в минусе и «бросает систему». Через 500 почти все в плюсе. Разница — только дистанция.', '48 traders trade the same thing. After 20 trades some are red and "quit the system". After 500 almost all are up. The only difference is distance.'), C: S_Fan },
  { t: L('EV — перевес системы', 'EV — the system edge'), d: L('Матожидание одной сделки в R. Подвигай винрейт и RR: ниже линии безубытка любая дисциплина только ускоряет слив, выше — каждая сделка в среднем приносит EV.', 'Expected value of one trade in R. Move win rate and RR: below breakeven discipline only drains you faster; above it every trade earns EV on average.'), C: S_EV },
  { t: L('Execution — сколько перевеса ты забираешь', 'Execution — how much of the edge you take'), d: L('Та же система, но часть сделок вне плана. Сдвинутый стоп, ранний выход, пересайз — каждая такая сделка имеет отрицательный EV и съедает перевес. Это множитель, а не бонус.', 'The same system with some trades off-plan. A moved stop, an early exit, oversizing — each has negative EV and eats the edge. It is a multiplier, not a bonus.'), C: S_Exec },
]
const BRANCH = {
  live: [
    { t: L('Лайв: свой капитал', 'Live: your own capital'), d: L('В лайве заработок = EV × количество сделок × размер 1R × Execution. Рост ограничен депозитом, просадка — твои деньги. Поэтому депозит и риск на сделку решают, сколько ты реально заработаешь.', 'Live: money = EV × trades × size of 1R × Execution. Growth is capped by the deposit and drawdowns are your money, so deposit and risk per trade decide what you actually make.'), C: S_Live },
    { t: L('Майндкарта: лайв', 'Mind map: live'), d: L('Три ветки. EV — что даёт система. Капитал — во сколько долларов превращается 1R. Execution — множитель, который решает, дойдёт ли это до счёта.', 'Three branches. EV is what the system gives. Capital is how many dollars 1R becomes. Execution is the multiplier that decides whether it reaches the account.'), C: p => <S_Map {...p} prop={false} /> },
  ],
  prop: [
    { t: L('EV prop — перевес на условиях фирмы', 'EV prop — the edge in the firm\'s terms'), d: L('Мы зарабатываем не только на рынке, но и на структуре пропа: убыток ограничен ценой челленджа, выплаты — с капитала фирмы. Даже небольшой EV на рынке превращается в большой EV на выплатах.', 'We earn not only on the market but on the prop structure: loss is capped at the fee, payouts come from the firm\'s capital. Even a small market EV becomes a large EV in payouts.'), C: S_Prop },
    { t: L('Майндкарта: проп', 'Mind map: prop'), d: L('Заработок = (EV + EV prop) × Execution. EV даёт система, EV prop — правильный выбор фирмы и сайзинг, Execution — множитель: без исполнения обе стрелки обнуляются.', 'Money = (EV + EV prop) × Execution. EV comes from the system, EV prop from choosing the firm and sizing, and Execution multiplies both: without it both go to zero.'), C: p => <S_Map {...p} prop /> },
  ],
}
const LESSONS = [{ code: '0', name: L('Как зарабатывать на торговле', 'How trading makes money'),
  idea: L('Мы зарабатываем не на отдельных сделках, а на количественном повторении. Результат пары сделок нам не интересен. Деньги складываются из трёх частей: EV системы, EV пропа и Execution — и Execution их умножает.', 'We earn not on single trades but on repetition. A couple of trades mean nothing. Money is made of three parts — system EV, prop EV and Execution — and Execution multiplies them.') }]

const DUR = 5.5
export default function Lessons() {
  const [br, setBr] = useState('prop'), [i, setI] = useState(0), [p, setP] = useState(0), [play, setPlay] = useState(true)
  const [st, setSt] = useState({ wr: 55, rr: 1, ex: 80, dep: 10000, risk: 1, tpm: 20, fee: 150, pass: 25, pay: 1500 })
  const set = patch => { setSt(s => ({ ...s, ...patch })); setPlay(false); setP(1) }
  const slides = [...BOTH, ...BRANCH[br]], last = slides.length - 1, cur = slides[Math.min(i, last)]
  const reduce = useMemo(() => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches, [])
  const ref = useRef({ i, p }); ref.current = { i, p }
  useEffect(() => {
    if (!play) return
    let raf, timer, t0 = performance.now(), from = ref.current.p
    const tick = now => { const q = reduce ? 1 : from + (now - t0) / 1000 / DUR
      if (q < 1) { setP(q); raf = requestAnimationFrame(tick); return }
      setP(1); timer = setTimeout(() => { if (ref.current.i < last) { setI(ref.current.i + 1); setP(0) } else setPlay(false) }, 2200) }
    raf = requestAnimationFrame(tick); return () => { cancelAnimationFrame(raf); clearTimeout(timer) }
  }, [play, i, br, last, reduce])
  const go = k => { setI(k); setP(1); setPlay(false) }
  const lesson = LESSONS[0], C = cur.C
  return <>
    <div className="card mt-head ls-head">
      <div className="mt-tabs">{LESSONS.map(l => <button key={l.code} className="pick on">{l.code} · {tx(l.name)}</button>)}</div>
      <p className="mt-idea">{tx(lesson.idea)}</p>
      <div className="ls-formula"><span>{ru() ? 'Лайв' : 'Live'}: <b>EV × Execution</b></span><span>{ru() ? 'Проп' : 'Prop'}: <b>(EV + EV prop) × Execution</b></span></div>
    </div>
    <div className="mt-grid">
      <div className="card mt-stage">
        <div className="mt-bar">
          <div className="seg">{[['live', L('Лайв трейдинг', 'Live trading')], ['prop', L('Проп трейдинг', 'Prop trading')]].map(([k, l]) => <button key={k} className={br === k ? 'on' : ''} onClick={() => { setBr(k); if (i >= BOTH.length) { setI(BOTH.length); setP(0); setPlay(true) } }}>{tx(l)}</button>)}</div>
          <div className="mt-ctl">
            <button className="btn sm" aria-label="Previous" disabled={i === 0} onClick={() => go(i - 1)}>‹</button>
            <button className="btn sm" onClick={() => { if (!play && i === last && p >= 1) { setI(0); setP(0) } else if (!play && p >= 1) setP(0); setPlay(v => !v) }}>{play ? (ru() ? 'Пауза' : 'Pause') : '▶'}</button>
            <button className="btn sm" aria-label="Next" disabled={i === last} onClick={() => go(i + 1)}>›</button></div>
        </div>
        <C p={p} st={st} set={set} />
        <div className="mt-cap"><b>{i + 1}. {tx(cur.t)}</b><span>{tx(cur.d)}</span></div>
      </div>
      <div className="card mt-steps">
        <div className="mt-sh">{ru() ? 'Общее' : 'Shared'}</div>
        {BOTH.map((s, k) => <button key={k} className={'mt-step' + (k === i ? ' on' : k < i ? ' done' : '')} onClick={() => go(k)}><i>{k + 1}</i><span><b>{tx(s.t)}</b><small>{tx(s.d).split('. ')[0]}.</small></span></button>)}
        <div className="mt-sh">{br === 'prop' ? (ru() ? 'Проп трейдинг' : 'Prop trading') : (ru() ? 'Лайв трейдинг' : 'Live trading')}</div>
        {BRANCH[br].map((s, j) => { const k = BOTH.length + j; return <button key={k} className={'mt-step' + (k === i ? ' on' : k < i ? ' done' : '')} onClick={() => go(k)}><i>{k + 1}</i><span><b>{tx(s.t)}</b><small>{tx(s.d).split('. ')[0]}.</small></span></button> })}
      </div>
    </div>
  </>
}
