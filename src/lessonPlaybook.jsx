import { useMemo } from 'react'
import { Stage, T, L, tx, ru, dustLine, dustBox, ease, seg, rng, gauss, fmt, MindMap, GOLD, WIN, LOSS, W, X0, X1 } from './lessonKit'

// Lesson 5 — the playbook: what it is, how to build it, how to work with it, how to improve it.
// Ties to the Playbook tab (play cards with code, context, rules, management, "don't take it when", examples, live stats).
const BLUE = '#8fb8ff', P = L

// ——— 1. from chaos to a few plays ———
const CL = [[170, 150, GOLD, 'T1+M1'], [330, 240, WIN, 'T2'], [490, 150, BLUE, 'T3+M2']]
function S_Chaos({ p }) {
  const pts = useMemo(() => { const r = rng(8); return Array.from({ length: 140 }, (_, i) => ({ x: 60 + r() * 520, y: 70 + r() * 270, c: i < 105 ? i % 3 : -1, jx: gauss(r) * 16, jy: gauss(r) * 14 })) }, [])
  const t = ease(seg(p, .15, .75))
  return <Stage label="chaos to plays" draw={ctx => pts.forEach((d, i) => { const c = CL[d.c], x = c ? d.x + (c[0] + d.jx - d.x) * t : d.x, y = c ? d.y + (c[1] + d.jy - d.y) * t : d.y + t * 30
      dustBox(ctx, x - 2, y - 2, 4, 4, c && t > .5 ? c[2] : '#fff', 10 + i, c ? 1.3 : 1.1 - t * .8, 1.2) })}>
    {t > .8 && CL.map(([x, y, c, l], i) => <g key={i} style={{ opacity: seg(p, .75, .95) }}><circle cx={x} cy={y} r="42" fill="none" stroke={c} strokeOpacity=".5" strokeDasharray="2 4" /><T x={x} y={y - 50} c="pt" s={{ fontSize: 14, fill: c }}>{l}</T></g>)}
    {t > .8 && <T x={W / 2} y={368} c="fib" s={{ opacity: seg(p, .8, 1) }}>{ru() ? 'серое — случайные идеи: их нельзя посчитать и нельзя повторить' : 'grey — random ideas: they can\'t be measured or repeated'}</T>}
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Плейбук: из сотни разных сделок — несколько повторяемых сетапов' : 'A playbook: from a hundred different trades — a few repeatable plays'}</T>
  </Stage>
}

// ——— 2. why people struggle: a new idea every day vs three plays ———
function S_Drift({ p }) {
  const a = useMemo(() => { const r = rng(4), o = []; for (let i = 0; i < 160; i++) o.push(r() < .48 ? 1 : -1); return o }, []), b = useMemo(() => { const r = rng(5), o = []; for (let i = 0; i < 160; i++) o.push(r() < .57 ? 1 : -1); return o }, [])
  const n = Math.round(160 * ease(seg(p, 0, .85))), all = (() => { let e = 0, f = 0; const A = [0, ...a.map(v => (e += v))], B = [0, ...b.map(v => (f += v))]; return { A, B } })()
  const lo = Math.min(...all.A, ...all.B), hi = Math.max(...all.A, ...all.B), sx = i => X0 + (X1 - X0) * i / 160, sy = v => 330 - (v - lo) / (hi - lo) * 250
  return <Stage label="drift" draw={ctx => { dustLine(ctx, all.A.slice(0, n + 1).map((v, i) => [sx(i), sy(v)]), { seed: 2, per: 3, color: LOSS, mul: .8 }); dustLine(ctx, all.B.slice(0, n + 1).map((v, i) => [sx(i), sy(v)]), { seed: 3, per: 4, color: GOLD })
      for (let k = 20; k < n; k += 20) dustBox(ctx, sx(k) - 1, sy(all.A[k]) - 10, 2, 20, LOSS, 40 + k, .8, 1) }}>
    <line x1={X0} x2={X1} y1={sy(0)} y2={sy(0)} stroke="#fff" strokeOpacity=".2" />
    {n > 140 && <g><T x={X1} y={sy(Math.max(...all.B.slice(120))) - 14} a="end" c="gold">{ru() ? '3 сетапа по плейбуку' : '3 plays from the playbook'}</T><T x={X1} y={sy(all.A[160]) + 20} a="end" s={{ fill: LOSS }}>{ru() ? 'каждую неделю новая идея' : 'a new idea every week'}</T></g>}
    <T x={X0} y={352} a="start" c="fib">{ru() ? 'смена правил — счёт с нуля' : 'rules changed — count restarts'}</T>
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Без плейбука у сетапа никогда не набирается статистика' : 'Without a playbook no setup ever builds up statistics'}</T>
  </Stage>
}

// ——— 3. anatomy of a play card ———
const FIELDS = [[L('Название', 'Name'), L('Лондонский снос → разворот в NY', 'London sweep → NY reversal')], [L('Код', 'Code'), 'T1 + M2 + I1 · NQ'], [L('Когда появляется', 'When it shows up'), L('NY 08:30–11:30 · расширение Лондона · strong high', 'NY 08:30–11:30 · London expansion · strong high')],
  [L('Правила входа', 'Entry rules'), L('1 отторжение  2 снос хая  3 закреп ниже (M2)', '1 rejection  2 high swept  3 hold below (M2)')], [L('Управление', 'Management'), L('стоп за хай · цель 0.5 диапазона · BE после 1R', 'stop beyond high · target range 0.5 · BE after 1R')],
  [L('Не брать, если', 'Don\'t take it when'), L('новости через 15 мин · уже 2 стопа · обед', 'news in 15 min · already 2 stops · lunch')], [L('Примеры', 'Examples'), L('лучшие и худшие скрины', 'best and worst screenshots')], [L('Статистика', 'Stats'), L('N 64 · WR 58% · EV +0.22R', 'N 64 · WR 58% · EV +0.22R')]]
function S_Card({ p }) {
  const x0 = 110, y0 = 64, rh = 36
  return <Stage label="play card" draw={ctx => { dustBox(ctx, x0 - 20, y0 - 22, 460, FIELDS.length * rh + 16, '#fff', 2, .25 * ease(seg(p, 0, .2)), 10)
      FIELDS.forEach((_, i) => { const t = seg(p, .1 + i * .1, .2 + i * .1); if (t) dustBox(ctx, x0 - 14, y0 + i * rh - 8, 4, 18, i === 7 ? WIN : i === 5 ? LOSS : GOLD, 20 + i, t * 1.6, 1.4) })
      if (p > .78) [0, 1, 2].forEach(k => dustBox(ctx, x0 + 160 + k * 52, y0 + 6 * rh - 4, 44, 26, '#fff', 60 + k, .5 * seg(p, .78, .9), 4)) }}>
    {FIELDS.map(([k, v], i) => <g key={i} style={{ opacity: seg(p, .1 + i * .1, .2 + i * .1) }}><T x={x0} y={y0 + i * rh + 5} a="start" c="fib" s={{ fontSize: 11 }}>{tx(k)}</T>
      {i !== 6 && <T x={x0 + 150} y={y0 + i * rh + 5} a="start" c="tag" s={{ fill: i === 1 ? GOLD : i === 7 ? WIN : '#fff', fontWeight: i < 2 ? 700 : 400 }}>{tx(v)}</T>}</g>)}
    <T x={W / 2} y={34} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Карточка сетапа — те же поля, что во вкладке Playbook' : 'A play card — the same fields as the Playbook tab'}</T>
  </Stage>
}

// ——— 4. binary rules: vague vs precise ———
const PATH = [[40, 260], [90, 200], [130, 150], [170, 205], [210, 160], [250, 230], [290, 200]]
function S_Binary({ p }) {
  const pts = useMemo(() => { const r = rng(12); return Array.from({ length: 22 }, () => [60 + r() * 220, 140 + r() * 120]) }, []), a = seg(p, .25, .7), b = seg(p, .5, .9)
  return <Stage label="binary rules" draw={ctx => { dustLine(ctx, PATH, { seed: 2, per: 3 }); dustLine(ctx, PATH.map(([x, y]) => [x + 310, y]), { seed: 3, per: 3 })
      pts.forEach(([x, y], i) => { if (i < 22 * a) dustBox(ctx, x - 3, y - 3, 6, 6, LOSS, 40 + i, 1.4, 1) })
      if (b) for (let k = 0; k < 22; k++) dustBox(ctx, 440 + gauss(rng(k)) * 1.5 - 3, 150 - 3, 6, 6, WIN, 80 + k, b * 1.4, 1) }}>
    <T x={165} y={84} c="pt" s={{ fontSize: 13 }}>{ru() ? '«Вход от сильного уровня»' : '"Enter at a strong level"'}</T><T x={165} y={102} c="fib">{ru() ? '22 трейдера — 22 разных входа' : '22 traders — 22 different entries'}</T>
    <T x={475} y={84} c="pt" s={{ fontSize: 13 }}>{ru() ? '«Второй тест хая + закреп ниже»' : '"Second test of the high + hold below"'}</T><T x={475} y={102} c="fib">{ru() ? 'все отметят одну точку' : 'everyone marks the same point'}</T>
    <line x1={320} x2={320} y1={70} y2={320} stroke="#fff" strokeOpacity=".12" />
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Правило плейбука = вопрос с ответом да/нет' : 'A playbook rule = a yes/no question'}</T>
    <T x={W / 2} y={360} c="tag">{ru() ? 'Тест: два человека по твоему описанию отметят одни и те же сделки?' : 'Test: would two people mark the same trades from your description?'}</T>
  </Stage>
}

// ——— 5. mine the journal ———
const ROWS = [['T1+M1', 64, .58, 1, 'keep'], ['T2', 41, .61, 1, 'keep'], ['T3+M2', 18, .5, 2, 'test'], ['M1', 52, .47, 1, 'drop'], [L('без кода', 'no code'), 37, .44, 1, 'drop']]
const VERD = { keep: [WIN, L('в плейбук', 'to playbook')], test: [GOLD, L('добрать выборку', 'need more data')], drop: [LOSS, L('убрать', 'drop')] }
function S_Mine({ p }) {
  const x = [60, 170, 230, 290, 400, 560], y0 = 110, rh = 44, Z = 330, K = 140
  return <Stage label="mine the journal" draw={ctx => ROWS.forEach(([, n, wr, rr], i) => { const ev = wr * rr - (1 - wr), t = ease(seg(p, .15 + i * .12, .35 + i * .12)); if (t) dustBox(ctx, ev > 0 ? 330 : 330 + ev * 140 * t, y0 + i * rh - 12, Math.abs(ev) * 140 * t, 14, ev > 0 ? WIN : LOSS, 10 + i, 1.2, 3) })}>
    {[L('Сетап', 'Play'), 'N', 'WR', 'RR', 'EV', L('Решение', 'Verdict')].map((h, k) => <T key={k} x={k === 4 ? 470 : x[k]} y={80} c="fib" a={k ? 'middle' : 'start'}>{tx(h)}</T>)}
    <line x1={Z} x2={Z} y1={88} y2={y0 + ROWS.length * rh - 20} stroke="#fff" strokeOpacity=".25" />
    {ROWS.map(([c, n, wr, rr, v], i) => { const ev = wr * rr - (1 - wr); return <g key={i} style={{ opacity: seg(p, .1 + i * .12, .3 + i * .12) }}>
      <T x={x[0]} y={y0 + i * rh} a="start" c="tag" s={{ fill: '#fff', fontWeight: 600 }}>{tx(c)}</T><T x={x[1]} y={y0 + i * rh} c="tag" s={{ fill: n < 30 ? GOLD : undefined }}>{n}</T><T x={x[2]} y={y0 + i * rh} c="tag">{Math.round(wr * 100)}%</T><T x={x[3]} y={y0 + i * rh} c="tag">1:{rr}</T>
      <T x={470} y={y0 + i * rh} c="tag" s={{ fill: ev > 0 ? WIN : LOSS }}>{fmt(ev, 2)}</T><T x={x[5]} y={y0 + i * rh} c="tag" s={{ fill: VERD[v][0] }}>{tx(VERD[v][1])}</T></g> })}
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Сетапы берутся не из головы, а из журнала: код → статистика → решение' : 'Plays come from the journal, not your head: code → stats → verdict'}</T>
    <T x={W / 2} y={360} c="fib">{ru() ? 'правило: EV > 0 и N ≥ 30 — в плейбук · N < 30 — добрать · EV ≤ 0 — убрать · цифры — пример' : 'rule: EV > 0 and N ≥ 30 — keep · N < 30 — collect more · EV ≤ 0 — drop · example numbers'}</T>
  </Stage>
}

// ——— 6. daily routine: before / during / after ———
const BEFORE = [L('Тип дня: обычный, CPI, FOMC, отчёты', 'Day type: normal, CPI, FOMC, earnings'), L('Уровни отмечены: хаи/лои, круглые, консолидации', 'Levels marked: highs/lows, round numbers, ranges'), L('Какие 2–3 сетапа сегодня в игре', 'Which 2–3 plays are live today'), L('Окна входа по времени', 'Entry windows by time'), L('Риск на сделку и стоп на день', 'Risk per trade and daily stop'), L('План «если — то» на оба сценария', 'An if–then plan for both scenarios')]
function S_Before({ p }) {
  const y0 = 82, rh = 42
  return <Stage label="before the session" draw={ctx => BEFORE.forEach((_, i) => { const t = seg(p, .1 + i * .12, .25 + i * .12); dustBox(ctx, 120, y0 + i * rh - 10, 16, 16, t >= 1 ? WIN : '#555', 10 + i, t >= 1 ? 1.6 : .6, 1.3) })}>
    {BEFORE.map((b, i) => <T key={i} x={150} y={y0 + i * rh + 3} a="start" c="tag" s={{ fill: seg(p, .1 + i * .12, .25 + i * .12) >= 1 ? '#fff' : undefined, fontSize: 13 }}>{tx(b)}</T>)}
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'До сессии: открыть плейбук и выбрать, что сегодня торгуем' : 'Before the session: open the playbook and pick what we trade today'}</T>
    <T x={W / 2} y={360} c="fib">{ru() ? '10 минут — и ты не принимаешь решения в моменте' : '10 minutes — and you make no decisions in the heat of the moment'}</T>
  </Stage>
}

// ——— 7. the gate: only plays pass ———
function S_Gate({ p }) {
  const items = useMemo(() => { const r = rng(6); return Array.from({ length: 46 }, (_, i) => ({ y: 90 + r() * 200, ok: r() < .3, idea: r() < .35, d: i * .02 })) }, [])
  const pass = items.filter((it, i) => it.ok && seg(p, it.d, it.d + .4) >= 1).length
  return <Stage label="the gate" draw={ctx => { dustBox(ctx, 318, 70, 6, 240, GOLD, 2, 1.2, 2)
      items.forEach((it, i) => { const t = seg(p, it.d, it.d + .4); if (!t) return; let x, y = it.y, col = '#fff', m = 1.3
        if (t < .5) x = 60 + t * 2 * 260
        else { const k = (t - .5) * 2; if (it.ok) { x = 320 + k * 260; col = WIN } else if (it.idea) { x = 320 + k * 100; y = it.y + (330 - it.y) * k; col = BLUE } else { x = 320 - k * 20; m = 1.3 * (1 - k) } }
        dustBox(ctx, x - 3, y - 3, 6, 6, col, 20 + i, m, 1) }) }}>
    <T x={150} y={345} c="tag">{ru() ? 'всё, что видишь на графике' : 'everything you see on the chart'}</T>
    <T x={320} y={62} c="gold">{ru() ? 'есть в плейбуке? все пункты да?' : 'in the playbook? every rule yes?'}</T>
    <T x={520} y={100} c="tag" s={{ fill: WIN }}>{ru() ? `сделка · ${pass}` : `trade · ${pass}`}</T>
    <T x={420} y={350} c="tag" s={{ fill: BLUE }}>{ru() ? 'идея → в бэктест, не в рынок' : 'idea → to backtest, not to the market'}</T>
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Во время сессии: нет в плейбуке — нет сделки' : 'During the session: not in the playbook — no trade'}</T>
  </Stage>
}

// ——— 8. after: process vs outcome ———
const BOX = [[0, 0, WIN, L('Заслуженный плюс', 'Earned win'), L('повторять', 'repeat')], [1, 0, GOLD, L('Повезло', 'Lucky win'), L('самое опасное', 'the most dangerous')], [0, 1, '#fff', L('Хороший стоп', 'Good loss'), L('всё правильно', 'all correct')], [1, 1, LOSS, L('Заслуженный минус', 'Earned loss'), L('разбирать', 'review it')]]
function S_After({ p }) {
  const x0 = 170, y0 = 90, cw = 210, ch = 120
  return <Stage label="process vs outcome" draw={ctx => BOX.forEach(([c, r, col], i) => { const t = ease(seg(p, .1 + i * .15, .35 + i * .15)); if (t) dustBox(ctx, x0 + c * cw + 6, y0 + r * ch + 6, cw - 12, ch - 12, col, 10 + i, t * .4, 6) })}>
    <T x={x0 + cw / 2} y={y0 - 12} c="tag">{ru() ? 'по плейбуку' : 'by the playbook'}</T><T x={x0 + cw * 1.5} y={y0 - 12} c="tag">{ru() ? 'не по плейбуку' : 'off the playbook'}</T>
    <T x={x0 - 12} y={y0 + ch / 2 + 4} a="end" c="tag" s={{ fill: WIN }}>{ru() ? 'плюс' : 'win'}</T><T x={x0 - 12} y={y0 + ch * 1.5 + 4} a="end" c="tag" s={{ fill: LOSS }}>{ru() ? 'минус' : 'loss'}</T>
    {BOX.map(([c, r, col, t1, t2], i) => <g key={i} style={{ opacity: seg(p, .15 + i * .15, .35 + i * .15) }}><T x={x0 + c * cw + cw / 2} y={y0 + r * ch + ch / 2} c="pt" s={{ fontSize: 14, fill: col }}>{tx(t1)}</T><T x={x0 + c * cw + cw / 2} y={y0 + r * ch + ch / 2 + 20} c="fib">{tx(t2)}</T></g>)}
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'После сессии: оценивай исполнение отдельно от результата' : 'After the session: grade execution separately from the result'}</T>
  </Stage>
}

// ——— 9. improvement loop ———
const LOOP = [L('Торгую по плейбуку', 'Trade the playbook'), L('Журнал: код, скрин, оценка', 'Journal: code, shot, grade'), L('Ревью недели', 'Weekly review'), L('Статистика по сетапам', 'Stats per play'), L('Одно изменение', 'One change'), L('Бэктест 50–100 сделок', 'Backtest 50–100 trades'), L('Новая версия плейбука', 'New playbook version')]
function S_Loop({ p }) {
  const C = [320, 205], R = 130, at = i => { const a = -Math.PI / 2 + i / LOOP.length * Math.PI * 2; return [C[0] + Math.cos(a) * R * 1.25, C[1] + Math.sin(a) * R] }
  const k = (p * 1.6 * LOOP.length) % LOOP.length, pos = (() => { const i = Math.floor(k), f = k - i, a = at(i), b = at((i + 1) % LOOP.length); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f] })()
  const ring = []; for (let i = 0; i <= 80; i++) { const a = -Math.PI / 2 + i / 80 * Math.PI * 2; ring.push([C[0] + Math.cos(a) * R * 1.25, C[1] + Math.sin(a) * R]) }
  return <Stage label="improvement loop" draw={ctx => { dustLine(ctx, ring.slice(0, Math.ceil(81 * ease(seg(p, 0, .4)))), { seed: 2, per: 2, mul: .5 }); LOOP.forEach((_, i) => { const [x, y] = at(i); dustBox(ctx, x - 5, y - 5, 10, 10, i === 4 ? GOLD : '#fff', 10 + i, 1.4, 1.2) })
      dustBox(ctx, pos[0] - 6, pos[1] - 6, 12, 12, GOLD, 99, 2, 1) }}>
    {LOOP.map((l, i) => { const [x, y] = at(i); return <T key={i} x={x + (x > C[0] + 10 ? 12 : x < C[0] - 10 ? -12 : 0)} y={y + (Math.abs(x - C[0]) < 10 ? (y < C[1] ? -12 : 22) : 4)} a={x > C[0] + 10 ? 'start' : x < C[0] - 10 ? 'end' : 'middle'} c="tag" s={{ fill: i === 4 ? GOLD : '#fff', fontSize: 12 }}>{tx(l)}</T> })}
    <T x={C[0]} y={C[1] - 4} c="pt" s={{ fontSize: 14 }}>{ru() ? 'Плейбук' : 'Playbook'}</T><T x={C[0]} y={C[1] + 14} c="fib">v1.0 → v1.1 → …</T>
    <T x={W / 2} y={30} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Цикл улучшения: каждую неделю, одно изменение за раз' : 'The improvement loop: weekly, one change at a time'}</T>
  </Stage>
}

// ——— 10. is the change real? v1 vs v2 with confidence ranges ———
function S_Version({ p, st, set, part }) {
  const N1 = 120, N2 = st.pbN, sd = 1, e1 = .15, e2 = .27, c1 = 1.96 * sd / Math.sqrt(N1), c2 = 1.96 * sd / Math.sqrt(N2), real = e2 - c2 > e1 + c1
  if (part === 'ctl') return <div className="ls-ctl">
    <label className="ls-sl"><span>{ru() ? 'Сделок на v1.1' : 'Trades on v1.1'}</span><input type="range" min={10} max={400} step={10} value={N2} onChange={e => set({ pbN: +e.target.value })} /><b>{N2}</b></label>
    <div className="ls-out"><span>v1.0 <b>{fmt(e1, 2)}R ± {c1.toFixed(2)}</b></span><span>v1.1 <b>{fmt(e2, 2)}R ± {c2.toFixed(2)}</b></span><span><b className={real ? 'pos' : ''}>{real ? (ru() ? 'разница реальна' : 'the difference is real') : (ru() ? 'пока не отличить от шума' : 'not yet distinguishable from noise')}</b></span>
      <small>{ru() ? 'Пока вилки пересекаются, улучшение может быть просто удачей. Набирай выборку, прежде чем делать выводы.' : 'While the ranges overlap, the gain may be luck. Grow the sample before concluding.'}</small></div></div>
  const sx = v => 120 + (v + .4) / 1.2 * 440, a = ease(seg(p, 0, .7))
  const bar = (y, e, c, col, label) => <g><line x1={sx(e - c * a)} x2={sx(e + c * a)} y1={y} y2={y} stroke={col} strokeWidth="2" /><line x1={sx(e - c * a)} x2={sx(e - c * a)} y1={y - 8} y2={y + 8} stroke={col} /><line x1={sx(e + c * a)} x2={sx(e + c * a)} y1={y - 8} y2={y + 8} stroke={col} /><circle cx={sx(e)} cy={y} r="6" fill={col} /><T x={100} y={y + 4} a="end" c="tag" s={{ fill: col }}>{label}</T></g>
  return <Stage label="version test" draw={ctx => { dustBox(ctx, sx(e1 - c1), 130, sx(e1 + c1) - sx(e1 - c1), 30, '#fff', 3, .3 * a, 6); dustBox(ctx, sx(e2 - c2), 220, sx(e2 + c2) - sx(e2 - c2), 30, GOLD, 4, .3 * a, 6) }}>
    <line x1={sx(0)} x2={sx(0)} y1={100} y2={290} stroke="#fff" strokeOpacity=".3" strokeDasharray="2 4" /><T x={sx(0)} y={308} c="fib">EV 0</T>
    {[-.4, 0, .4, .8].map(v => <T key={v} x={sx(v)} y={326} c="fib">{fmt(v, 1)}R</T>)}
    {bar(145, e1, c1, '#fff', `v1.0 · ${N1}`)}{bar(235, e2, c2, GOLD, `v1.1 · ${N2}`)}
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Изменение сработало? Сравни вилки EV, а не два числа' : 'Did the change work? Compare EV ranges, not two numbers'}</T>
    <T x={W / 2} y={372} c="fib">{ru() ? 'пример: EV v1.0 = +0.15R по 120 сделкам, v1.1 = +0.27R' : 'example: v1.0 EV = +0.15R over 120 trades, v1.1 = +0.27R'}</T>
  </Stage>
}

// ——— 11. filters that usually improve a play ———
function S_Filters({ p, st, set, part }) {
  const base = useMemo(() => { const r = rng(21), o = []; for (let i = 0; i < 300; i++) { const g = r() < .35 ? 'A' : r() < .6 ? 'B' : 'C', lunch = r() < .2, news = r() < .12
      const pw = .5 + (g === 'A' ? .17 : g === 'B' ? .05 : -.08) - (lunch ? .06 : 0) - (news ? .1 : 0); o.push({ g, lunch, news, r: r() < pw ? 1 : -1 }) } return o }, [])
  const kept = base.filter(t => !(st.fLunch && t.lunch) && !(st.fC && t.g === 'C') && !(st.fNews && t.news)), sum = l => l.reduce((a, t) => a + t.r, 0)
  if (part === 'ctl') return <div className="ls-ctl">
    {[['fLunch', L('Убрать обед 12:00–13:30', 'Drop lunch 12:00–13:30')], ['fC', L('Убрать сетапы класса C', 'Drop C-grade setups')], ['fNews', L('Убрать ±15 мин от новостей', 'Drop ±15 min around news')]].map(([k, l]) =>
      <label key={k} className="ls-chk"><input type="checkbox" checked={!!st[k]} onChange={e => set({ [k]: e.target.checked })} /> {tx(l)}</label>)}
    <div className="ls-out"><span>{ru() ? 'сделок' : 'trades'} <b>{kept.length}</b> / {base.length}</span><span>EV <b className="pos">{fmt(sum(kept) / kept.length, 2)}R</b></span><span>{ru() ? 'итого' : 'total'} <b className="pos">{fmt(sum(kept), 0)}R</b></span>
      <small>{ru() ? 'Фильтр убирает сделки с отрицательным EV — средний EV растёт, а общий результат часто тоже. Но каждый фильтр уменьшает выборку.' : 'A filter removes negative-EV trades — average EV rises, and often the total too. But every filter shrinks the sample.'}</small></div></div>
  const n = ease(seg(p, 0, .85))
  const tot = Math.max(sum(base), sum(kept), 1), scale = list => { let e = 0; return [0, ...list.map(t => (e += t.r))].map((v, i, arr) => [X0 + (X1 - X0) * i / (base.length), 330 - v / tot * 240]) }
  const pa = scale(base), pb = scale(kept)
  return <Stage label="filters" draw={ctx => { dustLine(ctx, pa.slice(0, Math.ceil(pa.length * n)), { seed: 2, per: 2, mul: .5 }); dustLine(ctx, pb.slice(0, Math.ceil(pb.length * n)), { seed: 3, per: 4, color: GOLD }) }}>
    <line x1={X0} x2={X1} y1={330} y2={330} stroke="#fff" strokeOpacity=".2" />
    <T x={pa[pa.length - 1][0]} y={pa[pa.length - 1][1] + 18} a="end" c="fib">{ru() ? `все сделки: ${fmt(sum(base), 0)}R` : `all trades: ${fmt(sum(base), 0)}R`}</T>
    <T x={pb[pb.length - 1][0]} y={pb[pb.length - 1][1] - 10} a="end" c="gold">{ru() ? `после фильтров: ${fmt(sum(kept), 0)}R` : `after filters: ${fmt(sum(kept), 0)}R`}</T>
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Улучшение = убрать то, где EV отрицательный' : 'Improving = removing where EV is negative'}</T>
    <T x={W / 2} y={372} c="fib">{ru() ? 'пример на 300 сделках: обед, сетапы C и новости тянут EV вниз' : 'example over 300 trades: lunch, C setups and news drag EV down'}</T>
  </Stage>
}

const S_Map = ({ p }) => <MindMap p={p} center={L('Плейбук', 'Playbook')} formula={L('Составить → работать → улучшать → снова', 'Build → work → improve → repeat')} nodes={[
  { k: L('Составить', 'Build'), at: [140, 96], c: BLUE, sub: [L('Из журнала, не из головы', 'From the journal'), L('Бинарные правила', 'Binary rules'), L('Карточка + примеры', 'Card + examples')] },
  { k: L('Работать', 'Work'), at: [500, 96], c: GOLD, sub: [L('До: выбрать сетапы дня', 'Before: pick the day\'s plays'), L('Во время: нет в плейбуке — нет сделки', 'During: not in it — no trade'), L('После: оценка исполнения', 'After: grade execution')] },
  { k: L('Улучшать', 'Improve'), at: [320, 322], c: WIN, sub: [L('Ревью недели', 'Weekly review'), L('Одно изменение', 'One change'), L('Версии', 'Versions'), L('Фильтры', 'Filters')] }]} />

export const PLAYBOOK = { code: '5', name: L('Плейбук', 'The playbook'),
  idea: L('Плейбук — это твои лучшие сетапы, записанные так, чтобы их можно было повторять одинаково и измерять. Не стратегия «в голове», а библиотека карточек: когда появляется, правила входа, управление, когда не брать, примеры и живая статистика. Именно здесь большинство трейдеров и застревает: торгуют каждый день по-разному — и никогда не узнают, что у них работает.', 'A playbook is your best setups written so they can be repeated identically and measured. Not a strategy "in your head" but a library of cards: when it shows up, entry rules, management, when not to take it, examples and live stats. This is where most traders get stuck: they trade differently every day — and never learn what actually works.'),
  formula: [[L('Составить', 'Build'), L('из журнала, бинарно', 'from the journal, binary')], [L('Работать', 'Work'), L('до · во время · после', 'before · during · after')], [L('Улучшать', 'Improve'), L('одно изменение за раз', 'one change at a time')]],
  shared: [
    { sec: L('Что это', 'What'), t: L('Что такое плейбук', 'What a playbook is'), d: L('Из сотни разных сделок — несколько повторяемых сетапов.', 'From a hundred different trades — a few repeatable plays.'), C: S_Chaos,
      body: [P('==Стратегия== — это общая идея («торгую ликвидность и диапазоны»). ==Система== — стратегия плюс риск и правила. ==Плейбук== — конкретная ==библиотека сетапов==, которые ты уже умеешь торговать в плюс, описанная так, что её можно ==повторить одинаково и посчитать==.', 'A ==strategy== is the general idea ("I trade liquidity and ranges"). A ==system== is strategy plus risk and rules. A ==playbook== is a concrete ==library of plays== you already trade profitably, described so it can be ==repeated identically and measured==.'),
        P('В плейбуке обычно ==2–5 сетапов, а не 20==. Каждый — отдельная карточка со своим кодом (у нас это T + M + I), своим контекстом и своей статистикой. Всё, что не попало в плейбук, — ==идеи, а не сделки==.', 'A playbook usually holds ==2–5 plays, not 20==. Each is its own card with a code (our T + M + I), its own context and stats. Everything outside it is ==ideas, not trades==.'),
        P('Зачем: плейбук превращает торговлю из «вижу и чувствую» в ==повторяемый процесс==. А только повторяемое можно измерить (урок 4) и улучшить.', 'Why: a playbook turns trading from "I see and feel" into ==a repeatable process==. Only what repeats can be measured (lesson 4) and improved.')],
      key: L('Плейбук = несколько повторяемых сетапов, а не всё, что видишь.', 'Playbook = a few repeatable plays, not everything you see.') },
    { t: L('Почему все застревают здесь', 'Why everyone gets stuck here'), d: L('Без плейбука каждая неделя — новая система, и статистика не набирается никогда.', 'Without a playbook every week is a new system and stats never build up.'), C: S_Drift,
      body: [P('Типичная история: неделю торгуешь одно, после трёх стопов меняешь правила, потом пробуешь «новую модель из видео». ==Каждая смена обнуляет выборку==: ни у одного сетапа не набирается 50–100 сделок, а значит ==ты никогда не узнаешь, работает ли хоть что-то==.', 'The typical story: trade one thing for a week, change rules after three stops, then try "a new model from a video". ==Every change resets the sample==: no play ever reaches 50–100 trades, so ==you never learn whether anything works==.'),
        P('Вторая проблема — ==решения в моменте==. Без плейбука каждая сделка — новое решение под давлением: страх, жадность, скука. С плейбуком решение принято заранее, в моменте остаётся ==только проверить совпадение==.', 'The second problem is ==decisions in the moment==. Without a playbook every trade is a fresh decision under pressure: fear, greed, boredom. With one the decision is made in advance; in the moment ==you only check the match==.'),
        P('Третья — ==нечего улучшать==. Нельзя улучшить то, что не записано: ты не знаешь, что именно изменилось и почему стало лучше или хуже.', 'The third: ==nothing to improve==. You can\'t improve what isn\'t written down: you don\'t know what changed or why it got better or worse.')],
      key: L('Смена правил обнуляет статистику. Сначала плейбук — потом выводы.', 'Changing rules resets your stats. Playbook first, conclusions later.') },
    { sec: L('Составить', 'Build'), t: L('Анатомия карточки', 'Anatomy of a play card'), d: L('Название, код, контекст, правила, управление, «не брать», примеры, статистика.', 'Name, code, context, rules, management, "don\'t take", examples, stats.'), C: S_Card,
      body: [P('Каждый сетап — карточка из одних и тех же полей. ==Название== (понятное тебе), ==код== (T + M + I и инструмент — по нему журнал сам считает статистику), ==когда появляется== (время, сессия, контекст).', 'Every play is a card with the same fields: a ==name== (clear to you), a ==code== (T + M + I and instrument — the journal computes stats from it), ==when it shows up== (time, session, context).'),
        P('==Правила входа== — пронумерованный список условий. ==Управление== — где стоп и почему, цель, перевод в безубыток, частичные. ==«Не брать, если»== — запреты: новости, лимит стопов за день, обед. Это поле спасает больше денег, чем все остальные.', '==Entry rules== — a numbered list of conditions. ==Management== — where the stop goes and why, target, break-even, partials. =="Don\'t take it when"== — the vetoes: news, daily stop limit, lunch. This field saves more money than all the others.'),
        P('==Примеры== — 3–5 лучших и пара худших скринов, чтобы глаз узнавал сетап. ==Статистика== — N, винрейт, EV — подтягивается из журнала автоматически. Всё это есть во вкладке ==Playbook==.', '==Examples== — 3–5 best and a couple of worst screenshots so your eye recognises it. ==Stats== — N, win rate, EV — pulled from the journal automatically. All of this lives in the ==Playbook== tab.')],
      key: L('Если поля нельзя заполнить — сетапа ещё нет.', 'If you can\'t fill the fields, the play doesn\'t exist yet.') },
    { t: L('Правила должны быть бинарными', 'Rules must be binary'), d: L('Каждое правило — вопрос с ответом да/нет.', 'Every rule is a yes/no question.'), C: S_Binary,
      body: [P('«Вход от сильного уровня», «хорошая реакция», «чистый тренд» — это ==не правила, а ощущения==. Двадцать трейдеров отметят двадцать разных входов, и даже ты сам через месяц отметишь по-другому.', '"Enter at a strong level", "good reaction", "clean trend" are ==not rules but feelings==. Twenty traders mark twenty different entries, and a month later even you will mark them differently.'),
        P('Правило плейбука — ==вопрос с ответом да/нет==: «был второй тест хая?», «есть закреп ниже?», «сейчас 08:30–11:30 NY?». Наши коды помогают: ==T1, M2, I1 — уже определённые понятия==, их не нужно описывать заново.', 'A playbook rule is ==a yes/no question==: "was there a second test of the high?", "is there a hold below?", "is it 08:30–11:30 NY?". Our codes help: ==T1, M2, I1 are already defined==, no need to describe them again.'),
        P('Тест качества: ==дай описание другому человеку== — отметит ли он те же сделки на истории? Если нет, переписывай правило, пока не отметит.', 'Quality test: ==give the description to someone else== — would they mark the same trades on history? If not, rewrite the rule until they would.')],
      key: L('Не можешь ответить да/нет — это не правило.', 'If it isn\'t yes/no, it isn\'t a rule.') },
    { t: L('Сетапы — из журнала', 'Plays come from the journal'), d: L('Код в каждой сделке → статистика по коду → решение: оставить, добрать, убрать.', 'A code on every trade → stats per code → verdict: keep, collect, drop.'), C: S_Mine,
      body: [P('Хороший плейбук ==не придумывается, а находится в журнале==. Поэтому в каждой сделке ставится код сетапа: через пару месяцев ты видишь, ==какие сочетания реально приносят деньги==, а какие только кажутся.', 'A good playbook ==isn\'t invented, it\'s found in the journal==. That\'s why every trade gets a setup code: after a couple of months you see ==which combinations really make money== and which only seem to.'),
        P('Простое правило: ==EV > 0 и N ≥ 30 — в плейбук==. N меньше 30 — добирай выборку (бэктестом). ==EV ≤ 0 — убрать==, даже если сетап «нравится». Сделки ==без кода — отдельная строка==, и обычно она самая убыточная.', 'A simple rule: ==EV > 0 and N ≥ 30 — into the playbook==. N under 30 — collect more (by backtest). ==EV ≤ 0 — drop it==, even if you "like" the setup. ==Uncoded trades are their own row==, and usually the worst one.'),
        P('Новые идеи ==сначала идут в бэктест==, и только потом — в рынок. Бэктест в журнале помечается отдельно и не смешивается с живыми сделками.', 'New ideas ==go to backtest first==, only then to the market. Backtests are tagged separately in the journal and never mixed with live trades.')],
      key: L('Плейбук находят в журнале, а не придумывают.', 'You find a playbook in your journal, you don\'t invent it.') },
    { sec: L('Работать', 'Work'), t: L('До сессии', 'Before the session'), d: L('Открыть плейбук и выбрать, что торгуем сегодня.', 'Open the playbook and pick what we trade today.'), C: S_Before,
      body: [P('Работа с плейбуком начинается ==до открытия графика с ордерами==. Определи ==тип дня== (обычный, CPI, FOMC, отчёты) — он решает, какие сетапы сегодня вообще возможны.', 'Working the playbook starts ==before you open the order ticket==. Define the ==day type== (normal, CPI, FOMC, earnings) — it decides which plays are even possible today.'),
        P('Отметь уровни, выбери ==2–3 сетапа, которые сегодня в игре==, и окна времени. Запиши риск на сделку и ==стоп на день== — после него торговля заканчивается, без исключений.', 'Mark levels, pick ==the 2–3 plays live today== and the time windows. Write down risk per trade and the ==daily stop== — trading ends after it, no exceptions.'),
        P('И главное — ==план «если — то»==: «если цена снимет хай Лондона и закрепится ниже — беру M2 до 0.5». Решение принято спокойно, заранее. В моменте ты только ==узнаёшь картинку==.', 'Most important — ==an if–then plan==: "if price sweeps the London high and holds below — I take M2 to the 0.5". The decision is made calmly, in advance. In the moment you only ==recognise the picture==.')],
      key: L('Решения принимаются до сессии, а не во время.', 'Decisions are made before the session, not during it.') },
    { t: L('Во время сессии', 'During the session'), d: L('Нет в плейбуке — нет сделки. Идеи — в бэктест.', 'Not in the playbook — no trade. Ideas go to backtest.'), C: S_Gate,
      body: [P('На графике за день ты увидишь десятки «возможностей». Плейбук работает как ==ворота==: проходит только то, что ==совпадает с карточкой по всем пунктам==. Две стрелки, время, контекст, нет запретов из «не брать, если».', 'On a chart you\'ll see dozens of "opportunities" a day. The playbook works as ==a gate==: only what ==matches a card on every point== gets through. Two arrows, time, context, no vetoes from "don\'t take it when".'),
        P('Увидел что-то интересное, чего нет в плейбуке? ==Сделай скрин и отправь в бэктест-бэклог==, а не в рынок. Так новые идеи не ломают статистику старых.', 'Saw something interesting that isn\'t in the playbook? ==Screenshot it and send it to the backtest backlog==, not the market. That way new ideas don\'t break the old ones\' stats.'),
        P('Пропустил сетап из плейбука — ==это тоже ошибка исполнения==: EV складывается только из всех сделок системы, и выборочные пропуски ломают его так же, как лишние входы.', 'Missed a play from the playbook? ==That\'s an execution error too==: EV adds up only over all the system\'s trades, and selective skipping breaks it just like extra entries.')],
      key: L('Нет в плейбуке — нет сделки. Есть в плейбуке — сделка обязательна.', 'Not in the playbook — no trade. In the playbook — the trade is mandatory.') },
    { t: L('После сессии', 'After the session'), d: L('Оценивай исполнение отдельно от результата.', 'Grade execution separately from the result.'), C: S_After,
      body: [P('После каждой сделки ответь на два разных вопроса: ==«по плейбуку или нет?»== и ==«плюс или минус?»==. Получается четыре клетки, и самая опасная — ==«повезло»==: сделка вне плейбука, закрытая в плюс. Она учит плохому.', 'After every trade answer two separate questions: =="by the playbook or not?"== and =="win or loss?"==. That gives four boxes, and the most dangerous is =="lucky win"==: an off-playbook trade that closed green. It teaches bad habits.'),
        P('==Хороший стоп== — сделка по плейбуку, закрытая в минус, — это ==правильная работа==, а не ошибка. ==Заслуженный минус== разбирай: какое правило нарушено и почему.', '==A good loss== — a playbook trade that lost — is ==correct work==, not a mistake. ==Earned losses== get reviewed: which rule was broken and why.'),
        P('В журнале это: ==код сетапа, скрин, оценка исполнения== (по плану / вне плана) и заметка. Без этого статистика по сетапам невозможна, и цикл улучшения не запустится.', 'In the journal: ==setup code, screenshot, execution grade== (on plan / off plan) and a note. Without them stats per play are impossible and the improvement loop never starts.')],
      key: L('Оцени процесс отдельно от результата. «Повезло» — тревожный сигнал.', 'Grade the process apart from the result. "Lucky" is a warning sign.') },
    { sec: L('Улучшать', 'Improve'), t: L('Цикл улучшения', 'The improvement loop'), d: L('Торгую → журнал → ревью → статистика → одно изменение → бэктест → новая версия.', 'Trade → journal → review → stats → one change → backtest → new version.'), C: S_Loop,
      body: [P('Плейбук — живой документ. Раз в неделю — ==ревью==: статистика по каждому сетапу, лучшие и худшие сделки, где нарушались правила. Ищем ==одно место==, которое тянет результат вниз.', 'A playbook is a living document. Once a week — ==a review==: stats per play, best and worst trades, where rules were broken. Look for ==one spot== dragging results down.'),
        P('Меняем ==ровно одно правило==. Если поменять три сразу, ты не узнаешь, какое из них помогло, а какое навредило. Изменение ==сначала проверяем бэктестом на 50–100 сделках==, потом выпускаем новую версию.', 'Change ==exactly one rule==. Change three at once and you won\'t know which helped and which hurt. Test the change ==by backtest over 50–100 trades first==, then release a new version.'),
        P('Версии нумеруй: ==v1.0, v1.1, v1.2== — и записывай, что изменилось. Так через полгода ты видишь всю историю: что пробовал, что сработало, что откатил.', 'Number versions: ==v1.0, v1.1, v1.2== — and log what changed. Six months later you see the whole history: what you tried, what worked, what you rolled back.')],
      key: L('Одно изменение за раз, с бэктестом и номером версии.', 'One change at a time, with a backtest and a version number.') },
    { t: L('Изменение сработало?', 'Did the change work?'), d: L('Сравнивай вилки EV, а не два числа. Подвигай выборку.', 'Compare EV ranges, not two numbers. Move the sample size.'), C: S_Version, ctl: true,
      body: [P('Новая версия показала EV +0.27R против старых +0.15R — значит, лучше? ==Не обязательно==. У каждого EV есть ==вилка ошибки==, и на маленькой выборке она огромная (урок 4).', 'The new version shows +0.27R vs the old +0.15R — so it\'s better? ==Not necessarily==. Every EV has ==an error range==, and on a small sample it\'s huge (lesson 4).'),
        P('Подвигай число сделок на v1.1: пока ==вилки пересекаются, разница может быть просто удачей==. Только когда они разошлись — изменение реально.', 'Move the number of v1.1 trades: while ==the ranges overlap, the difference may be pure luck==. Only when they separate is the change real.'),
        P('Практический вывод: ==не откатывай и не утверждай изменение по 15 сделкам==. Дай версии поработать, а пока копи сделки — и в бэктесте, и в живой торговле.', 'Practical takeaway: ==don\'t approve or roll back a change over 15 trades==. Let the version run and keep collecting trades — in backtest and live.')],
      key: L('Разница реальна, только когда вилки EV не пересекаются.', 'A difference is real only when the EV ranges don\'t overlap.') },
    { t: L('Фильтры, которые обычно помогают', 'Filters that usually help'), d: L('Время, класс сетапа, новости. Включи фильтры и посмотри на EV.', 'Time, setup grade, news. Turn filters on and watch EV.'), C: S_Filters, ctl: true,
      body: [P('Самые частые улучшения — это не новые сетапы, а ==фильтры на старые==: ==время== (убрать обед и тонкие часы), ==класс сетапа== (A/B/C — торговать только A и B), ==новости== (не входить ±15 минут от high impact).', 'The most common improvements are not new plays but ==filters on old ones==: ==time== (drop lunch and thin hours), ==setup grade== (A/B/C — trade only A and B), ==news== (no entries ±15 min around high impact).'),
        P('Фильтр работает так: ==убирает группу сделок с отрицательным EV==. Средний EV растёт, и часто растёт даже общий результат, хотя сделок меньше.', 'A filter works by ==removing a group of negative-EV trades==. Average EV rises, and often even the total does, though there are fewer trades.'),
        P('Осторожно: каждый фильтр ==уменьшает выборку==, а слишком много фильтров — это ==подгонка под историю==. Фильтр должен иметь логику (почему обед плохой) и подтверждаться на новых данных.', 'Careful: every filter ==shrinks the sample==, and too many filters is ==curve-fitting to history==. A filter needs a reason (why lunch is bad) and must hold up on new data.')],
      key: L('Улучшать = убирать отрицательный EV, а не добавлять сетапы.', 'Improve = remove negative EV, not add plays.') },
    { t: L('Майндкарта: плейбук', 'Mind map: the playbook'), d: L('Составить, работать, улучшать — по кругу.', 'Build, work, improve — in a loop.'), C: S_Map,
      body: [P('==Составить==: сетапы из журнала, бинарные правила, карточка с примерами. ==Работать==: до сессии выбрать сетапы дня, во время — только то, что есть в плейбуке, после — оценить исполнение отдельно от результата.', '==Build==: plays from the journal, binary rules, a card with examples. ==Work==: before the session pick the day\'s plays, during — only what\'s in the playbook, after — grade execution apart from the result.'),
        P('==Улучшать==: еженедельное ревью, одно изменение за раз, бэктест, версии и фильтры. Это и есть путь от «торгую по ощущениям» к ==системе, которую можно масштабировать на пропы==.', '==Improve==: weekly review, one change at a time, backtests, versions and filters. That is the path from "trading by feel" to ==a system you can scale across prop accounts==.')],
      key: L('Плейбук — это процесс, а не документ.', 'A playbook is a process, not a document.') },
  ] }
