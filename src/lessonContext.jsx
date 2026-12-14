import { Stage, T, L, tx, ru, dustLine, dustBox, ease, seg, rng, gauss, fmt, MindMap, GOLD, WIN, LOSS, W } from './lessonKit'

// Lesson 12 — context and timeframes: nested timeframes, HTF location, session ranges, day types, key levels, context × setup.
const BLUE = '#8fb8ff', P = L
const walk = (seed, n, x0, y0, dx, vol, drift = 0) => { const r = rng(seed), o = [[x0, y0]]; for (let i = 1; i < n; i++) o.push([x0 + i * dx, o[i - 1][1] + gauss(r) * vol + drift]); return o }

// ——— 1. nested timeframes ———
function S_Nest({ p }) {
  const htf = walk(3, 30, 40, 260, 6.5, 14, -3.2), itf = walk(4, 40, 250, 240, 4.8, 7, -1.4), ltf = walk(5, 40, 460, 220, 3.8, 4, -.8)
  const a = seg(p, 0, .35), b = seg(p, .3, .65), c = seg(p, .6, 1)
  return <Stage label="timeframes" draw={ctx => { dustLine(ctx, htf.slice(0, Math.ceil(30 * ease(a))), { seed: 1, per: 4, color: BLUE }); if (b) { dustBox(ctx, 220, 80, 6, 230, '#fff', 8, b * .4, 3); dustLine(ctx, itf.slice(0, Math.ceil(40 * ease(b))), { seed: 2, per: 4, color: '#fff' }) } if (c) { dustBox(ctx, 440, 80, 6, 230, '#fff', 9, c * .4, 3); dustLine(ctx, ltf.slice(0, Math.ceil(40 * ease(c))), { seed: 3, per: 4, color: GOLD }) } }}>
    {[[120, 'D / H4', L('направление и уровни', 'direction and levels'), BLUE, a], [340, 'H1 / M15', L('структура и теория', 'structure and theory'), '#fff', b], [540, 'M5 / M1', L('модель входа', 'entry model'), GOLD, c]].map(([x, t, d, col, o], i) => <g key={i} style={{ opacity: o }}><T x={x} y={70} c="pt" s={{ fontSize: 14, fill: col }}>{t}</T><T x={x} y={340} c="fib">{tx(d)}</T></g>)}
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Таймфреймы как матрёшка: каждый отвечает на свой вопрос' : 'Timeframes nest: each answers its own question'}</T>
  </Stage>
}

// ——— 2. HTF location: where are we in the range ———
function S_Loc({ p }) {
  const top = 90, bot = 320, y = f => bot - (bot - top) * f, path = walk(7, 50, 70, y(.35), 10, 8, -1.2), n = Math.ceil(50 * ease(seg(p, 0, .7)))
  const last = path[Math.min(n, 50) - 1], f = (bot - last[1]) / (bot - top)
  return <Stage label="location" draw={ctx => { dustBox(ctx, 60, top, 520, (bot - top) * .5, LOSS, 2, .18, 7); dustBox(ctx, 60, top + (bot - top) * .5, 520, (bot - top) * .5, WIN, 3, .18, 7); dustLine(ctx, path.slice(0, n), { seed: 4, per: 4 }) }}>
    {[0, .25, .5, .75, 1].map(v => <g key={v}><line x1={60} x2={580} y1={y(v)} y2={y(v)} stroke="#fff" strokeOpacity={v === .5 ? .5 : .15} strokeDasharray={v === .5 ? '' : '2 4'} /><T x={590} y={y(v) + 4} a="start" c="fib">{v}</T></g>)}
    <T x={70} y={top + 18} a="start" s={{ fill: LOSS }}>{ru() ? 'премиум: дорого — ищем продажи' : 'premium: expensive — look for sells'}</T><T x={70} y={bot - 8} a="start" s={{ fill: WIN }}>{ru() ? 'дисконт: дёшево — ищем покупки' : 'discount: cheap — look for buys'}</T>
    {seg(p, .7, 1) > 0 && <T x={last[0] + 8} y={last[1] - 10} a="start" c="gold">{ru() ? `цена на ${fmt(f, 2).replace('+', '')} диапазона` : `price at ${fmt(f, 2).replace('+', '')} of the range`}</T>}
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Где мы в старшем диапазоне? Это первая стрелка контекста' : 'Where are we in the higher range? The first context arrow'}</T>
    <T x={W / 2} y={376} c="fib">{ru() ? 'диапазон недели или дня + фибо 0.25 / 0.5 / 0.75 (инструмент I6)' : 'weekly or daily range + fib 0.25 / 0.5 / 0.75 (tool I6)'}</T>
  </Stage>
}

// ——— 3. session ranges ———
function S_Sess({ p }) {
  const asia = walk(9, 22, 60, 200, 7, 5), lon = [[214, 205], [240, 190], [262, 160], [280, 150], [300, 172], [322, 186]], ny = [[322, 186], [350, 205], [372, 226], [392, 214], [420, 250], [460, 270], [520, 262], [580, 280]]
  const a = seg(p, 0, .3), b = seg(p, .3, .6), c = seg(p, .6, 1), hi = Math.min(...asia.map(q => q[1])), lo = Math.max(...asia.map(q => q[1]))
  return <Stage label="sessions" draw={ctx => { dustLine(ctx, asia.slice(0, Math.ceil(22 * ease(a))), { seed: 2, per: 3 }); if (a > .9) dustBox(ctx, 60, hi, 150, lo - hi, BLUE, 4, .3, 6)
      if (b) dustLine(ctx, lon.slice(0, Math.max(2, Math.ceil(lon.length * b))), { seed: 3, per: 4, color: BLUE }); if (c) dustLine(ctx, ny.slice(0, Math.max(2, Math.ceil(ny.length * c))), { seed: 5, per: 4, color: GOLD }) }}>
    <T x={135} y={hi - 8} c="tag" s={{ fill: BLUE }}>{ru() ? 'диапазон Азии' : 'Asian range'}</T>
    {b > .5 && <T x={262} y={142} c="tag" s={{ fill: BLUE }}>{ru() ? 'Лондон снимает хай Азии' : 'London sweeps the Asian high'}</T>}
    {c > .6 && <T x={500} y={300} c="gold">{ru() ? 'NY: разворот и движение к лою Азии' : 'NY: reversal toward the Asian low'}</T>}
    <line x1={214} x2={214} y1={80} y2={330} stroke="#fff" strokeOpacity=".15" /><line x1={322} x2={322} y1={80} y2={330} stroke="#fff" strokeOpacity=".15" />
    {[[135, '18:00–02:00'], [268, '03:00–08:00'], [450, '08:00–17:00']].map(([x, t], i) => <T key={i} x={x} y={350} c="fib">{t}</T>)}
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Сессии: Азия строит диапазон, Лондон снимает ликвидность, NY решает' : 'Sessions: Asia builds a range, London sweeps liquidity, NY decides'}</T>
    <T x={W / 2} y={376} c="fib">{ru() ? 'один из частых сценариев, не правило · время NY' : 'one common scenario, not a rule · NY time'}</T>
  </Stage>
}

// ——— 4. day types ———
function S_Days({ p }) {
  const types = [[L('Трендовый', 'Trend'), walk(11, 30, 60, 300, 5.5, 5, -6), WIN, 'T1'], [L('Диапазон', 'Range'), (() => { const r = rng(12), o = []; for (let i = 0; i < 30; i++) o.push([250 + i * 5.5, 200 + Math.sin(i / 3) * 40 + gauss(r) * 6]); return o })(), BLUE, 'T2'], [L('Разворот', 'Reversal'), (() => { const r = rng(13), o = []; for (let i = 0; i < 30; i++) o.push([440 + i * 5.5, (i < 12 ? 140 + i * 2 : i < 15 ? 164 - (i - 12) * 14 : 122 + (i - 15) * 10) + gauss(r) * 5]); return o })(), GOLD, 'M2']]
  return <Stage label="day types" draw={ctx => types.forEach(([, pts, c], i) => dustLine(ctx, pts.slice(0, Math.ceil(30 * ease(seg(p, i * .25, .55 + i * .25)))), { seed: 20 + i, per: 4, color: c }))}>
    {types.map(([l, , c, code], i) => <g key={i} style={{ opacity: seg(p, i * .25, .4 + i * .25) }}><T x={140 + i * 190} y={80} c="pt" s={{ fontSize: 14, fill: c }}>{tx(l)}</T><T x={140 + i * 190} y={340} c="fib">{ru() ? 'подходит: ' : 'fits: '}{code}</T></g>)}
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Три типа дня — разные теории работают в разные дни' : 'Three day types — different theories work on different days'}</T>
    <T x={W / 2} y={372} c="fib">{ru() ? 'к 10:00–10:30 NY тип дня обычно уже читается' : 'by 10:00–10:30 NY the day type usually shows'}</T>
  </Stage>
}

// ——— 5. key levels of the day ———
const LV = [[110, L('PDH — хай вчера', 'PDH — prior day high'), LOSS], [150, L('Хай ночной сессии', 'Overnight high'), '#fff'], [200, L('Открытие недели', 'Weekly open'), BLUE], [230, L('Круглое 21 000', 'Round 21,000'), GOLD], [262, L('Лой ночной сессии', 'Overnight low'), '#fff'], [300, L('PDL — лой вчера', 'PDL — prior day low'), WIN]]
function S_Levels({ p }) {
  const path = walk(15, 46, 60, 215, 9, 9), n = Math.ceil(46 * ease(seg(p, .4, 1)))
  return <Stage label="key levels" draw={ctx => { LV.forEach(([y, , c], i) => { const t = seg(p, i * .06, .25 + i * .06); if (t) dustBox(ctx, 60, y - 1, 420 * t, 3, c, 10 + i, 1.4, 1.2) }); dustLine(ctx, path.slice(0, n), { seed: 4, per: 3 }) }}>
    {LV.map(([y, l, c], i) => <T key={i} x={488} y={y + 4} a="start" s={{ fill: c, fontSize: 11.5, opacity: seg(p, i * .06, .25 + i * .06) }}>{tx(l)}</T>)}
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Уровни дня — карта ликвидности перед сессией' : 'The day\'s levels — a liquidity map before the session'}</T>
    <T x={W / 2} y={376} c="fib">{ru() ? 'за каждым уровнем — стопы и заявки (урок 1)' : 'behind every level — stops and orders (lesson 1)'}</T>
  </Stage>
}

// ——— 6. context × setup ———
function S_CtxSetup({ p }) {
  const bars = [[L('Сетап по контексту', 'Setup with context'), .32, WIN], [L('Сетап без учёта контекста', 'Setup ignoring context'), .1, '#fff'], [L('Сетап против контекста', 'Setup against context'), -.12, LOSS]]
  return <Stage label="context and setup" draw={ctx => bars.forEach(([, v, c], i) => { const t = ease(seg(p, i * .2, .5 + i * .2)); dustBox(ctx, 110 + i * 160, v > 0 ? 230 - v * 400 * t : 230, 100, Math.abs(v) * 400 * t, c, 10 + i, 1, 4) })}>
    <line x1={90} x2={590} y1={230} y2={230} stroke="#fff" strokeOpacity=".3" />
    {bars.map(([l, v, c], i) => <g key={i} style={{ opacity: seg(p, i * .2 + .2, .5 + i * .2) }}><T x={160 + i * 160} y={v > 0 ? 230 - v * 400 - 8 : 230 + Math.abs(v) * 400 + 16} c="tag" s={{ fill: c, fontWeight: 700 }}>{fmt(v, 2)}R</T>{tx(l).split(' ').reduce((rows, w) => { const last = rows[rows.length - 1]; if (last && (last + ' ' + w).length <= 16) rows[rows.length - 1] = last + ' ' + w; else rows.push(w); return rows }, []).map((r, j) => <T key={j} x={160 + i * 160} y={v > 0 ? 250 + j * 14 : 214 - (2 - j) * 14} c="fib">{r}</T>)}</g>)}
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Один и тот же сетап — разный EV в разном контексте' : 'The same setup — different EV in different context'}</T>
    <T x={W / 2} y={376} c="fib">{ru() ? 'пример · проверь на своих сделках срезом в журнале' : 'example · check on your trades with a journal slice'}</T>
  </Stage>
}

const S_Map = ({ p }) => <MindMap p={p} center={L('Контекст', 'Context')} formula={L('Сначала где мы, потом что делать', 'First where we are, then what to do')} nodes={[
  { k: L('Старший ТФ', 'Higher TF'), at: [140, 96], c: BLUE, sub: [L('Направление', 'Direction'), L('Премиум / дисконт', 'Premium / discount'), L('Уровни недели и дня', 'Weekly & daily levels')] },
  { k: L('Сессии', 'Sessions'), at: [500, 96], c: GOLD, sub: [L('Диапазон Азии', 'Asian range'), L('Снятие в Лондоне', 'London sweep'), L('Решение в NY', 'NY decides')] },
  { k: L('День', 'Day'), at: [320, 322], c: WIN, sub: [L('Тренд', 'Trend'), L('Диапазон', 'Range'), L('Разворот', 'Reversal'), L('Сетап под тип', 'Setup to fit')] }]} />

export const CONTEXT = { code: '12', name: L('Контекст и таймфреймы', 'Context and timeframes'),
  idea: L('Сетап не живёт в вакууме. Один и тот же вход даёт разный результат в зависимости от того, где цена в старшем диапазоне, какая сейчас сессия и какой сегодня тип дня. Контекст — это первая стрелка, которая решает, какой сетап из плейбука вообще уместен.', 'A setup doesn\'t live in a vacuum. The same entry gives different results depending on where price sits in the higher range, which session it is and what kind of day it is. Context is the first arrow, deciding which playbook setup even fits.'),
  formula: [[L('Старший ТФ', 'Higher TF'), L('где мы в диапазоне', 'where we are in the range')], [L('Сессии', 'Sessions'), L('Азия · Лондон · NY', 'Asia · London · NY')], [L('День', 'Day'), L('тренд · диапазон · разворот', 'trend · range · reversal')]],
  shared: [
    { sec: L('Таймфреймы', 'Timeframes'), t: L('Таймфреймы как матрёшка', 'Nested timeframes'), d: L('Старший — направление и уровни, средний — структура, младший — вход.', 'Higher — direction and levels, middle — structure, lower — entry.'), C: S_Nest,
      body: [P('Каждый таймфрейм отвечает на ==свой вопрос==. ==Старший (D / H4)==: куда идём и где ключевые уровни. ==Средний (H1 / M15)==: какая структура и какая теория работает. ==Младший (M5 / M1)==: где именно вход — модель.', 'Each timeframe answers ==its own question==. ==Higher (D / H4)==: where are we heading and where are the key levels. ==Middle (H1 / M15)==: what structure and which theory applies. ==Lower (M5 / M1)==: exactly where to enter — the model.'),
        P('Ошибка — ==искать всё на одном таймфрейме==: на M1 любое движение кажется трендом, а на D — ничего не происходит. Анализ идёт ==сверху вниз==, вход — на младшем.', 'The mistake is ==looking for everything on one timeframe==: on M1 every move looks like a trend; on D nothing happens. Analysis goes ==top down==, entry on the lowest.'),
        P('Наше правило двух стрелок ложится на это естественно: ==теория — на среднем ТФ, модель — на младшем==, а старший задаёт, в какую сторону стрелки вообще имеет смысл искать.', 'Our two-arrow rule fits naturally: ==theory on the middle TF, model on the lower==, while the higher TF sets which way it makes sense to look.')],
      key: L('Сверху вниз: направление → структура → вход.', 'Top down: direction → structure → entry.') },
    { t: L('Где мы в старшем диапазоне', 'Where we are in the higher range'), d: L('Премиум — ищем продажи, дисконт — покупки.', 'Premium — look for sells, discount — for buys.'), C: S_Loc,
      body: [P('Возьми ==диапазон недели или дня== и разметь фибо ==0.25 / 0.5 / 0.75== (инструмент I6). Выше 0.5 — ==премиум==: цена дорогая, покупки рискованнее. Ниже — ==дисконт==: дешевле, продажи рискованнее.', 'Take ==the weekly or daily range== and mark fib ==0.25 / 0.5 / 0.75== (tool I6). Above 0.5 is ==premium==: price is expensive, longs are riskier. Below is ==discount==: cheaper, shorts are riskier.'),
        P('Это не сигнал на вход, а ==фильтр направления==: у границ диапазона наши теории (T2 — торговля к середине) работают лучше всего, а ==в середине — меньше всего перевеса==.', 'This isn\'t an entry signal but ==a direction filter==: near the range edges our theories (T2 — trading to the mid) work best, and ==the middle carries the least edge==.'),
        P('Перед сессией одна фраза в плане: «==цена в верхней четверти недельного диапазона — приоритет продажи==». Этого достаточно, чтобы отсечь половину плохих сделок.', 'Before the session, one line in the plan: "==price is in the top quarter of the weekly range — sells have priority==". That alone cuts half the bad trades.')],
      key: L('Сначала где мы в диапазоне — потом сетап.', 'First where we are in the range — then the setup.') },
    { sec: L('Сессии', 'Sessions'), t: L('Сессии и их диапазоны', 'Sessions and their ranges'), d: L('Азия строит диапазон, Лондон снимает ликвидность, NY решает.', 'Asia builds a range, London sweeps liquidity, NY decides.'), C: S_Sess,
      body: [P('Частый сценарий: ==Азия строит узкий диапазон== (18:00–02:00 NY), ==Лондон снимает его хай или лой== (03:00–08:00), а ==Нью-Йорк решает==: продолжает движение Лондона или разворачивает его.', 'A common scenario: ==Asia builds a narrow range== (18:00–02:00 NY), ==London sweeps its high or low== (03:00–08:00), and ==New York decides==: continue London\'s move or reverse it.'),
        P('Хай и лой Азии — это ==пулы ликвидности== (урок 1): за ними стоят стопы. Снятие одной стороны и закреп обратно — ==готовая картина для M2==, а закреп за ней — для T1.', 'The Asian high and low are ==liquidity pools== (lesson 1): stops rest beyond them. Sweeping one side and holding back inside is ==a ready picture for M2==; holding beyond it — for T1.'),
        P('Это ==сценарий, а не правило==: бывают дни без снятия, бывают дни, когда NY просто продолжает. Но разметить диапазон Азии и хай/лой Лондона перед NY — ==обязательная часть подготовки==.', 'It\'s ==a scenario, not a rule==: some days have no sweep, some days NY just continues. But marking the Asian range and the London high/low before NY is ==a mandatory part of prep==.')],
      key: L('Размечай Азию и Лондон до открытия NY.', 'Mark Asia and London before the NY open.') },
    { t: L('Три типа дня', 'Three day types'), d: L('Тренд, диапазон, разворот — и какая теория под какой день.', 'Trend, range, reversal — and which theory fits which day.'), C: S_Days,
      body: [P('Почти каждый день — один из трёх типов. ==Трендовый==: расширение и закрепления, откаты мелкие — работает ==T1 (продолжение после закрепления)==. ==Диапазон==: цена ходит между границами — работает ==T2 (от 0.25/0.75 к середине)==.', 'Almost every day is one of three types. ==Trend==: expansions and holds, shallow pullbacks — ==T1 (continuation after a hold)== works. ==Range==: price swings between edges — ==T2 (from 0.25/0.75 to the mid)== works.'),
        P('==Разворот==: снятие ликвидности с одной стороны и уверенный уход в другую — работает ==M2 (снос без закрепа и закреп обратно)==.', '==Reversal==: a sweep of one side and a strong move the other way — ==M2 (sweep without hold, then hold back)== works.'),
        P('Тип дня часто читается ==к 10:00–10:30 NY==. Ошибка — торговать T1 в диапазонный день или T2 в трендовый: ==сетап правильный, день — нет==.', 'The day type often shows ==by 10:00–10:30 NY==. The mistake is trading T1 on a range day or T2 on a trend day: ==the setup is right, the day isn\'t==.')],
      key: L('Правильный сетап в неправильный день — минус.', 'The right setup on the wrong day is a loss.') },
    { sec: L('Уровни', 'Levels'), t: L('Ключевые уровни дня', 'The day\'s key levels'), d: L('PDH/PDL, хай и лой ночи, открытие недели, круглые числа.', 'PDH/PDL, overnight high and low, weekly open, round numbers.'), C: S_Levels,
      body: [P('Перед сессией размечаешь ==карту ликвидности==: ==хай и лой вчерашнего дня (PDH/PDL)==, хай и лой ночной сессии, открытие недели и ближайшие ==круглые числа==.', 'Before the session map ==the liquidity==: ==prior day high and low (PDH/PDL)==, the overnight high and low, the weekly open and the nearest ==round numbers==.'),
        P('За каждым из этих уровней стоят ==стопы и заявки== (урок 1), поэтому цена ==идёт к ним и реагирует на них==. Это цели для сделок и места, где ждём модели.', 'Behind each of these levels sit ==stops and orders== (lesson 1), so price ==travels to them and reacts at them==. They are trade targets and the places to wait for models.'),
        P('Не больше ==5–7 уровней==: если на графике 20 линий, любая цена будет «у уровня», и разметка теряет смысл.', 'No more than ==5–7 levels==: with 20 lines on the chart any price is "at a level" and the map loses meaning.')],
      key: L('5–7 уровней дня — карта, куда пойдёт цена.', '5–7 day levels — a map of where price will go.') },
    { t: L('Контекст × сетап', 'Context × setup'), d: L('Один сетап — разный EV по контексту, против контекста и без него.', 'One setup — different EV with, against and without context.'), C: S_CtxSetup,
      body: [P('Тот же сетап ==по контексту== (направление старшего ТФ, правильный тип дня, вход от уровня) даёт заметно больший EV, чем ==без учёта контекста==, а ==против контекста== часто уходит в минус.', 'The same setup ==with context== (higher-TF direction, the right day type, entry at a level) gives noticeably more EV than ==ignoring context==, and ==against context== often turns negative.'),
        P('Это легко проверить на своих данных: добавь в заметку сделки ==«по контексту / против»== и сделай срез в журнале через месяц (урок 10). Если разница есть — ==контекст становится правилом в карточке плейбука==.', 'It\'s easy to check on your data: add =="with / against context"== to the trade note and slice the journal after a month (lesson 10). If there\'s a difference — ==context becomes a rule on the playbook card==.')],
      key: L('Контекст — первая стрелка. Без неё сетап слабее.', 'Context is the first arrow. Without it the setup is weaker.') },
    { t: L('Майндкарта: контекст', 'Mind map: context'), d: L('Старший ТФ, сессии, тип дня.', 'Higher TF, sessions, day type.'), C: S_Map,
      body: [P('==Старший ТФ==: направление, премиум/дисконт, уровни недели и дня. ==Сессии==: диапазон Азии, снятие в Лондоне, решение в NY. ==День==: тренд, диапазон или разворот — и сетап под этот тип.', '==Higher TF==: direction, premium/discount, weekly and daily levels. ==Sessions==: the Asian range, the London sweep, NY decides. ==Day==: trend, range or reversal — and a setup to fit.')],
      key: L('Сначала где мы — потом что делать.', 'First where we are — then what to do.') },
  ] }
