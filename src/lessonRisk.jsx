import { useMemo } from 'react'
import { Stage, T, L, tx, ru, dustLine, dustBox, ease, seg, rng, fmt, usd, Slider, MindMap, GOLD, WIN, LOSS, W, X0, X1 } from './lessonKit'
import { trades, maxLoseStreak } from './lessonProb'

// Lesson 7 — risk management and position sizing.
const BLUE = '#8fb8ff', P = L
export const SPEC = { NQ: [20, .25, L('пунктов', 'points')], MNQ: [2, .25, L('пунктов', 'points')], ES: [50, .25, L('пунктов', 'points')], MES: [5, .25, L('пунктов', 'points')], GC: [100, .1, L('долларов', 'dollars')], MGC: [10, .1, L('долларов', 'dollars')], XAUUSD: [100, .01, L('долларов', 'dollars')] }
const step = k => k === 'XAUUSD' ? .01 : 1                                       // lots step .01, contracts step 1
const sizeOf = (k, risk, stop) => { const [pv] = SPEC[k], raw = risk / (stop * pv), s = step(k); return Math.floor(raw / s + 1e-9) * s }

// ——— 1. what R is ———
function S_R({ p }) {
  const tr = [[L('Сделка A', 'Trade A'), 1, 50, -50], [L('Сделка B', 'Trade B'), 3, 150, -300], [L('Сделка C', 'Trade C'), 2, 400, 800]], a = seg(p, 0, .5), b = seg(p, .45, 1)
  return <Stage label="what R is" draw={ctx => tr.forEach(([, , r1, res], i) => { const x = 110 + i * 170
      const h$ = Math.abs(res) * .13 * ease(a), hR = Math.abs(res / r1) * 34 * ease(b)
      dustBox(ctx, x, res > 0 ? 200 - h$ : 200, 50, h$, res > 0 ? WIN : LOSS, 10 + i, .9, 4)
      if (b) dustBox(ctx, x + 64, res > 0 ? 200 - hR : 200, 50, hR, res > 0 ? WIN : LOSS, 20 + i, 1.4, 3) })}>
    <line x1={80} x2={600} y1={200} y2={200} stroke="#fff" strokeOpacity=".3" />
    {tr.map(([l, , r1, res], i) => { const x = 110 + i * 170; return <g key={i}><T x={x + 57} y={72} c="pt" s={{ fontSize: 13 }}>{tx(l)}</T><T x={x + 57} y={88} c="fib">{ru() ? `риск ${usd(r1)}` : `risk ${usd(r1)}`}</T>
      <T x={x + 25} y={res > 0 ? 196 - Math.abs(res) * .13 * ease(a) - 6 : 214 + Math.abs(res) * .13 * ease(a)} c="tag" s={{ opacity: a }}>{usd(res)}</T>
      {b > 0 && <T x={x + 89} y={res > 0 ? 196 - Math.abs(res / r1) * 34 - 6 : 214 + Math.abs(res / r1) * 34} c="tag" s={{ fill: res > 0 ? WIN : LOSS, opacity: b, fontWeight: 700 }}>{fmt(res / r1, 0)}R</T>}</g> })}
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? '1R = сколько ты теряешь на стопе. Результат в R сравним всегда.' : '1R = what you lose on the stop. Results in R are always comparable.'}</T>
    <T x={W / 2} y={372} c="fib">{ru() ? 'слева — в долларах (зависит от размера), справа — в R (зависит только от исполнения)' : 'left — dollars (depends on size), right — R (depends only on execution)'}</T>
  </Stage>
}

// ——— 2. position size calculator ———
function S_Size({ p, st, set, part }) {
  const k = st.rinst, [pv, tk, u] = SPEC[k], n = sizeOf(k, st.rrisk, st.rstop), real = n * st.rstop * pv
  if (part === 'ctl') return <div className="ls-ctl">
    <div className="seg ls-seg">{Object.keys(SPEC).map(x => <button key={x} className={k === x ? 'on' : ''} onClick={() => set({ rinst: x })}>{x}</button>)}</div>
    <Slider label={ru() ? 'Риск на сделку' : 'Risk per trade'} value={st.rrisk} min={50} max={2000} step={25} onChange={v => set({ rrisk: v })} show={usd} />
    <Slider label={ru() ? `Стоп, ${tx(u)}` : `Stop, ${tx(u)}`} value={st.rstop} min={k.includes('GC') || k === 'XAUUSD' ? 1 : 5} max={k.includes('GC') || k === 'XAUUSD' ? 40 : 120} step={1} onChange={v => set({ rstop: v })} />
    <div className="ls-out"><span>{ru() ? 'размер' : 'size'} <b className="pos">{k === 'XAUUSD' ? n.toFixed(2) + (ru() ? ' лота' : ' lots') : n + (ru() ? ' контр.' : ' contr.')}</b></span><span>{ru() ? 'реальный риск' : 'actual risk'} <b>{usd(real)}</b></span>
      <small>{n === 0 ? (ru() ? `Даже 1 контракт ${k} при таком стопе рискует ${usd(st.rstop * pv)} — больше лимита. Возьми микро или сократи стоп.` : `Even 1 ${k} at this stop risks ${usd(st.rstop * pv)} — over the limit. Use the micro or a tighter stop.`) : (ru() ? `${usd(st.rrisk)} ÷ (${st.rstop} × $${pv}) = ${(st.rrisk / (st.rstop * pv)).toFixed(2)} → округляем вниз. Плюс комиссии.` : `${usd(st.rrisk)} ÷ (${st.rstop} × $${pv}) = ${(st.rrisk / (st.rstop * pv)).toFixed(2)} → round down. Plus fees.`)}</small></div></div>
  const a = ease(seg(p, 0, .5)), b = seg(p, .4, 1), ent = 170, stopY = ent + Math.min(150, st.rstop * (k.includes('GC') || k === 'XAUUSD' ? 3.5 : 1.25))
  return <Stage label="position size" draw={ctx => { dustLine(ctx, [[70, 220], [140, 200], [200, 240], [260, ent], [300, ent - 10]], { seed: 2, per: 3 })
      dustBox(ctx, 300, ent, 120 * a, 3, '#fff', 3, 1.6, 1); dustBox(ctx, 300, stopY, 120 * a, 3, LOSS, 4, 1.6, 1); dustBox(ctx, 300, ent, 120 * a, stopY - ent, LOSS, 5, .35, 6)
      const cnt = k === 'XAUUSD' ? Math.round(n * 10) : n; for (let i = 0; i < Math.min(40, cnt) * b; i++) dustBox(ctx, 460 + (i % 8) * 18, 100 + Math.floor(i / 8) * 18, 12, 12, GOLD, 30 + i, 1.4, 1.4) }}>
    <T x={296} y={ent + 4} a="end" c="tag">{ru() ? 'вход' : 'entry'}</T><T x={296} y={stopY + 4} a="end" s={{ fill: LOSS }}>{ru() ? 'стоп' : 'stop'}</T>
    <T x={360} y={(ent + stopY) / 2 + 4} c="tag" s={{ fill: '#fff' }}>{st.rstop} {tx(u)}</T>
    <T x={530} y={88} c="gold">{k === 'XAUUSD' ? `${n.toFixed(2)} ${ru() ? 'лота' : 'lots'} (${ru() ? 'квадрат = 0.1' : 'square = 0.1'})` : `${n} × ${k}`}</T>
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Размер = риск в $ ÷ (стоп × стоимость пункта)' : 'Size = risk in $ ÷ (stop × point value)'}</T>
    <T x={W / 2} y={372} c="fib">{ru() ? `${k}: $${pv} за 1 ${k.includes('GC') || k === 'XAUUSD' ? '$ движения' : 'пункт'} · тик ${tk}` : `${k}: $${pv} per 1 ${k.includes('GC') || k === 'XAUUSD' ? '$ move' : 'point'} · tick ${tk}`}</T>
  </Stage>
}

// ——— 3. stop from structure, size from risk ———
function S_Struct({ p }) {
  const cases = [[L('Узкий стоп за точкой 2', 'Tight stop beyond point 2'), 10, 10], [L('Широкий стоп за лоем (M2.2)', 'Wide stop beyond the low (M2.2)'), 40, 2]], a = ease(seg(p, 0, .6))
  return <Stage label="stop from structure" draw={ctx => cases.forEach(([, s, n], i) => { const x0 = 70 + i * 290, ent = 150
      dustLine(ctx, [[x0, 220], [x0 + 60, 250], [x0 + 110, 190], [x0 + 150, ent]], { seed: 3 + i, per: 3 })
      dustBox(ctx, x0 + 150, ent, 80 * a, s * 3, LOSS, 10 + i, .4, 6); dustBox(ctx, x0 + 150, ent + s * 3, 80 * a, 2, LOSS, 20 + i, 1.6, 1)
      for (let j = 0; j < n * seg(p, .5, 1); j++) dustBox(ctx, x0 + 20 + (j % 5) * 16, 290 + Math.floor(j / 5) * 16, 11, 11, GOLD, 40 + i * 20 + j, 1.4, 1.4) })}>
    {cases.map(([l, s, n], i) => <g key={i}><T x={70 + i * 290 + 120} y={84} c="pt" s={{ fontSize: 13 }}>{tx(l)}</T><T x={70 + i * 290 + 236} y={150 + s * 1.5 + 4} a="start" c="tag">{s} {ru() ? 'пт' : 'pt'}</T>
      <T x={70 + i * 290 + 140} y={278} c="gold" s={{ opacity: seg(p, .5, .8) }}>{n} MNQ · {usd(s * 2 * n)}</T></g>)}
    <line x1={340} x2={340} y1={70} y2={340} stroke="#fff" strokeOpacity=".1" />
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Стоп ставит структура, размер — риск. Деньги на кону одинаковые.' : 'Structure sets the stop, risk sets the size. Same money at stake.'}</T>
    <T x={W / 2} y={376} c="fib">{ru() ? 'риск $200 в обоих случаях' : '$200 risk in both cases'}</T>
  </Stage>
}

// ——— 4. how much to risk: stops until bust vs worst streak ———
function S_Budget({ p, st, set, part }) {
  const stops = Math.floor(st.rdd / st.rbr), wr = st.wr / 100
  const prob = useMemo(() => { const r = rng(9); let hit = 0; for (let k = 0; k < 2000; k++) if (maxLoseStreak(trades(r, 200, wr, 1)) >= stops) hit++; return hit / 2000 }, [stops, wr])
  if (part === 'ctl') return <div className="ls-ctl">
    <Slider label={ru() ? 'Макс. просадка аккаунта' : 'Account max drawdown'} value={st.rdd} min={1000} max={6000} step={250} onChange={v => set({ rdd: v })} show={usd} />
    <Slider label={ru() ? 'Риск на сделку' : 'Risk per trade'} value={st.rbr} min={50} max={1500} step={25} onChange={v => set({ rbr: v })} show={usd} />
    <div className="ls-out"><span>{ru() ? 'стопов подряд до слива' : 'stops in a row to bust'} <b>{stops}</b></span><span>{ru() ? 'шанс такой серии за 200 сделок' : 'odds of such a streak in 200 trades'} <b className={prob > .2 ? 'neg' : 'pos'}>{(prob * 100).toFixed(prob < .01 ? 1 : 0)}%</b></span>
      <small>{ru() ? `Система ${st.wr}% · серии считаются по симуляции 2000 вариантов. Ориентир: шанс слива одной серией — меньше 5%.` : `System ${st.wr}% · streaks from 2,000 simulations. Aim: under 5% odds of busting on one streak.`}</small></div></div>
  const a = ease(seg(p, 0, .7)), n = Math.min(stops, 30)
  return <Stage label="risk budget" draw={ctx => { for (let i = 0; i < n * a; i++) dustBox(ctx, 80 + i * 17, 150, 12, 60, i >= n - 1 ? LOSS : '#fff', 10 + i, i >= n - 1 ? 1.4 : .8, 3) }}>
    <T x={80} y={130} a="start" c="tag">{ru() ? `Буфер ${usd(st.rdd)} = ${stops} стопов по ${usd(st.rbr)}` : `Buffer ${usd(st.rdd)} = ${stops} stops of ${usd(st.rbr)}`}</T>
    {stops > 30 && <T x={600} y={190} a="end" c="fib">+{stops - 30}</T>}
    <T x={W / 2} y={280} c="pt" s={{ fontSize: 22, fill: prob > .2 ? LOSS : prob > .05 ? GOLD : WIN }}>{(prob * 100).toFixed(prob < .01 ? 1 : 0)}%</T>
    <T x={W / 2} y={302} c="fib">{ru() ? 'шанс, что одна серия стопов сольёт аккаунт за 200 сделок' : 'odds that one losing streak blows the account within 200 trades'}</T>
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Сколько рисковать: буфер должен пережить худшую серию' : 'How much to risk: the buffer must survive the worst streak'}</T>
  </Stage>
}

// ——— 5. daily limit vs DLL ———
function S_Daily({ p, st, set, part }) {
  const day = st.rbr * st.rmax, slip = st.rbr * .25, worst = day + slip, ok = worst <= st.rdll * .8
  if (part === 'ctl') return <div className="ls-ctl">
    <Slider label="DLL" value={st.rdll} min={500} max={3000} step={100} onChange={v => set({ rdll: v })} show={usd} />
    <Slider label={ru() ? 'Стопов в день максимум' : 'Max stops a day'} value={st.rmax} min={1} max={6} onChange={v => set({ rmax: v })} />
    <div className="ls-out"><span>{ru() ? 'худший день' : 'worst day'} <b className={ok ? 'pos' : 'neg'}>{usd(worst)}</b></span><span>DLL <b>{usd(st.rdll)}</b></span><span><b className={ok ? 'pos' : 'neg'}>{ok ? (ru() ? 'запас есть' : 'safe margin') : (ru() ? 'слишком близко к DLL' : 'too close to DLL')}</b></span>
      <small>{ru() ? `Риск ${usd(st.rbr)} × ${st.rmax} стопа + проскальзывание ~25% одного стопа. Ориентир: худший день ≤ 80% DLL.` : `Risk ${usd(st.rbr)} × ${st.rmax} stops + slippage ~25% of one stop. Aim: worst day ≤ 80% of DLL.`}</small></div></div>
  const sx = v => 80 + v / Math.max(st.rdll * 1.3, worst * 1.1) * 480, a = ease(seg(p, 0, .7))
  return <Stage label="daily limit" draw={ctx => { for (let i = 0; i < st.rmax; i++) { const x1 = sx(i * st.rbr), x2 = sx((i + 1) * st.rbr); dustBox(ctx, x1 + 1, 180, (x2 - x1 - 2) * a, 40, LOSS, 10 + i, 1, 4) }
      dustBox(ctx, sx(day), 180, (sx(worst) - sx(day)) * a, 40, GOLD, 30, 1, 3) }}>
    <line x1={sx(st.rdll)} x2={sx(st.rdll)} y1={140} y2={260} stroke="#fff" strokeWidth="2" /><T x={sx(st.rdll)} y={132} c="tag" s={{ fill: '#fff' }}>DLL {usd(st.rdll)}</T>
    <line x1={sx(st.rdll * .8)} x2={sx(st.rdll * .8)} y1={150} y2={250} stroke={WIN} strokeDasharray="3 3" /><T x={sx(st.rdll * .8)} y={274} c="tag" s={{ fill: WIN }}>80%</T>
    <T x={80} y={240} a="start" c="fib">{ru() ? `${st.rmax} стоп(а) по ${usd(st.rbr)}` : `${st.rmax} stop(s) of ${usd(st.rbr)}`}</T><T x={sx(worst) + 4} y={172} a="start" c="gold">{ru() ? '+ проскальзывание' : '+ slippage'}</T>
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Твой дневной лимит должен заканчиваться задолго до DLL' : 'Your daily limit must end well before the DLL'}</T>
  </Stage>
}

// ——— 6. risk shrinks as the buffer shrinks (trailing) ———
function S_Trail({ p }) {
  const N = 40, eq = useMemo(() => { const r = rng(7), o = [0]; for (let i = 0; i < N; i++) o.push(o[i] + (r() < .52 ? 1 : -1)); return o }, [])
  const dd = 8, sx = i => X0 + (X1 - X0) * i / N, sy = v => 180 - v * 10, n = Math.round(N * ease(seg(p, 0, .85)))
  let pk = 0; const floor = eq.map(v => (pk = Math.max(pk, v), pk - dd)), buf = eq.map((v, i) => v - floor[i])
  return <Stage label="trailing buffer" draw={ctx => { dustLine(ctx, eq.slice(0, n + 1).map((v, i) => [sx(i), sy(v)]), { seed: 2, per: 4 }); dustLine(ctx, floor.slice(0, n + 1).map((v, i) => [sx(i), sy(v)]), { seed: 3, per: 2, color: LOSS, mul: .8 })
      for (let i = 0; i < n; i++) dustBox(ctx, sx(i) + 2, 370 - buf[i] * 4, (X1 - X0) / N - 4, buf[i] * 4, buf[i] < 4 ? LOSS : buf[i] < 6 ? GOLD : WIN, 40 + i, .9, 2.5) }}>
    <T x={X0} y={60} a="start" c="tag" s={{ fill: '#fff' }}>{ru() ? 'баланс' : 'balance'}</T><T x={X0} y={sy(-dd) + 18} a="start" s={{ fill: LOSS }}>{ru() ? 'уровень слива (трейлинг)' : 'liquidation level (trailing)'}</T>
    <T x={X1} y={300} a="end" c="fib">{ru() ? 'риск на сделку = доля оставшегося буфера' : 'risk per trade = a share of the remaining buffer'}</T>
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Буфер сжался — риск тоже сжимается. Никогда наоборот.' : 'Buffer shrinks — risk shrinks. Never the other way.'}</T>
  </Stage>
}

// ——— 7. sizing methods compared ———
function methodRace(seed, mode, wr) {
  const r = rng(seed); let pass = 0
  for (let k = 0; k < 1500; k++) { let e = 0, lastL = 0, i = 0
    for (; i < 1500; i++) { const buf = 2000 + e; let risk = mode === 'fixed' ? 200 : mode === 'pct' ? Math.max(25, buf * .1) : 200 * Math.pow(2, lastL)
      risk = Math.min(risk, buf); const w = r() < wr; e += w ? risk : -risk; lastL = w ? 0 : lastL + 1; if (e >= 3000) { pass++; break } if (e <= -2000 + 1) break } }
  return pass / 1500
}
function S_Methods({ p, st }) {
  const wr = st.wr / 100, res = useMemo(() => [['fixed', L('Фиксированный $', 'Fixed $'), WIN], ['pct', L('% от буфера', '% of buffer'), GOLD], ['mart', L('Удвоение после стопа', 'Double after a stop'), LOSS]].map(([m, l, c], i) => [l, c, methodRace(5 + i, m, wr)]), [wr])
  return <Stage label="sizing methods" draw={ctx => res.forEach(([, c, v], i) => { const t = ease(seg(p, i * .2, .4 + i * .2)); dustBox(ctx, 120 + i * 150, 320 - v * 230 * t, 90, v * 230 * t, c, 10 + i, 1, 4) })}>
    {res.map(([l, c, v], i) => <g key={i} style={{ opacity: seg(p, i * .2 + .2, .5 + i * .2) }}><T x={165 + i * 150} y={320 - v * 230 - 10} c="pt" s={{ fontSize: 16, fill: c }}>{Math.round(v * 100)}%</T><T x={165 + i * 150} y={342} c="tag">{tx(l)}</T></g>)}
    <line x1={100} x2={560} y1={320} y2={320} stroke="#fff" strokeOpacity=".25" />
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Одна система, три способа сайзинга: шанс пройти челлендж' : 'One system, three sizing methods: odds of passing'}</T>
    <T x={W / 2} y={376} c="fib">{ru() ? `цель $3,000, просадка $2,000, система ${st.wr}% · 1:1, 1500 симуляций` : `target $3,000, drawdown $2,000, system ${st.wr}% · 1:1, 1,500 sims`}</T>
  </Stage>
}

const S_Map = ({ p }) => <MindMap p={p} center={L('Риск', 'Risk')} formula={L('Размер = риск ÷ (стоп × $/пункт)', 'Size = risk ÷ (stop × $/point)')} nodes={[
  { k: L('Сделка', 'Trade'), at: [140, 96], c: BLUE, sub: [L('Стоп — от структуры', 'Stop from structure'), L('Размер — от риска', 'Size from risk'), L('Округлять вниз', 'Round down')] },
  { k: L('Аккаунт', 'Account'), at: [500, 96], c: GOLD, sub: [L('Буфер > худшей серии', 'Buffer > worst streak'), L('Риск сжимается с буфером', 'Risk shrinks with buffer'), L('Без удвоений', 'No doubling')] },
  { k: L('День', 'Day'), at: [320, 322], c: LOSS, sub: [L('Лимит стопов', 'Stop limit'), L('≤ 80% DLL', '≤ 80% of DLL'), L('Плюс проскальзывание', 'Plus slippage')] }]} />

export const RISK = { code: '7', name: L('Риск и сайзинг', 'Risk and sizing'),
  idea: L('Риск-менеджмент — это не «рисковать поменьше», а точная арифметика: стоп ставит структура, размер считается от суммы риска, сумма риска — от буфера аккаунта и худшей серии, а дневной лимит заканчивается задолго до DLL.', 'Risk management isn\'t "risk less" — it\'s exact arithmetic: structure sets the stop, size comes from the risk amount, the risk amount from the account buffer and the worst streak, and the daily limit ends well before the DLL.'),
  formula: [[L('Сделка', 'Trade'), L('размер = риск ÷ (стоп × $/пт)', 'size = risk ÷ (stop × $/pt)')], [L('Аккаунт', 'Account'), L('буфер > худшей серии', 'buffer > worst streak')], [L('День', 'Day'), L('лимит ≤ 80% DLL', 'limit ≤ 80% of DLL')]],
  shared: [
    { sec: 'R', t: L('Что такое R', 'What R is'), d: L('1R — сумма потери на стопе. Результаты в R сравнимы при любом размере.', '1R is the loss at the stop. Results in R compare at any size.'), C: S_R,
      body: [P('==1R — это сумма, которую ты теряешь, если сработал стоп==. Рискнул $200 и закрылся в +$400 — это +2R. Рискнул $50 и потерял $50 — это −1R.', '==1R is the amount you lose if the stop is hit==. Risk $200 and close +$400 — that\'s +2R. Risk $50 and lose $50 — that\'s −1R.'),
        P('Зачем: в долларах сделки несравнимы — разный размер, разные аккаунты. ==В R видно только качество сделки==, а не размер. Поэтому в журнале и аналитике всё считается в R, а EV, винрейт и серии из прошлых уроков — тоже в R.', 'Why: in dollars trades don\'t compare — different sizes, different accounts. ==In R you see only trade quality==, not size. That\'s why the journal and analytics work in R, and EV, win rate and streaks from earlier lessons are in R too.'),
        P('Сделка C на картинке — +$800, но это +2R. Сделка B — −$300, но ==это −2R: стоп был нарушен== (потеря вдвое больше риска). Именно такие сделки R и подсвечивает.', 'Trade C is +$800, but that\'s +2R. Trade B is −$300, but ==that\'s −2R: the stop was broken== (twice the planned risk). R exposes exactly those trades.')],
      key: L('Считай всё в R: так видно качество, а не размер.', 'Count everything in R: you see quality, not size.') },
    { t: L('Размер позиции от стопа', 'Position size from the stop'), d: L('Калькулятор: инструмент, риск в $, стоп — получаешь количество контрактов.', 'Calculator: instrument, risk in $, stop — get the number of contracts.'), C: S_Size, ctl: true,
      body: [P('Формула одна для всех инструментов: ==размер = риск в $ ÷ (стоп × стоимость пункта)==. NQ — $20 за пункт, MNQ — $2, ES — $50, MES — $5, GC — $100 за $1 движения золота, MGC — $10, XAUUSD — $100 на лот.', 'One formula for every instrument: ==size = risk in $ ÷ (stop × point value)==. NQ $20 a point, MNQ $2, ES $50, MES $5, GC $100 per $1 of gold, MGC $10, XAUUSD $100 per lot.'),
        P('Результат ==всегда округляется вниз==: 2.7 контракта — это 2, иначе реальный риск больше плана. Если даже 1 контракт больше лимита — бери ==микро (MNQ, MGC)== или найди сетап с более коротким стопом.', 'Always ==round down==: 2.7 contracts is 2, otherwise actual risk exceeds the plan. If even 1 contract is over the limit — use ==the micro (MNQ, MGC)== or find a setup with a tighter stop.'),
        P('Не забывай ==комиссии==: при многих микро-контрактах они заметно добавляют к риску. Считай размер ==до входа==, а не после.', 'Don\'t forget ==fees==: with many micros they add noticeably to risk. Size ==before entry==, not after.')],
      key: L('Размер = риск ÷ (стоп × $/пункт), округлять вниз.', 'Size = risk ÷ (stop × $/point), round down.') },
    { t: L('Стоп от структуры, размер от риска', 'Stop from structure, size from risk'), d: L('Узкий стоп — больше контрактов, широкий — меньше. Деньги на кону одни.', 'Tight stop — more contracts, wide stop — fewer. Same money at stake.'), C: S_Struct,
      body: [P('Частая ошибка: ==фиксированное число контрактов==, а стоп «куда поместится». Тогда стоп оказывается не там, где ломается идея, а там, где не так больно.', 'A common mistake: ==a fixed number of contracts== and the stop "wherever it fits". The stop then sits not where the idea breaks but where it hurts less.'),
        P('Правильно наоборот: ==стоп ставит структура== — за точку 2 в M1.1, за самый лой в M2.2 — а ==размер подстраивается под риск==. Узкий стоп даёт больше контрактов, широкий — меньше, но ==в долларах риск одинаковый==.', 'The right way is the reverse: ==structure sets the stop== — beyond point 2 in M1.1, beyond the lowest low in M2.2 — and ==size adapts to risk==. A tight stop gives more contracts, a wide one fewer, but ==the dollar risk is the same==.'),
        P('Так стоп выполняет свою работу: ==он стоит там, где сетап перестаёт быть верным==, а не там, где тебе комфортно.', 'This way the stop does its job: ==it sits where the setup stops being valid==, not where you feel comfortable.')],
      key: L('Структура → стоп. Риск → размер. Никогда наоборот.', 'Structure → stop. Risk → size. Never the reverse.') },
    { sec: L('Аккаунт', 'Account'), t: L('Сколько рисковать', 'How much to risk'), d: L('Буфер должен пережить худшую серию. Подвигай DD и риск.', 'The buffer must survive the worst streak. Move DD and risk.'), C: S_Budget, ctl: true,
      body: [P('Риск на сделку считается не «на глаз», а ==от буфера аккаунта==. Посчитай, ==сколько стопов подряд выдержит аккаунт==: DD $2,000 при риске $200 — это 10 стопов.', 'Risk per trade comes not from gut feel but ==from the account buffer==. Count ==how many stops in a row the account survives==: $2,000 DD at $200 risk is 10 stops.'),
        P('Теперь вспомни урок 4: при 55% на 200 сделках типичная худшая серия — около 6 стопов, а в 5% случаев — 9 и больше. Если буфер ==меньше худшей серии, аккаунт сольётся не из-за системы, а из-за обычной дисперсии==.', 'Now recall lesson 4: at 55% over 200 trades the typical worst streak is about 6 stops, and 9+ in 5% of cases. If the buffer is ==smaller than the worst streak, the account dies not from the system but from ordinary variance==.'),
        P('Ориентир: ==шанс слить аккаунт одной серией — меньше 5%==. Подвигай риск и увидишь, как быстро растёт этот шанс при пересайзе.', 'Aim: ==under 5% odds of busting the account on one streak==. Move the risk and watch how fast those odds grow with oversizing.')],
      key: L('Буфер в стопах должен быть больше худшей серии.', 'The buffer in stops must exceed the worst streak.') },
    { t: L('Риск сжимается вместе с буфером', 'Risk shrinks with the buffer'), d: L('На трейлинг-просадке риск — доля оставшегося буфера.', 'On a trailing drawdown, risk is a share of the remaining buffer.'), C: S_Trail,
      body: [P('На многих пропах уровень слива ==подтягивается за максимумом баланса (трейлинг)==. После роста буфер не растёт — он остаётся тем же расстоянием до уровня слива, а после просадки ==сжимается==.', 'At many props the liquidation level ==trails the balance high==. After gains the buffer doesn\'t grow — it stays the same distance to the liquidation level — and after a drawdown ==it shrinks==.'),
        P('Поэтому риск считается ==от оставшегося буфера==, а не от начального. Буфер сжался вдвое — риск на сделку тоже сжимается. Это ==антимартингейл==: ты рискуешь меньше именно тогда, когда ошибка стоит дороже всего.', 'So risk comes ==from the remaining buffer==, not the starting one. Buffer halved — risk per trade shrinks too. That\'s ==anti-martingale==: you risk less exactly when a mistake costs most.'),
        P('Точные правила просадок у разных фирм разные — их разбираем в модуле «Пропы изнутри», а точный размер под конкретную фирму считает ==Симулятор (alpha)==.', 'Exact drawdown rules differ by firm — covered in "Prop firms from the inside" — and ==the Simulator (alpha)== computes exact size for a specific firm.')],
      key: L('Меньше буфер — меньше риск. Никогда наоборот.', 'Smaller buffer — smaller risk. Never the reverse.') },
    { t: L('Три способа сайзинга', 'Three sizing methods'), d: L('Фиксированный риск, % от буфера и удвоение после стопа — шанс пройти.', 'Fixed risk, % of buffer and doubling after a stop — pass odds.'), C: S_Methods,
      body: [P('Сравним три способа на одной системе и одном челлендже. ==Фиксированный $== — простой и надёжный. ==% от буфера== — риск растёт после плюсов и падает после минусов, защищает от слива серией.', 'Compare three methods on one system and one challenge. ==Fixed $== — simple and robust. ==% of buffer== — risk rises after wins and falls after losses, protecting against a streak.'),
        P('==Удвоение после стопа (мартингейл)== кажется логичным — «один плюс вернёт всё». Но серия из 4–5 стопов, которая при 55% случается регулярно, ==требует ×16–32 от начального риска== — и аккаунт сливается одной серией. Шанс пройти у мартингейла самый низкий.', '==Doubling after a stop (martingale)== seems logical — "one win gets it all back". But a 4–5 stop streak, routine at 55%, ==needs ×16–32 the starting risk== — and the account dies on one streak. Martingale has the lowest pass odds.'),
        P('Мартингейл — это ==отыгрыш, оформленный в «систему»==. Никогда не увеличивай риск после стопа.', 'Martingale is ==revenge trading dressed as a "system"==. Never raise risk after a stop.')],
      key: L('Никогда не увеличивай риск после стопа.', 'Never raise risk after a stop.') },
    { sec: L('День', 'Day'), t: L('Дневной лимит и DLL', 'Daily limit and DLL'), d: L('Твой худший день должен быть заметно меньше DLL фирмы.', 'Your worst day must be well below the firm\'s DLL.'), C: S_Daily, ctl: true,
      body: [P('DLL (дневной лимит потерь фирмы) — это ==граница, которую нельзя трогать никогда==. Твой собственный дневной лимит должен ==заканчиваться задолго до неё==.', 'The DLL (the firm\'s daily loss limit) is ==a line you never touch==. Your own daily limit must ==end well before it==.'),
        P('Посчитай худший день: ==риск × максимум стопов в день + проскальзывание== (на новостях стоп может исполниться хуже). Ориентир: худший день ==не больше 80% DLL==.', 'Compute the worst day: ==risk × max stops a day + slippage== (on news a stop can fill worse). Aim: the worst day ==is at most 80% of DLL==.'),
        P('Если не помещается — ==уменьши риск или число стопов в день==, а не «надейся, что не дойдёт». Нарушение DLL — это потерянный аккаунт за один день.', 'If it doesn\'t fit — ==cut the risk or the daily stop count==, don\'t "hope it won\'t get there". Breaking the DLL means losing the account in one day.')],
      key: L('Худший день ≤ 80% DLL, с учётом проскальзывания.', 'Worst day ≤ 80% of DLL, slippage included.') },
    { t: L('Майндкарта: риск', 'Mind map: risk'), d: L('Сделка, аккаунт, день.', 'Trade, account, day.'), C: S_Map,
      body: [P('==Сделка==: стоп от структуры, размер от риска, округление вниз. ==Аккаунт==: буфер больше худшей серии, риск сжимается вместе с буфером, никаких удвоений. ==День==: лимит стопов, худший день ≤ 80% DLL.', '==Trade==: stop from structure, size from risk, round down. ==Account==: buffer bigger than the worst streak, risk shrinks with the buffer, no doubling. ==Day==: stop limit, worst day ≤ 80% of DLL.'),
        P('Всё это считается ==до сессии== и записывается в план дня. Во время сессии риск не пересчитывается — только выполняется.', 'All of this is computed ==before the session== and written into the day plan. During the session risk isn\'t recomputed — only executed.')],
      key: L('Риск — это арифметика, сделанная заранее.', 'Risk is arithmetic done in advance.') },
  ] }
