import { useEffect, useMemo, useRef, useState } from 'react'
import { Stage, T, L, tx, ru, rng, fmt, usd, ease, seg, dustLine, dustBox, Slider, HL, MindMap, GOLD, WIN, LOSS, W, X0, X1, Y0, Y1 } from './lessonKit'
import { MARKET } from './lessonMarket'
import { INSTRUMENTS } from './lessonInstruments'
import { OURS } from './lessonOurs'
import { PROB } from './lessonProb'
import { PLAYBOOK } from './lessonPlaybook'
import { PSYCH } from './lessonPsych'
import { RISK } from './lessonRisk'
import { PROPS } from './lessonProps'
import { BACKTEST } from './lessonBacktest'
import { JOURNAL } from './lessonJournal'
import { NEWS } from './lessonNews'
import { CONTEXT } from './lessonContext'
import { EXEC } from './lessonExec'
import { PATH } from './lessonPath'
import { QUIZ } from './lessonQuiz'
import { sfx } from './sfx'

// "Basics" — lessons drawn in the same dust style as Methods. Each slide is a small scene with its own canvas,
// an SVG overlay and (sometimes) controls. Lesson 0: how a trader actually makes money — repetition, EV, EV prop, execution.
// equity path in R: win w.p. wr → +rr, else −1
function path(seed, n, wr, rr, err = 0) {
  const r = rng(seed), e = rng(seed * 7 + 3), out = [0]
  for (let i = 0; i < n; i++) { const w = r() < wr, bad = e() < err
    out.push(out[i] + (bad ? (w ? rr * .6 : -1.5) : w ? rr : -1)) }
  return out
}
// a seed whose first 5 trades are red but 500 trades end near the expectation — the whole point of the lesson
const HERO = (() => { for (let s = 1; s < 4000; s++) { const p = path(s, 500, .55, 1); if (p[5] <= -1 && p[5] >= -3 && p[500] > 42 && p[500] < 58 && Math.min(...p.slice(0, 60)) < -4) return s } return 17 })()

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

function S_EV({ p, st, set, part }) {
  const { wr, rr } = st, ev = wr / 100 * rr - (1 - wr / 100), sx = w => X0 + (X1 - X0) * (w - 20) / 60, lo = -1, hi = 2, sy = v => Y1 - (Y1 - Y0) * (v - lo) / (hi - lo)
  const curve = useMemo(() => { const o = []; for (let w = 20; w <= 80; w += .5) o.push([sx(w), sy(Math.max(lo, Math.min(hi, w / 100 * rr - (1 - w / 100))))]); return o }, [rr])
  const be = 100 / (1 + rr), d = ease(p)
  if (part === 'ctl') return <div className="ls-ctl">
      <Slider label={ru() ? 'Винрейт' : 'Win rate'} value={wr} min={25} max={75} onChange={v => set({ wr: v })} show={v => v + '%'} />
      <Slider label="RR" value={rr} min={.5} max={4} step={.1} onChange={v => set({ rr: v })} show={v => '1:' + v.toFixed(1)} />
      <div className="ls-out"><span>{ru() ? 'EV на сделку' : 'EV per trade'} <b className={ev > 0 ? 'pos' : 'neg'}>{fmt(ev, 2)}R</b></span><span>{ru() ? '× 100 сделок' : '× 100 trades'} <b className={ev > 0 ? 'pos' : 'neg'}>{fmt(ev * 100, 0)}R</b></span></div>
    </div>
  return <Stage label="EV" draw={ctx => { dustBox(ctx, sx(Math.max(20, be)), Y0, X1 - sx(Math.max(20, be)), sy(0) - Y0, WIN, 7, .18 * d)
      dustLine(ctx, curve.slice(0, Math.ceil(curve.length * d)), { seed: 4, gap: 2.4, per: 4, spread: 2.6 }) }}>
      {[-1, 0, 1, 2].map(v => <g key={v}><line x1={X0} x2={X1} y1={sy(v)} y2={sy(v)} stroke="#fff" strokeOpacity={v ? .06 : .3} strokeDasharray={v ? '2 4' : ''} /><T x={X0 - 8} y={sy(v) + 4} c="fib" a="end">{v > 0 ? '+' + v : v}R</T></g>)}
      {[20, 30, 40, 50, 60, 70, 80].map(w => <T key={w} x={sx(w)} y={Y1 + 20} c="fib">{w}%</T>)}
      <T x={X1} y={Y1 + 36} c="fib" a="end">{ru() ? 'винрейт →' : 'win rate →'}</T>
      {be >= 20 && be <= 80 && <g><line x1={sx(be)} x2={sx(be)} y1={Y0} y2={Y1} stroke={GOLD} strokeOpacity=".5" strokeDasharray="1 3" /><T x={sx(be) + 6} y={Y1 - 8} c="gold" a="start">{ru() ? `безубыток ${be.toFixed(0)}%` : `breakeven ${be.toFixed(0)}%`}</T></g>}
      {d > .6 && <g style={{ opacity: seg(p, .6, 1) }}><circle cx={sx(wr)} cy={sy(Math.max(lo, Math.min(hi, ev)))} r="7" fill="none" stroke="#fff" /><circle cx={sx(wr)} cy={sy(Math.max(lo, Math.min(hi, ev)))} r="2.5" fill="#fff" />
        <T x={sx(wr) + (wr > 62 ? -12 : 12)} y={sy(Math.max(lo, Math.min(hi, ev))) - 12} a={wr > 62 ? 'end' : 'start'} c="pt" s={{ fontSize: 15, fill: ev > 0 ? WIN : LOSS }}>EV {fmt(ev, 2)}R</T></g>}
      <T x={W / 2} y={30} c="gold" s={{ fontSize: 14 }}>EV = WR × RR − (1 − WR)</T>
    </Stage>
}

const ERR_EV = .4 * .6 - .6 * 1.5        // an off-plan trade: cut winners, moved stops
function S_Exec({ p, st, set, part }) {
  const { wr, rr, ex } = st, N = 300, err = 1 - ex / 100
  const a = useMemo(() => path(HERO, N, wr / 100, rr), [wr, rr]), b = useMemo(() => path(HERO, N, wr / 100, rr, err), [wr, rr, err])
  const lo = Math.min(-8, ...a, ...b) - 2, hi = Math.max(8, ...a, ...b) + 4, { sx, sy } = scale(N, lo, hi), n = Math.round(N * ease(p))
  const ev = wr / 100 * rr - (1 - wr / 100), real = ev * (1 - err) + ERR_EV * err
  if (part === 'ctl') return <div className="ls-ctl">
      <Slider label="Execution" value={ex} min={50} max={100} onChange={v => set({ ex: v })} show={v => v + '%'} />
      <div className="ls-out"><span>{ru() ? 'EV системы' : 'System EV'} <b className={ev > 0 ? 'pos' : 'neg'}>{fmt(ev, 2)}R</b></span><span>{ru() ? 'твой EV' : 'your EV'} <b className={real > 0 ? 'pos' : 'neg'}>{fmt(real, 2)}R</b></span>
        <small>{ru() ? `${100 - ex}% сделок вне плана: сдвинутый стоп, ранний выход, пересайз` : `${100 - ex}% of trades off-plan: moved stop, early exit, oversize`}</small></div>
    </div>
  return <Stage label="execution" draw={ctx => {
      dustLine(ctx, a.slice(0, n + 1).map((v, i) => [sx(i), sy(v)]), { seed: 2, gap: 3, per: 2, spread: 1.6, mul: .55 })
      dustLine(ctx, b.slice(0, n + 1).map((v, i) => [sx(i), sy(v)]), { seed: 6, gap: 2.4, per: 3, spread: 2.4, color: err ? '#ffd9a0' : '#fff' })
      for (let i = 0; i <= n; i += 3) { const y1 = sy(a[i]), y2 = sy(b[i]); if (y2 > y1 + 2) dustBox(ctx, sx(i) - 1, y1, 2, y2 - y1, LOSS, 900 + i, .35) } }}>
      <Axis sy={sy} lo={lo} hi={hi} n={N} step={hi - lo > 80 ? 20 : 10} />
      {n > 20 && <g><T x={sx(n) - 4} y={sy(a[n]) - 10} a="end">{ru() ? `система: ${fmt(a[n], 0)}R` : `system: ${fmt(a[n], 0)}R`}</T>
        {err > 0 && <T x={sx(n) - 4} y={sy(b[n]) + 20} a="end" c="gold">{ru() ? `ты забрал: ${fmt(b[n], 0)}R` : `you took: ${fmt(b[n], 0)}R`}</T>}</g>}
    </Stage>
}

function S_Live({ p, st, set, part }) {
  const { wr, rr, ex, dep, risk, tpm } = st, ev = wr / 100 * rr - (1 - wr / 100), err = 1 - ex / 100, real = ev * (1 - err) + ERR_EV * err
  const R = dep * risk / 100, month = real * tpm * R, N = tpm * 12, eq = useMemo(() => path(HERO + 3, N, wr / 100, rr, err).map(v => dep + v * R), [wr, rr, err, dep, R, N])
  const lo = Math.min(...eq), hi = Math.max(...eq), pad = (hi - lo) * .15 + R, n = Math.round(N * ease(p))
  const sx = i => X0 + (X1 - X0) * i / N, sy = v => Y1 - (Y1 - Y0) * (v - lo + pad) / (hi - lo + 2 * pad)
  let peak = eq[0], dd = 0; eq.forEach(v => { peak = Math.max(peak, v); dd = Math.max(dd, peak - v) })
  if (part === 'ctl') return <div className="ls-ctl">
      <Slider label={ru() ? 'Депозит' : 'Deposit'} value={dep} min={1000} max={100000} step={1000} onChange={v => set({ dep: v })} show={usd} />
      <Slider label={ru() ? 'Риск на сделку' : 'Risk per trade'} value={risk} min={.25} max={3} step={.25} onChange={v => set({ risk: v })} show={v => v + '%'} />
      <Slider label={ru() ? 'Сделок в месяц' : 'Trades a month'} value={tpm} min={5} max={60} onChange={v => set({ tpm: v })} />
      <div className="ls-out"><span>1R = <b>{usd(R)}</b></span><span>{ru() ? 'в месяц' : 'a month'} <b className={month > 0 ? 'pos' : 'neg'}>{usd(month)}</b></span><small>{ru() ? 'Лайв честный и медленный: рост ограничен твоим депозитом, а вся просадка — из твоего кармана.' : 'Live is honest and slow: growth is capped by your deposit and every drawdown is your own money.'}</small></div>
    </div>
  return <Stage label="live" draw={ctx => dustLine(ctx, eq.slice(0, n + 1).map((v, i) => [sx(i), sy(v)]), { seed: 12, gap: 2.4, per: 3, spread: 2.4 })}>
      <line x1={X0} x2={X1} y1={sy(dep)} y2={sy(dep)} stroke="#fff" strokeOpacity=".28" /><T x={X0 - 6} y={sy(dep) + 4} c="fib" a="end">{usd(dep)}</T>
      {[3, 6, 9, 12].map(m => <T key={m} x={sx(m * tpm)} y={Y1 + 20} c="fib">{ru() ? m + ' мес' : m + ' mo'}</T>)}
      <T x={W / 2} y={30} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Лайв: заработок = EV × сделки × $R × Execution' : 'Live: money = EV × trades × $R × Execution'}</T>
      {p > .9 && <g><T x={X1} y={Y0 - 2} a="end" c="gold">{ru() ? `за год: ${usd(eq[N] - dep)}` : `a year: ${usd(eq[N] - dep)}`}</T><T x={X1} y={Y0 + 14} a="end" c="fib">{ru() ? `макс. просадка ${usd(dd)} — твои деньги` : `max drawdown ${usd(dd)} — your money`}</T></g>}
    </Stage>
}

function S_Prop({ p, st, set, part }) {
  const { fee, pass, pay } = st, K = 30, r = useMemo(() => rng(77), []), outcomes = useMemo(() => { const g = rng(77); return Array.from({ length: K }, () => g() < pass / 100) }, [pass])
  const evp = pass / 100 * pay - fee, net = []; let s = 0; outcomes.forEach(o => { s += (o ? pay : 0) - fee; net.push(s) })
  const lo = Math.min(0, ...net), hi = Math.max(1, ...net) * 1.1, sy = v => 262 - (262 - Y0 - 20) * (v - lo) / (hi - lo), bw = (X1 - X0) / K, n = Math.round(K * ease(p))
  const B0 = 322, by = v => B0 - 42 * v / Math.max(pay, fee), fh = Math.max(8, by(-fee) - B0)
  void r
  if (part === 'ctl') return <div className="ls-ctl">
      <Slider label={ru() ? 'Цена челленджа' : 'Challenge fee'} value={fee} min={50} max={600} step={10} onChange={v => set({ fee: v })} show={usd} />
      <Slider label={ru() ? 'Доходят до выплаты' : 'Reach a payout'} value={pass} min={5} max={70} onChange={v => set({ pass: v })} show={v => v + '%'} />
      <Slider label={ru() ? 'Выплаты с аккаунта' : 'Payouts per account'} value={pay} min={200} max={8000} step={100} onChange={v => set({ pay: v })} show={usd} />
      <div className="ls-out"><span>EV prop <b className={evp > 0 ? 'pos' : 'neg'}>{usd(evp)}</b> {ru() ? 'на попытку' : 'per attempt'}</span><small>{ru() ? 'Риск обрезан ценой челленджа, а выплаты идут с капитала фирмы. Вероятность дойти до выплаты растёт от твоего EV, сайзинга (alpha, DLL) и исполнения — это считает Симулятор.' : 'Risk is capped at the fee and payouts come from the firm\'s capital. The odds of a payout grow with your EV, sizing (alpha, DLL) and execution — the Simulator computes it.'}</small></div>
    </div>
  return <Stage label="prop EV" draw={ctx => { for (let i = 0; i < n; i++) { const x = X0 + i * bw + 3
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
}

const S_Map = ({ p, prop }) => <MindMap p={p} center={L('Заработок', 'Money')} sub={prop ? L('проп', 'prop') : L('лайв', 'live')}
  formula={prop ? '(EV + EV prop) × Execution' : 'EV × N × $R × Execution'} note={L('Execution — множитель: исполнение 0 → заработок 0', 'Execution is a multiplier: zero execution → zero money')}
  nodes={[{ k: 'EV', at: [140, 96], c: '#fff', sub: [L('Винрейт', 'Win rate'), L('RR', 'RR'), L('Количество сделок', 'Number of trades'), L('Одинаковые сетапы', 'Same setups')] },
    prop ? { k: 'EV prop', at: [500, 96], c: GOLD, sub: [L('Цена челленджа', 'Challenge fee'), L('Шанс дойти до выплаты', 'Odds of a payout'), L('Правила выплат', 'Payout rules'), L('Сайзинг: alpha, DLL', 'Sizing: alpha, DLL')] }
      : { k: L('Капитал', 'Capital'), at: [500, 96], c: '#9ab', sub: [L('Депозит', 'Deposit'), L('Риск на сделку', 'Risk per trade'), L('Просадка — твоя', 'Drawdown is yours')] },
    { k: 'Execution', at: [320, 322], c: WIN, mult: true, sub: [L('По плану', 'On plan'), L('Стоп на месте', 'Stop stays'), L('Без пересайза', 'No oversize'), L('Все сетапы взяты', 'Every setup taken')] }]} />

// lesson 0
const P = L
const BOTH = [
  { t: L('Пять сделок — это шум', 'Five trades are noise'), d: L('Даже у системы с перевесом пять сделок могут уйти в минус.', 'Even a system with an edge can lose five trades in a row.'), C: S_Five,
    body: [P('Пять сделок — слишком маленькая выборка. Даже у системы с честным перевесом ==серии из 3–5 минусов случаются регулярно==: при винрейте 55% три стопа подряд выпадают примерно в 9% случаев, а на дистанции в 200 сделок такая серия будет почти наверняка.', 'Five trades is far too small a sample. Even a real edge has ==regular streaks of 3–5 losses==: at 55% three stops in a row happen about 9% of the time, and over 200 trades such a streak is almost certain.'),
      P('Новичок после трёх стопов меняет систему, а после трёх тейков удваивает риск. Оба решения приняты по шуму. ==Результат отдельной сделки — не оценка твоей работы==.', 'A beginner changes system after three stops and doubles risk after three wins. Both decisions are made on noise. ==A single trade\'s result is not a grade of your work==.'),
      P('Правильный вопрос после сделки не «заработал ли я?», а ==«исполнил ли я систему?»==. Если да, сделка хорошая, даже если это стоп.', 'The right question after a trade is not "did I make money?" but ==“did I execute the system?”==. If yes, it was a good trade even if it was a stop.')],
    key: L('Оценивай сделку по исполнению, а не по результату.', 'Judge a trade by execution, not by result.') },
  { t: L('Деньги — это повторение', 'Money is repetition'), d: L('Та же система на 500 сделках: сквозь шум проступает наклон.', 'The same system over 500 trades: the slope shows through the noise.'), C: S_Many,
    body: [P('Каждая сделка — бросок монеты с небольшим перевесом. Отдельный бросок непредсказуем, но ==сумма сотен бросков предсказуема==: она стремится к EV × количество сделок. Это закон больших чисел, и это единственный источник денег в трейдинге.', 'Each trade is a coin toss with a small edge. One toss is unpredictable, but ==the sum of hundreds is predictable==: it tends to EV × number of trades. That is the law of large numbers, and the only source of money in trading.'),
      P('Поэтому наша работа — ==дать перевесу проявиться==: торговать одну систему, одним риском, достаточно долго. Каждый раз, когда ты меняешь правила посреди серии, отсчёт начинается заново.', 'So our job is to ==let the edge show==: one system, one risk, long enough. Every time you change the rules mid-series, the count starts again.'),
      P('Посмотри на график: те самые 5 минусовых сделок в начале — едва заметная ямка. ==Через 500 сделок важен только наклон==.', 'Look at the chart: those five losing trades at the start are a barely visible dip. ==After 500 trades only the slope matters==.')],
    key: L('Деньги = EV × количество одинаково исполненных сделок.', 'Money = EV × number of identically executed trades.') },
  { t: L('Одна система — разные судьбы на короткой дистанции', 'One system — different fates over a short run'), d: L('48 трейдеров торгуют одно и то же: через 20 сделок разброс огромный, через 500 почти все в плюсе.', '48 traders trade the same thing: huge spread after 20 trades, almost all up after 500.'), C: S_Fan,
    body: [P('48 трейдеров получили одну и ту же систему: 55% при 1:1. Через 20 сделок треть из них в минусе — ==не потому что торговали хуже, а потому что так легла дисперсия==.', '48 traders got the same system: 55% at 1:1. After 20 trades a third are red — ==not because they traded worse, but because of variance==.'),
      P('Именно в этот момент большинство бросает систему и ищет новую. И начинает с нуля, снова попадая в ту же короткую дистанцию, где результат случаен.', 'This is exactly when most quit and look for a new system — and start from zero, back in the same short run where results are random.'),
      P('Через 500 сделок в плюсе почти все. Разница между теми, кто заработал, и теми, кто нет, чаще всего ==не в системе, а в том, дошли ли они до дистанции==.', 'After 500 trades almost everyone is up. The difference between those who made money and those who didn\'t is usually ==not the system but whether they reached the distance==.')],
    key: L('Короткую дистанцию решает удача, длинную — перевес.', 'Luck decides the short run; edge decides the long run.') },
  { t: L('EV — перевес системы', 'EV — the system edge'), d: L('Матожидание одной сделки в R. Подвигай винрейт и RR.', 'Expected value of a trade in R. Move win rate and RR.'), C: S_EV, ctl: true,
    body: [P('EV (матожидание) — сколько в среднем приносит одна сделка, в R. Формула: ==EV = WR × RR − (1 − WR)==. При 55% и 1:1 получается 0.55 × 1 − 0.45 = ==+0.10R на сделку==.', 'EV (expected value) is what one trade earns on average, in R: ==EV = WR × RR − (1 − WR)==. At 55% and 1:1: 0.55 × 1 − 0.45 = ==+0.10R a trade==.'),
      P('Винрейт сам по себе ничего не значит. 35% при RR 1:2.5 — это +0.23R, а 70% при 1:0.3 — минус. ==Смотри на пару WR + RR, а не на процент побед==.', 'Win rate alone means nothing. 35% at 1:2.5 is +0.23R; 70% at 1:0.3 is negative. ==Look at WR and RR together, not the win percentage==.'),
      P('Линия безубытка: при 1:1 нужно больше 50%, при 1:2 больше 33%, при 1:3 больше 25%. ==Если система ниже линии, дисциплина только ускорит слив==: сначала перевес, потом исполнение.', 'Breakeven: above 50% at 1:1, 33% at 1:2, 25% at 1:3. ==Below the line, discipline only drains you faster==: edge first, execution second.')],
    key: L('Нет положительного EV — нечего исполнять.', 'No positive EV — nothing to execute.') },
  { t: L('Execution — сколько перевеса ты забираешь', 'Execution — how much of the edge you take'), d: L('Та же система, но часть сделок вне плана. Подвигай Execution.', 'The same system with some trades off-plan. Move Execution.'), C: S_Exec, ctl: true,
    body: [P('Execution — доля перевеса, которую ты реально забираешь. EV системы живёт только в сделках по плану. ==У каждой сделки вне плана свой EV, и он почти всегда отрицательный==.', 'Execution is the share of the edge you actually take. System EV lives only in on-plan trades. ==Every off-plan trade has its own EV, and it is almost always negative==.'),
      P('Типичные потери: сдвинул стоп «чтобы сделка подышала» — минус 1.5R вместо 1R. Закрыл раньше тейка «на всякий случай» — +0.6R вместо +1R. Взял сделку без сетапа от скуки. ==Каждая такая мелочь съедает перевес==.', 'Typical leaks: moved the stop "to let it breathe" — −1.5R instead of −1R. Closed before target "just in case" — +0.6R instead of +1R. Took a trade with no setup out of boredom. ==Each small thing eats the edge==.'),
      P('Подвигай ползунок: при перевесе +0.10R ==хватит 20% сделок вне плана, чтобы система ушла в минус==. У хороших систем перевес маленький, поэтому исполнение решает всё.', 'Move the slider: with a +0.10R edge ==20% off-plan trades is enough to turn the system negative==. Good systems have small edges, so execution decides everything.')],
    key: L('Execution — множитель. Нарушил план = отказался от перевеса.', 'Execution is a multiplier. Breaking the plan = giving up the edge.') },
]
const BRANCH = {
  live: [
    { t: L('Лайв: свой капитал', 'Live: your own capital'), d: L('Заработок = EV × сделки × $R × Execution.', 'Money = EV × trades × $R × Execution.'), C: S_Live, ctl: true,
      body: [P('В лайве ты торгуешь своими деньгами, и заработок считается просто: ==EV × количество сделок × размер 1R × Execution==. 1R — сколько долларов ты теряешь на стопе (депозит × риск %).', 'Live, you trade your own money: ==EV × trades × size of 1R × Execution==. 1R is what you lose on a stop (deposit × risk %).'),
        P('Депозит $10,000 и риск 1% (1R = $100): система +0.10R при 20 сделках в месяц даёт около ==$200 в месяц== при идеальном исполнении. Честно, но медленно: ==рост ограничен размером депозита==.', '$10,000 at 1% risk (1R = $100): a +0.10R system with 20 trades a month makes about ==$200 a month== with perfect execution. Honest but slow: ==growth is capped by the deposit==.'),
        P('И главное: ==просадка идёт из твоего кармана==. Чтобы зарабатывать больше, нужно увеличить депозит или риск, а риск увеличивает просадку и давление на психику.', 'And: ==drawdown comes out of your pocket==. To earn more you raise the deposit or the risk — and risk raises drawdown and pressure.')],
      key: L('Лайв: масштаб упирается в депозит, просадка — твои деньги.', 'Live: scale is capped by the deposit, drawdown is your money.') },
    { t: L('Майндкарта: лайв', 'Mind map: live'), d: L('Три рычага: EV, капитал, Execution.', 'Three levers: EV, capital, Execution.'), C: p => <S_Map {...p} prop={false} />,
      body: [P('Три рычага лайва. ==EV== даёт система, его подтверждают бэктест и статистика журнала. ==Капитал== превращает R в доллары. ==Execution== решает, дойдёт ли EV до счёта.', 'Three live levers. ==EV== comes from the system, proven by backtest and journal stats. ==Capital== turns R into dollars. ==Execution== decides whether EV reaches the account.'),
        P('Если хоть один рычаг равен нулю, заработка нет: ==нет перевеса, нет депозита или нет исполнения== — результат одинаковый.', 'If any lever is zero there is no money: ==no edge, no deposit or no execution== — same result.')],
      key: L('EV × N × $R × Execution.', 'EV × N × $R × Execution.') },
  ],
  prop: [
    { t: L('EV prop — перевес на условиях фирмы', 'EV prop — the edge in the firm\'s terms'), d: L('Убыток ограничен ценой челленджа, выплаты — с капитала фирмы.', 'Loss is capped at the fee, payouts come from the firm\'s capital.'), C: S_Prop, ctl: true,
      body: [P('В пропе к рыночному EV добавляется ==EV prop== — перевес на структуре фирмы. Ты платишь фиксированную цену челленджа, а выплаты получаешь ==с капитала фирмы==. Максимальный убыток — цена попытки, прибыль — выплаты с аккаунта.', 'In prop, market EV gets ==EV prop== on top — an edge from the firm\'s structure. You pay a fixed fee and get payouts ==from the firm\'s capital==. Max loss is the fee; upside is the payouts.'),
        P('Формула: ==EV prop = шанс дойти до выплаты × сумма выплат − цена челленджа==. Цена $150, шанс 25%, выплаты $1,500 — одна попытка в среднем приносит ==+$225==.', 'Formula: ==EV prop = odds of a payout × payouts − fee==. $150 fee, 25% odds, $1,500 payouts — one attempt earns ==+$225== on average.'),
        P('Шанс дойти до выплаты — не удача. Он растёт от трёх вещей: ==твой EV, правильный сайзинг под правила фирмы (alpha, DLL) и исполнение==. Это и считает Симулятор. Неправильная фирма или пересайз превращают EV prop в минус даже при хорошей системе.', 'The odds of a payout are not luck. They grow with ==your EV, sizing to the firm\'s rules (alpha, DLL) and execution== — that is what the Simulator computes. The wrong firm or oversizing turns EV prop negative even with a good system.')],
      key: L('Проп: риск обрезан ценой попытки, апсайд — капиталом фирмы.', 'Prop: risk is capped at the fee, upside is the firm\'s capital.') },
    { t: L('Майндкарта: проп', 'Mind map: prop'), d: L('(EV + EV prop) × Execution.', '(EV + EV prop) × Execution.'), C: p => <S_Map {...p} prop />,
      body: [P('Заработок в пропе = ==(EV + EV prop) × Execution==. EV даёт рынок и система. EV prop — выбор фирмы, понимание правил выплат и сайзинг. Execution умножает обе части.', 'Prop money = ==(EV + EV prop) × Execution==. EV comes from the market and the system; EV prop from choosing the firm, knowing payout rules and sizing. Execution multiplies both.'),
        P('Поэтому сначала мы считаем фирму в Симуляторе и подбираем риск, и только потом торгуем. ==Плохая фирма с хорошей системой — минус. Хорошая фирма без исполнения — тоже минус.==', 'So first we run the firm through the Simulator and set the risk, then we trade. ==A bad firm with a good system loses. A good firm without execution loses too.==')],
      key: L('(EV + EV prop) × Execution.', '(EV + EV prop) × Execution.') },
  ],
}
const MONEY = { code: '0', name: L('Как зарабатывать на торговле', 'How trading makes money'),
  idea: L('Мы зарабатываем не на отдельных сделках, а на количественном повторении. Результат пары сделок нам не интересен. Деньги складываются из EV системы и EV пропа, а Execution их умножает.', 'We earn not on single trades but on repetition. A couple of trades mean nothing. Money is system EV plus prop EV, multiplied by Execution.'),
  formula: [[L('Лайв', 'Live'), 'EV × Execution'], [L('Проп', 'Prop'), '(EV + EV prop) × Execution']],
  branches: [['live', L('Лайв трейдинг', 'Live trading')], ['prop', L('Проп трейдинг', 'Prop trading')]], defaultBranch: 'prop', shared: BOTH, branch: BRANCH }
const LESSONS = [MONEY, MARKET, INSTRUMENTS, OURS, PROB, PLAYBOOK, PSYCH, RISK, PROPS, BACKTEST, JOURNAL, NEWS, CONTEXT, EXEC, PATH]

const DUR = 6
// end-of-lesson quiz; result saved to settings.lessons[code] = { best, last, n, at }
function Quiz({ code, onDone, onClose }) {
  const qs = QUIZ[code] || [], [k, setK] = useState(0), [pick, setPick] = useState(null), [score, setScore] = useState(0), [end, setEnd] = useState(false)
  const q = qs[k]
  if (!qs.length) return null
  if (end) { const ok = score >= Math.ceil(qs.length * .8)
    return <div className="ls-quiz"><div className="ls-n">{ru() ? 'Квиз' : 'Quiz'}</div><h3>{score} / {qs.length}</h3>
      <p className="ls-lead">{ok ? (ru() ? 'Урок пройден. Отметка сохранена — ментор её видит.' : 'Lesson passed. Saved — your mentor can see it.') : (ru() ? 'Нужно 80% и больше. Перечитай шаги с ошибками и попробуй снова.' : 'You need 80% or more. Re-read the steps you missed and try again.')}</p>
      <div className="ls-nav"><button className="btn sm" onClick={() => { setK(0); setPick(null); setScore(0); setEnd(false) }}>{ru() ? 'Ещё раз' : 'Retry'}</button><button className="btn sm primary" onClick={onClose}>{ru() ? 'К уроку' : 'Back to lesson'}</button></div></div> }
  const answer = i => { if (pick != null) return; setPick(i); if (i === q.c) { setScore(s => s + 1); sfx('done') } else sfx('spend') }
  const next = () => { if (k + 1 < qs.length) { setK(k + 1); setPick(null) } else { const fin = score; setEnd(true); onDone(fin, qs.length); if (fin >= Math.ceil(qs.length * .8)) sfx('pass') } }
  return <div className="ls-quiz"><div className="ls-n">{ru() ? 'Квиз' : 'Quiz'} · {k + 1} / {qs.length}</div><h3>{tx(q.q)}</h3>
    <div className="ls-ans">{q.a.map((a, i) => <button key={i} className={'ls-a' + (pick == null ? '' : i === q.c ? ' ok' : i === pick ? ' no' : ' dim')} onClick={() => answer(i)}>{tx(a)}</button>)}</div>
    {pick != null && <div className={'ls-why' + (pick === q.c ? ' ok' : ' no')}><b>{pick === q.c ? (ru() ? 'Верно. ' : 'Correct. ') : (ru() ? 'Не совсем. ' : 'Not quite. ')}</b>{tx(q.why)}</div>}
    <div className="ls-nav"><button className="btn sm" onClick={onClose}>{ru() ? 'Выйти' : 'Exit'}</button><button className="btn sm primary" disabled={pick == null} onClick={next}>{k + 1 < qs.length ? (ru() ? 'Дальше' : 'Next') : (ru() ? 'Результат' : 'Result')} ›</button></div></div>
}

export default function Lessons({ settings, setSettings } = {}) {
  const prog = settings?.lessons || {}, [quiz, setQuiz] = useState(false)
  const saveQuiz = (code, sc, n) => setSettings?.(s => { const prev = s.lessons?.[code] || {}; return { ...s, lessons: { ...(s.lessons || {}), [code]: { best: Math.max(prev.best || 0, sc), last: sc, n, at: new Date().toISOString() } } } })
  const passed = code => { const r = prog[code]; return r && r.n && r.best >= Math.ceil(r.n * .8) }
  const [li, setLi] = useState(0), les = LESSONS[li]
  const [brs, setBrs] = useState({}), br = brs[les.code] || les.defaultBranch || les.branches?.[0]?.[0], setBr = k => setBrs(m => ({ ...m, [les.code]: k })), [i, setI] = useState(0), [p, setP] = useState(0), [play, setPlay] = useState(true)
  const [st, setSt] = useState({ wr: 55, rr: 1, ex: 80, dep: 10000, risk: 1, tpm: 20, fee: 150, pass: 25, pay: 1500, inst: 'NQ', ctr: 1, pts: 20, fund: .01, pos: 10000, day: 'norm', xlot: 1, xmove: 10, prr: 2, pdrift: 0, pn: 30, pnt: 200, prk: 200, ptg: 3000, pdd: 2000, ppay: 1500, pex: 95, pbN: 30, fLunch: false, fC: false, fNews: false, rev: .5, buys: 12, stop2: false, rinst: 'MNQ', rrisk: 200, rstop: 20, rdd: 2000, rbr: 200, rdll: 1000, rmax: 3, ddt: 'eod', cons: 30, cfee: 150, cpass: 25, cact: 0, btk: 1, jsl: 'hour', xslip: 2, xstop: 10, xtr: 40 })
  const set = patch => { setSt(s => ({ ...s, ...patch })); setPlay(false); setP(1) }
  const tail = les.branches ? les.branch[br] : [], slides = [...les.shared, ...tail, ...(les.tail || [])], last = slides.length - 1, cur = slides[Math.min(i, last)]
  const reduce = useMemo(() => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches, [])
  const ref = useRef({ i, p }); ref.current = { i, p }
  useEffect(() => {
    if (!play) return
    let raf, timer, t0 = performance.now(), from = ref.current.p
    const tick = now => { const q = reduce ? 1 : from + (now - t0) / 1000 / DUR
      if (q < 1) { setP(q); raf = requestAnimationFrame(tick); return }
      setP(1); timer = setTimeout(() => { if (ref.current.i < last) { setI(ref.current.i + 1); setP(0) } else setPlay(false) }, 9000) }
    raf = requestAnimationFrame(tick); return () => { cancelAnimationFrame(raf); clearTimeout(timer) }
  }, [play, i, br, li, last, reduce])
  const go = k => { setI(k); setP(1); setPlay(false) }
  const pickLesson = k => { setLi(k); setI(0); setP(0); setPlay(true); setQuiz(false) }
  const C = cur.C
    return <>
    <div className="card mt-head ls-head">
      <div className="mt-tabs">{LESSONS.map((l, k) => <button key={l.code} className={'pick' + (k === li ? ' on' : '') + (passed(l.code) ? ' done' : '')} onClick={() => pickLesson(k)}>{passed(l.code) ? '✓ ' : ''}{l.code} · {tx(l.name)}</button>)}</div>
      <div className="ls-prog">{ru() ? 'Пройдено уроков' : 'Lessons passed'}: <b>{LESSONS.filter(l => passed(l.code)).length} / {LESSONS.length}</b>{QUIZ[les.code] && <button className="btn sm" onClick={() => setQuiz(true)}>{prog[les.code] ? (ru() ? `Квиз · лучший ${prog[les.code].best}/${prog[les.code].n}` : `Quiz · best ${prog[les.code].best}/${prog[les.code].n}`) : (ru() ? 'Пройти квиз' : 'Take the quiz')}</button>}</div>
      <p className="mt-idea"><HL text={les.idea} /></p>
      {les.formula && <div className="ls-formula">{les.formula.map(([a, b], k) => <span key={k}>{tx(a)}: <b>{tx(b)}</b></span>)}</div>}
    </div>
    <div className="card ls-steps">{slides.map((s, k) => [s.sec && <span key={'s' + k} className="ls-sec">{tx(s.sec)}</span>, <button key={k} className={'ls-chip' + (k === i ? ' on' : k < i ? ' done' : '') + (les.branches && (k === les.shared.length || k === les.shared.length + tail.length) ? ' br' : '')} onClick={() => go(k)} title={tx(s.t)}><i>{k + 1}</i><span>{tx(s.t)}</span></button>])}</div>
    <div className="ls-grid">
      <div className="card mt-stage ls-stage">
        <div className="mt-bar">
          {les.branches ? <div className="seg">{les.branches.map(([k, l]) => <button key={k} className={br === k ? 'on' : ''} onClick={() => { setBr(k); if (i >= les.shared.length) { setI(les.shared.length); setP(0); setPlay(true) } }}>{tx(l)}</button>)}</div> : <span className="note">{tx(les.name)}</span>}
          <div className="mt-ctl">
            <button className="btn sm" aria-label="Previous" disabled={i === 0} onClick={() => go(i - 1)}>‹</button>
            <button className="btn sm" onClick={() => { if (!play && i === last && p >= 1) { setI(0); setP(0) } else if (!play && p >= 1) setP(0); setPlay(v => !v) }}>{play ? (ru() ? 'Пауза' : 'Pause') : '▶'}</button>
            <button className="btn sm" aria-label="Next" disabled={i === last} onClick={() => go(i + 1)}>›</button></div>
        </div>
        <C p={p} st={st} set={set} part="stage" />
      </div>
      <div className="card ls-text">{quiz ? <Quiz key={les.code} code={les.code} onDone={(sc, n) => saveQuiz(les.code, sc, n)} onClose={() => setQuiz(false)} /> : <>
        <div className="ls-n">{ru() ? 'Шаг' : 'Step'} {i + 1} / {slides.length}</div>
        <h3>{tx(cur.t)}</h3>
        <p className="ls-lead">{tx(cur.d)}</p>
        {cur.body?.map((b, k) => <p key={k}><HL text={b} /></p>)}
        {cur.ctl && <C p={p} st={st} set={set} part="ctl" />}
        {cur.more && <div className="ls-more">{ru() ? 'Глубже:' : 'Go deeper:'} {cur.more.map(([t, u]) => <a key={u} href={u} target="_blank" rel="noreferrer">{t}</a>)}</div>}
        {cur.key && <div className="ls-key"><span>{ru() ? 'Главное' : 'Key point'}</span><HL text={cur.key} /></div>}
        <div className="ls-nav">
          <button className="btn sm" disabled={i === 0} onClick={() => go(i - 1)}>‹ {ru() ? 'Назад' : 'Back'}</button>
          {i === last && QUIZ[les.code] ? <button className="btn sm primary" onClick={() => setQuiz(true)}>{ru() ? 'Пройти квиз' : 'Take the quiz'} ›</button> : <button className="btn sm primary" disabled={i === last} onClick={() => { setI(i + 1); setP(0); setPlay(true) }}>{ru() ? 'Дальше' : 'Next'} ›</button>}</div></>}
      </div>
    </div>
  </>
}
