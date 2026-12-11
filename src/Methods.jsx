import { useEffect, useMemo, useRef, useState } from 'react'
import { getLang } from './i18n'

// QTF methods: each theory is a short scene drawn in dust, step by step.
// Coordinates live in a 640×400 box (y grows down). Price is one continuous path built from the steps.
const W = 640, H = 400, GOLD = '#f5a524'
const L = (ru, en) => ({ ru, en })
const tx = v => typeof v === 'string' ? v : (getLang() === 'ru' ? v.ru : v.en)

// T1 — range expansion
const P = { s: [30, 380], h: [210, 150], l1: [300, 300], h2: [410, 100], a3: [462, 146], aT: [604, 58], bU: [430, 172], b3: [452, 151], bT: [522, 200] }
const T1 = {
  code: 'T1', name: L('Расширение диапазона', 'Range expansion'),
  idea: L('При расширении диапазона и закреплении выше него продолжение вероятнее разворота. Нет закрепления, есть отторжение — вероятнее разворот, и самый вероятный таргет — середина диапазона.',
    'When the range expands and price holds above it, continuation is more likely than a reversal. No hold and a rejection — a reversal is more likely, and the most likely target is the middle of the range.'),
  branches: [['A', L('Закрепление', 'Hold')], ['B', L('Отторжение', 'Rejection')]],
  base: [
    { t: L('Хай диапазона', 'Range high'), d: L('Импульс делает хай. Его уровень — граница диапазона.', 'An impulse prints a high. Its level is the edge of the range.'), to: [P.s, P.h], show: ['level'], odds: 0 },
    { t: L('Откат', 'Pullback'), d: L('Цена откатывает. Лоу отката — точка 1.', 'Price pulls back. The pullback low is point 1.'), to: [P.l1], show: ['p1'], odds: 0 },
    { t: L('Расширение', 'Expansion'), d: L('Цена выходит за хай и делает новый — точка 2. Диапазон расширен.', 'Price breaks the high and makes a new one — point 2. The range has expanded.'), to: [P.h2], show: ['p2'], odds: 0 },
  ],
  A: [
    { t: L('Ретест сверху', 'Retest from above'), d: L('Откат возвращается к уровню расширения — точка 3.', 'The pullback comes back to the expansion level — point 3.'), to: [P.a3], show: ['p3'], odds: 0 },
    { t: L('Закрепление', 'Hold'), d: L('Свечи закрываются над уровнем: закрепление. Продолжение вероятнее разворота.', 'Candles close above the level: price holds. Continuation is more likely than a reversal.'), to: [], show: ['hold'], odds: 1 },
    { t: L('Ждём модель', 'Wait for a model'), d: L('В точке 3 вход только по модели.', 'At point 3 — entry only on a model.'), to: [], show: ['zoneA'], odds: 1 },
    { t: L('Цель — точка 2', 'Target — point 2'), d: L('Из точки 3 дойти до точки 2 вероятнее, чем до точки 1.', 'From point 3, reaching point 2 is more likely than reaching point 1.'), to: [P.aT], show: ['tA'], odds: 1 },
  ],
  B: [
    { t: L('Возврат под уровень', 'Back below the level'), d: L('Закрепления нет: цена возвращается под уровень расширения — отторжение.', 'No hold: price falls back below the expansion level — a rejection.'), to: [P.bU], show: ['rej'], odds: -1 },
    { t: L('Сетка диапазона', 'Range grid'), d: L('Диапазон от точки 1 до точки 2: 0 · 0.25 · 0.5 · 0.75 · 1.', 'The range from point 1 to point 2: 0 · 0.25 · 0.5 · 0.75 · 1.'), to: [], show: ['fib'], odds: -1 },
    { t: L('Ждём модель на уровне', 'Wait for a model at the level'), d: L('Ретест уровня расширения снизу — ждём модель на коррекцию.', 'Price retests the expansion level from below — wait for a model for the correction.'), to: [P.b3], show: ['zoneB'], odds: -1 },
    { t: L('Цель — 0.5', 'Target — 0.5'), d: L('Коррекция в середину диапазона — самый вероятный таргет.', 'A correction to the middle of the range is the most likely target.'), to: [P.bT], show: ['tB'], odds: -1 },
  ],
}
export const THEORIES = [T1]

// dust: points spaced along the price path, each with a little jitter
function dots(pts, gap = 4.2) {
  const out = []; let seed = 7; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, y1] = pts[i], [x2, y2] = pts[i + 1], len = Math.hypot(x2 - x1, y2 - y1), n = Math.max(1, Math.round(len / gap))
    for (let k = 0; k < n; k++) { const f = k / n; out.push({ x: x1 + (x2 - x1) * f + (r() - .5) * 1.6, y: y1 + (y2 - y1) * f + (r() - .5) * 1.6, o: .55 + r() * .45, s: .9 + r() * .8 }) }
  }
  return out
}
const hDots = (y, x1, x2, gap = 6) => Array.from({ length: Math.round((x2 - x1) / gap) + 1 }, (_, i) => [x1 + i * gap, y])
const DUR = 2.6                                     // seconds per step; drawing takes the first 65%

function Scene({ th, branch, step, prog }) {
  const steps = [...th.base, ...th[branch]]
  // price path per step (each step continues from the last point)
  const segs = useMemo(() => { let last = null; return steps.map(s => { const pts = s.to.length ? (last ? [last, ...s.to] : s.to) : []; if (s.to.length) last = s.to[s.to.length - 1]; return pts.length > 1 ? dots(pts) : [] }) }, [th, branch])
  const shown = new Set(steps.slice(0, step + 1).flatMap(s => s.show))
  const isNew = k => steps[step].show.includes(k)
  const op = k => !shown.has(k) ? 0 : isNew(k) ? Math.min(1, prog / .35) : 1
  const drawn = segs.flatMap((d, i) => i < step ? d : i === step ? d.slice(0, Math.ceil(d.length * Math.min(1, prog / .65))) : [])
  const head = drawn[drawn.length - 1]
  const bg = useMemo(() => { let s = 3; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; return Array.from({ length: 140 }, () => [r() * W, r() * H, r() * .25 + .04]) }, [])
  const lbl = (k, [x, y], text, dy = 22) => op(k) > 0 && <text x={x} y={y + dy} className="mt-pt" style={{ opacity: op(k) }}>{text}</text>
  const fibY = f => P.h2[1] + (P.l1[1] - P.h2[1]) * f
  return <svg viewBox={`0 0 ${W} ${H}`} className="mt-svg" role="img" aria-label={tx(th.name)}>
    {bg.map(([x, y, o], i) => <circle key={i} cx={x} cy={y} r=".8" fill="#fff" opacity={o} />)}
    {/* range grid (rejection branch) */}
    {op('fib') > 0 && <g style={{ opacity: op('fib') }}>{[0, .25, .5, .75, 1].map(f => <g key={f}>
      {hDots(fibY(f), P.l1[0] + 10, 596, 7).map(([x, y], i) => <circle key={i} cx={x} cy={y} r={f === .5 ? 1.1 : .8} fill="#fff" opacity={f === .5 ? .75 : .3} />)}
      <text x={604} y={fibY(f) + 4} className="mt-fib" style={{ fontWeight: f === .5 ? 700 : 400 }}>{f}</text></g>)}</g>}
    {/* expansion level */}
    {op('level') > 0 && <g style={{ opacity: op('level') }}>
      {hDots(P.h[1], P.h[0], 612, 5).filter(([x]) => x <= P.h[0] + (612 - P.h[0]) * (isNew('level') ? Math.min(1, prog / .65) : 1)).map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.15" fill={GOLD} opacity=".9" />)}
      <text x={P.h[0] - 6} y={P.h[1] - 8} className="mt-gold">{tx(L('уровень расширения', 'expansion level'))}</text></g>}
    {/* model zones */}
    {[['zoneA', P.a3], ['zoneB', P.b3]].map(([k, [x, y]]) => op(k) > 0 && <g key={k} style={{ opacity: op(k) }}>
      <circle cx={x} cy={y} r="16" className="mt-pulse" /><circle cx={x} cy={y} r="3" fill="#fff" />
      <text x={x + 22} y={y + (k === 'zoneA' ? 22 : -14)} className="mt-tag">{tx(L('ждём модель', 'wait for a model'))}</text></g>)}
    {op('hold') > 0 && <g style={{ opacity: op('hold') }}>{[0, 1, 2].map(i => <rect key={i} x={P.a3[0] + 4 + i * 9} y={P.a3[1] - 2 + i * 0} width="4" height="10" rx="1" fill="#fff" opacity=".8" />)}</g>}
    {op('rej') > 0 && <text x={P.bU[0] + 8} y={P.bU[1] + 18} className="mt-tag" style={{ opacity: op('rej') }}>{tx(L('отторжение', 'rejection'))}</text>}
    {/* price */}
    {drawn.map((d, i) => <circle key={i} cx={d.x} cy={d.y} r={1.25 * d.s} fill="#fff" opacity={d.o} />)}
    {head && <circle cx={head.x} cy={head.y} r="5" fill="#fff" opacity=".18" />}
    {/* targets */}
    {op('tA') > 0 && <g style={{ opacity: op('tA') }}>{hDots(P.h2[1], P.h2[0], 612, 6).map(([x, y], i) => <circle key={i} cx={x} cy={y} r=".9" fill="#fff" opacity=".45" />)}
      <text x={612} y={P.h2[1] + 18} textAnchor="end" className="mt-tag">{tx(L('цель: точка 2', 'target: point 2'))}</text></g>}
    {op('tB') > 0 && <g style={{ opacity: op('tB') }}><circle cx={P.bT[0]} cy={P.bT[1]} r="9" fill="none" stroke="#fff" strokeDasharray="1 3" />
      <text x={P.bT[0] + 14} y={P.bT[1] + 18} className="mt-tag">{tx(L('цель: 0.5', 'target: 0.5'))}</text></g>}
    {lbl('p1', P.l1, '1')}{lbl('p2', P.h2, '2', -12)}{op('p3') > 0 && <text x={P.a3[0] - 4} y={P.a3[1] + 24} className="mt-pt" style={{ opacity: op('p3') }}>3</text>}
  </svg>
}

export default function Methods() {
  const [ti, setTi] = useState(0), th = THEORIES[ti]
  const [branch, setBranch] = useState('A'), [step, setStep] = useState(0), [prog, setProg] = useState(0), [play, setPlay] = useState(true)
  const steps = [...th.base, ...th[branch]], last = steps.length - 1
  const reduce = useMemo(() => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches, [])
  const st = useRef({ step, prog, branch }); st.current = { step, prog, branch }
  useEffect(() => {
    if (!play) return
    let raf, t0 = performance.now(), from = st.current.prog
    const tick = now => {
      const p = reduce ? 1 : from + (now - t0) / 1000 / DUR
      if (p < 1) { setProg(p); raf = requestAnimationFrame(tick); return }
      const s = st.current
      if (s.step < last) { setStep(s.step + 1); setProg(0); from = 0; t0 = now + (reduce ? 1200 : 0) }
      else { setProg(1); setTimeout(() => { setBranch(b => b === 'A' ? 'B' : 'A'); setStep(0); setProg(0) }, 2600); return }   // loop: hold, then the other branch
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf)
  }, [play, branch, last, reduce])
  const go = (b, s) => { setBranch(b); setStep(s); setProg(1); setPlay(false) }
  const odds = steps[step].odds
  return <div className="methods">
    <div className="card mt-head">
      <div className="mt-tabs">{THEORIES.map((x, i) => <button key={x.code} className={'pick' + (i === ti ? ' on' : '')} onClick={() => { setTi(i); setBranch('A'); setStep(0); setProg(0); setPlay(true) }}>{x.code} · {tx(x.name)}</button>)}
        <span className="note">{tx(L('Модели M1–M3 — следующими', 'Models M1–M3 — coming next'))}</span></div>
      <p className="mt-idea">{tx(th.idea)}</p>
    </div>
    <div className="mt-grid">
      <div className="card mt-stage">
        <div className="mt-bar">
          <div className="seg">{th.branches.map(([k, l]) => <button key={k} className={branch === k ? "on" : ""} onClick={() => { setBranch(k); setStep(0); setProg(0); setPlay(true) }}>{tx(l)}</button>)}</div>
          <div className="mt-ctl">
            <button className="btn sm" aria-label="Previous step" disabled={step === 0} onClick={() => go(branch, step - 1)}>‹</button>
            <button className="btn sm" onClick={() => { if (!play && step === last && prog >= 1) { setStep(0); setProg(0) } setPlay(p => !p) }}>{play ? tx(L('Пауза', 'Pause')) : '▶'}</button>
            <button className="btn sm" aria-label="Next step" disabled={step === last} onClick={() => go(branch, step + 1)}>›</button></div>
        </div>
        <Scene th={th} branch={branch} step={step} prog={prog} />
        <div className="mt-cap"><b>{step + 1}. {tx(steps[step].t)}</b><span>{tx(steps[step].d)}</span></div>
        <div className={'mt-odds' + (odds > 0 ? ' up' : odds < 0 ? ' dn' : '')}>
          {odds === 0 ? tx(L('Ждём реакцию на уровне расширения', 'Waiting for the reaction at the expansion level'))
            : odds > 0 ? tx(L('Продолжение > разворот', 'Continuation > reversal')) : tx(L('Разворот > продолжение · цель 0.5', 'Reversal > continuation · target 0.5'))}</div>
      </div>
      <div className="card mt-steps">
        {th.branches.map(([k, l]) => <div key={k}>
          <div className="mt-sh">{tx(l)}</div>
          {[...th.base, ...th[k]].map((s, i) => (k === 'A' || i >= th.base.length) && <button key={i} className={'mt-step' + (branch === k && i === step ? ' on' : branch === k && i < step ? ' done' : '')} onClick={() => go(k, i)}>
            <i>{i + 1}</i><span><b>{tx(s.t)}</b><small>{tx(s.d)}</small></span></button>)}
        </div>)}
      </div>
    </div>
  </div>
}
