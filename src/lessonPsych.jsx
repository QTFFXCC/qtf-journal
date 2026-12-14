import { useMemo } from 'react'
import { Stage, T, L, tx, ru, dustLine, dustBox, ease, seg, rng, fmt, usd, Slider, MindMap, GOLD, WIN, LOSS, W, X0, X1 } from './lessonKit'

// Lesson 6 — psychology and discipline (module 7): the main killer, tilt and revenge, impulsive account purchases,
// behaviour near the payout threshold, stop rules.
const BLUE = '#8fb8ff', P = L

// ——— 1. where the money goes: EV waterfall ———
const FALL = [[L('EV системы', 'System EV'), .1, 'base'], [L('Сдвинутый стоп', 'Moved stop'), -.04], [L('Ранний выход', 'Early exit'), -.03], [L('Отыгрыш после стопа', 'Revenge after a stop'), -.05], [L('Пересайз', 'Oversize'), -.03], [L('Пропуск сетапа', 'Skipped setup'), -.02], [L('Твой результат', 'Your result'), 0, 'total']]
function S_Fall({ p }) {
  let run = 0; const bars = FALL.map(([l, v, k]) => { if (k === 'base') { run = v; return [l, 0, v, k] } if (k === 'total') return [l, 0, run, k]; const a = run; run += v; return [l, a, run, k] })
  const sy = v => 230 - v * 1100, bw = 62
  return <Stage label="EV waterfall" draw={ctx => bars.forEach(([, a, b, k], i) => { const t = ease(seg(p, i * .11, .2 + i * .11)); if (!t) return; const y1 = sy(Math.max(a, b)), y2 = sy(Math.min(a, b)), h = (y2 - y1) * t
      dustBox(ctx, 60 + i * 80, k === 'total' && b < 0 ? sy(0) : y1 + (y2 - y1 - h) * (b < a ? 0 : 1), bw, Math.max(2, h), k === 'base' ? WIN : k === 'total' ? (b < 0 ? LOSS : WIN) : LOSS, 10 + i, 1, 3) })}>
    <line x1={50} x2={620} y1={sy(0)} y2={sy(0)} stroke="#fff" strokeOpacity=".3" /><T x={46} y={sy(0) + 4} a="end" c="fib">0R</T>
    {bars.map(([l, a, b, k], i) => <g key={i} style={{ opacity: seg(p, i * .11 + .08, .25 + i * .11) }}>
      <T x={91 + i * 80} y={k ? sy(Math.max(b, 0)) - 8 : sy(a) - 8} c="tag" s={{ fill: k === 'base' ? WIN : k === 'total' ? (b < 0 ? LOSS : WIN) : LOSS, fontWeight: 700 }}>{fmt(k ? b : b - a, 2)}R</T>
      {tx(l).split(' ').reduce((rows, w) => { const last = rows[rows.length - 1]; if (last && (last + ' ' + w).length < 12) rows[rows.length - 1] = last + ' ' + w; else rows.push(w); return rows }, []).map((r, j) => <T key={j} x={91 + i * 80} y={312 + j * 13} c="fib">{r}</T>)}</g>)}
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Где теряется перевес: система в плюсе, трейдер в минусе' : 'Where the edge leaks: the system is green, the trader is red'}</T>
    <T x={W / 2} y={372} c="fib">{ru() ? 'пример: EV на сделку, в R' : 'example: EV per trade, in R'}</T>
  </Stage>
}

// ——— 2. prospect theory: losses hurt about twice as much ———
function S_Value({ p }) {
  const lam = 2.25, v = x => x >= 0 ? Math.pow(x, .88) : -lam * Math.pow(-x, .88), sx = x => 320 + x * 2.4, sy = y => 205 - y * 1.05
  const pts = []; for (let x = -110; x <= 110; x += 2) pts.push([sx(x), sy(v(x))])
  const a = ease(seg(p, 0, .6)), b = seg(p, .55, .9)
  return <Stage label="prospect theory" draw={ctx => { const half = Math.ceil(pts.length / 2), k = Math.ceil(half * a); dustLine(ctx, pts.slice(half - k, half + k), { seed: 3, per: 4, color: GOLD })
      if (b) { dustBox(ctx, sx(60) - 3, sy(v(60)), 6, sy(0) - sy(v(60)), WIN, 5, b * 1.4, 2); dustBox(ctx, sx(-60) - 3, sy(0), 6, sy(v(-60)) - sy(0), LOSS, 6, b * 1.4, 2) } }}>
    <line x1={60} x2={580} y1={sy(0)} y2={sy(0)} stroke="#fff" strokeOpacity=".25" /><line x1={320} x2={320} y1={60} y2={350} stroke="#fff" strokeOpacity=".25" />
    <T x={584} y={sy(0) + 4} a="start" c="fib">$</T><T x={326} y={66} a="start" c="fib">{ru() ? 'ощущения' : 'feeling'}</T>
    {b > 0 && <g style={{ opacity: b }}><T x={sx(60) + 8} y={sy(v(60)) + 4} a="start" s={{ fill: WIN }}>{ru() ? '+$100: радость' : '+$100: joy'}</T><T x={sx(-60) - 8} y={sy(v(-60)) + 4} a="end" s={{ fill: LOSS }}>{ru() ? '−$100: боль ×2' : '−$100: pain ×2'}</T></g>}
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Потеря ощущается примерно в 2 раза сильнее такой же прибыли' : 'A loss feels about twice as strong as an equal gain'}</T>
    <T x={W / 2} y={384} c="fib">{ru() ? 'функция ценности, теория перспектив Канемана и Тверски' : 'the value function, Kahneman & Tversky\'s prospect theory'}</T>
  </Stage>
}

// ——— 3. arousal vs decision quality ———
function S_Arousal({ p }) {
  const sx = x => 80 + x * 480, sy = y => 320 - y * 230, pts = []; for (let x = 0; x <= 1; x += .01) pts.push([sx(x), sy(Math.exp(-((x - .38) ** 2) / .045))])
  const zones = [[0, .2, '#666', L('Апатия, скука', 'Apathy, boredom')], [.2, .55, WIN, L('Рабочее состояние', 'Working state')], [.55, .75, GOLD, L('Возбуждение, спешка', 'Arousal, rush')], [.75, 1, LOSS, L('Тилт', 'Tilt')]]
  return <Stage label="arousal" draw={ctx => { zones.forEach(([a, b, c], i) => dustBox(ctx, sx(a), 330, sx(b) - sx(a), 8, c, 5 + i, seg(p, .3 + i * .1, .5 + i * .1) * 1.4, 2)); dustLine(ctx, pts.slice(0, Math.ceil(pts.length * ease(seg(p, 0, .6)))), { seed: 2, per: 4 }) }}>
    {zones.map(([a, b, c, l], i) => <T key={i} x={(sx(a) + sx(b)) / 2} y={356} s={{ fill: c, fontSize: 11.5, opacity: seg(p, .3 + i * .1, .5 + i * .1) }}>{tx(l)}</T>)}
    <T x={84} y={74} a="start" c="fib">{ru() ? 'качество решений' : 'decision quality'}</T><T x={560} y={376} a="end" c="fib">{ru() ? 'эмоциональное напряжение →' : 'emotional arousal →'}</T>
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Эмоции — показатель состояния. Решения портятся задолго до «тилта».' : 'Emotions are a state gauge. Decisions degrade well before "tilt".'}</T>
  </Stage>
}

// ——— 4. anatomy of tilt: a spiral ———
const CHAIN = [L('Стоп', 'A stop'), L('Злость: «несправедливо»', 'Anger: "unfair"'), L('Мысль: «верну сейчас»', 'Thought: "win it back now"'), L('Вход вне плана', 'Off-plan entry'), L('Больше размер', 'Bigger size'), L('Стоп больше', 'Bigger stop')]
function S_Spiral({ p }) {
  const pts = []; for (let t = 0; t <= 1; t += .005) { const a = t * Math.PI * 4.2 - Math.PI / 2, r = 30 + t * 140; pts.push([320 + Math.cos(a) * r * 1.4, 210 + Math.sin(a) * r * .9]) }
  const n = Math.ceil(pts.length * ease(seg(p, 0, .9)))
  return <Stage label="tilt spiral" draw={ctx => { for (let i = 1; i < n; i += 3) dustBox(ctx, pts[i][0] - 1.5, pts[i][1] - 1.5, 3, 3, i / pts.length > .6 ? LOSS : i / pts.length > .35 ? GOLD : '#fff', i, 1.2, 1) }}>
    {CHAIN.map((c, i) => { const t = (i + .5) / CHAIN.length, j = Math.floor(t * (pts.length - 1)), [x, y] = pts[j]; return <T key={i} x={x + (x > 320 ? 10 : -10)} y={y + 4} a={x > 320 ? 'start' : 'end'} c="tag" s={{ opacity: seg(p, t * .9 - .05, t * .9 + .1), fill: i > 3 ? LOSS : i > 1 ? GOLD : '#fff', fontSize: 12.5 }}>{tx(c)}</T> })}
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Тилт — это спираль: каждый круг больше и дороже предыдущего' : 'Tilt is a spiral: each loop is bigger and costlier than the last'}</T>
  </Stage>
}

// ——— 5. price of revenge (simulation) ———
function S_Revenge({ p, st, set, part }) {
  const N = 200, sim = useMemo(() => { const r = rng(14), a = [], b = []; let ea = 0, eb = 0, last = 1
    for (let i = 0; i < N; i++) { const u = r(), w = u < .55; ea += w ? 1 : -1; a.push(ea)
      const rev = last < 0 && r() < st.rev, size = rev ? 2 : 1, wr = rev ? .42 : .55, w2 = rev ? r() < wr : w; eb += (w2 ? 1 : -1) * size; b.push(eb); last = w2 ? 1 : -1 }
    let pk = 0, dd = 0; b.forEach(v => { pk = Math.max(pk, v); dd = Math.max(dd, pk - v) }); return { a, b, dd } }, [st.rev])
  if (part === 'ctl') return <div className="ls-ctl">
    <Slider label={ru() ? 'Как часто отыгрываешься после стопа' : 'How often you revenge after a stop'} value={st.rev} min={0} max={1} step={.1} onChange={v => set({ rev: v })} show={v => Math.round(v * 100) + '%'} />
    <div className="ls-out"><span>{ru() ? 'по плану' : 'on plan'} <b className="pos">{fmt(sim.a[N - 1], 0)}R</b></span><span>{ru() ? 'с отыгрышем' : 'with revenge'} <b className={sim.b[N - 1] > 0 ? 'pos' : 'neg'}>{fmt(sim.b[N - 1], 0)}R</b></span><span>{ru() ? 'макс. просадка' : 'max DD'} <b className="neg">{sim.dd.toFixed(0)}R</b></span>
      <small>{ru() ? 'Отыгрыш: после стопа следующая сделка — двойной размер и вне плана (винрейт 42% вместо 55%). Пример.' : 'Revenge: after a stop the next trade is double size and off-plan (42% instead of 55%). Example.'}</small></div></div>
  const all = [...sim.a, ...sim.b, 0], lo = Math.min(...all), hi = Math.max(...all), sx = i => X0 + (X1 - X0) * i / N, sy = v => 330 - (v - lo) / (hi - lo || 1) * 250, n = Math.round(N * ease(seg(p, 0, .85)))
  return <Stage label="revenge" draw={ctx => { dustLine(ctx, sim.a.slice(0, n).map((v, i) => [sx(i), sy(v)]), { seed: 2, per: 3, color: WIN, mul: .8 }); dustLine(ctx, sim.b.slice(0, n).map((v, i) => [sx(i), sy(v)]), { seed: 3, per: 4, color: LOSS }) }}>
    <line x1={X0} x2={X1} y1={sy(0)} y2={sy(0)} stroke="#fff" strokeOpacity=".25" />
    <T x={X1} y={sy(sim.a[N - 1]) - 10} a="end" s={{ fill: WIN }}>{ru() ? 'та же система по плану' : 'same system on plan'}</T><T x={X1} y={sy(sim.b[N - 1]) + 20} a="end" s={{ fill: LOSS }}>{ru() ? 'с отыгрышем' : 'with revenge trades'}</T>
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Цена отыгрыша: одна система, два трейдера' : 'The price of revenge: one system, two traders'}</T>
  </Stage>
}

// ——— generic checklist scene ———
function Checklist({ p, items, title, foot, color = WIN }) {
  const y0 = 84, rh = Math.min(44, 270 / items.length)
  return <Stage label="checklist" draw={ctx => items.forEach((_, i) => { const t = seg(p, .08 + i * .12, .2 + i * .12); dustBox(ctx, 100, y0 + i * rh - 10, 16, 16, t >= 1 ? color : '#555', 10 + i, t >= 1 ? 1.6 : .6, 1.3) })}>
    {items.map((b, i) => <g key={i}><T x={130} y={y0 + i * rh + 3} a="start" c="tag" s={{ fill: seg(p, .08 + i * .12, .2 + i * .12) >= 1 ? '#fff' : undefined, fontSize: 13 }}>{tx(b[0])}</T>{b[1] && <T x={130} y={y0 + i * rh + 18} a="start" c="fib">{tx(b[1])}</T>}</g>)}
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{tx(title)}</T>{foot && <T x={W / 2} y={376} c="fib">{tx(foot)}</T>}
  </Stage>
}
const EXIT = [[L('1. Заметь сигнал', '1. Notice the signal'), L('жар, сжатые челюсти, «надо вернуть», клики быстрее обычного', 'heat, clenched jaw, "must win it back", faster clicking')], [L('2. Руки от мыши', '2. Hands off the mouse'), L('закрой терминал, встань, 15 минут без графика', 'close the terminal, stand up, 15 minutes off the chart')], [L('3. Запиши в журнал', '3. Write it in the journal'), L('что случилось, что почувствовал, что хотел сделать', 'what happened, what you felt, what you wanted to do')], [L('4. Проверь правило дня', '4. Check the day rule'), L('лимит стопов достигнут? — торговля закончена', 'stop limit hit? — trading is over')], [L('5. Следующий день', '5. The next day'), L('начни с уменьшенного риска до первого плюса по плану', 'start at reduced risk until the first on-plan win')]]
const S_Exit = ({ p }) => <Checklist p={p} items={EXIT} title={L('Протокол выхода из тилта', 'The tilt exit protocol')} foot={L('протокол пишется заранее, когда ты спокоен', 'the protocol is written in advance, while you are calm')} />

// ——— 7. impulsive account purchases ———
function S_Rebuy({ p, st, set, part }) {
  const fee = 150, pCalm = .3, pTilt = .12, months = 6, perMonth = st.buys
  const calm = useMemo(() => ({ sp: 4 * months * fee, pass: Math.round(4 * months * pCalm) }), [])
  const imp = useMemo(() => ({ sp: perMonth * months * fee, pass: Math.round(perMonth * months * pTilt) }), [perMonth])
  if (part === 'ctl') return <div className="ls-ctl">
    <Slider label={ru() ? 'Импульсивных покупок в месяц' : 'Impulse buys a month'} value={perMonth} min={4} max={30} onChange={v => set({ buys: v })} />
    <div className="ls-out"><span>{ru() ? 'по плану: потрачено' : 'planned: spent'} <b>{usd(calm.sp)}</b> · {ru() ? 'прошли' : 'passed'} <b className="pos">{calm.pass}</b></span><span>{ru() ? 'импульсивно' : 'impulsive'} <b className="neg">{usd(imp.sp)}</b> · {ru() ? 'прошли' : 'passed'} <b>{imp.pass}</b></span><span>{ru() ? 'цена одного прохождения' : 'cost per pass'} <b className="pos">{usd(calm.sp / Math.max(1, calm.pass))}</b> {ru() ? 'против' : 'vs'} <b className="neg">{usd(imp.sp / Math.max(1, imp.pass))}</b></span>
      <small>{ru() ? `За ${months} мес. План: 4 покупки в месяц, шанс пройти 30%. Импульс: покупка сразу после слива, шанс 12% — торгуешь в тилте. Цифры — пример.` : `Over ${months} months. Plan: 4 buys a month, 30% pass odds. Impulse: buy right after a blow-up, 12% — you trade on tilt. Example numbers.`}</small></div></div>
  const a = ease(seg(p, 0, .8)), W1 = 230
  return <Stage label="impulse buys" draw={ctx => { const rows = [[calm, 140, '#fff'], [imp, 260, LOSS]]
      rows.forEach(([s, y, c], k) => { const n = Math.round((s.sp / fee) * a); for (let i = 0; i < n; i++) dustBox(ctx, 110 + (i % 30) * 14, y - 30 + Math.floor(i / 30) * 14, 10, 10, c, k * 100 + i, .9, 2)
        const pp = Math.round(s.pass * a); for (let i = 0; i < pp; i++) dustBox(ctx, 540 + (i % 4) * 14, y - 30 + Math.floor(i / 4) * 14, 10, 10, WIN, 500 + k * 50 + i, 1.4, 1.5) }); void W1 }}>
    <T x={100} y={104} a="start" c="tag" s={{ fill: '#fff' }}>{ru() ? `По плану: ${calm.sp / fee} покупок` : `Planned: ${calm.sp / fee} buys`}</T>
    <T x={100} y={224} a="start" c="tag" s={{ fill: LOSS }}>{ru() ? `Импульсивно: ${imp.sp / fee} покупок` : `Impulsive: ${imp.sp / fee} buys`}</T>
    <T x={566} y={80} c="tag" s={{ fill: WIN }}>{ru() ? 'прошли' : 'passed'}</T>
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Купить сразу после слива — это отыгрыш деньгами, а не вторая попытка' : 'Buying right after a blow-up is revenge with money, not a second try'}</T>
  </Stage>
}
const BUY = [[L('Бюджет на аккаунты на месяц', 'A monthly account budget'), L('фиксированная сумма; кончилась — ждём следующий месяц', 'a fixed sum; when it\'s gone, wait for next month')], [L('Пауза 24–48 часов после слива', 'A 24–48 hour pause after a blow-up'), L('сначала разбор в журнале, потом покупка', 'review in the journal first, then buy')], [L('EV prop > 0 в Симуляторе', 'EV prop > 0 in the Simulator'), L('фирма и размер аккаунта посчитаны заранее', 'firm and account size computed in advance')], [L('План сайзинга готов', 'Sizing plan ready'), L('риск на сделку под DD и DLL этой фирмы', 'risk per trade fitted to this firm\'s DD and DLL')], [L('Лимит активных аккаунтов', 'A cap on active accounts'), L('столько, сколько ты реально ведёшь по плейбуку', 'as many as you can really run by the playbook')]]
const S_Buy = ({ p }) => <Checklist p={p} items={BUY} color={GOLD} title={L('Правила покупки аккаунтов', 'Rules for buying accounts')} foot={L('если не можешь не купить — это сигнал остановиться и поговорить с кем-то', 'if you can\'t stop yourself from buying — that\'s a signal to pause and talk to someone')} />

// ——— 9. behaviour near the payout threshold ———
function S_Threshold({ p }) {
  const base = [[60, 300], [120, 270], [180, 280], [240, 220], [300, 230], [360, 170], [400, 150]], thr = 120, a = ease(seg(p, 0, .4)), b = seg(p, .4, 1)
  const br = [[[400, 150], [440, 160], [480, 150], [520, 158], [560, 152], [600, 156]], [[400, 150], [430, 128], [450, 200], [480, 240], [520, 300], [600, 330]], [[400, 150], [440, 138], [470, 145], [500, 126], [530, 118]]]
  const lab = [[L('Замер: боится брать сетапы', 'Freeze: afraid to take setups'), '#9ab'], [L('Дожим: пересайз «чтобы добить»', 'Press: oversize "to finish it"'), LOSS], [L('По плану: тот же размер и сетапы', 'On plan: same size and setups'), WIN]]
  return <Stage label="payout threshold" draw={ctx => { dustLine(ctx, base.slice(0, Math.max(2, Math.ceil(base.length * a))), { seed: 2, per: 4 })
      if (b) br.forEach((pts, i) => { const k = Math.max(2, Math.ceil(pts.length * b)); dustLine(ctx, pts.slice(0, k), { seed: 10 + i, per: 3, color: lab[i][1] }) }) }}>
    <line x1={60} x2={610} y1={thr} y2={thr} stroke={GOLD} strokeOpacity=".7" strokeDasharray="3 4" /><T x={64} y={thr - 8} a="start" c="gold">{ru() ? 'порог выплаты' : 'payout threshold'}</T>
    {b > .6 && lab.map(([l, c], i) => <T key={i} x={608} y={[176, 322, 110][i]} a="end" s={{ fill: c, fontSize: 12, opacity: seg(b, .6, 1) }}>{tx(l)}</T>)}
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'У порога выплаты трейдер меняется — а система не должна' : 'Near the payout threshold the trader changes — the system must not'}</T>
  </Stage>
}
const NEAR = [[L('Заранее посчитай, сколько осталось в R', 'Know in advance how many R are left'), L('«до выплаты 3R» — это 3–6 сделок, а не одна', '"3R to payout" means 3–6 trades, not one')], [L('Размер не растёт у порога', 'Size does not grow near the threshold'), L('рискуешь не больше, чем нужно, и не больше плана', 'risk no more than needed and no more than the plan')], [L('Плейбук не меняется', 'The playbook doesn\'t change'), L('те же сетапы, те же окна, те же запреты', 'same plays, same windows, same vetoes')], [L('Правила консистентности фирмы', 'The firm\'s consistency rules'), L('проверь лимит доли одного дня в прибыли', 'check the max share of profit from one day')], [L('После выплаты — тот же процесс', 'After the payout — the same process'), L('не «деньги казино»: не повышай риск на радостях', 'not "house money": don\'t raise risk in celebration')]]
const S_Near = ({ p }) => <Checklist p={p} items={NEAR} title={L('Правильное поведение у порога', 'The right behaviour near the threshold')} foot={L('точный размер под порог и DLL подбирает Симулятор (alpha)', 'the Simulator (alpha) fits exact size to the threshold and DLL')} />

// ——— 11. stop rules: a day timeline ———
function S_Day({ p }) {
  const tr = [[.12, 1], [.22, -1], [.34, -1], [.45, -1, 1], [.55, -1, 1], [.68, 1, 1]], a = seg(p, 0, .9)
  let e = 0; const pts = [[60, 210]]; tr.forEach(([t, r]) => { e += r; pts.push([60 + t * 540, 210 - e * 40]) })
  return <Stage label="stop rules" draw={ctx => { const k = Math.max(2, Math.ceil(pts.length * a)); dustLine(ctx, pts.slice(0, k), { seed: 2, per: 4 })
      tr.forEach(([t, r, after], i) => { if (i + 1 < k) dustBox(ctx, 60 + t * 540 - 6, pts[i + 1][1] - 6, 12, 12, after ? '#555' : r > 0 ? WIN : LOSS, 10 + i, after ? .7 : 1.6, 1.2) }) }}>
    <line x1={60 + .34 * 540} x2={60 + .34 * 540} y1={80} y2={330} stroke={LOSS} strokeOpacity=".7" strokeDasharray="3 4" />
    <T x={60 + .34 * 540 + 6} y={90} a="start" s={{ fill: LOSS }}>{ru() ? 'стоп дня: 2 стопа подряд → компьютер выключен' : 'day stop: 2 losses in a row → computer off'}</T>
    {a > .6 && <T x={420} y={352} c="fib">{ru() ? 'серым — сделки, которых не должно было быть' : 'grey — trades that should never have happened'}</T>}
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Правило остановки решает за тебя, когда ты уже не можешь решить сам' : 'A stop rule decides for you when you no longer can'}</T>
  </Stage>
}
const STOPS = [[L('Лимит потерь на день', 'Daily loss limit'), L('например 2R или 2 стопа подряд — что раньше', 'e.g. 2R or 2 stops in a row — whichever first')], [L('Лимит сделок на день', 'Daily trade limit'), L('3 сделки: больше — уже не по плейбуку', '3 trades: more is no longer the playbook')], [L('Стоп по времени', 'Time stop'), L('окно закрылось — торговля закончена', 'the window closed — trading is over')], [L('Фиксация дня в плюсе', 'Locking a green day'), L('после +2R — только A-сетапы или стоп', 'after +2R — only A setups, or stop')], [L('Эмоциональный стоп', 'Emotional stop'), L('заметил сигнал тилта — выход по протоколу', 'noticed a tilt signal — exit by the protocol')]]
const S_Stops = ({ p }) => <Checklist p={p} items={STOPS} color={LOSS} title={L('Пять правил остановки', 'Five stop rules')} foot={L('записаны до сессии и не обсуждаются во время неё', 'written before the session and not negotiable during it')} />

// ——— 13. stop rule raises EV (simulation) ———
function S_StopEV({ p, st, set, part }) {
  const days = 80, sim = useMemo(() => { const r = rng(31), A = [], B = []; let ea = 0, eb = 0
    for (let d = 0; d < days; d++) { let streak = 0, stopped = false
      for (let k = 0; k < 6; k++) { const tilted = streak >= 2, w = r() < (tilted ? .4 : .55), v = (w ? 1 : -1) * (tilted ? 1.4 : 1); ea += v; if (!stopped) eb += v; streak = w ? 0 : streak + 1; if (streak >= 2 && st.stop2) stopped = true } A.push(ea); B.push(eb) }
    return { A, B } }, [st.stop2])
  if (part === 'ctl') return <div className="ls-ctl">
    <label className="ls-chk"><input type="checkbox" checked={!!st.stop2} onChange={e => set({ stop2: e.target.checked })} /> {ru() ? 'Правило: после 2 стопов подряд — стоп на день' : 'Rule: after 2 stops in a row — done for the day'}</label>
    <div className="ls-out"><span>{ru() ? 'без правила' : 'no rule'} <b className={sim.A[days - 1] > 0 ? 'pos' : 'neg'}>{fmt(sim.A[days - 1], 0)}R</b></span><span>{ru() ? 'с правилом' : 'with the rule'} <b className={sim.B[days - 1] > 0 ? 'pos' : 'neg'}>{fmt(sim.B[days - 1], 0)}R</b></span>
      <small>{ru() ? 'Пример: после двух стопов подряд винрейт падает до 40%, а размер растёт на 40% — так выглядит тилт в статистике.' : 'Example: after two stops in a row win rate drops to 40% and size grows 40% — what tilt looks like in stats.'}</small></div></div>
  const all = [...sim.A, ...sim.B, 0], lo = Math.min(...all), hi = Math.max(...all), sx = i => X0 + (X1 - X0) * i / days, sy = v => 330 - (v - lo) / (hi - lo || 1) * 250, n = Math.round(days * ease(seg(p, 0, .85)))
  return <Stage label="stop rule EV" draw={ctx => { dustLine(ctx, sim.A.slice(0, n).map((v, i) => [sx(i), sy(v)]), { seed: 2, per: 3, color: LOSS, mul: .8 }); if (st.stop2) dustLine(ctx, sim.B.slice(0, n).map((v, i) => [sx(i), sy(v)]), { seed: 3, per: 4, color: GOLD }) }}>
    <line x1={X0} x2={X1} y1={sy(0)} y2={sy(0)} stroke="#fff" strokeOpacity=".25" />
    <T x={X1} y={sy(sim.A[days - 1]) + 20} a="end" s={{ fill: LOSS }}>{ru() ? 'торгую до конца дня' : 'trade until the day ends'}</T>
    {st.stop2 && <T x={X1} y={sy(sim.B[days - 1]) - 10} a="end" c="gold">{ru() ? 'стоп после 2 стопов' : 'stop after 2 losses'}</T>}
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? `${days} торговых дней: правило остановки отрезает самые плохие сделки` : `${days} trading days: a stop rule cuts the worst trades`}</T>
    {!st.stop2 && <T x={W / 2} y={372} c="fib">{ru() ? 'включи правило справа' : 'turn the rule on'}</T>}
  </Stage>
}

const S_Map = ({ p }) => <MindMap p={p} center={L('Дисциплина', 'Discipline')} formula={L('Правила решают заранее — эмоции не решают ничего', 'Rules decide in advance — emotions decide nothing')} nodes={[
  { k: L('Понимать', 'Understand'), at: [140, 96], c: BLUE, sub: [L('Потери ×2 больнее', 'Losses hurt ×2'), L('Эмоции = датчик', 'Emotions = a gauge'), L('Спираль тилта', 'The tilt spiral')] },
  { k: L('Деньги', 'Money'), at: [500, 96], c: GOLD, sub: [L('Бюджет на аккаунты', 'Account budget'), L('Пауза после слива', 'Pause after a blow-up'), L('Порог = тот же план', 'Threshold = same plan')] },
  { k: L('Остановка', 'Stopping'), at: [320, 322], c: LOSS, sub: [L('Лимит потерь', 'Loss limit'), L('Лимит сделок', 'Trade limit'), L('Время', 'Time'), L('Протокол тилта', 'Tilt protocol')] }]} />

export const PSYCH = { code: '6', name: L('Психология и дисциплина', 'Psychology and discipline'),
  idea: L('Система даёт перевес, но забирает его человек. Большинство счетов сливается не из-за плохой системы, а из-за того, что происходит в голове после стопа, перед выплатой и в момент «купить ещё один аккаунт». Психология в трейдинге — это не мотивация, а набор правил, которые решают за тебя, когда эмоции уже не дают решать.', 'The system provides the edge; the human takes it — or doesn\'t. Most accounts blow up not from a bad system but from what happens in the head after a stop, before a payout, and at the moment of "buy one more account". Trading psychology isn\'t motivation — it\'s a set of rules that decide for you when emotions no longer let you.'),
  formula: [[L('Понимать', 'Understand'), L('как мозг искажает риск', 'how the brain skews risk')], [L('Правила', 'Rules'), L('решают заранее', 'decide in advance')], [L('Остановка', 'Stopping'), L('выключить компьютер вовремя', 'switch off in time')]],
  shared: [
    { sec: L('Главный убийца', 'The main killer'), t: L('Где теряется перевес', 'Where the edge leaks'), d: L('Система в плюсе, трейдер в минусе: утечки исполнения.', 'The system is green, the trader red: execution leaks.'), C: S_Fall,
      body: [P('Вспомни урок 0: ==EV системы живёт только в сделках по плану==. Каждая эмоциональная ошибка — сдвинутый стоп, ранний выход, отыгрыш, пересайз, пропуск сетапа — ==отрезает кусок перевеса==. Пять маленьких утечек легко превращают +0.10R в минус.', 'Recall lesson 0: ==system EV lives only in on-plan trades==. Every emotional mistake — moved stop, early exit, revenge, oversize, skipped setup — ==cuts a piece off the edge==. Five small leaks easily turn +0.10R into a loss.'),
        P('Поэтому психология — ==главный убийца в трейдинге==. Не потому что трейдеры «слабые», а потому что ==мозг устроен против вероятностного мышления==: он реагирует на каждую сделку, а деньги делаются на сотнях.', 'That\'s why psychology is ==the main killer in trading==. Not because traders are "weak", but because ==the brain is built against probabilistic thinking==: it reacts to every trade, while money is made over hundreds.'),
        P('Профессиональный подход — ==не «работать над собой» абстрактно, а мерить утечки в журнале==: отмечать сделки вне плана, считать их EV отдельно и закрывать самые дорогие правилами.', 'The professional approach is ==not abstract "self-work" but measuring leaks in the journal==: tag off-plan trades, compute their EV separately, and close the costliest ones with rules.')],
      key: L('Психология — это измеримые утечки EV, а не настроение.', 'Psychology is measurable EV leaks, not mood.') },
    { t: L('Мозг против вероятностей', 'The brain against probability'), d: L('Потеря ощущается примерно вдвое сильнее прибыли.', 'A loss feels about twice as strong as a gain.'), C: S_Value,
      body: [P('Канеман и Тверски показали: ==потеря ощущается примерно в 2 раза сильнее такой же прибыли== (неприятие потерь). Минус $100 болит сильнее, чем радует плюс $100.', 'Kahneman and Tversky showed ==a loss feels about twice as strong as an equal gain== (loss aversion). Losing $100 hurts more than winning $100 pleases.'),
        P('Отсюда ==эффект диспозиции==: прибыль хочется зафиксировать раньше («пока не забрали»), а убыток — передержать или ==сдвинуть стоп== («вдруг вернётся»). В итоге плюсы режутся, минусы растут — ==RR системы ломается==.', 'Hence ==the disposition effect==: you want to bank profits early ("before it\'s gone") and hold or ==move the stop== on losers ("it may come back"). Winners get cut, losers grow — ==the system\'s RR breaks==.'),
        P('Решение не в том, чтобы «не чувствовать», а в том, чтобы ==стоп и тейк стояли до входа== и не трогались. Ты убираешь решение из момента, где мозг ошибается системно.', 'The fix is not to "feel nothing" but to ==set stop and target before entry== and leave them. You remove the decision from the moment where the brain errs systematically.')],
      key: L('Стоп и тейк ставятся до входа и не трогаются.', 'Stop and target are set before entry and left alone.') },
    { t: L('Эмоции — датчик, а не сигнал', 'Emotions are a gauge, not a signal'), d: L('Качество решений падает задолго до тилта.', 'Decision quality falls well before tilt.'), C: S_Arousal,
      body: [P('Связь напряжения и качества решений похожа на ==перевёрнутую U== (закон Йеркса–Додсона, упрощённо): при скуке ты невнимателен, в рабочем состоянии — лучше всего, а при сильном возбуждении ==решения портятся задолго до явного тилта==.', 'The link between arousal and decision quality looks like ==an inverted U== (the Yerkes–Dodson law, simplified): bored, you\'re careless; in a working state, you\'re best; highly aroused, ==decisions degrade well before obvious tilt==.'),
        P('Профессионал использует эмоции ==как датчик состояния==, а не как сигнал на вход. «Чувствую, что сейчас пойдёт вверх» — не аргумент. «Чувствую спешку и злость» — ==аргумент уменьшить риск или остановиться==.', 'A pro uses emotions ==as a state gauge==, not an entry signal. "I feel it\'ll go up" is no argument. "I feel rushed and angry" is ==an argument to cut risk or stop==.'),
        P('Практика: перед сессией и после каждой сделки ставь себе оценку состояния ==1–5==. В журнале через месяц увидишь, при каком состоянии твой EV отрицательный.', 'Practice: before the session and after each trade rate your state ==1–5==. In a month the journal shows at which state your EV turns negative.')],
      key: L('Эмоция говорит о тебе, а не о рынке.', 'An emotion tells you about yourself, not the market.') },
    { sec: L('Тилт и отыгрыш', 'Tilt and revenge'), t: L('Анатомия тилта', 'Anatomy of tilt'), d: L('Стоп → злость → «верну» → вход вне плана → больше размер → больше стоп.', 'Stop → anger → "win it back" → off-plan entry → bigger size → bigger stop.'), C: S_Spiral,
      body: [P('Тилт почти всегда начинается одинаково: ==стоп, который кажется несправедливым==. Дальше мысль «надо вернуть», вход ==без сетапа и с большим размером==, и следующий стоп уже больше первого. Каждый круг спирали дороже.', 'Tilt almost always starts the same way: ==a stop that feels unfair==. Then "I must win it back", an entry ==without a setup and at bigger size==, and the next stop is bigger than the first. Each loop costs more.'),
        P('Главная ловушка — ==цель меняется==: ты торгуешь уже не систему, а свою потерю. Рынок не знает о твоём минусе и ничего тебе не должен.', 'The core trap: ==the goal changes==. You\'re no longer trading the system but your loss. The market doesn\'t know about your loss and owes you nothing.'),
        P('Тилт видно ==по поведению раньше, чем по P&L==: клики быстрее, сделки чаще, размер больше, стоп дальше. Эти признаки и нужно ловить.', 'Tilt shows ==in behaviour before P&L==: faster clicks, more trades, bigger size, wider stop. Those are the signs to catch.')],
      key: L('Ты торгуешь систему или свою потерю?', 'Are you trading the system or your loss?') },
    { t: L('Цена отыгрыша', 'The price of revenge'), d: L('Одна система, два трейдера. Подвигай, как часто случается отыгрыш.', 'One system, two traders. Move how often revenge happens.'), C: S_Revenge, ctl: true,
      body: [P('Симуляция: одна и та же система 55% при 1:1. Второй трейдер ==после стопа иногда отыгрывается==: двойной размер и вход вне плана (винрейт 42%). Подвигай частоту.', 'Simulation: the same 55% / 1:1 system. The second trader ==sometimes revenges after a stop==: double size and an off-plan entry (42%). Move the frequency.'),
        P('Даже при редком отыгрыше ==просадка растёт непропорционально==: двойной размер приходится ровно на худшие моменты. А при частом — ==плюсовая система уходит в минус==.', 'Even rare revenge makes ==drawdown grow disproportionately==: double size lands exactly on the worst moments. Frequent revenge ==turns a winning system into a loser==.'),
        P('В пропе это ещё опаснее: один отыгрыш ==пробивает DLL или макс. просадку== — и аккаунт потерян не из-за системы, а из-за одной сделки.', 'In prop it\'s worse: one revenge trade ==breaks the DLL or max drawdown== — and the account is lost not to the system but to one trade.')],
      key: L('Отыгрыш бьёт в самый худший момент — двойным размером.', 'Revenge hits at the worst moment — at double size.') },
    { t: L('Протокол выхода из тилта', 'The tilt exit protocol'), d: L('Пять шагов, написанных заранее.', 'Five steps written in advance.'), C: S_Exit,
      body: [P('В тилте ==нельзя полагаться на силу воли== — она уже отключена. Поэтому протокол пишется заранее, в спокойном состоянии, и выполняется механически.', 'In tilt ==you can\'t rely on willpower== — it\'s already off. So the protocol is written in advance, while calm, and executed mechanically.'),
        P('Ключевой шаг — ==физический разрыв==: закрыть терминал и встать из-за стола. Пятнадцать минут без графика снижают напряжение лучше любого самоубеждения.', 'The key step is ==a physical break==: close the terminal and leave the desk. Fifteen minutes away from the chart lower arousal better than any self-talk.'),
        P('Обязательно ==записать эпизод в журнал==: что случилось, что почувствовал, что хотел сделать. Через месяц ты увидишь ==свои триггеры==: время, тип стопа, состояние до сессии.', 'Always ==log the episode in the journal==: what happened, what you felt, what you wanted to do. In a month you\'ll see ==your triggers==: time, type of stop, pre-session state.')],
      key: L('Протокол пишется спокойным, выполняется механически.', 'Written calm, executed mechanically.') },
    { sec: L('Покупки аккаунтов', 'Account purchases'), t: L('Импульсивные покупки аккаунтов', 'Impulsive account purchases'), d: L('Купить сразу после слива — это отыгрыш деньгами. Подвигай частоту.', 'Buying right after a blow-up is revenge with money. Move the frequency.'), C: S_Rebuy, ctl: true,
      body: [P('Слил аккаунт — и через пять минут покупаешь новый. Это ==тот же тилт, только в другой валюте==: цель — вернуть потерю, а не торговать систему. И торгуешь ты новый аккаунт ==в том же состоянии==, в котором слил старый.', 'Blew an account — and five minutes later you buy a new one. It\'s ==the same tilt in another currency==: the goal is to win back the loss, not trade the system. And you trade the new account ==in the same state== that blew the old one.'),
        P('Работает ==ловушка невозвратных затрат==: «я уже потратил $600, надо отбить». Но потраченное не вернуть, а каждая новая покупка — ==новая ставка со своим EV==. При торговле в тилте этот EV отрицательный.', 'This is ==the sunk-cost trap==: "I\'ve spent $600, I must win it back". But spent money is gone, and each purchase is ==a new bet with its own EV==. Traded on tilt, that EV is negative.'),
        P('Подвигай число импульсивных покупок: ==расход растёт линейно, а цена одного прохождения — в разы==. Деньги уходят не на рынок, а на эмоцию.', 'Move the number of impulse buys: ==spending grows linearly and the cost per pass multiplies==. The money goes not to the market but to an emotion.')],
      key: L('Каждая покупка — ставка со своим EV. В тилте он отрицательный.', 'Every purchase is a bet with its own EV. On tilt it\'s negative.') },
    { t: L('Правила покупки аккаунтов', 'Rules for buying accounts'), d: L('Бюджет, пауза, расчёт, план сайзинга, лимит.', 'Budget, pause, calculation, sizing plan, cap.'), C: S_Buy,
      body: [P('Покупка аккаунта — ==бизнес-решение, а не реакция==. Поэтому у неё тоже есть плейбук: ==месячный бюджет==, после которого покупок нет до следующего месяца, и ==пауза 24–48 часов после слива==.', 'Buying an account is ==a business decision, not a reaction==. So it has a playbook too: ==a monthly budget== after which there are no buys until next month, and ==a 24–48 hour pause after a blow-up==.'),
        P('Перед покупкой — ==расчёт в Симуляторе== (EV prop > 0 для этой фирмы и размера) и ==готовый план сайзинга== под её DD и DLL. Если плана нет — покупать рано.', 'Before buying — ==a Simulator run== (EV prop > 0 for this firm and size) and ==a ready sizing plan== for its DD and DLL. No plan — too early to buy.'),
        P('И честный сигнал: если ты ==не можешь остановиться и покупаешь вопреки своим правилам== — это уже не про трейдинг. Сделай паузу и поговори с кем-то, кому доверяешь.', 'And an honest signal: if you ==can\'t stop and keep buying against your own rules== — this is no longer about trading. Pause and talk to someone you trust.')],
      key: L('Покупка аккаунта — по плану и бюджету, никогда после слива.', 'Buy accounts by plan and budget, never right after a blow-up.') },
    { sec: L('Порог выплаты', 'The payout threshold'), t: L('Поведение у порога выплаты', 'Behaviour near the payout threshold'), d: L('Замер, дожим или план: у порога трейдер меняется.', 'Freeze, press or plan: near the threshold the trader changes.'), C: S_Threshold,
      body: [P('Чем ближе цель, тем сильнее она давит — это ==эффект градиента цели==. У порога выплаты трейдеры ведут себя тремя способами. ==Замер==: страх потерять почти заработанное, пропуск сетапов, ранние выходы.', 'The closer the goal, the harder it pulls — ==the goal-gradient effect==. Near the payout threshold traders behave three ways. ==Freeze==: fear of losing what\'s almost earned, skipped setups, early exits.'),
        P('==Дожим==: «осталось чуть-чуть», размер больше, сделки вне плана — и одна такая сделка ==отбрасывает далеко от порога или ломает DLL==. ==По плану==: тот же размер, те же сетапы, порог — просто ещё одна точка на кривой.', '==Press==: "just a little left", bigger size, off-plan trades — and one such trade ==throws you far back or breaks the DLL==. ==On plan==: same size, same plays; the threshold is just another point on the curve.'),
        P('Рынок не знает, что у тебя порог. ==Вероятности сделок не меняются== от того, сколько тебе осталось до выплаты, — меняешься только ты.', 'The market doesn\'t know about your threshold. ==Trade odds don\'t change== with how close you are to a payout — only you do.')],
      key: L('Порог меняет тебя, но не вероятности. Торгуй систему.', 'The threshold changes you, not the odds. Trade the system.') },
    { t: L('Правильное поведение у порога', 'The right behaviour near the threshold'), d: L('Посчитать остаток в R, не повышать размер, не менять плейбук.', 'Count what\'s left in R, don\'t raise size, don\'t change the playbook.'), C: S_Near,
      body: [P('Переведи остаток в R: «==до выплаты 3R== — это 3–6 сделок». Так порог перестаёт быть «одной сделкой до денег» и становится обычной частью серии.', 'Convert what\'s left into R: "==3R to payout== means 3–6 trades". The threshold stops being "one trade from the money" and becomes a normal part of the series.'),
        P('Размер у порога ==не растёт==. Наоборот, Симулятор (alpha) часто ==снижает риск==, чтобы один стоп не ломал DLL и правила консистентности. Проверь, какую долю прибыли может давать один день по правилам фирмы.', 'Size ==doesn\'t grow== near the threshold. If anything the Simulator (alpha) often ==lowers risk== so one stop doesn\'t break the DLL or consistency rules. Check what share of profit one day may give under the firm\'s rules.'),
        P('После выплаты — ловушка ==«денег казино»==: на радостях риск растёт, «это уже не мои деньги». Следующий цикл торгуется ==тем же процессом==, что и предыдущий.', 'After a payout comes the =="house money" trap==: in celebration risk rises, "it\'s not really my money". The next cycle is traded with ==the same process== as the last.')],
      key: L('До и после выплаты — один и тот же процесс.', 'Before and after a payout — the same process.') },
    { sec: L('Правила остановки', 'Stop rules'), t: L('Когда выключить компьютер', 'When to switch off the computer'), d: L('Правило остановки решает за тебя, когда ты уже не можешь.', 'A stop rule decides for you when you no longer can.'), C: S_Day,
      body: [P('Самые дорогие сделки дня обычно ==после двух-трёх стопов подряд==: состояние уже испорчено, а желание вернуть максимальное. Правило остановки ==отрезает именно их==.', 'The costliest trades of the day usually come ==after two or three stops in a row==: your state is spoiled and the urge to win back is at its peak. A stop rule ==cuts exactly those==.'),
        P('Важно, что правило ==срабатывает автоматически==: «2 стопа подряд — компьютер выключен». Не «посмотрю по ситуации», не «ещё одну, и всё». Обсуждать правило в моменте — ==уже нарушение==.', 'The rule must ==trigger automatically==: "2 stops in a row — computer off". Not "I\'ll see", not "one more and that\'s it". Negotiating the rule in the moment ==is already a breach==.'),
        P('Хороший трейдинговый день — ==это день по плану==, а не день в плюсе. Остановиться после двух стопов — это выполненная работа.', 'A good trading day is ==a day on plan==, not a green day. Stopping after two losses is work done.')],
      key: L('Правило остановки не обсуждается во время сессии.', 'A stop rule is not negotiable during the session.') },
    { t: L('Пять правил остановки', 'Five stop rules'), d: L('Лимит потерь, лимит сделок, время, фиксация плюса, эмоциональный стоп.', 'Loss limit, trade limit, time, locking a green day, emotional stop.'), C: S_Stops,
      body: [P('==Лимит потерь на день== (например, 2R или 2 стопа подряд) и ==лимит сделок== (например, 3) — основа. В пропе дневной лимит должен быть ==заметно меньше DLL фирмы==, чтобы до него ты не доходил никогда.', '==A daily loss limit== (e.g. 2R or 2 stops in a row) and ==a trade limit== (e.g. 3) are the base. In prop the daily limit must be ==well below the firm\'s DLL== so you never reach it.'),
        P('==Стоп по времени==: окно сессии закрылось — торговля закончена, даже если «вот-вот будет сетап». ==Фиксация плюса==: после хорошего дня — только A-сетапы или выход, чтобы не раздать прибыль.', '==A time stop==: the session window closed — trading is over, even if "a setup is coming". ==Locking a green day==: after a good day — only A setups or stop, so you don\'t give it back.'),
        P('==Эмоциональный стоп==: заметил признаки тилта — выход по протоколу, без обсуждения. Все пять правил ==записаны до сессии== — в плане дня.', '==An emotional stop==: noticed tilt signs — exit by the protocol, no debate. All five rules are ==written before the session== — in the day plan.')],
      key: L('Дневной лимит — заметно меньше DLL фирмы.', 'The daily limit sits well below the firm\'s DLL.') },
    { t: L('Правило остановки повышает EV', 'A stop rule raises EV'), d: L('Включи правило «2 стопа — стоп дня» и сравни кривые.', 'Turn on the "2 stops — day over" rule and compare the curves.'), C: S_StopEV, ctl: true,
      body: [P('Симуляция: 80 дней, до 6 сделок в день. После двух стопов подряд ==винрейт падает до 40%, а размер растёт на 40%== — так тилт выглядит в цифрах. Включи правило и сравни.', 'Simulation: 80 days, up to 6 trades a day. After two stops in a row ==win rate drops to 40% and size grows 40%== — tilt in numbers. Turn on the rule and compare.'),
        P('Правило не делает систему лучше — оно ==убирает сделки с отрицательным EV==, как фильтр из урока 5. Меньше сделок, но ==больше денег и меньше просадка==.', 'The rule doesn\'t make the system better — it ==removes negative-EV trades==, like the filters in lesson 5. Fewer trades, but ==more money and smaller drawdowns==.'),
        P('Проверь на своих данных: в журнале отфильтруй ==сделки после двух стопов подряд== и посмотри их EV. Почти у всех он хуже среднего.', 'Check your own data: filter the journal for ==trades after two stops in a row== and look at their EV. For almost everyone it\'s below average.')],
      key: L('Стоп-правило — это фильтр отрицательного EV.', 'A stop rule is a negative-EV filter.') },
    { t: L('Майндкарта: дисциплина', 'Mind map: discipline'), d: L('Понимать, деньги, остановка.', 'Understand, money, stopping.'), C: S_Map,
      body: [P('==Понимать==: потери больнее прибыли, эмоции — датчик состояния, тилт — спираль. ==Деньги==: бюджет и пауза для аккаунтов, тот же план у порога выплаты. ==Остановка==: лимиты, время и протокол тилта.', '==Understand==: losses hurt more than gains, emotions are a state gauge, tilt is a spiral. ==Money==: budget and pause for accounts, the same plan near a payout. ==Stopping==: limits, time and the tilt protocol.'),
        P('Общий принцип: ==все решения принимаются заранее, в спокойном состоянии==. Во время сессии ты только выполняешь — сетапы из плейбука и правила из плана.', 'The common principle: ==every decision is made in advance, while calm==. During the session you only execute — plays from the playbook and rules from the plan.')],
      key: L('Правила решают заранее — эмоции не решают ничего.', 'Rules decide in advance — emotions decide nothing.') },
  ] }
