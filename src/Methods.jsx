import { useEffect, useMemo, useRef, useState } from 'react'
import { getLang } from './i18n'

// QTF methods: each theory is a short scene drawn in dust, step by step.
// Coordinates live in a 640×400 box (y grows down). Price is one continuous path built from the steps.
const W = 640, H = 400
const L = (ru, en) => ({ ru, en })
const tx = v => typeof v === 'string' ? v : (getLang() === 'ru' ? v.ru : v.en)

// T1 — range expansion. Geometry differs per branch: on a hold point 2 runs far above the level, on a rejection it barely clears it.
const LV = 150
const G = {
  A: { s: [30, 385], h: [200, LV], l1: [300, 300], h2: [410, 34], p3: [470, LV - 5], tgt: [606, 14] },
  B: { s: [30, 385], h: [200, LV], l1: [300, 300], h2: [410, 128], up: [432, 178], p3: [455, LV + 1], tgt: [530, 214] },
}
const T1 = {
  code: 'T1', name: L('Расширение диапазона', 'Range expansion'),
  idea: L('При расширении диапазона и закреплении выше него продолжение вероятнее разворота. Нет закрепления, есть отторжение — вероятнее разворот, и самый вероятный таргет — середина диапазона.',
    'When the range expands and price holds above it, continuation is more likely than a reversal. No hold and a rejection — a reversal is more likely, and the most likely target is the middle of the range.'),
  branches: [['A', L('Закрепление', 'Hold')], ['B', L('Отторжение', 'Rejection')]],
  base: [
    { t: L('Хай диапазона', 'Range high'), d: L('Импульс делает хай. Его уровень — граница диапазона.', 'An impulse prints a high. Its level is the edge of the range.'), to: ['s', 'h'], show: ['level'], odds: 0 },
    { t: L('Откат', 'Pullback'), d: L('Цена откатывает. Лоу отката — точка 1.', 'Price pulls back. The pullback low is point 1.'), to: ['l1'], show: ['p1'], odds: 0 },
    { t: L('Расширение', 'Expansion'), d: L('Цена выходит за хай и делает новый — точка 2. Диапазон расширен.', 'Price breaks the high and makes a new one — point 2. The range has expanded.'), to: ['h2'], show: ['p2'], odds: 0 },
  ],
  A: [
    { t: L('Ретест сверху', 'Retest from above'), d: L('Откат возвращается к уровню расширения — точка 3.', 'The pullback comes back to the expansion level — point 3.'), to: ['p3'], show: ['p3'], odds: 0 },
    { t: L('Закрепление', 'Hold'), d: L('Свечи закрываются над уровнем. Идея: продолжение вероятнее разворота.', 'Candles close above the level. The idea: continuation is more likely than a reversal.'), to: [], show: ['hold'], odds: 1 },
    { t: L('Нужна модель', 'A model is needed'), d: L('Теория — только идея. Позицию открываем, когда в точке 3 появляется модель входа.', 'The theory is only an idea. A position opens when an entry model forms at point 3.'), to: [], show: ['zone'], odds: 1 },
    { t: L('Вероятная цель — точка 2', 'Likely target — point 2'), d: L('Из точки 3 дойти до точки 2 вероятнее, чем до точки 1.', 'From point 3, reaching point 2 is more likely than reaching point 1.'), to: ['tgt'], show: ['tA'], odds: 1 },
  ],
  B: [
    { t: L('Возврат под уровень', 'Back below the level'), d: L('Закрепления нет: цена возвращается под уровень расширения — отторжение.', 'No hold: price falls back below the expansion level — a rejection.'), to: ['up'], show: ['rej'], odds: -1 },
    { t: L('Сетка диапазона', 'Range grid'), d: L('Диапазон от точки 1 до точки 2: 0 · 0.25 · 0.5 · 0.75 · 1.', 'The range from point 1 to point 2: 0 · 0.25 · 0.5 · 0.75 · 1.'), to: [], show: ['fib'], odds: -1 },
    { t: L('Нужна модель', 'A model is needed'), d: L('Ретест уровня снизу. Теория — только идея: позицию на коррекцию открываем по модели входа.', 'Price retests the level from below. The theory is only an idea: the correction trade opens on an entry model.'), to: ['p3'], show: ['zone'], odds: -1 },
    { t: L('Вероятная цель — 0.5', 'Likely target — 0.5'), d: L('Коррекция в середину диапазона — самый вероятный таргет.', 'A correction to the middle of the range is the most likely target.'), to: ['tgt'], show: ['tB'], odds: -1 },
  ],
}
export const THEORIES = [T1]

// dust: many particles scattered around the path, in drawing order
function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647 }
const gauss = r => (r() + r() + r() - 1.5) / 1.5
function dust(pts, { gap = 2.6, per = 5, spread = 3.4, seed = 7 } = {}) {
  const out = [], r = rng(seed)
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, y1] = pts[i], [x2, y2] = pts[i + 1], len = Math.hypot(x2 - x1, y2 - y1), n = Math.max(1, Math.round(len / gap))
    for (let k = 0; k < n; k++) { const f = k / n
      for (let j = 0; j < per; j++) { const core = j === 0
        out.push({ x: x1 + (x2 - x1) * f + gauss(r) * (core ? 1 : spread), y: y1 + (y2 - y1) * f + gauss(r) * (core ? 1 : spread), a: core ? .5 + r() * .5 : .12 + r() * .45, s: core ? 1.1 + r() * 1.1 : .5 + r() * 1.2 }) } }
  }
  return out
}
const DUR = 2.6                                     // seconds per step; drawing takes the first 65%

function useWidth(ref) {
  const [w, setW] = useState(640)
  useEffect(() => { const el = ref.current; if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width || 640)); ro.observe(el); return () => ro.disconnect() }, [])
  return w
}

function Scene({ th, branch, step, prog }) {
  const g = G[branch], steps = [...th.base, ...th[branch]]
  const box = useRef(null), cv = useRef(null), w = useWidth(box)
  const segs = useMemo(() => { let last = null; return steps.map((s, i) => { const to = s.to.map(k => g[k]); const pts = to.length ? (last ? [last, ...to] : to) : []; if (to.length) last = to[to.length - 1]; return pts.length > 1 ? dust(pts, { seed: 11 + i }) : [] }) }, [th, branch])
  const fibY = f => g.h2[1] + (g.l1[1] - g.h2[1]) * f
  const statics = useMemo(() => {
    const r = rng(5)
    return {
      bg: Array.from({ length: 900 }, () => ({ x: r() * W, y: r() * H, a: .03 + r() * .14, s: .5 + r() * 1.1 })),
      level: dust([[g.h[0], LV], [624, LV]], { gap: 3, per: 3, spread: 1.8, seed: 3 }),
      fib: [0, .25, .5, .75, 1].map(f => ({ f, d: dust([[g.l1[0] + 10, fibY(f)], [596, fibY(f)]], { gap: 5, per: 2, spread: 1.2, seed: 20 + f * 8 }) })),
      t2: dust([[g.h2[0], g.h2[1]], [624, g.h2[1]]], { gap: 5, per: 2, spread: 1.2, seed: 41 }),
    }
  }, [branch])
  const shown = new Set(steps.slice(0, step + 1).flatMap(s => s.show))
  const isNew = k => steps[step].show.includes(k)
  const op = k => !shown.has(k) ? 0 : isNew(k) ? Math.max(0, Math.min(1, prog / .35)) : 1
  const drawP = Math.max(0, Math.min(1, prog / .65))
  const price = segs.flatMap((d, i) => i < step ? d : i === step ? d.slice(0, Math.ceil(d.length * drawP)) : [])
  const head = price[price.length - 1]

  useEffect(() => {
    const c = cv.current, ctx = c?.getContext?.('2d'); if (!ctx || !ctx.arc) return
    const dpr = Math.min(2, window.devicePixelRatio || 1), k = w / W
    c.width = Math.round(w * dpr); c.height = Math.round(w * H / W * dpr); ctx.setTransform(dpr * k, 0, 0, dpr * k, 0, 0); ctx.clearRect(0, 0, W, H)
    const put = (list, color, mul = 1, sz = 1) => { ctx.fillStyle = color; for (const p of list) { ctx.globalAlpha = Math.min(1, p.a * mul); ctx.beginPath(); ctx.arc(p.x, p.y, p.s * sz, 0, 6.2832); ctx.fill() } }
    put(statics.bg, '#fff')
    if (op('fib')) statics.fib.forEach(({ f, d }) => put(d, '#fff', op('fib') * (f === .5 ? .9 : .4), .8))
    if (op('level')) put(statics.level.slice(0, Math.ceil(statics.level.length * (isNew('level') ? drawP : 1))), '#f5a524', op('level') * 1.1)
    if (op('tA')) put(statics.t2, '#fff', op('tA') * .45, .8)
    put(price, '#fff')
    if (head) { ctx.globalAlpha = .16; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(head.x, head.y, 8, 0, 6.2832); ctx.fill() }
    ctx.globalAlpha = 1
  })

  const label = (k, [x, y], text, dy) => op(k) > 0 && <text x={x} y={y + dy} className="mt-pt" style={{ opacity: op(k) }}>{text}</text>
  return <div ref={box} className="mt-scene" role="img" aria-label={tx(th.name)}>
    <canvas ref={cv} className="mt-cv" />
    <svg viewBox={`0 0 ${W} ${H}`} className="mt-svg">
      {op('fib') > 0 && <g style={{ opacity: op('fib') }}>{[0, .25, .5, .75, 1].map(f => <text key={f} x={604} y={fibY(f) + 4} className="mt-fib" style={{ fontWeight: f === .5 ? 700 : 400 }}>{f}</text>)}</g>}
      {op('level') > 0 && <text x={g.h[0] - 6} y={LV - 10} className="mt-gold" style={{ opacity: op('level') }}>{tx(L('уровень расширения', 'expansion level'))}</text>}
      {op('zone') > 0 && <g style={{ opacity: op('zone') }}><circle cx={g.p3[0]} cy={g.p3[1]} r="18" className="mt-pulse" />
        <text x={branch === 'A' ? 630 : g.p3[0] - 22} y={g.p3[1] + (branch === 'A' ? 26 : 46)} textAnchor={branch === 'A' ? 'end' : 'middle'} className="mt-tag">{tx(L('T + M = вход', 'T + M = entry'))}</text></g>}
      {op('hold') > 0 && <g style={{ opacity: op('hold') }}>{[0, 1, 2].map(i => <rect key={i} x={g.p3[0] + 6 + i * 9} y={LV - 13} width="4.5" height="10" rx="1" fill="#fff" opacity=".85" />)}</g>}
      {op('rej') > 0 && !shown.has('zone') && <text x={g.up[0] + 10} y={g.up[1] + 18} className="mt-tag" style={{ opacity: op('rej') }}>{tx(L('отторжение', 'rejection'))}</text>}
      {op('tA') > 0 && <text x={612} y={g.h2[1] + 18} textAnchor="end" className="mt-tag" style={{ opacity: op('tA') }}>{tx(L('вероятная цель: точка 2', 'likely target: point 2'))}</text>}
      {op('tB') > 0 && <g style={{ opacity: op('tB') }}><circle cx={g.tgt[0]} cy={g.tgt[1]} r="10" fill="none" stroke="#fff" strokeDasharray="1 3" />
        <text x={630} y={g.tgt[1] + 24} textAnchor="end" className="mt-tag">{tx(L('вероятная цель: 0.5', 'likely target: 0.5'))}</text></g>}
      {label('p1', g.l1, '1', 26)}{label('p2', g.h2, '2', branch === 'A' ? -10 : -12)}{label('p3', g.p3, '3', branch === 'A' ? 28 : -14)}
    </svg>
  </div>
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
      <div className="mt-rule">{tx(L('Теория — вероятностная идея, а не вход. Позицию открываем только по связке Теория + Модель.', 'A theory is a probabilistic idea, not an entry. A position opens only on Theory + Model.'))}</div>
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
            : odds > 0 ? tx(L('Идея: продолжение вероятнее разворота', 'Idea: continuation is more likely than a reversal')) : tx(L('Идея: разворот вероятнее продолжения · цель 0.5', 'Idea: a reversal is more likely than continuation · target 0.5'))}</div>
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
