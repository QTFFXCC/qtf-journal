import { useMemo } from 'react'
import { Stage, T, L, tx, ru, dustLine, dustBox, ease, seg, rng, gauss, fmt, usd, Slider, MindMap, GOLD, WIN, LOSS, W, X0, X1 } from './lessonKit'

// Lesson 4 — probability in trading, from the chart to prop firms. Most scenes are live simulations.
const BLUE = '#8fb8ff', P = L
const pct = v => (v * 100).toFixed(v < .1 && v > 0 ? 1 : 0) + '%'
const HFT = 'https://hft.md/learn/'

// ——— generic sims (seeded, memoised by the scenes) ———
export function trades(r, n, wr, rr) { const o = []; for (let i = 0; i < n; i++) o.push(r() < wr ? rr : -1); return o }
export function maxLoseStreak(t) { let m = 0, c = 0; for (const v of t) { c = v < 0 ? c + 1 : 0; m = Math.max(m, c) } return m }
function maxDD(t) { let e = 0, pk = 0, d = 0; for (const v of t) { e += v; pk = Math.max(pk, e); d = Math.max(d, pk - e) } return d }
// race to +tgt before −dd, risking `risk` $ per trade (1R). returns { pass, n } over runs
// err = share of off-plan trades (moved stop −1.5R 60% / early exit +0.6R 40%), as in lesson 0
export function race(seed, runs, wr, rr, risk, tgt, dd, err = 0, maxT = 2500) {
  const r = rng(seed); let pass = 0, fail = 0, nsum = 0
  for (let k = 0; k < runs; k++) { let e = 0, i = 0
    for (; i < maxT; i++) { e += r() < err ? (r() < .4 ? rr * .6 * risk : -1.5 * risk) : r() < wr ? rr * risk : -risk; if (e >= tgt) { pass++; nsum += i + 1; break } if (e <= -dd) { fail++; break } } }
  return { pass: pass / runs, fail: fail / runs, open: 1 - (pass + fail) / runs, n: pass ? nsum / pass : 0 }
}

// ——— 1. same setup, different outcomes ———
function S_Same({ p, st }) {
  const N = 30, outs = useMemo(() => { const r = rng(17); return Array.from({ length: N }, (_, i) => { const win = r() < st.wr / 100, pts = [[110, 200]]; let y = 200
    for (let k = 1; k <= 7; k++) { y += gauss(r) * 18 + (win ? -1 : 1) * 9; pts.push([110 + k * 44, k === 7 ? (win ? 110 : 290) : Math.max(118, Math.min(282, y))]) } return { win, pts } }) }, [st.wr])
  const n = Math.round(N * ease(seg(p, 0, .85))), w = outs.slice(0, n).filter(o => o.win).length
  return <Stage label="same setup" draw={ctx => { outs.slice(0, n).forEach((o, i) => dustLine(ctx, o.pts, { seed: 30 + i, per: 1, gap: 3.4, spread: .8, color: o.win ? WIN : LOSS, mul: i === n - 1 ? 1.1 : .45 }))
      dustBox(ctx, 104, 194, 12, 12, '#fff', 2, 1.6, 1.4) }}>
    <line x1={110} x2={430} y1={110} y2={110} stroke={WIN} strokeOpacity=".5" strokeDasharray="2 4" /><line x1={110} x2={430} y1={290} y2={290} stroke={LOSS} strokeOpacity=".5" strokeDasharray="2 4" />
    <T x={100} y={204} a="end" c="tag">{ru() ? 'вход' : 'entry'}</T><T x={436} y={114} a="start" s={{ fill: WIN }}>{ru() ? 'тейк +1R' : 'target +1R'}</T><T x={436} y={294} a="start" s={{ fill: LOSS }}>{ru() ? 'стоп −1R' : 'stop −1R'}</T>
    <T x={530} y={190} c="pt" s={{ fontSize: 26 }}>{w} / {n}</T><T x={530} y={212} c="fib">{ru() ? 'в плюс' : 'won'}</T>
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? `Один и тот же сетап ${N} раз — исход каждый раз разный` : `The same setup ${N} times — a different outcome each time`}</T>
    <T x={W / 2} y={370} c="fib">{ru() ? `истинный винрейт системы ${st.wr}% · поменяй его в уроке 0` : `true win rate ${st.wr}% · change it in lesson 0`}</T>
  </Stage>
}

// ——— 2. conditional probability tree (Bayes) ———
function S_Cond({ p }) {
  const root = [80, 200], A = [280, 120], B = [280, 280], ends = [[480, 80, .65, WIN, L('продолжение 65%', 'continuation 65%')], [480, 160, .35, LOSS, L('возврат 35%', 'return 35%')], [480, 240, .3, WIN, L('продолжение 30%', 'continuation 30%')], [480, 320, .7, LOSS, L('к середине 70%', 'to the mid 70%')]]
  const a = seg(p, 0, .4), b = seg(p, .35, .85)
  const band = (ctx, from, to, w, c, s, t) => { for (let k = -w; k <= w; k += 2.2) dustLine(ctx, [[from[0], from[1] + k * .4], [from[0] + (to[0] - from[0]) * t, from[1] + k * .4 + (to[1] - from[1]) * t]], { seed: s + k * 3, gap: 4, per: 1, spread: .6, color: c, mul: .5 }) }
  return <Stage label="conditional probability" draw={ctx => { band(ctx, root, A, 10, '#fff', 1, a); band(ctx, root, B, 10, '#fff', 2, a)
      if (b) ends.forEach(([x, y, q, c], i) => band(ctx, i < 2 ? A : B, [x, y], q * 26, c, 10 + i, b)) }}>
    <T x={root[0]} y={root[1] - 14} c="pt" s={{ fontSize: 13 }}>{ru() ? 'Расширение' : 'Expansion'}</T><T x={root[0]} y={root[1] + 22} c="fib">{ru() ? 'без условий 50/50' : 'no condition 50/50'}</T>
    <g style={{ opacity: a }}><T x={A[0]} y={A[1] - 14} c="tag" s={{ fill: '#fff' }}>{ru() ? 'есть закрепление' : 'acceptance'}</T><T x={B[0]} y={B[1] + 24} c="tag" s={{ fill: '#fff' }}>{ru() ? 'отторжение' : 'rejection'}</T></g>
    {ends.map(([x, y, q, c, l], i) => <T key={i} x={x + 8} y={y + 4} a="start" s={{ fill: c, opacity: b, fontSize: 12 }}>{tx(l)}</T>)}
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Условие меняет вероятность: P(продолжение | закрепление)' : 'A condition changes the odds: P(continuation | acceptance)'}</T>
    <T x={W / 2} y={384} c="fib">{ru() ? 'цифры — пример; свои считай по бэктесту T1' : 'example numbers; get yours from your T1 backtest'}</T>
  </Stage>
}

// ——— 3. stacking conditions: base → theory → model ———
function S_Stack({ p }) {
  const bars = [[L('Случайный вход', 'Random entry'), .5, '#888'], [L('+ Теория', '+ Theory'), .58, BLUE], [L('+ Модель', '+ Model'), .63, GOLD]], base = 320, hh = 420
  return <Stage label="stacking conditions" draw={ctx => bars.forEach(([, v, c], i) => { const t = ease(seg(p, i * .22, .3 + i * .22)); if (t) dustBox(ctx, 120 + i * 150, base - v * hh * .55 * t, 90, v * hh * .55 * t, c, 5 + i, 1, 4) })}>
    <line x1={90} x2={560} y1={base - .5 * hh * .55} y2={base - .5 * hh * .55} stroke="#fff" strokeOpacity=".3" strokeDasharray="2 4" /><T x={566} y={base - .5 * hh * .55 + 4} a="start" c="fib">50%</T>
    {bars.map(([l, v, c], i) => <g key={i} style={{ opacity: seg(p, i * .22 + .15, .35 + i * .22) }}><T x={165 + i * 150} y={base - v * hh * .55 - 12} c="pt" s={{ fontSize: 16, fill: c }}>{pct(v)}</T>
      <T x={165 + i * 150} y={base + 20} c="tag">{tx(l)}</T><T x={165 + i * 150} y={base + 38} c="fib">EV {fmt(v * 2 - 1, 2)}R {ru() ? 'при 1:1' : 'at 1:1'}</T></g>)}
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Две стрелки = два условия. Каждое сдвигает вероятность.' : 'Two arrows = two conditions. Each shifts the odds.'}</T>
    <T x={W / 2} y={386} c="fib">{ru() ? 'пример: реальный прирост измеряется только бэктестом' : 'example: the real gain is measured only by backtest'}</T>
  </Stage>
}

// ——— 4. random walk: P(target before stop) = 1/(1+RR) ———
function S_Walk({ p, st, set, part }) {
  const rr = st.prr, drift = st.pdrift
  const sim = useMemo(() => { const r = rng(9), U = 10, paths = []; let hit = 0, runs = 400
    for (let k = 0; k < runs; k++) { let y = 0, i = 0; const pts = k < 36 ? [[0, 0]] : null
      for (; i < 4000; i++) { y += (r() < .5 + drift ? 1 : -1); if (pts && i % 2) pts.push([i, y]); if (y >= U * rr) { hit++; break } if (y <= -U) break }
      if (pts) { pts.push([i, y]); paths.push(pts) } }
    return { prob: hit / runs, paths } }, [rr, drift])
  const theo = 1 / (1 + rr), ev = sim.prob * rr - (1 - sim.prob)
  if (part === 'ctl') return <div className="ls-ctl">
    <Slider label="RR" value={rr} min={.5} max={3} step={.5} onChange={v => set({ prr: v })} show={v => '1:' + v} />
    <Slider label={ru() ? 'Перевес' : 'Edge'} value={drift} min={0} max={.06} step={.01} onChange={v => set({ pdrift: v })} show={v => v ? '+' + (v * 100).toFixed(0) : '0'} />
    <div className="ls-out"><span>{ru() ? 'дошли до тейка' : 'hit target'} <b>{pct(sim.prob)}</b></span><span>{ru() ? 'без перевеса' : 'no edge'} <b>{pct(theo)}</b></span><span>EV <b className={ev > .02 ? 'pos' : ev < -.02 ? 'neg' : ''}>{fmt(ev, 2)}R</b></span>
      <small>{ru() ? 'Без перевеса EV ≈ 0 при любом RR: дальний тейк просто реже достигается. Добавь перевес — и линия ломается в твою пользу.' : 'With no edge EV ≈ 0 at any RR: a far target is just hit less often. Add an edge and it tilts your way.'}</small></div></div>
  const sy = v => 230 - v * 6, sx = i => 70 + i * .55, U = 10, n = Math.ceil(sim.paths.length * ease(seg(p, 0, .8)))
  return <Stage label="random walk" draw={ctx => sim.paths.slice(0, n).forEach((pts, i) => { const end = pts[pts.length - 1][1], c = end >= U * rr ? WIN : end <= -U ? LOSS : '#fff'
      dustLine(ctx, pts.filter(([x]) => sx(x) < 600).map(([x, y]) => [sx(x), sy(y)]), { seed: 40 + i, gap: 3.5, per: 1, spread: .5, color: c, mul: .45 }) })}>
    <line x1={70} x2={600} y1={sy(U * rr)} y2={sy(U * rr)} stroke={WIN} strokeOpacity=".6" strokeDasharray="2 4" /><line x1={70} x2={600} y1={sy(-U)} y2={sy(-U)} stroke={LOSS} strokeOpacity=".6" strokeDasharray="2 4" />
    <T x={604} y={sy(U * rr) + 4} a="end" s={{ fill: WIN }}>+{rr}R</T><T x={604} y={sy(-U) + 4} a="end" s={{ fill: LOSS }}>−1R</T>
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? `Случайное блуждание: тейк 1:${rr} достигается в ${pct(theo)} случаев` : `Random walk: a 1:${rr} target is hit ${pct(theo)} of the time`}</T>
    <T x={W / 2} y={384} c="fib">{ru() ? `симуляция 400 путей · факт ${pct(sim.prob)}` : `400 simulated paths · actual ${pct(sim.prob)}`}</T>
  </Stage>
}

// ——— 5. sample size: confidence interval of the win rate ———
function S_CI({ p, st, set, part }) {
  const pw = st.wr / 100, N = st.pn, sd = Math.sqrt(pw * (1 - pw) / N), lo = Math.max(0, pw - 1.96 * sd), hi = Math.min(1, pw + 1.96 * sd)
  const est = useMemo(() => { const r = rng(N); return Array.from({ length: 24 }, () => { let w = 0; for (let i = 0; i < N; i++) if (r() < pw) w++; return w / N }) }, [N, pw])
  if (part === 'ctl') return <div className="ls-ctl">
    <Slider label={ru() ? 'Сделок в выборке' : 'Trades in sample'} value={N} min={10} max={1000} step={10} onChange={v => set({ pn: v })} />
    <div className="ls-out"><span>95%: <b>{pct(lo)} – {pct(hi)}</b></span><span>± <b>{(1.96 * sd * 100).toFixed(1)}%</b></span>
      <small>{ru() ? 'Ошибка падает как 1/√N: чтобы сузить вилку вдвое, нужно в 4 раза больше сделок.' : 'Error shrinks as 1/√N: to halve it you need 4× the trades.'}</small></div></div>
  const sx = v => 80 + (v - .2) / .6 * 480, a = ease(seg(p, 0, .6))
  const curve = []; for (let v = .2; v <= .8; v += .004) curve.push([sx(v), 300 - 190 * Math.exp(-((v - pw) ** 2) / (2 * sd * sd)) * a])
  return <Stage label="confidence interval" draw={ctx => { dustBox(ctx, sx(lo), 110, sx(hi) - sx(lo), 190, GOLD, 3, .35 * a, 6); dustLine(ctx, curve, { seed: 2, per: 3 })
      est.forEach((v, i) => { if (seg(p, .5, 1) * 24 > i) dustBox(ctx, sx(v) - 2, 320 + (i % 4) * 6, 4, 4, '#fff', 60 + i, 1.4, 1) }) }}>
    {[.3, .4, .5, .6, .7].map(v => <T key={v} x={sx(v)} y={360} c="fib">{v * 100}%</T>)}
    <line x1={sx(.5)} x2={sx(.5)} y1={100} y2={300} stroke="#fff" strokeOpacity=".3" strokeDasharray="2 4" /><T x={sx(.5)} y={94} c="fib">{ru() ? 'безубыток 1:1' : 'breakeven 1:1'}</T>
    <T x={(sx(lo) + sx(hi)) / 2} y={128} c="gold">{ru() ? `95%: ${pct(lo)} – ${pct(hi)}` : `95%: ${pct(lo)} – ${pct(hi)}`}</T>
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? `Винрейт ${st.wr}% по ${N} сделкам — на самом деле где-то в этой вилке` : `${st.wr}% over ${N} trades — really somewhere in this range`}</T>
    <T x={W / 2} y={384} c="fib">{ru() ? 'точки — 24 трейдера с одной системой: какой винрейт насчитал каждый' : 'dots — 24 traders, one system: the win rate each one measured'}</T>
  </Stage>
}

// ——— 6. losing streaks ———
function S_Streak({ p, st, set, part }) {
  const N = st.pnt, wr = st.wr / 100
  const h = useMemo(() => { const r = rng(5), c = Array(21).fill(0); for (let k = 0; k < 1500; k++) c[Math.min(20, maxLoseStreak(trades(r, N, wr, 1)))]++; return c }, [N, wr])
  const tot = h.reduce((a, b) => a + b, 0), cum = k => h.slice(0, k + 1).reduce((a, b) => a + b, 0) / tot, med = h.findIndex((_, k) => cum(k) >= .5), p95 = h.findIndex((_, k) => cum(k) >= .95), mx = Math.max(...h)
  if (part === 'ctl') return <div className="ls-ctl">
    <Slider label={ru() ? 'Сделок' : 'Trades'} value={N} min={20} max={1000} step={10} onChange={v => set({ pnt: v })} />
    <div className="ls-out"><span>{ru() ? 'обычно' : 'typical'} <b>{med}</b> {ru() ? 'стопов подряд' : 'stops in a row'}</span><span>{ru() ? 'в 5% случаев' : 'in 5% of cases'} <b className="neg">{p95}+</b></span>
      <small>{ru() ? `Вероятность конкретных 3 стопов подряд = ${pct((1 - wr) ** 3)}, но на длинной дистанции серия почти гарантирована.` : `Odds of a given 3-loss run = ${pct((1 - wr) ** 3)}, yet over a long run a streak is almost certain.`}</small></div></div>
  const bw = 24, x0 = 70, base = 320
  return <Stage label="losing streaks" draw={ctx => h.forEach((v, k) => { const t = ease(seg(p, k * .025, .4 + k * .025)); if (v) dustBox(ctx, x0 + k * bw + 2, base - v / mx * 220 * t, bw - 4, v / mx * 220 * t, k >= p95 ? LOSS : k === med ? GOLD : '#fff', 10 + k, 1, 4) })}>
    {h.map((_, k) => k % 2 === 0 && <T key={k} x={x0 + k * bw + bw / 2} y={base + 18} c="fib">{k === 20 ? '20+' : k}</T>)}
    <T x={x0 + 21 * bw} y={base + 18} a="start" c="fib">{ru() ? 'стопов подряд' : 'losses in a row'}</T>
    <T x={x0 + med * bw + bw / 2} y={base - h[med] / mx * 220 - 10} c="gold">{ru() ? 'типично' : 'typical'}</T>
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? `Самая длинная серия стопов за ${N} сделок при винрейте ${st.wr}%` : `Longest losing streak over ${N} trades at ${st.wr}%`}</T>
    <T x={W / 2} y={384} c="fib">{ru() ? '1500 симуляций · красным — худшие 5%' : '1500 simulations · red — the worst 5%'}</T>
  </Stage>
}

// ——— 7. drawdown: Monte Carlo fan + max drawdown ———
function S_DD({ p, st, set, part }) {
  const N = st.pnt, wr = st.wr / 100, rr = st.rr
  const sim = useMemo(() => { const r = rng(3), paths = [], dds = []
    for (let k = 0; k < 600; k++) { const t = trades(r, N, wr, rr); dds.push(maxDD(t)); if (k < 60) { let e = 0; paths.push([0, ...t.map(v => (e += v))]) } }
    dds.sort((a, b) => a - b); return { paths, med: dds[300], p95: dds[570] } }, [N, wr, rr])
  if (part === 'ctl') return <div className="ls-ctl">
    <Slider label={ru() ? 'Сделок' : 'Trades'} value={N} min={20} max={1000} step={10} onChange={v => set({ pnt: v })} />
    <div className="ls-out"><span>{ru() ? 'типичная макс. просадка' : 'typical max DD'} <b>{sim.med.toFixed(0)}R</b></span><span>{ru() ? 'худшие 5%' : 'worst 5%'} <b className="neg">{sim.p95.toFixed(0)}R+</b></span>
      <small>{ru() ? `При риске $200 на сделку это ${usd(sim.med * 200)} и ${usd(sim.p95 * 200)}. Сравни с допустимой просадкой своего аккаунта.` : `At $200 risk a trade that is ${usd(sim.med * 200)} and ${usd(sim.p95 * 200)}. Compare with your account's max drawdown.`}</small></div></div>
  const all = sim.paths.flat(), lo = Math.min(...all), hi = Math.max(...all), sx = i => X0 + (X1 - X0) * i / N, sy = v => 340 - (v - lo) / (hi - lo || 1) * 270, n = Math.round(N * ease(seg(p, 0, .85)))
  return <Stage label="drawdown" draw={ctx => sim.paths.forEach((pa, i) => dustLine(ctx, pa.slice(0, n + 1).map((v, j) => [sx(j), sy(v)]), { seed: 70 + i, gap: 4, per: 1, spread: .6, mul: .4, color: i === 0 ? GOLD : '#fff' }))}>
    <line x1={X0} x2={X1} y1={sy(0)} y2={sy(0)} stroke="#fff" strokeOpacity=".3" />
    <T x={X1} y={sy(0) - 6} a="end" c="fib">0R</T>
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? `60 вариантов одной системы (${st.wr}% · 1:${rr}) на ${N} сделках` : `60 versions of one system (${st.wr}% · 1:${rr}) over ${N} trades`}</T>
    <T x={W / 2} y={384} c="fib">{ru() ? 'Монте-Карло: те же правила, другой порядок удачи' : 'Monte Carlo: same rules, a different order of luck'}</T>
  </Stage>
}

// ——— 8. prop race: risk per trade vs P(pass) and speed ———
const RISKS = [25, 50, 75, 100, 150, 200, 250, 300, 400, 500, 650, 800, 1000]
function S_Pass({ p, st, set, part }) {
  const wr = st.wr / 100, rr = st.rr, err = 1 - st.pex / 100, curve = useMemo(() => RISKS.map((k, i) => ({ k, ...race(7 + i, 500, wr, rr, k, st.ptg, st.pdd, err) })), [wr, rr, st.ptg, st.pdd, err])
  const cur = useMemo(() => race(99, 1500, wr, rr, st.prk, st.ptg, st.pdd, err), [wr, rr, st.prk, st.ptg, st.pdd, err])
  if (part === 'ctl') return <div className="ls-ctl">
    <Slider label={ru() ? 'Риск на сделку' : 'Risk per trade'} value={st.prk} min={25} max={1000} step={25} onChange={v => set({ prk: v })} show={usd} />
    <Slider label={ru() ? 'Цель' : 'Target'} value={st.ptg} min={1000} max={9000} step={250} onChange={v => set({ ptg: v })} show={usd} />
    <Slider label={ru() ? 'Макс. просадка' : 'Max drawdown'} value={st.pdd} min={1000} max={5000} step={250} onChange={v => set({ pdd: v })} show={usd} />
    <Slider label="Execution" value={st.pex} min={70} max={100} onChange={v => set({ pex: v })} show={v => v + '%'} />
    <div className="ls-out"><span>{ru() ? 'пройдут' : 'pass'} <b className="pos">{pct(cur.pass)}</b></span><span>{ru() ? 'сольют' : 'fail'} <b className="neg">{pct(cur.fail)}</b></span>{cur.open > .01 && <span>{ru() ? 'не успели за 2500' : 'unfinished in 2500'} <b>{pct(cur.open)}</b></span>}<span>{ru() ? 'сделок до цели' : 'trades to pass'} <b>{cur.n.toFixed(0)}</b></span>
      <small>{ru() ? `Система ${st.wr}% · 1:${rr} из урока 0. Статичная просадка, без DLL и трейлинга — точные правила фирмы считает Симулятор.` : `System ${st.wr}% · 1:${rr} from lesson 0. Static drawdown, no DLL or trailing — the Simulator handles exact firm rules.`}</small></div></div>
  const sx = k => X0 + 20 + (X1 - X0 - 40) * Math.log(k / 25) / Math.log(1000 / 25), sy = v => 330 - v * 250, maxN = Math.max(...curve.map(c => c.n)), syN = v => 330 - v / (maxN || 1) * 250, a = ease(seg(p, 0, .8))
  return <Stage label="pass probability vs risk" draw={ctx => { const m = Math.max(2, Math.ceil(curve.length * a))
      dustLine(ctx, curve.slice(0, m).map(c => [sx(c.k), sy(c.pass)]), { seed: 2, per: 4, color: WIN })
      dustLine(ctx, curve.slice(0, m).map(c => [sx(c.k), syN(c.n)]), { seed: 3, per: 2, color: BLUE, mul: .7 }) }}>
    <line x1={sx(st.prk)} x2={sx(st.prk)} y1={70} y2={330} stroke={GOLD} strokeOpacity=".7" strokeDasharray="2 3" />
    <circle cx={sx(st.prk)} cy={sy((() => { const j = RISKS.findIndex(k => k >= st.prk); if (j <= 0) return curve[0].pass; const a = RISKS[j - 1], b = RISKS[j], t = Math.log(st.prk / a) / Math.log(b / a); return curve[j - 1].pass + (curve[j].pass - curve[j - 1].pass) * t })())} r="5" fill={GOLD} />
    {[25, 50, 100, 200, 500, 1000].map(k => <T key={k} x={sx(k)} y={350} c="fib">${k}</T>)}
    {[0, .5, 1].map(v => <T key={v} x={X0 + 8} y={sy(v) + 4} a="end" c="fib">{v * 100}%</T>)}
    <T x={X1} y={sy(curve[0].pass) - 10} a="end" s={{ fill: WIN }}>{ru() ? 'шанс пройти' : 'pass odds'}</T>
    <T x={sx(25) + 6} y={syN(curve[0].n) - 8} a="start" s={{ fill: BLUE }}>{ru() ? 'сколько сделок занимает' : 'trades it takes'}</T>
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? `Цель ${usd(st.ptg)} раньше, чем просадка ${usd(st.pdd)}: риск решает` : `Target ${usd(st.ptg)} before a ${usd(st.pdd)} drawdown: risk decides`}</T>
    <T x={W / 2} y={384} c="fib">{ru() ? `риск на сделку (лог. шкала) · Execution ${st.pex}% · 500 симуляций на точку` : `risk per trade (log scale) · Execution ${st.pex}% · 500 sims per point`}</T>
  </Stage>
}

// ——— 9. Kelly: growth vs fraction ———
function S_Kelly({ p, st }) {
  const pw = st.wr / 100, b = st.rr, q = 1 - pw, k = Math.max(0, pw - q / b), g = f => pw * Math.log(1 + f * b) + q * Math.log(Math.max(1e-9, 1 - f)), fmax = Math.max(.05, Math.min(.95, k * 3))
  const pts = []; for (let f = 0; f <= fmax; f += fmax / 120) pts.push([f, g(f)])
  const gm = Math.max(.0001, ...pts.map(x => x[1])), gl = Math.min(-gm * .6, ...pts.map(x => x[1])), sx = f => X0 + (X1 - X0) * f / fmax, sy = v => 300 - (v - gl) / (gm - gl) * 220, a = ease(seg(p, 0, .8))
  return <Stage label="Kelly" draw={ctx => dustLine(ctx, pts.slice(0, Math.ceil(pts.length * a)).map(([f, v]) => [sx(f), sy(v)]), { seed: 4, per: 4, color: GOLD })}>
    <line x1={X0} x2={X1} y1={sy(0)} y2={sy(0)} stroke="#fff" strokeOpacity=".3" /><T x={X1} y={sy(0) - 6} a="end" c="fib">{ru() ? 'рост 0' : 'zero growth'}</T>
    {k > 0 && [[k / 2, ru() ? '½ Kelly' : '½ Kelly', '#fff'], [k, 'Kelly', GOLD], [k * 2, '2× Kelly', LOSS]].filter(([f]) => f <= fmax).map(([f, l, c], i) => <g key={i} style={{ opacity: seg(p, .5 + i * .1, .8 + i * .1) }}>
      <line x1={sx(f)} x2={sx(f)} y1={70} y2={300} stroke={c} strokeOpacity=".5" strokeDasharray="2 3" /><T x={sx(f)} y={64} s={{ fill: c, fontSize: 12 }}>{l} · {pct(f)}</T></g>)}
    {[0, .25, .5, .75, 1].map(t => <T key={t} x={sx(fmax * t)} y={322} c="fib">{pct(fmax * t)}</T>)}
    <T x={X1} y={342} a="end" c="fib">{ru() ? 'риск на сделку, % капитала →' : 'risk per trade, % of capital →'}</T>
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{k > 0 ? (ru() ? `Келли для ${st.wr}% · 1:${b}: f* = ${pct(k)} — дальше рост падает` : `Kelly for ${st.wr}% · 1:${b}: f* = ${pct(k)} — beyond it growth falls`) : (ru() ? 'Нет перевеса — Келли говорит: не торговать' : 'No edge — Kelly says: don\'t trade')}</T>
    <T x={W / 2} y={384} c="fib">{ru() ? 'ожидаемый лог-рост капитала за сделку' : 'expected log growth per trade'}</T>
  </Stage>
}

// ——— 10. prop funnel ———
function S_Funnel({ p, st, set, part }) {
  const wr = st.wr / 100, rr = st.rr, err = 1 - st.pex / 100, ps = useMemo(() => race(11, 1500, wr, rr, st.prk, st.ptg, st.pdd, err).pass, [wr, rr, st.prk, st.ptg, st.pdd, err])
  const pp = useMemo(() => race(12, 1500, wr, rr, st.prk, st.ppay, st.pdd, err).pass, [wr, rr, st.prk, st.ppay, st.pdd, err])
  const stages = [1, ps, ps * pp, ps * pp * pp, ps * pp ** 3], payN = ps * [1, 2, 3, 4, 5].reduce((a, k) => a + pp ** k, 0), ev = payN * st.ppay * .9 - st.fee
  if (part === 'ctl') return <div className="ls-ctl">
    <Slider label={ru() ? 'Буфер до выплаты' : 'Profit per payout'} value={st.ppay} min={500} max={5000} step={250} onChange={v => set({ ppay: v })} show={usd} />
    <Slider label={ru() ? 'Цена челленджа' : 'Challenge fee'} value={st.fee} min={50} max={600} step={10} onChange={v => set({ fee: v })} show={usd} />
    <Slider label="Execution" value={st.pex} min={70} max={100} onChange={v => set({ pex: v })} show={v => v + '%'} />
    <div className="ls-out"><span>{ru() ? 'выплат на попытку' : 'payouts per attempt'} <b>{payN.toFixed(2)}</b></span><span>EV prop <b className={ev > 0 ? 'pos' : 'neg'}>{usd(ev)}</b></span>
      <small>{ru() ? `Риск ${usd(st.prk)}, цель ${usd(st.ptg)}, просадка ${usd(st.pdd)} — из прошлого шага. Сплит 90%, считаем до 5 выплат. Модель упрощённая: точные правила — в Симуляторе.` : `Risk ${usd(st.prk)}, target ${usd(st.ptg)}, drawdown ${usd(st.pdd)} from the last step. 90% split, up to 5 payouts. Simplified — exact rules live in the Simulator.`}</small></div></div>
  const labels = [L('Купили', 'Bought'), L('Прошли', 'Passed'), L('1-я выплата', '1st payout'), L('2-я', '2nd'), L('3-я', '3rd')]
  return <Stage label="prop funnel" draw={ctx => stages.forEach((v, i) => { const t = ease(seg(p, i * .15, .3 + i * .15)), w = 400 * v * t; if (w > 0) dustBox(ctx, 340 - w / 2, 80 + i * 56, w, 36, i ? (i === 1 ? WIN : GOLD) : '#fff', 3 + i, 1, 4) })}>
    {stages.map((v, i) => <g key={i} style={{ opacity: seg(p, i * .15 + .1, .3 + i * .15) }}><T x={40} y={102 + i * 56} a="start" c="tag">{tx(labels[i])}</T><T x={590} y={102 + i * 56} a="end" c="pt" s={{ fontSize: 15 }}>{Math.round(v * 100)}</T></g>)}
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Воронка из 100 аккаунтов: сколько доходит до каждой выплаты' : 'A funnel of 100 accounts: how many reach each payout'}</T>
    <T x={W / 2} y={384} c="fib">{ru() ? `шанс пройти ${pct(ps)} · шанс каждой следующей выплаты ${pct(pp)}` : `pass ${pct(ps)} · each next payout ${pct(pp)}`}</T>
  </Stage>
}

// ——— 11. correlated accounts ———
function S_Corr({ p }) {
  const N = 120, same = useMemo(() => { const r = rng(4); return trades(r, N, .55, 1) }, []), indep = useMemo(() => Array.from({ length: 5 }, (_, k) => trades(rng(20 + k), N, .55, 1)), [])
  const curve = (t, off) => { let e = 0; return [0, ...t.map(v => (e += v))].map((v, i) => [70 + i * 2.1, off - v * 2.6]) }, n = Math.round(N * ease(seg(p, 0, .85)))
  return <Stage label="correlation" draw={ctx => { for (let k = 0; k < 5; k++) dustLine(ctx, curve(same, 150).slice(0, n + 1).map(([x, y]) => [x + k * .6, y + k * .6]), { seed: 3 + k, per: 1, gap: 3, spread: .5, color: LOSS, mul: .5 })
      indep.forEach((t, k) => dustLine(ctx, curve(t, 300).slice(0, n + 1).map(([x, y]) => [x + 270, y]), { seed: 30 + k, per: 1, gap: 3, spread: .5, color: WIN, mul: .55 })) }}>
    <T x={200} y={70} c="pt" s={{ fontSize: 14 }}>{ru() ? '5 аккаунтов, одни сделки' : '5 accounts, same trades'}</T><T x={200} y={88} c="fib">{ru() ? 'ρ = 1: сливаются вместе' : 'ρ = 1: they fail together'}</T>
    <T x={470} y={196} c="pt" s={{ fontSize: 14 }}>{ru() ? '5 независимых' : '5 independent'}</T><T x={470} y={214} c="fib">{ru() ? 'разные входы / время / инструмент' : 'different entries / time / instrument'}</T>
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Пять копий одного аккаунта — это один аккаунт, а не диверсификация' : 'Five copies of one account are one account, not diversification'}</T>
    <T x={W / 2} y={384} c="fib">{ru() ? 'шанс что все 5 сольются: 1 − P против (1 − P)⁵' : 'odds all 5 fail: 1 − P vs (1 − P)⁵'}</T>
  </Stage>
}

const S_Map = ({ p }) => <MindMap p={p} center={L('Вероятность', 'Probability')} formula={L('Перевес × выборка × правильный риск = результат', 'Edge × sample × right risk = result')} nodes={[
  { k: L('График', 'Chart'), at: [140, 96], c: BLUE, sub: [L('Условные вероятности', 'Conditional odds'), L('Две стрелки', 'Two arrows'), L('Тейк дальше — реже', 'Farther target — rarer')] },
  { k: L('Система', 'System'), at: [500, 96], c: '#fff', sub: [L('Выборка и вилка', 'Sample and range'), L('Серии стопов', 'Losing streaks'), L('Просадки', 'Drawdowns')] },
  { k: L('Риск и пропы', 'Risk & props'), at: [320, 322], c: GOLD, sub: [L('Шанс пройти', 'Pass odds'), L('Келли', 'Kelly'), L('Воронка выплат', 'Payout funnel'), L('Корреляция', 'Correlation')] }]} />

export const PROB = { code: '4', name: L('Вероятности в торговле', 'Probability in trading'),
  idea: L('Трейдинг — это игра вероятностей, а не предсказаний. Каждый сетап — монета с небольшим перевесом. Ниже мы пройдём путь от вероятности на графике до вероятности выплаты в пропе — почти везде это живые симуляции, двигай ползунки.', 'Trading is a game of odds, not predictions. Every setup is a coin with a small edge. We go from odds on the chart to the odds of a prop payout — most scenes are live simulations, move the sliders.'),
  formula: [[L('График', 'Chart'), L('условия меняют шансы', 'conditions shift odds')], [L('Система', 'System'), L('выборка, серии, просадки', 'sample, streaks, drawdowns')], [L('Пропы', 'Props'), L('риск решает исход', 'risk decides the outcome')]],
  shared: [
    { sec: L('График', 'Chart'), t: L('Один сетап — разные исходы', 'One setup — different outcomes'), d: L('Сделка — не прогноз, а бросок монеты с перевесом.', 'A trade is not a forecast but a coin toss with an edge.'), C: S_Same,
      body: [P('Мы не знаем, чем закончится конкретная сделка, и ==не должны знать==. Мы знаем другое: если повторить этот сетап много раз, ==доля плюсовых исходов будет около винрейта системы==.', 'We don\'t know how a single trade will end, and ==we don\'t need to==. What we know: repeat this setup many times and ==the share of winners will be near the system\'s win rate==.'),
        P('Поэтому ==каждая сделка — бросок монеты с перевесом==. Один и тот же идеальный сетап иногда даёт стоп, а кривой вход иногда даёт тейк. ==Исход отдельной сделки не говорит, правильно ли ты сделал==.', 'So ==every trade is a toss of a biased coin==. A perfect setup sometimes stops out; a sloppy entry sometimes hits target. ==A single outcome doesn\'t tell you whether you did it right==.'),
        P('Вероятностное мышление — это вопрос «==что будет, если я сделаю так 100 раз?==», а не «чем закончится эта сделка?».', 'Probabilistic thinking asks ==“what happens if I do this 100 times?”==, not “how will this trade end?”.')],
      key: L('Думай сериями по 100 сделок, а не одной сделкой.', 'Think in series of 100 trades, not one trade.') },
    { t: L('Условная вероятность', 'Conditional probability'), d: L('Без условий 50/50. Условие (закрепление/отторжение) сдвигает шансы.', 'Without conditions 50/50. A condition (acceptance/rejection) shifts the odds.'), C: S_Cond, more: [['Bayes — hft.md', HFT + 'bayes/']],
      body: [P('Сам по себе рынок в любой точке — почти ==50 на 50==. Перевес появляется только при ==условии==: «если было расширение и ==закрепление==, то продолжение вероятнее». Это и есть ==условная вероятность P(A | B)== — шанс A при том, что B уже случилось.', 'On its own the market at any point is nearly ==50/50==. An edge appears only under a ==condition==: “after an expansion with ==acceptance==, continuation is likelier”. That is ==conditional probability P(A | B)== — the odds of A given B already happened.'),
        P('Каждое новое наблюдение ==обновляет вероятность== — так работает формула Байеса. Наша теория T1 — ровно это: закрепление сдвигает шансы к продолжению, ==отторжение — к возврату в середину==.', 'Each new observation ==updates the odds== — that is Bayes\' rule. Our theory T1 is exactly this: acceptance shifts odds toward continuation, ==rejection toward a return to the mid==.'),
        P('Цифры на схеме — пример. ==Свои условные вероятности ты получаешь только из бэктеста== — поэтому в журнале каждая сделка помечается теорией и моделью.', 'The numbers are an example. ==Your own conditional odds come only from backtesting== — that is why every trade in the journal is tagged with theory and model.')],
      key: L('Перевес = условие, которое сдвигает 50/50.', 'Edge = a condition that shifts 50/50.') },
    { t: L('Две стрелки = два условия', 'Two arrows = two conditions'), d: L('Теория и модель сдвигают вероятность по очереди.', 'Theory and model shift the odds in turn.'), C: S_Stack,
      body: [P('Наше правило «==две стрелки в одну сторону==» — это сложение условий. Случайный вход даёт 50%. ==Теория== сдвигает шансы, ==модель входа== сдвигает ещё. Каждое условие поднимает EV на 1:1 с нуля в плюс.', 'Our rule ==“two arrows the same way”== stacks conditions. A random entry is 50%. ==A theory== shifts the odds, ==an entry model== shifts them more. Each lifts the 1:1 EV from zero into the green.'),
        P('Важно: условия ==не складываются арифметически==. Они часто описывают одно и то же явление, и вторая стрелка добавляет меньше, чем первая. ==Реальный прирост показывает только статистика== сделок с этим сочетанием.', 'Note: conditions ==don\'t add up arithmetically==. They often describe the same thing, so the second arrow adds less than the first. ==Only stats on that combination show the real gain==.'),
        P('Именно поэтому ==одна стрелка — не сделка==: одного условия часто мало, чтобы перекрыть комиссии, проскальзывание и ошибки исполнения.', 'That\'s why ==one arrow is not a trade==: one condition is often too little to cover fees, slippage and execution errors.')],
      key: L('Каждая стрелка — условие. Прирост меряй статистикой.', 'Each arrow is a condition. Measure the gain with stats.') },
    { t: L('Тейк дальше — достигается реже', 'A farther target is hit less'), d: L('Без перевеса P(тейк) = 1/(1+RR) и EV = 0 на любом RR. Подвигай RR и перевес.', 'Without an edge P(target) = 1/(1+RR) and EV = 0 at any RR. Move RR and edge.'), C: S_Walk, ctl: true,
      body: [P('Если цена движется случайно, вероятность дойти до тейка раньше стопа = ==стоп / (стоп + тейк)==. При 1:1 это 50%, при 1:2 — 33%, при 1:3 — 25%. Посчитай EV: ==на любом RR он равен нулю==.', 'If price moves randomly, the odds of hitting target before stop = ==stop / (stop + target)==. At 1:1 that\'s 50%, at 1:2 33%, at 1:3 25%. Work out EV: ==it is zero at any RR==.'),
        P('Это важнейший вывод: ==большой RR сам по себе не даёт перевеса==. Дальний тейк просто реже достигается. Перевес — это когда твой винрейт на данном RR ==выше случайного 1/(1+RR)==.', 'This is key: ==a big RR alone gives no edge==. A far target is simply hit less often. An edge is when your win rate at that RR is ==above the random 1/(1+RR)==.'),
        P('Подвигай ползунок «перевес»: даже маленький сдвиг вероятности шага ==ломает симметрию в твою пользу==. Наша задача — найти места, где этот сдвиг есть (уровни ликвидности, теории, модели).', 'Move the edge slider: even a tiny shift in step odds ==breaks the symmetry your way==. Our job is to find places where that shift exists (liquidity levels, theories, models).')],
      key: L('Без перевеса EV = 0 на любом RR. Сравнивай свой винрейт с 1/(1+RR).', 'No edge → EV = 0 at any RR. Compare your win rate with 1/(1+RR).') },
    { sec: L('Система', 'System'), t: L('Выборка: сколько сделок нужно', 'Sample: how many trades you need'), d: L('Винрейт по 30 сделкам — почти ничего не значит. Подвигай размер выборки.', 'A win rate from 30 trades means almost nothing. Move the sample size.'), C: S_CI, ctl: true, more: [['Confidence intervals — hft.md', HFT + 'confidence-intervals/'], ['LLN & CLT — hft.md', HFT + 'lln-clt/']],
      body: [P('Винрейт, посчитанный по журналу, — ==оценка, а не истина==. Ошибка оценки = √(p(1−p)/N). При 55% по ==30 сделкам== настоящий винрейт с 95% уверенностью где-то ==между 37% и 73%== — от сливающей системы до отличной.', 'A win rate from your journal is ==an estimate, not the truth==. Its error = √(p(1−p)/N). At 55% over ==30 trades== the true rate is, with 95% confidence, somewhere ==between 37% and 73%== — from losing to excellent.'),
        P('По 100 сделкам вилка ±10%, по 500 — ±4.4%. Ошибка падает ==как 1/√N: чтобы сузить вдвое, нужно в 4 раза больше сделок==.', 'Over 100 trades it\'s ±10%, over 500 ±4.4%. Error shrinks ==as 1/√N: to halve it you need 4× the trades==.'),
        P('Вывод: ==не меняй систему по 20–30 сделкам==. Бэктест на сотнях сделок — не прихоть, а единственный способ узнать, есть ли перевес. Точки на графике — 24 трейдера с одной системой: каждый «насчитал» свой винрейт.', 'So: ==don\'t change a system over 20–30 trades==. A backtest on hundreds of trades is the only way to know if an edge exists. The dots are 24 traders with one system — each measured a different win rate.')],
      key: L('Меньше 100 сделок — статистики нет. Ошибка падает как 1/√N.', 'Under 100 trades there are no stats. Error falls as 1/√N.') },
    { t: L('Серии стопов', 'Losing streaks'), d: L('Длинные серии неизбежны. Посмотри, какой длины они бывают на твоей дистанции.', 'Long streaks are inevitable. See how long they get over your distance.'), C: S_Streak, ctl: true, more: [['Distributions — hft.md', HFT + 'distributions/']],
      body: [P('Шанс трёх стопов подряд при винрейте 55% — около 9%. Кажется, редко. Но ==на 200 сделках у тебя будет 200 попыток начать такую серию==, поэтому ==серия из 5–7 стопов — норма==, а не сломанная система.', 'Three stops in a row at 55% is about 9%. Seems rare. But ==over 200 trades you get 200 chances to start a streak==, so ==5–7 stops in a row is normal==, not a broken system.'),
        P('Гистограмма — 1500 симуляций: самая длинная серия стопов на выбранной дистанции. Золотом — ==типичная серия==, красным — ==худшие 5%==. Это то, к чему ты должен быть готов заранее.', 'The histogram is 1,500 simulations of the longest losing streak over the chosen distance. Gold is ==the typical streak==, red is ==the worst 5%==. Be ready for it in advance.'),
        P('Практика: ==размер риска выбирай так, чтобы худшая серия не убивала аккаунт==. Если 8 стопов подряд сливают твой DD — риск слишком большой, даже если система хорошая.', 'Practice: ==size risk so the worst streak doesn\'t kill the account==. If 8 stops in a row blow your drawdown, risk is too big even with a good system.')],
      key: L('Серия 5–7 стопов — норма. Риск ставь под худшую серию.', 'A 5–7 loss streak is normal. Size risk for the worst streak.') },
    { t: L('Просадки и Монте-Карло', 'Drawdowns and Monte Carlo'), d: L('60 вариантов одной системы: та же статистика, разный порядок удачи.', '60 versions of one system: same stats, a different order of luck.'), C: S_DD, ctl: true,
      body: [P('==Монте-Карло== — это перемешивание удачи: те же правила и тот же винрейт, но ==другой порядок плюсов и минусов==. Каждая линия — один из возможных вариантов твоего будущего.', '==Monte Carlo== reshuffles luck: same rules, same win rate, but ==a different order of wins and losses==. Each line is one possible version of your future.'),
        P('Смотри не на среднюю линию, а на ==разброс и максимальную просадку==. Типичная макс. просадка и ==худшие 5%== — это цифры, под которые нужно подбирать риск: в пропе они сравниваются с допустимой просадкой аккаунта.', 'Look not at the average line but at ==the spread and max drawdown==. The typical max DD and ==the worst 5%== are what you size risk for: in prop they\'re compared with the account\'s max drawdown.'),
        P('Хорошая новость: с ростом выборки ==средний результат растёт быстрее, чем просадка== (сумма растёт как N, разброс как √N). Поэтому дистанция работает на того, у кого есть перевес.', 'Good news: as the sample grows ==the average grows faster than the drawdown== (the sum grows as N, the spread as √N). Distance works for whoever has the edge.')],
      key: L('Подбирай риск под худшие 5% просадок, а не под среднее.', 'Size risk for the worst 5% of drawdowns, not the average.') },
    { sec: L('Риск', 'Risk'), t: L('Цель раньше просадки: риск решает', 'Target before drawdown: risk decides'), d: L('Шанс пройти челлендж и сколько это займёт — в зависимости от риска на сделку.', 'The odds of passing and how long it takes — by risk per trade.'), C: S_Pass, ctl: true,
      body: [P('Челлендж — это ==гонка: дойти до цели раньше, чем до просадки==. При положительном EV ==меньший риск повышает шанс пройти== (работает закон больших чисел), но ==нужно больше сделок== — а это время, лимиты и ошибки исполнения.', 'A challenge is ==a race: reach the target before the drawdown==. With positive EV ==smaller risk raises pass odds== (the law of large numbers works), but ==it takes more trades== — time, limits and more chances for execution errors.'),
        P('Слишком большой риск превращает систему в ==монетку на 2–3 броска==: пройдёшь или сольёшь почти случайно. Слишком маленький — ==не успеешь до лимитов и правил консистентности==. Оптимум — посередине, и его ищет alpha-сайзинг Симулятора.', 'Too much risk turns the system into ==a coin flipped 2–3 times==: pass or fail almost at random. Too little and ==you won\'t make it before time limits and consistency rules==. The optimum is in between — the Simulator\'s alpha sizing finds it.'),
        P('Подвигай риск, цель, просадку и ==Execution==. Система берётся из урока 0. При идеальном исполнении шансы высокие, но ==сдвинь Execution до 85–90% — и прохождение резко падает==: именно поэтому в реальности проходит гораздо меньше трейдеров, чем обещает математика. Модель упрощённая: статичная просадка без DLL и трейлинга.', 'Move risk, target, drawdown and ==Execution==. The system comes from lesson 0. With perfect execution odds look high, but ==drop Execution to 85–90% and pass rates collapse== — that is why far fewer traders pass in reality than the maths promises. Simplified: static drawdown, no DLL or trailing.')],
      key: L('Риск = баланс между шансом пройти и скоростью.', 'Risk = a balance between pass odds and speed.') },
    { t: L('Критерий Келли', 'The Kelly criterion'), d: L('Оптимальная доля риска для роста капитала. Больше 2× Келли — рост в ноль.', 'The optimal risk fraction for growth. Past 2× Kelly growth goes to zero.'), C: S_Kelly, more: [['Kelly — hft.md', HFT + 'kelly/']],
      body: [P('Келли отвечает на вопрос: ==какую долю капитала рисковать, чтобы он рос быстрее всего==. Формула: ==f* = p − q / b== (p — винрейт, q = 1 − p, b — RR). При 55% и 1:1: f* = 0.55 − 0.45 = ==10%==.', 'Kelly answers: ==what fraction of capital to risk for the fastest growth==. Formula: ==f* = p − q / b== (p win rate, q = 1 − p, b = RR). At 55% and 1:1: f* = 0.55 − 0.45 = ==10%==.'),
        P('График показывает главное: ==после Келли рост падает==, а на ==2× Келли он почти нулевой== — хотя каждая сделка по-прежнему в плюс по EV. Пересайз убивает даже хорошую систему.', 'The chart shows the key point: ==beyond Kelly growth falls==, and at ==2× Kelly it\'s near zero== — even though every trade is still +EV. Oversizing kills even a good system.'),
        P('На практике берут ==½ Келли и меньше==: перевес мы знаем неточно, а половина Келли сохраняет большую часть роста при намного меньших просадках. В пропе риск ещё сильнее ограничен ==просадкой и DLL== — поэтому там мы рискуем куда меньше Келли.', 'In practice traders use ==½ Kelly or less==: the edge is only an estimate, and half Kelly keeps most of the growth with far smaller drawdowns. In prop, risk is capped further by ==drawdown and DLL== — so we risk far less than Kelly there.')],
      key: L('Келли — потолок, а не цель. Работай на ½ Келли и ниже.', 'Kelly is a ceiling, not a target. Work at ½ Kelly or below.') },
    { sec: L('Пропы', 'Props'), t: L('Воронка выплат', 'The payout funnel'), d: L('Из 100 купленных аккаунтов: сколько пройдут и дойдут до 1-й, 2-й, 3-й выплаты.', 'Of 100 bought accounts: how many pass and reach the 1st, 2nd, 3rd payout.'), C: S_Funnel, ctl: true,
      body: [P('Вероятности в пропе ==перемножаются==: шанс пройти × шанс первой выплаты × шанс второй… Даже при хороших 60% на каждом этапе до третьей выплаты доходит ==около 13% аккаунтов==.', 'In prop, odds ==multiply==: pass × first payout × second… Even at a good 60% per stage, ==about 13% of accounts== reach the third payout.'),
        P('Поэтому EV prop считается ==по всей воронке==: сколько выплат в среднем даёт одна попытка, умножить на размер выплаты, минус цена челленджа. Если ==EV prop > 0, каждая покупка — положительная ставка==, даже если большинство аккаунтов сливается.', 'So EV prop is computed ==across the whole funnel==: average payouts per attempt × payout size − fee. If ==EV prop > 0, every purchase is a positive bet==, even though most accounts fail.'),
        P('Подвигай буфер до выплаты и цену. Параметры риска — из прошлого шага. ==Это упрощение==: реальные правила выплат, DLL и трейлинг считает Симулятор.', 'Move the payout buffer and fee. Risk settings come from the last step. ==This is simplified==: real payout rules, DLL and trailing live in the Simulator.')],
      key: L('Вероятности этапов перемножаются. Считай EV по всей воронке.', 'Stage odds multiply. Compute EV over the whole funnel.') },
    { t: L('Корреляция аккаунтов', 'Correlated accounts'), d: L('Пять аккаунтов с одними сделками — это один аккаунт.', 'Five accounts trading the same trades are one account.'), C: S_Corr, more: [['Variance & √n — hft.md', HFT + 'variance/'], ['Correlation — hft.md', HFT + 'correlation/']],
      body: [P('Частая ошибка: купить 5 аккаунтов и ==копировать одни и те же сделки==, думая, что риск размазан. Но корреляция = 1: ==все пять проходят или сливаются вместе==. Шанс, что сольются все, — такой же, как у одного аккаунта.', 'A common mistake: buy 5 accounts and ==copy the same trades==, thinking risk is spread. But correlation = 1: ==all five pass or fail together==. The odds all fail equal one account\'s.'),
        P('Диверсификация работает только с ==независимыми исходами==: тогда шанс слить всё = (1 − P)⁵, а не 1 − P. Но даже частичная корреляция создаёт ==«пол»: риск перестаёт падать==, сколько аккаунтов ни добавляй.', 'Diversification works only with ==independent outcomes==: then the odds of losing all = (1 − P)⁵, not 1 − P. Even partial correlation creates ==a floor: risk stops falling== however many accounts you add.'),
        P('Как снижать корреляцию: ==разное время старта аккаунтов, разные сессии и инструменты (NQ и золото), разные сетапы==. Копирование сделок — это ==масштабирование, а не страховка==: размер ставки растёт, риск остаётся.', 'How to cut correlation: ==stagger account starts, use different sessions and instruments (NQ and gold), different setups==. Copy-trading is ==scaling, not insurance==: the bet grows, the risk stays.')],
      key: L('Копирование — это масштаб, а не диверсификация.', 'Copying is scale, not diversification.') },
    { t: L('Майндкарта: вероятности', 'Mind map: probability'), d: L('График, система, риск и пропы — одна цепочка.', 'Chart, system, risk and props — one chain.'), C: S_Map,
      body: [P('На графике вероятность задают ==условия== (теория, модель, ликвидность). В системе её проверяет ==выборка==, а переживать её помогает понимание ==серий и просадок==.', 'On the chart odds come from ==conditions== (theory, model, liquidity). In the system they\'re checked by ==sample size==, and you survive them by understanding ==streaks and drawdowns==.'),
        P('В риске и пропах вероятность превращается в деньги через ==правильный размер позиции==: шанс пройти, Келли как потолок, воронка выплат и ==независимость аккаунтов==.', 'In risk and props odds turn into money through ==the right position size==: pass odds, Kelly as a ceiling, the payout funnel and ==independent accounts==.')],
      key: L('Перевес × выборка × правильный риск = результат.', 'Edge × sample × right risk = result.') },
  ] }
