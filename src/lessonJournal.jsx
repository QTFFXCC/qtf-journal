import { useMemo } from 'react'
import { Stage, T, L, tx, ru, dustLine, dustBox, ease, seg, rng, gauss, fmt, MindMap, GOLD, WIN, LOSS, W } from './lessonKit'

// Lesson 10 — the journal and the review: what to record, which metrics matter, weekly / monthly review.
const BLUE = '#8fb8ff', P = L

// ——— 1. anatomy of a trade record ———
const FIELDS = [[L('Инструмент и аккаунт', 'Instrument & account'), 'NQ · Topstep 50K', 0], [L('Дата и время', 'Date & time'), '14.12 · 09:41 NY', 0], [L('Код сетапа', 'Setup code'), 'T1 + M2 + I1', 1], [L('Вход · стоп · цель', 'Entry · stop · target'), '21 412 · 21 398 · 21 440', 0], [L('Результат в R', 'Result in R'), '+2.0R', 1], [L('MAE · MFE', 'MAE · MFE'), '−0.4R · +2.3R', 0], [L('По плану?', 'On plan?'), L('да', 'yes'), 1], [L('Состояние / эмоция', 'State / emotion'), '4 / 5', 0], [L('Скриншоты', 'Screenshots'), L('вход + итог', 'entry + result'), 1], [L('Заметка', 'Note'), L('ждал закреп, не спешил', 'waited for the hold, no rush'), 0]]
function S_Record({ p }) {
  const y0 = 66, rh = 30
  return <Stage label="trade record" draw={ctx => FIELDS.forEach(([, , k], i) => { const t = seg(p, i * .08, .15 + i * .08); if (t) dustBox(ctx, 96, y0 + i * rh - 8, 4, 16, k ? GOLD : '#fff', 10 + i, t * 1.6, 1.4) })}>
    {FIELDS.map(([a, b, k], i) => <g key={i} style={{ opacity: seg(p, i * .08, .15 + i * .08) }}><T x={110} y={y0 + i * rh + 4} a="start" c="fib" s={{ fontSize: 11.5 }}>{tx(a)}</T><T x={300} y={y0 + i * rh + 4} a="start" c="tag" s={{ fill: k ? GOLD : '#fff', fontWeight: k ? 700 : 400 }}>{tx(b)}</T></g>)}
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Запись сделки: золотым — минимум, без которого статистики нет' : 'A trade record: gold — the minimum without which there are no stats'}</T>
  </Stage>
}

// ——— 2. field → analysis ———
const LINKS = [[L('Код сетапа', 'Setup code'), L('EV по сетапам → плейбук', 'EV by play → playbook')], [L('Время', 'Time'), L('EV по часам → окна', 'EV by hour → windows')], [L('По плану?', 'On plan?'), L('цена ошибок исполнения', 'cost of execution errors')], [L('MAE / MFE', 'MAE / MFE'), L('где ставить стоп и цель', 'where to put stop and target')], [L('Состояние', 'State'), L('EV по состоянию → правила остановки', 'EV by state → stop rules')], [L('Скрины', 'Screenshots'), L('ревью и обучение глаза', 'review and eye training')]]
function S_Links({ p }) {
  const y0 = 80, rh = 46
  return <Stage label="field to analysis" draw={ctx => LINKS.forEach((_, i) => { const t = seg(p, i * .12, .3 + i * .12); if (t) dustLine(ctx, [[230, y0 + i * rh], [230 + 150 * t, y0 + i * rh]], { seed: 10 + i, per: 3, color: GOLD }) })}>
    {LINKS.map(([a, b], i) => <g key={i}><T x={220} y={y0 + i * rh + 4} a="end" c="tag" s={{ fill: '#fff' }}>{tx(a)}</T><T x={392} y={y0 + i * rh + 4} a="start" c="tag" s={{ opacity: seg(p, i * .12 + .2, .35 + i * .12) }}>{tx(b)}</T></g>)}
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Каждое поле отвечает на конкретный вопрос' : 'Every field answers a specific question'}</T>
    <T x={W / 2} y={372} c="fib">{ru() ? 'не заполнил поле — не получишь ответ' : 'skip a field — lose the answer'}</T>
  </Stage>
}

// ——— 3. core metrics from 20 trades ———
const TR = [1.8, -1, 2.1, -1, -1, 1.5, 2.4, -1, 1.2, -1, 2, -.6, -1, 1.9, 2.2, -1, -1, 1.7, -1, 2.5]
function S_Metrics({ p }) {
  const w = TR.filter(v => v > 0), l = TR.filter(v => v < 0), wr = w.length / TR.length, aw = w.reduce((a, b) => a + b, 0) / w.length, al = -l.reduce((a, b) => a + b, 0) / l.length
  const ex = wr * aw - (1 - wr) * al, pf = w.reduce((a, b) => a + b, 0) / -l.reduce((a, b) => a + b, 0), b = seg(p, .55, 1)
  return <Stage label="metrics" draw={ctx => TR.forEach((v, i) => { const t = ease(seg(p, i * .025, .3 + i * .025)); dustBox(ctx, 60 + i * 27, v > 0 ? 170 - v * 40 * t : 170, 20, Math.abs(v) * 40 * t, v > 0 ? WIN : LOSS, 10 + i, 1, 3) })}>
    <line x1={50} x2={600} y1={170} y2={170} stroke="#fff" strokeOpacity=".3" />
    {b > 0 && [[ru() ? 'Винрейт' : 'Win rate', Math.round(wr * 100) + '%', ru() ? `${w.length} из ${TR.length}` : `${w.length} of ${TR.length}`], [ru() ? 'Средний плюс' : 'Avg win', '+' + aw.toFixed(2) + 'R', ''], [ru() ? 'Средний минус' : 'Avg loss', '−' + al.toFixed(2) + 'R', ''], ['Expectancy', fmt(ex, 2) + 'R', 'WR·W − (1−WR)·L'], ['Profit factor', pf.toFixed(2), ru() ? 'плюсы ÷ минусы' : 'wins ÷ losses']].map(([a, v, c], i) =>
      <g key={i} style={{ opacity: seg(b, i * .15, .3 + i * .15) }}><T x={70 + i * 118} y={270} c="fib">{a}</T><T x={70 + i * 118} y={294} c="pt" s={{ fontSize: 17, fill: i === 3 ? GOLD : '#fff' }}>{v}</T><T x={70 + i * 118} y={312} c="fib" s={{ fontSize: 9.5 }}>{c}</T></g>)}
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? '20 сделок → пять главных цифр' : '20 trades → the five key numbers'}</T>
  </Stage>
}

// ——— 4. MAE / MFE ———
function S_MaeMfe({ p }) {
  const pts = useMemo(() => { const r = rng(7); return Array.from({ length: 70 }, () => { const win = r() < .55, mae = win ? Math.abs(gauss(r)) * .35 : .3 + r() * .7, mfe = win ? 1 + r() * 2 : r() * .9; return { win, mae: Math.min(1, mae), mfe } }) }, [])
  const sx = v => 90 + v * 220, sy = v => 330 - v * 80, sx2 = v => 380 + v * 80, a = seg(p, 0, .6), b = seg(p, .5, 1)
  return <Stage label="MAE MFE" draw={ctx => { pts.forEach((q, i) => { if (i < 70 * a) dustBox(ctx, sx(q.mae) - 3, 120 + (q.win ? 0 : 100) + (i % 7) * 10 - 3, 6, 6, q.win ? WIN : LOSS, 10 + i, 1.2, 1) })
      pts.forEach((q, i) => { if (i < 70 * b) dustBox(ctx, sx2(q.mfe) - 3, 120 + (q.win ? 0 : 100) + (i % 7) * 10 - 3, 6, 6, q.win ? WIN : LOSS, 100 + i, 1.2, 1) }) }}>
    <T x={200} y={90} c="pt" s={{ fontSize: 13 }}>MAE</T><T x={200} y={106} c="fib">{ru() ? 'как далеко цена шла против' : 'how far price went against you'}</T>
    <T x={500} y={90} c="pt" s={{ fontSize: 13 }}>MFE</T><T x={500} y={106} c="fib">{ru() ? 'как далеко шла в твою сторону' : 'how far it went your way'}</T>
    <T x={80} y={150} a="end" s={{ fill: WIN }}>{ru() ? 'плюсы' : 'wins'}</T><T x={80} y={250} a="end" s={{ fill: LOSS }}>{ru() ? 'минусы' : 'losses'}</T>
    {a > .8 && <><line x1={sx(.45)} x2={sx(.45)} y1={110} y2={300} stroke={GOLD} strokeDasharray="3 4" /><T x={sx(.45) + 4} y={320} a="start" c="gold">{ru() ? 'плюсы почти не идут дальше 0.45R против' : 'wins rarely go past 0.45R against'}</T></>}
    {[0, .5, 1].map(v => <T key={v} x={sx(v)} y={300} c="fib">{v}R</T>)}{[0, 1, 2, 3].map(v => <T key={v} x={sx2(v)} y={300} c="fib">{v}R</T>)}
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'MAE подсказывает стоп, MFE — цель' : 'MAE hints at the stop, MFE at the target'}</T>
    <T x={W / 2} y={376} c="fib">{ru() ? 'пример: 70 сделок · есть во вкладке Analytics → Excursion' : 'example: 70 trades · see Analytics → Excursion'}</T>
  </Stage>
}

// ——— 5. slices ———
const SL = {
  hour: [['08:30', .18], ['09:30', .32], ['10:30', .14], ['12:00', -.22], ['14:00', .05], ['15:00', -.06]],
  play: [['T1+M1', .24], ['T2', .22], ['T3+M2', .3], ['M1', -.06], [L('без кода', 'no code'), -.15]],
  plan: [[L('по плану', 'on plan'), .21], [L('вне плана', 'off plan'), -.38]],
}
export const SLICES = [['hour', L('По часам', 'By hour')], ['play', L('По сетапам', 'By play')], ['plan', L('По плану', 'By plan')]]
function S_Slices({ p, st, set, part }) {
  if (part === 'ctl') return <div className="ls-ctl"><div className="seg ls-seg">{SLICES.map(([k, l]) => <button key={k} className={st.jsl === k ? 'on' : ''} onClick={() => set({ jsl: k })}>{tx(l)}</button>)}</div>
    <div className="ls-out"><small>{ru() ? 'Срезы ищут, где EV отрицательный: это кандидаты на фильтр или правило остановки.' : 'Slices find where EV is negative: candidates for a filter or a stop rule.'}</small></div></div>
  const d = SL[st.jsl], bw = Math.min(80, 460 / d.length), a = ease(seg(p, 0, .7))
  return <Stage label="slices" draw={ctx => d.forEach(([, v], i) => { const x = 90 + i * (bw + 14); dustBox(ctx, x, v > 0 ? 210 - v * 400 * a : 210, bw, Math.abs(v) * 400 * a, v > 0 ? WIN : LOSS, 10 + i, 1, 4) })}>
    <line x1={80} x2={600} y1={210} y2={210} stroke="#fff" strokeOpacity=".3" />
    {d.map(([l, v], i) => { const x = 90 + i * (bw + 14) + bw / 2; return <g key={i}><T x={x} y={v > 0 ? 210 - v * 400 - 8 : 210 + Math.abs(v) * 400 + 16} c="tag" s={{ fill: v > 0 ? WIN : LOSS }}>{fmt(v, 2)}R</T><T x={x} y={v > 0 ? 228 : 196} c="fib">{tx(l)}</T></g> })}
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Срезы: где ты зарабатываешь и где теряешь' : 'Slices: where you make money and where you lose it'}</T>
    <T x={W / 2} y={376} c="fib">{ru() ? 'EV в R на сделку · пример' : 'EV in R per trade · example'}</T>
  </Stage>
}

// ——— checklists ———
function Checklist({ p, items, title, foot, color = GOLD }) {
  const y0 = 80, rh = Math.min(46, 280 / items.length)
  return <Stage label="checklist" draw={ctx => items.forEach((_, i) => { const t = seg(p, .08 + i * .12, .2 + i * .12); dustBox(ctx, 90, y0 + i * rh - 10, 16, 16, t >= 1 ? color : '#555', 10 + i, t >= 1 ? 1.6 : .6, 1.3) })}>
    {items.map(([a, b], i) => <g key={i}><T x={120} y={y0 + i * rh + 3} a="start" c="tag" s={{ fill: '#fff', fontSize: 13 }}>{tx(a)}</T>{b && <T x={120} y={y0 + i * rh + 19} a="start" c="fib">{tx(b)}</T>}</g>)}
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{tx(title)}</T>{foot && <T x={W / 2} y={376} c="fib">{tx(foot)}</T>}
  </Stage>
}
const WEEK = [[L('1. Цифры недели', '1. The week in numbers'), L('сделок, R, EV, % по плану — без оценок', 'trades, R, EV, % on plan — no judging')], [L('2. Лучшая и худшая сделка', '2. Best and worst trade'), L('открой скрины: что сделал по-разному', 'open the shots: what you did differently')], [L('3. Нарушения правил', '3. Rule breaks'), L('сколько их и сколько R они стоили', 'how many and how many R they cost')], [L('4. Одна вещь улучшить', '4. One thing to improve'), L('конкретно и проверяемо', 'specific and checkable')], [L('5. Одна вещь продолжить', '5. One thing to keep'), L('что сработало — закрепить', 'what worked — lock it in')], [L('6. План следующей недели', '6. Next week\'s plan'), L('события календаря, сетапы, риск', 'calendar events, plays, risk')]]
const S_Week = ({ p }) => <Checklist p={p} items={WEEK} title={L('Недельное ревью: шесть шагов, 30 минут', 'The weekly review: six steps, 30 minutes')} foot={L('ревью в выходные, а не сразу после плохого дня', 'review at the weekend, not right after a bad day')} />

// ——— 7. weekly → monthly ———
function S_Month({ p }) {
  const wk = [[.12, 1], [-.05, .7], [.2, .9], [.15, .95]], a = ease(seg(p, 0, .6)), b = seg(p, .55, 1)
  return <Stage label="monthly review" draw={ctx => { wk.forEach(([v], i) => { const t = seg(a, i * .2, .4 + i * .2); dustBox(ctx, 80 + i * 90, v > 0 ? 200 - v * 400 * t : 200, 60, Math.abs(v) * 400 * t, v > 0 ? WIN : LOSS, 10 + i, 1, 4) })
      if (b) { dustLine(ctx, [[446, 150], [446 + 26 * b, 150]], { seed: 2, per: 3, color: GOLD }); dustBox(ctx, 476, 100, 150 * b, 100, GOLD, 9, .35, 6) } }}>
    <line x1={70} x2={440} y1={200} y2={200} stroke="#fff" strokeOpacity=".3" />
    {wk.map(([v, pl], i) => <g key={i}><T x={110 + i * 90} y={222} c="fib">{ru() ? `неделя ${i + 1}` : `week ${i + 1}`}</T><T x={110 + i * 90} y={238} c="fib">{Math.round(pl * 100)}% {ru() ? 'по плану' : 'on plan'}</T></g>)}
    {b > 0 && <g style={{ opacity: b }}><T x={551} y={126} c="pt" s={{ fontSize: 13 }}>{ru() ? 'Месяц' : 'Month'}</T>
      {[L('сравнить с бэктестом', 'compare with backtest'), L('обновить плейбук (версия)', 'update the playbook (version)'), L('пересчитать риск и фирмы', 'recompute risk and firms')].map((l, i) => <T key={i} x={551} y={150 + i * 16} c="fib">{tx(l)}</T>)}</g>}
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Неделя — исполнение. Месяц — система.' : 'The week reviews execution. The month reviews the system.'}</T>
    <T x={W / 2} y={320} c="tag">{ru() ? 'Неделя 2 в минусе при 70% по плану — проблема в исполнении, а не в системе' : 'Week 2 red at 70% on plan — the problem is execution, not the system'}</T>
  </Stage>
}

const S_Map = ({ p }) => <MindMap p={p} center={L('Журнал', 'Journal')} formula={L('Записал → посчитал → разобрал → поменял одно', 'Record → measure → review → change one thing')} nodes={[
  { k: L('Записывать', 'Record'), at: [140, 96], c: BLUE, sub: [L('Код, R, по плану', 'Code, R, on plan'), L('MAE / MFE', 'MAE / MFE'), L('Скрин и заметка', 'Shot and note')] },
  { k: L('Считать', 'Measure'), at: [500, 96], c: GOLD, sub: [L('WR, expectancy, PF', 'WR, expectancy, PF'), L('Срезы по часам и сетапам', 'Slices by hour and play'), L('Бэктест против лайва', 'Backtest vs live')] },
  { k: L('Разбирать', 'Review'), at: [320, 322], c: WIN, sub: [L('Неделя: исполнение', 'Week: execution'), L('Месяц: система', 'Month: system'), L('Ментор', 'Mentor')] }]} />

export const JOURNAL = { code: '10', name: L('Журнал и ревью', 'Journal and review'),
  idea: L('Журнал — это не дневник, а база данных о твоей торговле. Из него берётся плейбук, в нём видно утечки исполнения, по нему считается риск и выбирается фирма. Но работает он только при двух условиях: полная запись каждой сделки и регулярное ревью.', 'A journal isn\'t a diary but a database of your trading. The playbook comes from it, execution leaks show in it, risk and firm choice are computed from it. But it works only under two conditions: a full record of every trade and regular review.'),
  formula: [[L('Записывать', 'Record'), L('каждую сделку полностью', 'every trade in full')], [L('Считать', 'Measure'), L('EV, срезы, MAE/MFE', 'EV, slices, MAE/MFE')], [L('Разбирать', 'Review'), L('неделя · месяц', 'week · month')]],
  shared: [
    { sec: L('Запись', 'Record'), t: L('Что записывать в сделку', 'What to record'), d: L('Десять полей. Золотые — минимум, без которого нет статистики.', 'Ten fields. The gold ones are the minimum for any stats.'), C: S_Record,
      body: [P('==Минимум==, без которого журнал бесполезен: ==код сетапа, результат в R, по плану или нет, скриншот==. Без кода нет статистики по сетапам, без R нельзя сравнивать сделки, без «по плану» не видно утечек исполнения.', 'The ==minimum== without which a journal is useless: ==setup code, result in R, on plan or not, a screenshot==. No code — no stats per play; no R — no comparing trades; no "on plan" — no seeing execution leaks.'),
        P('Полная запись добавляет ==вход/стоп/цель, MAE и MFE, время, состояние и заметку==. Всё это есть в форме сделки во вкладке Trades: заполнение занимает ==минуту, если делать сразу после сделки==.', 'A full record adds ==entry/stop/target, MAE and MFE, time, state and a note==. All of it is in the trade form in Trades: it takes ==a minute if done right after the trade==.'),
        P('Главное правило: ==записывается каждая сделка==, включая ошибки и «случайные» входы. Журнал без неудобных сделок врёт так же, как бэктест на красивых примерах.', 'The main rule: ==every trade is recorded==, mistakes and "random" entries included. A journal without the awkward trades lies just like a backtest on pretty examples.')],
      key: L('Код, R, по плану, скрин — в каждой сделке, без исключений.', 'Code, R, on plan, screenshot — every trade, no exceptions.') },
    { t: L('Каждое поле — ответ на вопрос', 'Every field answers a question'), d: L('Код → плейбук, время → окна, по плану → цена ошибок, MAE/MFE → стоп и цель.', 'Code → playbook, time → windows, on plan → error cost, MAE/MFE → stop and target.'), C: S_Links,
      body: [P('Поля журнала заполняются не «для порядка». Каждое отвечает на свой вопрос: ==код — какие сетапы оставить в плейбуке==, время — в какие часы торговать, ==«по плану» — сколько стоят ошибки исполнения==.', 'Journal fields aren\'t filled "for neatness". Each answers its own question: ==code — which plays stay in the playbook==, time — which hours to trade, =="on plan" — what execution errors cost==.'),
        P('==MAE и MFE== показывают, где ставить стоп и цель. ==Состояние== показывает, при каком настрое ты теряешь — и подсказывает правила остановки. ==Скрины== — материал для ревью и тренировки глаза.', '==MAE and MFE== show where stops and targets belong. ==State== shows at which mood you lose — and suggests stop rules. ==Screenshots== are material for review and eye training.'),
        P('Не заполнил поле — ==не получишь ответ==. Поэтому лучше записывать меньше сделок, но полностью, чем много — наполовину.', 'Skip a field — ==lose the answer==. Better fewer trades recorded fully than many half-recorded.')],
      key: L('Не заполнил поле — не получишь ответ.', 'Skip a field — lose the answer.') },
    { sec: L('Метрики', 'Metrics'), t: L('Пять главных цифр', 'The five key numbers'), d: L('Винрейт, средний плюс и минус, expectancy, profit factor.', 'Win rate, avg win and loss, expectancy, profit factor.'), C: S_Metrics,
      body: [P('==Винрейт== — доля плюсовых сделок. Сам по себе ничего не значит (урок 0): его нужно смотреть вместе со ==средним плюсом и средним минусом== в R.', '==Win rate== is the share of winners. Alone it means nothing (lesson 0): read it together with ==average win and average loss== in R.'),
        P('==Expectancy (EV)== = винрейт × средний плюс − (1 − винрейт) × средний минус. Это главная цифра: ==сколько R в среднем приносит одна сделка==. ==Profit factor== = сумма плюсов ÷ сумма минусов: выше 1 — система в плюсе, 1.3–2 — хорошо.', '==Expectancy (EV)== = win rate × avg win − (1 − win rate) × avg loss. The key number: ==how many R one trade earns on average==. ==Profit factor== = gross wins ÷ gross losses: above 1 the system is green, 1.3–2 is good.'),
        P('Обрати внимание на ==средний минус −0.96R== в примере: если он больше 1R — ==ты двигаешь стопы== или получаешь проскальзывание. Если заметно меньше — возможно, закрываешь минусовые сделки руками раньше стопа.', 'Note the ==average loss of −0.96R== in the example: above 1R means ==you move stops== or get slippage. Well below means you may be closing losers by hand before the stop.')],
      key: L('Главная цифра — expectancy в R. Средний минус ≈ 1R.', 'The key number is expectancy in R. Avg loss ≈ 1R.') },
    { t: L('MAE и MFE', 'MAE and MFE'), d: L('Как далеко цена шла против и в твою сторону.', 'How far price went against you and your way.'), C: S_MaeMfe,
      body: [P('==MAE== (максимальное движение против позиции) и ==MFE== (максимальное движение в твою сторону) — самые недооценённые поля журнала. Они показывают, ==что происходило внутри сделки==, а не только её итог.', '==MAE== (maximum adverse excursion) and ==MFE== (maximum favourable excursion) are the most underrated journal fields. They show ==what happened inside the trade==, not just its result.'),
        P('Если ==плюсовые сделки почти никогда не уходят дальше 0.45R против== — стоп можно сделать короче, а размер больше при том же риске. Если ==MFE часто 2–3R, а закрываешь на 1R== — цель стоит слишком близко или ты выходишь рано.', 'If ==winners almost never go beyond 0.45R against== — the stop can be tighter and size larger at the same risk. If ==MFE is often 2–3R but you close at 1R== — the target is too near or you exit early.'),
        P('Во вкладке ==Analytics → Excursion== есть средние MAE/MFE, edge ratio (MFE ÷ MAE) и доля MFE, которую ты забираешь. Любое изменение стопа или цели — ==только через бэктест== (урок 9).', '==Analytics → Excursion== shows average MAE/MFE, the edge ratio (MFE ÷ MAE) and how much MFE you keep. Any stop or target change — ==only via backtest== (lesson 9).')],
      key: L('MAE подсказывает стоп, MFE — цель. Меняешь — через бэктест.', 'MAE hints at the stop, MFE at the target. Change via backtest.') },
    { t: L('Срезы', 'Slices'), d: L('EV по часам, сетапам и плану. Переключи срез.', 'EV by hour, play and plan. Switch the slice.'), C: S_Slices, ctl: true,
      body: [P('Общий EV скрывает главное. ==Срезы== разбивают сделки по одному признаку и показывают, ==где ты зарабатываешь, а где отдаёшь==: по часам, сетапам, дням недели, состоянию, «по плану / вне плана».', 'Overall EV hides what matters. ==Slices== split trades by one attribute and show ==where you earn and where you give it back==: by hour, play, weekday, state, on plan / off plan.'),
        P('Типичная картина: ==открытие сессии — лучшее время, обед — минус==; пара сетапов несёт весь результат; ==сделки вне плана — самый дорогой срез==.', 'A typical picture: ==the session open is the best time, lunch is negative==; a couple of plays carry the whole result; ==off-plan trades are the costliest slice==.'),
        P('Каждый отрицательный срез — ==кандидат на фильтр (урок 5) или правило остановки (урок 6)==. Но помни про выборку: срез из 12 сделок — ещё не вывод.', 'Every negative slice is ==a candidate for a filter (lesson 5) or a stop rule (lesson 6)==. But mind the sample: a 12-trade slice is not yet a conclusion.')],
      key: L('Ищи отрицательные срезы — это готовые улучшения.', 'Look for negative slices — they are ready-made improvements.') },
    { sec: L('Ревью', 'Review'), t: L('Недельное ревью', 'The weekly review'), d: L('Шесть шагов, 30 минут, в выходные.', 'Six steps, 30 minutes, at the weekend.'), C: S_Week,
      body: [P('Ревью делается ==в выходные==, на свежую голову, а не вечером после плохого дня. Начинаешь с ==цифр без оценок==: сделки, R, EV, процент по плану.', 'Review ==at the weekend==, with a fresh head, not the evening after a bad day. Start with ==numbers, no judging==: trades, R, EV, percent on plan.'),
        P('Дальше — ==лучшая и худшая сделка со скринами==: что ты сделал по-разному? ==Нарушения правил==: сколько их и во сколько R они обошлись. Это самая честная цифра недели.', 'Then ==the best and worst trade with screenshots==: what did you do differently? ==Rule breaks==: how many and how many R they cost. The most honest number of the week.'),
        P('Итог — ==одна вещь улучшить, одна продолжить== и план следующей недели (события календаря, сетапы, риск). Не десять выводов — ==один==, который реально проверить.', 'The outcome — ==one thing to improve, one to keep== and next week\'s plan (calendar events, plays, risk). Not ten conclusions — ==one== you can actually check.')],
      key: L('Одна вещь улучшить, одна продолжить — каждую неделю.', 'One thing to improve, one to keep — every week.') },
    { t: L('Неделя и месяц', 'Week and month'), d: L('Неделя разбирает исполнение, месяц — систему.', 'The week reviews execution, the month the system.'), C: S_Month,
      body: [P('==Недельное ревью — про исполнение==: соблюдал ли план, где ошибался. Неделя слишком короткая, чтобы судить о системе — это шум (урок 4).', '==The weekly review is about execution==: did you follow the plan, where did you slip. A week is too short to judge the system — it\'s noise (lesson 4).'),
        P('==Месячное ревью — про систему==: сравни EV лайва с бэктестом по каждому сетапу, ==выпусти новую версию плейбука==, если есть подтверждённое изменение, и ==пересчитай риск и фирмы в Симуляторе== с новой статистикой.', '==The monthly review is about the system==: compare live EV with backtest per play, ==release a new playbook version== if a change is confirmed, and ==recompute risk and firms in the Simulator== with fresh stats.'),
        P('Пример на графике: неделя 2 в минусе при ==70% сделок по плану== — проблема в исполнении. Неделя в минусе при 100% по плану — ==нормальная дисперсия==, ничего менять не нужно.', 'The chart\'s example: week 2 red with ==70% of trades on plan== — an execution problem. A red week at 100% on plan is ==normal variance==, nothing to change.')],
      key: L('Красная неделя по плану — норма. Красная вне плана — работа.', 'A red week on plan is normal. A red week off plan is work to do.') },
    { t: L('Майндкарта: журнал', 'Mind map: the journal'), d: L('Записывать, считать, разбирать.', 'Record, measure, review.'), C: S_Map,
      body: [P('==Записывать==: код, R, по плану, скрин — в каждой сделке; плюс MAE/MFE, время и состояние. ==Считать==: expectancy, срезы, бэктест против лайва. ==Разбирать==: неделя — исполнение, месяц — система.', '==Record==: code, R, on plan, screenshot — every trade; plus MAE/MFE, time and state. ==Measure==: expectancy, slices, backtest vs live. ==Review==: week — execution, month — system.'),
        P('Ментор видит твой журнал и комментирует сделки: ==чем полнее записи, тем точнее разбор==.', 'Your mentor sees your journal and comments on trades: ==the fuller the records, the sharper the feedback==.')],
      key: L('Записал → посчитал → разобрал → поменял одно.', 'Record → measure → review → change one thing.') },
  ] }
