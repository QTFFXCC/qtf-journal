import { useMemo } from 'react'
import { Stage, T, L, tx, ru, dustLine, dustBox, ease, seg, rng, gauss, fmt, Slider, MindMap, GOLD, WIN, LOSS, W, X0, X1 } from './lessonKit'

// Lesson 9 — honest backtesting.
const BLUE = '#8fb8ff', P = L

// ——— 1. backtest = fast sample ———
function S_Fast({ p }) {
  const rows = [[L('Лайв: 3 сделки в день', 'Live: 3 trades a day'), 34, '#fff', L('≈ 7 недель', '≈ 7 weeks')], [L('Бэктест: 30 сделок за вечер', 'Backtest: 30 trades an evening'), 4, GOLD, L('≈ 4 вечера', '≈ 4 evenings')]]
  return <Stage label="backtest speed" draw={ctx => rows.forEach(([, d, c], i) => { const t = ease(seg(p, i * .3, .6 + i * .3)); for (let k = 0; k < d * t; k++) dustBox(ctx, 80 + k * 12, 130 + i * 120, 8, 30, c, i * 50 + k, 1, 2) })}>
    {rows.map(([l, d, c, w], i) => <g key={i}><T x={80} y={118 + i * 120} a="start" c="tag" s={{ fill: c }}>{tx(l)}</T><T x={606} y={150 + i * 120} a="end" c="pt" s={{ fontSize: 15, fill: c, opacity: seg(p, i * .3 + .4, .7 + i * .3) }}>{tx(w)}</T></g>)}
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Бэктест — способ набрать 100 сделок за дни, а не за месяцы' : 'A backtest gets you 100 trades in days, not months'}</T>
    <T x={W / 2} y={370} c="fib">{ru() ? 'каждый столбик — один день / один вечер · цель — 100 сделок' : 'each bar is a day / an evening · goal — 100 trades'}</T>
  </Stage>
}

// ——— 2. what a backtest proves: EV funnel ———
const FUN = [[L('Бэктест «по красивым примерам»', 'Backtest "on nice examples"'), .45], [L('Честный бэктест', 'Honest backtest'), .2], [L('Форвард / демо', 'Forward / demo'), .15], [L('Лайв с твоим исполнением', 'Live with your execution'), .1]]
function S_Gap({ p }) {
  return <Stage label="backtest gap" draw={ctx => FUN.forEach(([, v], i) => { const t = ease(seg(p, i * .18, .35 + i * .18)); dustBox(ctx, 260, 90 + i * 64, v * 700 * t, 36, i ? (i === 3 ? WIN : GOLD) : LOSS, 10 + i, 1, 4) })}>
    {FUN.map(([l, v], i) => <g key={i} style={{ opacity: seg(p, i * .18, .3 + i * .18) }}><T x={248} y={112 + i * 64} a="end" c="tag" s={{ fill: '#fff' }}>{tx(l)}</T><T x={268 + v * 700} y={112 + i * 64} a="start" c="tag">EV {fmt(v, 2)}R</T></g>)}
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'EV тает на каждом шаге от бэктеста к лайву' : 'EV melts at every step from backtest to live'}</T>
    <T x={W / 2} y={370} c="fib">{ru() ? 'пример · бэктест показывает правила, а не тебя в реальной сделке' : 'example · a backtest shows the rules, not you in a real trade'}</T>
  </Stage>
}

// ——— 3. look-ahead ———
const LA = (() => { const r = rng(5), o = [[60, 210]]; for (let i = 1; i < 60; i++) o.push([60 + i * 9.2, o[i - 1][1] + gauss(r) * 9 + (i > 34 ? -2.4 : .6)]); return o })()
function S_Look({ p }) {
  const a = ease(seg(p, 0, .5)), b = seg(p, .5, 1), cut = 34
  return <Stage label="look-ahead" draw={ctx => { dustLine(ctx, LA.slice(0, Math.ceil(cut * a) + 1), { seed: 2, per: 4 }); dustLine(ctx, LA.slice(cut), { seed: 3, per: 3, mul: .25 + .75 * (1 - b) })
      if (b) dustBox(ctx, LA[cut][0] + 4, 60, 610 - LA[cut][0], 300, '#000', 9, b * 1.4, .6) }}>
    <line x1={LA[cut][0]} x2={LA[cut][0]} y1={60} y2={350} stroke={GOLD} strokeDasharray="3 4" />
    <T x={LA[cut][0] - 8} y={72} a="end" c="gold">{ru() ? 'сейчас' : 'now'}</T>
    <T x={(LA[cut][0] + 610) / 2} y={200} c="tag" s={{ opacity: 1 - b * .3 }}>{b > .5 ? (ru() ? 'будущее скрыто: решай как в лайве' : 'future hidden: decide as if live') : (ru() ? 'видишь будущее — «очевидный» вход' : 'you see the future — an "obvious" entry')}</T>
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Подглядывание вперёд: правая сторона графика должна быть закрыта' : 'Look-ahead: the right side of the chart must be hidden'}</T>
    <T x={W / 2} y={376} c="fib">{ru() ? 'replay бар за баром — только так' : 'bar-by-bar replay — the only way'}</T>
  </Stage>
}

// ——— 4. cherry-picking ———
function S_Cherry({ p }) {
  const pts = useMemo(() => { const r = rng(17); return Array.from({ length: 80 }, (_, i) => { const win = r() < .52; return { x: 70 + (i % 16) * 34, y: 100 + Math.floor(i / 16) * 44, win, pick: win ? r() < .55 : r() < .12 } }) }, [])
  const all = pts.filter(q => q.win).length / pts.length, pk = pts.filter(q => q.pick), wp = pk.filter(q => q.win).length / pk.length, b = seg(p, .45, .9)
  return <Stage label="cherry-picking" draw={ctx => pts.forEach((q, i) => { const t = seg(p, i * .004, .3 + i * .004); if (!t) return; const dim = b && !q.pick; dustBox(ctx, q.x - 8, q.y - 8, 16, 16, q.win ? WIN : LOSS, 10 + i, dim ? .2 : 1.2, 2)
      if (b && q.pick) dustBox(ctx, q.x - 11, q.y - 11, 22, 2, GOLD, 200 + i, b * 1.5, 1) })}>
    <T x={W / 2} y={344} c="tag">{ru() ? `все случаи сетапа: винрейт ${Math.round(all * 100)}%` : `every occurrence: win rate ${Math.round(all * 100)}%`}</T>
    {b > 0 && <T x={W / 2} y={364} c="gold" s={{ opacity: b }}>{ru() ? `только «красивые» примеры: винрейт ${Math.round(wp * 100)}%` : `only "nice" examples: win rate ${Math.round(wp * 100)}%`}</T>}
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Выбор удобных примеров: глаз находит победы и пропускает стопы' : 'Cherry-picking: the eye finds the wins and skips the stops'}</T>
  </Stage>
}

// ——— 5. overfitting ———
function S_Overfit({ p, st, set, part }) {
  const k = st.btk, is = .1 + k * .045, oos = .1 + Math.min(k, 2) * .03 - Math.max(0, k - 2) * .045
  const N = 120, sx = i => X0 + (X1 - X0) * i / (N * 1.6), curve = useMemo(() => { const r = rng(4), o = [0]; for (let i = 0; i < N * 1.6; i++) { const ev = i < N ? is : oos; o.push(o[i] + (r() < .5 + ev / 2 ? 1 : -1)) } return o }, [is, oos])
  if (part === 'ctl') return <div className="ls-ctl">
    <Slider label={ru() ? 'Добавлено правил и фильтров' : 'Rules and filters added'} value={k} min={0} max={8} onChange={v => set({ btk: v })} />
    <div className="ls-out"><span>{ru() ? 'на истории' : 'in-sample'} <b className="pos">{fmt(is, 2)}R</b></span><span>{ru() ? 'на новых данных' : 'out-of-sample'} <b className={oos > 0 ? 'pos' : 'neg'}>{fmt(oos, 2)}R</b></span>
      <small>{ru() ? 'Первые 1–2 фильтра с логикой помогают. Дальше каждое правило подгоняется под шум истории — и на новых данных ломается.' : 'The first 1–2 reasoned filters help. Beyond that each rule fits historical noise — and breaks on new data.'}</small></div></div>
  const lo = Math.min(...curve), hi = Math.max(...curve), sy = v => 320 - (v - lo) / (hi - lo || 1) * 240, n = Math.round(curve.length * ease(seg(p, 0, .9)))
  return <Stage label="overfitting" draw={ctx => { dustLine(ctx, curve.slice(0, Math.min(n, N + 1)).map((v, i) => [sx(i), sy(v)]), { seed: 2, per: 4, color: GOLD }); if (n > N) dustLine(ctx, curve.slice(N, n).map((v, i) => [sx(i + N), sy(v)]), { seed: 3, per: 4, color: oos > 0 ? WIN : LOSS }) }}>
    <line x1={sx(N)} x2={sx(N)} y1={70} y2={330} stroke="#fff" strokeOpacity=".4" strokeDasharray="3 4" />
    <T x={sx(N / 2)} y={350} c="gold">{ru() ? 'история (разработка)' : 'history (in-sample)'}</T><T x={sx(N * 1.3)} y={350} c="tag">{ru() ? 'новые данные' : 'new data'}</T>
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Подгонка: чем больше правил, тем лучше история и хуже будущее' : 'Overfitting: more rules, better history, worse future'}</T>
  </Stage>
}

// ——— 6. protocol checklist ———
const PROTO = [[L('1. Правила зафиксированы до теста', '1. Rules fixed before the test'), L('карточка в Playbook заполнена — по ходу не меняем', 'the Playbook card is filled — no changes mid-test')], [L('2. Период подряд, все дни', '2. A continuous period, every day'), L('не выбираем «интересные» дни', 'no picking "interesting" days')], [L('3. Replay бар за баром', '3. Bar-by-bar replay'), L('правая сторона закрыта, решение — в моменте', 'the right side hidden, decide in the moment')], [L('4. Каждая сделка в журнал', '4. Every trade into the journal'), L('время, код, вход/стоп/цель, R, MAE/MFE, скрин', 'time, code, entry/stop/target, R, MAE/MFE, shot')], [L('5. Пропуски тоже пишем', '5. Log misses too'), L('был сетап, но не взял — отдельная пометка', 'a setup you didn\'t take — its own tag')], [L('6. 70% — разработка, 30% — проверка', '6. 70% development, 30% check'), L('последний кусок истории не трогаем до финала', 'the last slice of history stays untouched until the end')]]
function S_Proto({ p }) {
  const y0 = 80, rh = 46
  return <Stage label="protocol" draw={ctx => PROTO.forEach((_, i) => { const t = seg(p, .08 + i * .12, .2 + i * .12); dustBox(ctx, 90, y0 + i * rh - 10, 16, 16, t >= 1 ? GOLD : '#555', 10 + i, t >= 1 ? 1.6 : .6, 1.3) })}>
    {PROTO.map(([a, b], i) => <g key={i}><T x={120} y={y0 + i * rh + 3} a="start" c="tag" s={{ fill: '#fff', fontSize: 13 }}>{tx(a)}</T><T x={120} y={y0 + i * rh + 19} a="start" c="fib">{tx(b)}</T></g>)}
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Протокол честного бэктеста' : 'The honest backtest protocol'}</T>
  </Stage>
}

// ——— 7. how many trades ———
function S_N({ p, st }) {
  const pw = st.wr / 100, sd = Math.sqrt(pw * (1 - pw)), sx = n => 80 + Math.log(n / 10) / Math.log(100) * 500, sy = v => 210 - v * 450, a = ease(seg(p, 0, .7))
  const up = [], dn = []; for (let n = 10; n <= 1000 * Math.pow(100, a - 1) * 1 + 0; n *= 1.08) { up.push([sx(n), sy(1.96 * sd / Math.sqrt(n))]); dn.push([sx(n), sy(-1.96 * sd / Math.sqrt(n))]) }
  return <Stage label="sample size" draw={ctx => { dustLine(ctx, up, { seed: 2, per: 3, color: GOLD }); dustLine(ctx, dn, { seed: 3, per: 3, color: GOLD }) }}>
    <line x1={80} x2={580} y1={210} y2={210} stroke="#fff" strokeOpacity=".3" />
    {[[30, LOSS, L('мало', 'too few')], [100, GOLD, L('минимум', 'minimum')], [300, WIN, L('уверенно', 'confident')]].map(([n, c, l]) => <g key={n} style={{ opacity: seg(p, .5, .9) }}><line x1={sx(n)} x2={sx(n)} y1={80} y2={340} stroke={c} strokeOpacity=".5" strokeDasharray="2 4" /><T x={sx(n)} y={74} s={{ fill: c, fontSize: 12 }}>{n} · {tx(l)}</T><T x={sx(n)} y={356} c="fib">±{(1.96 * sd / Math.sqrt(n) * 100).toFixed(0)}%</T></g>)}
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Вилка винрейта сужается как 1/√N: минимум 100 сделок на сетап' : 'The win-rate range narrows as 1/√N: at least 100 trades per play'}</T>
    <T x={W / 2} y={384} c="fib">{ru() ? `ошибка оценки винрейта ${st.wr}% при разном числе сделок` : `error of a ${st.wr}% win rate at different sample sizes`}</T>
  </Stage>
}

// ——— 8. backtest vs live in the journal ———
const CMP = [['T1+M1', .24, .16], ['T2', .22, .2], ['T3+M2', .4, .05]]
function S_Journal({ p }) {
  const sy = v => 290 - v * 500
  return <Stage label="backtest vs live" draw={ctx => CMP.forEach(([, b, l], i) => { const t = ease(seg(p, i * .2, .45 + i * .2)), x = 110 + i * 170; dustBox(ctx, x, sy(b * t), 50, b * 500 * t, BLUE, 10 + i, 1, 4); dustBox(ctx, x + 60, sy(l * t), 50, l * 500 * t, GOLD, 20 + i, 1, 4) })}>
    <line x1={90} x2={600} y1={290} y2={290} stroke="#fff" strokeOpacity=".3" />
    {CMP.map(([c, b, l], i) => { const x = 110 + i * 170; return <g key={i} style={{ opacity: seg(p, i * .2 + .2, .5 + i * .2) }}><T x={x + 55} y={312} c="tag" s={{ fill: '#fff' }}>{c}</T><T x={x + 25} y={sy(b) - 8} c="fib">{fmt(b, 2)}</T><T x={x + 85} y={sy(l) - 8} c="fib">{fmt(l, 2)}</T>
      {b - l > .2 && <T x={x + 55} y={340} s={{ fill: LOSS, fontSize: 11.5 }}>{ru() ? 'разрыв — исполнение' : 'gap — execution'}</T>}</g> })}
    <T x={110} y={80} a="start" s={{ fill: BLUE }}>{ru() ? '■ бэктест' : '■ backtest'}</T><T x={200} y={80} a="start" c="gold">{ru() ? '■ лайв' : '■ live'}</T>
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'В журнале: тот же код сетапа — сравни EV бэктеста и лайва' : 'In the journal: same setup code — compare backtest and live EV'}</T>
    <T x={W / 2} y={376} c="fib">{ru() ? 'EV в R на сделку · пример' : 'EV in R per trade · example'}</T>
  </Stage>
}

const S_Map = ({ p }) => <MindMap p={p} center={L('Бэктест', 'Backtest')} formula={L('Честные правила × честные данные × выборка 100+', 'Honest rules × honest data × 100+ sample')} nodes={[
  { k: L('Зачем', 'Why'), at: [140, 96], c: BLUE, sub: [L('Быстрая выборка', 'A fast sample'), L('Проверка правил', 'Tests the rules'), L('Не проверяет тебя', 'Doesn\'t test you')] },
  { k: L('Ошибки', 'Pitfalls'), at: [500, 96], c: LOSS, sub: [L('Подглядывание', 'Look-ahead'), L('Удобные примеры', 'Cherry-picking'), L('Подгонка', 'Overfitting')] },
  { k: L('Как', 'How'), at: [320, 322], c: GOLD, sub: [L('Правила до теста', 'Rules first'), L('Replay, все дни', 'Replay, all days'), L('70/30', '70/30'), L('В журнал', 'Into the journal')] }]} />

export const BACKTEST = { code: '9', name: L('Бэктест', 'Backtesting'),
  idea: L('Бэктест — способ быстро набрать выборку и проверить, есть ли у правил перевес. Но он легко врёт: подглядывание вперёд, выбор удобных примеров и подгонка рисуют перевес, которого нет. Честный бэктест — это протокол, а не листание графика.', 'A backtest is a fast way to build a sample and check whether rules have an edge. But it lies easily: look-ahead, cherry-picking and overfitting paint an edge that isn\'t there. An honest backtest is a protocol, not scrolling a chart.'),
  formula: [[L('Зачем', 'Why'), L('выборка за дни', 'a sample in days')], [L('Ошибки', 'Pitfalls'), L('подглядывание · примеры · подгонка', 'look-ahead · cherry-picking · overfit')], [L('Протокол', 'Protocol'), L('replay · все дни · 70/30', 'replay · all days · 70/30')]],
  shared: [
    { sec: L('Зачем', 'Why'), t: L('Бэктест — быстрая выборка', 'Backtest — a fast sample'), d: L('100 сделок за несколько вечеров вместо двух месяцев лайва.', '100 trades in a few evenings instead of two months live.'), C: S_Fast,
      body: [P('Из урока 4: по 30 сделкам винрейт ==ничего не говорит==, нужно 100+. В лайве при 2–3 сделках в день это ==два-три месяца==. Бэктест даёт ту же выборку ==за несколько вечеров==.', 'From lesson 4: 30 trades ==say nothing== about win rate; you need 100+. Live at 2–3 trades a day that\'s ==two or three months==. A backtest gets the same sample ==in a few evenings==.'),
        P('Поэтому любой новый сетап сначала идёт ==в бэктест, а не в рынок==, а любое изменение плейбука (урок 5) проверяется ==бэктестом на 50–100 сделках==.', 'So every new setup goes ==to backtest first, not the market==, and every playbook change (lesson 5) is checked ==by a 50–100 trade backtest==.'),
        P('Ещё бонус: бэктест ==тренирует глаз== — сотни раз увидев сетап, ты начинаешь узнавать его в лайве быстрее и спокойнее.', 'A bonus: backtesting ==trains the eye== — after seeing a setup hundreds of times you recognise it live faster and calmer.')],
      key: L('Новая идея → бэктест → только потом рынок.', 'New idea → backtest → only then the market.') },
    { t: L('Что бэктест доказывает, а что нет', 'What a backtest proves and what it doesn\'t'), d: L('EV тает от «красивых примеров» до лайва.', 'EV melts from "nice examples" to live.'), C: S_Gap,
      body: [P('Честный бэктест доказывает одно: ==у правил был перевес на истории==. Он ==не доказывает==, что ты исполнишь их в лайве: там есть страх, спешка, проскальзывание и пропущенные сетапы.', 'An honest backtest proves one thing: ==the rules had an edge on history==. It ==doesn\'t prove== you\'ll execute them live: there\'s fear, rush, slippage and missed setups.'),
        P('Поэтому ==ожидай, что лайв будет хуже бэктеста==. Нормальный путь: бэктест → ==форвард-тест== (демо или минимальный размер в реальном времени) → лайв.', 'So ==expect live to be worse than the backtest==. The normal path: backtest → ==forward test== (demo or minimum size in real time) → live.'),
        P('Если бэктест показывает EV +0.4R и больше — ==скорее всего это ошибка в бэктесте==, а не Грааль. Проверь его на три ошибки из следующих шагов.', 'If a backtest shows EV of +0.4R or more — ==it\'s most likely a backtest error==, not the Grail. Check it for the three errors in the next steps.')],
      key: L('Бэктест проверяет правила, а не тебя. Лайв будет хуже.', 'A backtest tests the rules, not you. Live will be worse.') },
    { sec: L('Ошибки', 'Pitfalls'), t: L('Подглядывание вперёд', 'Look-ahead'), d: L('Видишь будущее — вход кажется очевидным. Закрой правую сторону.', 'See the future and the entry looks obvious. Hide the right side.'), C: S_Look,
      body: [P('Самая частая ошибка: смотришь на историю ==целиком== и видишь, куда цена пошла дальше. Вход в такой ситуации ==всегда кажется очевидным==, а стоп — «понятно, что не надо было брать».', 'The most common mistake: looking at history ==in full== and seeing where price went next. The entry ==always looks obvious==, and the stop — "clearly shouldn\'t have taken it".'),
        P('Решение — ==replay бар за баром== (в TradingView или платформе): правая сторона скрыта, ты двигаешь время вперёд и ==принимаешь решение до того, как увидишь результат==. Как в лайве.', 'The fix is ==bar-by-bar replay== (in TradingView or your platform): the right side is hidden, you step time forward and ==decide before seeing the outcome==. Like live.'),
        P('Подглядывание бывает и тоньше: ==правило, использующее данные, которых в момент входа ещё не было== (например, «хай дня», когда день не закончился). Каждое правило проверяй: ==известно ли это в момент входа?==', 'Look-ahead can be subtler: ==a rule using data not yet available at entry== (e.g. "the day\'s high" before the day ended). Check every rule: ==is this known at the moment of entry?==')],
      key: L('Решение принимается до того, как видишь результат.', 'Decide before you see the outcome.') },
    { t: L('Выбор удобных примеров', 'Cherry-picking'), d: L('Глаз находит красивые победы и пропускает стопы.', 'The eye finds pretty wins and skips the stops.'), C: S_Cherry,
      body: [P('Листая график, мозг ==цепляется за красивые примеры==: идеальные сетапы, которые сработали. Неудачные выглядят «не совсем как сетап» — и не записываются. Винрейт получается ==завышенным в разы==.', 'Scrolling a chart, the brain ==latches onto pretty examples==: perfect setups that worked. Failed ones look "not quite like the setup" — and go unrecorded. The win rate comes out ==inflated many times over==.'),
        P('Решение: ==период подряд и все случаи==. Берёшь, например, 3 месяца и проходишь ==каждый день==, записывая ==каждое появление сетапа== по бинарным правилам — и победы, и стопы.', 'The fix: ==a continuous period and every occurrence==. Take e.g. 3 months and go through ==every day==, logging ==every appearance of the setup== by binary rules — wins and stops alike.'),
        P('Именно поэтому правила должны быть бинарными (урок 5): размытое правило ==даёт мозгу свободу «не заметить» неудобный случай==.', 'That\'s exactly why rules must be binary (lesson 5): a vague rule ==gives the brain room to "not notice" an awkward case==.')],
      key: L('Все дни подряд, все случаи — и стопы тоже.', 'Every day in a row, every occurrence — stops included.') },
    { t: L('Подгонка под историю', 'Overfitting'), d: L('Больше правил — лучше история, хуже будущее. Подвигай число правил.', 'More rules — better history, worse future. Move the rule count.'), C: S_Overfit, ctl: true,
      body: [P('Каждое новое правило или фильтр ==улучшает результат на той истории, где ты его нашёл==. Но после пары разумных фильтров ты начинаешь ==подгонять правила под шум== — под случайности конкретного периода.', 'Every new rule or filter ==improves results on the history where you found it==. But after a couple of sensible filters you start ==fitting rules to noise== — to the quirks of that period.'),
        P('Защита — ==разделить данные==: на первых 70% периода разрабатываешь и улучшаешь правила, ==последние 30% не трогаешь== и прогоняешь один раз в конце. Если там перевес пропал — была подгонка.', 'The defence is ==splitting the data==: develop and refine rules on the first 70% of the period, ==leave the last 30% untouched== and run it once at the end. If the edge vanishes there — you overfit.'),
        P('Хорошее правило ==имеет логику== (почему обед хуже — меньше ликвидности) и ==мало параметров==. Правило вида «только вторник, 9:47–10:12, если вчера был красный день» — почти наверняка подгонка.', 'A good rule ==has a reason== (lunch is worse — less liquidity) and ==few parameters==. A rule like "Tuesdays only, 9:47–10:12, if yesterday was red" is almost surely overfit.')],
      key: L('Разрабатывай на 70%, проверяй на нетронутых 30%.', 'Develop on 70%, check on the untouched 30%.') },
    { sec: L('Как', 'How'), t: L('Протокол честного бэктеста', 'The honest backtest protocol'), d: L('Шесть шагов: правила, период, replay, журнал, пропуски, 70/30.', 'Six steps: rules, period, replay, journal, misses, 70/30.'), C: S_Proto,
      body: [P('Перед тестом ==карточка сетапа заполнена полностью==, и во время теста правила не меняются. Захотелось поменять — запиши идею и ==проверь её отдельным бэктестом потом==.', 'Before the test ==the play card is fully filled==, and rules don\'t change during the test. Want to change something — note the idea and ==test it in a separate backtest later==.'),
        P('Проходишь ==непрерывный период== в replay. Каждую сделку — ==в журнал на бэктест-аккаунт==: время, код, вход/стоп/цель, результат в R, ==MAE и MFE== (как далеко цена шла против и в твою сторону) и скрин.', 'Walk ==a continuous period== in replay. Log every trade ==to a backtest account in the journal==: time, code, entry/stop/target, result in R, ==MAE and MFE== (how far price went against you and for you) and a screenshot.'),
        P('Отдельно отмечай ==пропуски==: сетап был, но ты его не взял. Если пропусков много — правило либо размытое, либо сетап тебе не нравится, и это тоже информация.', 'Separately tag ==misses==: the setup was there but you didn\'t take it. Many misses mean the rule is vague or you dislike the setup — information too.')],
      key: L('Бэктест — это протокол, а не листание графика.', 'A backtest is a protocol, not chart scrolling.') },
    { t: L('Сколько сделок нужно', 'How many trades you need'), d: L('Вилка сужается как 1/√N: 30 — мало, 100 — минимум, 300 — уверенно.', 'The range narrows as 1/√N: 30 too few, 100 minimum, 300 confident.'), C: S_N,
      body: [P('Ошибка оценки винрейта — ==±1.96 × √(p(1−p)/N)==. При 55%: по 30 сделкам ==±18%==, по 100 — ±10%, по 300 — ±6%.', 'The win-rate error is ==±1.96 × √(p(1−p)/N)==. At 55%: over 30 trades ==±18%==, over 100 — ±10%, over 300 — ±6%.'),
        P('Практическое правило: ==минимум 100 сделок на каждый сетап== в бэктесте, прежде чем он попадает в плейбук, и ==300+, если перевес маленький== (EV около +0.05–0.1R).', 'Rule of thumb: ==at least 100 trades per play== in the backtest before it enters the playbook, and ==300+ if the edge is small== (EV around +0.05–0.1R).'),
        P('Если сетап редкий и 100 сделок не набирается — ==расширь период или рынки== (NQ + ES, золото + серебро), но правила оставь те же.', 'If a setup is rare and 100 trades won\'t come — ==widen the period or markets== (NQ + ES, gold + silver), but keep the same rules.')],
      key: L('100 сделок на сетап — минимум. Меньше — это анекдот.', '100 trades per play is the minimum. Fewer is an anecdote.') },
    { t: L('Бэктест в журнале', 'Backtests in the journal'), d: L('Бэктест-аккаунт, тот же код сетапа, сравнение с лайвом.', 'A backtest account, the same setup code, a comparison with live.'), C: S_Journal,
      body: [P('Заведи в журнале ==бэктест-аккаунт== (аккаунт с пометкой backtest). Его сделки ==не смешиваются с живыми==: в Trades и Analytics есть переключатель Live / Backtest / All.', 'Create a ==backtest account== in the journal (marked backtest). Its trades ==never mix with live ones==: Trades and Analytics have a Live / Backtest / All switch.'),
        P('Используй ==те же коды сетапов==, что и в лайве. Тогда можно сравнить EV одного сетапа ==в бэктесте и в лайве==. Разрыв между ними — это ==твоя утечка исполнения== (урок 6) по конкретному сетапу.', 'Use ==the same setup codes== as live. Then you can compare one play\'s EV ==in backtest and live==. The gap between them is ==your execution leak== (lesson 6) for that play.'),
        P('Маленький разрыв — норма. Большой (как у T3+M2 в примере) — значит, ==в лайве ты торгуешь этот сетап не так, как в бэктесте==: разбери скрины и найди разницу.', 'A small gap is normal. A big one (like T3+M2 in the example) means ==you trade that play live differently than in the backtest==: compare screenshots and find the difference.')],
      key: L('Разрыв EV бэктест − лайв = утечка исполнения.', 'Backtest − live EV gap = execution leak.') },
    { t: L('Майндкарта: бэктест', 'Mind map: backtesting'), d: L('Зачем, ошибки, как.', 'Why, pitfalls, how.'), C: S_Map,
      body: [P('==Зачем==: быстрая выборка и проверка правил — но не тебя. ==Ошибки==: подглядывание вперёд, удобные примеры, подгонка. ==Как==: правила до теста, replay всех дней, 70/30, каждая сделка в журнал.', '==Why==: a fast sample and a test of the rules — but not of you. ==Pitfalls==: look-ahead, cherry-picking, overfitting. ==How==: rules first, replay every day, 70/30, every trade into the journal.')],
      key: L('Честные правила × честные данные × 100+ сделок.', 'Honest rules × honest data × 100+ trades.') },
  ] }
