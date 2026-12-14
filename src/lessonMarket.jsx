import { lazy, Suspense } from 'react'
import { Stage, T, L, tx, ru, dustLine, dustBox, cut, ease, seg, rng, GOLD, WIN, LOSS, W, MindMap } from './lessonKit'

// Lesson 1 — how the market works: orders, liquidity, who moves price.
const Heat = lazy(() => import('./Liquidity3D'))
const TICK = .25, MID = 21000

// one DOM ladder: asks above the spread, bids below. sizes: best level first.
function Ladder({ ctx, cx, top, rowH, asks, bids, rest, k = 1.6, seed = 1, eaten }) {
  asks.forEach((s, i) => { const y = top + (asks.length - 1 - i) * rowH, left = rest ? rest[i] : s
    if (eaten && left < s) dustBox(ctx, cx + 36, y + 4, (s - left) * k, rowH - 8, GOLD, seed + 50 + i, .45)
    if (left > 0) dustBox(ctx, cx + 36, y + 4, left * k, rowH - 8, LOSS, seed + i, 1.3, 5) })
  bids.forEach((s, i) => { const y = top + (asks.length + i) * rowH
    dustBox(ctx, cx - 36 - s * k, y + 4, s * k, rowH - 8, WIN, seed + 20 + i, 1.3, 5) })
}
const priceTxt = i => (MID + i * TICK).toFixed(2)

function S_Book({ p }) {
  const asks = [30, 42, 26, 55, 38], bids = [34, 28, 47, 31, 52], rowH = 28, top = 60, g = ease(p)
  const sc = asks.map(s => s * g), sb = bids.map(s => s * g)
  return <Stage label="order book" draw={ctx => Ladder({ ctx, cx: 320, top, rowH, asks: sc, bids: sb })}>
    {asks.map((s, i) => <T key={'a' + i} x={320} y={top + (asks.length - 1 - i) * rowH + 18} c="fib" s={{ fontSize: 12 }}>{priceTxt(i + 1)}</T>)}
    {bids.map((s, i) => <T key={'b' + i} x={320} y={top + (asks.length + i) * rowH + 18} c="fib" s={{ fontSize: 12 }}>{priceTxt(-i)}</T>)}
    <line x1={250} x2={390} y1={top + asks.length * rowH} y2={top + asks.length * rowH} stroke={GOLD} strokeOpacity=".7" strokeDasharray="2 3" />
    <T x={400} y={top + asks.length * rowH + 4} a="start" c="gold">{ru() ? 'спред' : 'spread'}</T>
    {g > .5 && <g style={{ opacity: seg(p, .5, .9) }}>
      <T x={460} y={top + 10} a="start" s={{ fill: LOSS }}>{ru() ? 'АСК — продавцы ждут' : 'ASK — sellers wait'}</T>
      <T x={460} y={top + 26} a="start" c="fib">{ru() ? 'лимитные продажи' : 'limit sells'}</T>
      <T x={180} y={top + 9 * rowH + 18} a="end" s={{ fill: WIN }}>{ru() ? 'БИД — покупатели ждут' : 'BID — buyers wait'}</T>
      <T x={180} y={top + 9 * rowH + 34} a="end" c="fib">{ru() ? 'лимитные покупки' : 'limit buys'}</T></g>}
    {p > .85 && <T x={W / 2} y={36} c="gold" s={{ fontSize: 14, opacity: seg(p, .85, 1) }}>{ru() ? 'Все лимитные ордера вместе = ликвидность' : 'All limit orders together = liquidity'}</T>}
  </Stage>
}

function eat(asks, q) { let left = q; return asks.map(s => { const t = Math.min(s, Math.max(0, left)); left -= t; return s - t }) }
function S_Eat({ p }) {
  const asks = [35, 28, 40, 60, 90], bids = [34, 28, 47, 31, 52], rowH = 28, top = 60, Q = 120, q = Q * ease(seg(p, .15, .8))
  const rest = eat(asks, q), lvl = Math.max(0, rest.findIndex(v => v > 0) === -1 ? asks.length - 1 : rest.findIndex(v => v > 0)), ticks = rest.filter((v, i) => v === 0).length
  const yOf = i => top + (asks.length - 1 - i) * rowH + rowH / 2
  return <Stage label="market order" draw={ctx => { Ladder({ ctx, cx: 320, top, rowH, asks, bids, rest, eaten: true })
      if (p > .12 && p < .85) { const r = rng(Math.floor(p * 60)); for (let j = 0; j < 40; j++) { const f = r(); dustBox(ctx, 60 + f * 290, yOf(lvl) - 3 + (r() - .5) * 10, 2, 2, GOLD, j + Math.floor(p * 90), 1.2) } } }}>
    {asks.map((s, i) => <T key={'a' + i} x={320} y={top + (asks.length - 1 - i) * rowH + 18} c="fib" s={{ fontSize: 12, fill: i === lvl ? '#fff' : undefined }}>{priceTxt(i + 1)}</T>)}
    {bids.map((s, i) => <T key={'b' + i} x={320} y={top + (asks.length + i) * rowH + 18} c="fib" s={{ fontSize: 12 }}>{priceTxt(-i)}</T>)}
    {(() => { const at = q > 0 ? yOf(Math.min(ticks, asks.length - 1)) : top + asks.length * rowH; return <g><circle cx={258} cy={at} r="5" fill="#fff" /><T x={248} y={at + 4} a="end" s={{ fill: '#fff' }}>{ru() ? 'цена' : 'price'}</T></g> })()}
    <T x={60} y={36} a="start" c="gold" s={{ fontSize: 14 }}>{ru() ? `Рыночная покупка ${Q} лотов` : `Market buy ${Q} lots`}</T>
    <T x={60} y={54} a="start">{ru() ? `исполнено ${Math.round(q)} · съедено уровней ${ticks} · цена +${ticks} тик.` : `filled ${Math.round(q)} · levels eaten ${ticks} · price +${ticks} ticks`}</T>
  </Stage>
}

function S_Thin({ p }) {
  const thick = [70, 85, 90, 80, 95, 100, 90, 85], thin = [12, 15, 10, 18, 14, 16, 20, 25], Q = 120, q = Q * ease(seg(p, .15, .8)), rowH = 30, top = 70
  const ra = eat(thick, q), rb = eat(thin, q), ta = ra.filter(v => v === 0).length, tb = rb.filter(v => v === 0).length
  const col = (cx, list, rest, seed) => ctx => list.forEach((s, i) => { const y = top + (list.length - 1 - i) * rowH, k = 1.5
    if (rest[i] < s) dustBox(ctx, cx, y + 5, (s - rest[i]) * k, rowH - 10, GOLD, seed + 50 + i, .45)
    if (rest[i] > 0) dustBox(ctx, cx + (s - rest[i]) * k, y + 5, rest[i] * k, rowH - 10, LOSS, seed + i, 1.3, 5) })
  const yOf = i => top + (8 - 1 - i) * rowH + rowH / 2, y0 = top + 8 * rowH
  return <Stage label="thick vs thin" draw={ctx => { col(104, thick, ra, 1)(ctx); col(414, thin, rb, 9)(ctx)
      if (q > 0) { dustLine(ctx, [[92, y0], [92, yOf(ta)]], { color: '#fff', seed: 3, per: 4 }); dustLine(ctx, [[402, y0], [402, yOf(tb)]], { color: '#fff', seed: 4, per: 4 }) } }}>
    <T x={170} y={44} c="pt" s={{ fontSize: 15 }}>{ru() ? 'Плотный стакан' : 'Thick book'}</T>
    <T x={480} y={44} c="pt" s={{ fontSize: 15 }}>{ru() ? 'Тонкий стакан' : 'Thin book'}</T>
    <T x={170} y={top + 8 * rowH + 26} c="gold">{ru() ? `${Q} лотов → +${ta} тик` : `${Q} lots → +${ta} tick`}</T>
    <T x={480} y={top + 8 * rowH + 26} c="gold">{ru() ? `${Q} лотов → +${tb} тиков` : `${Q} lots → +${tb} ticks`}</T>
    {p > .85 && <T x={W / 2} y={top + 8 * rowH + 50} s={{ opacity: seg(p, .85, 1) }}>{ru() ? 'Тот же ордер. Разница — сколько продавцов стоит на пути.' : 'Same order. The difference is how many sellers stand in the way.'}</T>}
  </Stage>
}

// price path with liquidity pools above highs / below lows and a round number
const POOLS_PATH = [[50, 250], [120, 190], [170, 150], [215, 205], [265, 150], [320, 245], [380, 205], [430, 262], [485, 230], [540, 262], [600, 215]]
function S_Pools({ p }) {
  const d = ease(seg(p, 0, .5)), a = seg(p, .45, .7), b = seg(p, .6, .85), c = seg(p, .75, 1)
  return <Stage label="liquidity pools" draw={ctx => { dustLine(ctx, cut(POOLS_PATH, d), { seed: 5, per: 4 })
      if (a) dustBox(ctx, 150, 112, 140, 28, GOLD, 31, a * 1.3, 4)
      if (b) dustBox(ctx, 410, 270, 150, 28, LOSS, 32, b * 1.3, 4)
      if (c) { ctx.setLineDash([4, 5]); ctx.strokeStyle = '#fff'; ctx.globalAlpha = .45 * c; ctx.beginPath(); ctx.moveTo(50, 200); ctx.lineTo(610, 200); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1
        dustBox(ctx, 50, 196, 560, 8, '#fff', 33, c * .7, 6) } }}>
    {a > 0 && <g style={{ opacity: a }}><line x1={150} x2={290} y1={148} y2={148} stroke="#fff" strokeOpacity=".4" strokeDasharray="1 3" /><T x={220} y={104} c="gold">{ru() ? 'равные хаи → buy stops' : 'equal highs → buy stops'}</T><T x={300} y={128} a="start" c="fib">{ru() ? 'стопы шортов + покупки на пробой' : 'short stops + breakout buys'}</T></g>}
    {b > 0 && <g style={{ opacity: b }}><line x1={410} x2={560} y1={264} y2={264} stroke="#fff" strokeOpacity=".4" strokeDasharray="1 3" /><T x={485} y={316} s={{ fill: LOSS }}>{ru() ? 'равные лои → sell stops' : 'equal lows → sell stops'}</T><T x={400} y={290} a="end" c="fib">{ru() ? 'стопы лонгов + продажи на пробой' : 'long stops + breakout sells'}</T></g>}
    {c > 0 && <g style={{ opacity: c }}><T x={606} y={192} a="end" c="tag">{ru() ? 'круглое 21 000 — заявки толпы' : 'round 21,000 — crowd orders'}</T></g>}
    {p > .9 && <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Очевидный уровень для толпы = скопление ликвидности' : 'A level obvious to the crowd = a pool of liquidity'}</T>}
  </Stage>
}

const SWEEP = [[50, 200], [140, 250], [220, 212], [300, 255], [370, 222], [440, 250], [478, 292], [520, 236], [570, 190], [612, 130]]
function S_Sweep({ p }) {
  const LOW = 258, d1 = seg(p, 0, .45), d2 = seg(p, .45, .62), d3 = seg(p, .62, 1), path = d2 < 1 ? cut(SWEEP.slice(0, 7), d1 < 1 ? d1 * .83 : .83 + .17 * d2) : cut(SWEEP, .7 + .3 * ease(d3))
  return <Stage label="liquidity sweep" draw={ctx => {
      if (d2 < 1) dustBox(ctx, 280, LOW + 4, 190, 22, LOSS, 41, 1.2 * (1 - d2 * .8), 4)
      if (d2 > 0) { const r = rng(7); for (let j = 0; j < 160 * d2 * (1 - d3); j++) { const sx = 280 + r() * 190, sy = LOW + 4 + r() * 22, f = r() * (.4 + .6 * d2); dustBox(ctx, sx + (478 - sx) * f, sy + (292 - sy) * f, 2, 2, LOSS, j, .9) } }
      if (d2 > .3) dustBox(ctx, 452, 296, 54, 14, GOLD, 43, Math.min(1, d2 * 1.4), 2.5)
      dustLine(ctx, path, { seed: 6, per: 4 }) }}>
    <line x1={130} x2={470} y1={LOW} y2={LOW} stroke="#fff" strokeOpacity=".35" strokeDasharray="1 3" />
    <T x={130} y={LOW + 16} a="start" c="fib">{ru() ? 'минимум — под ним стопы лонгов' : 'the low — long stops below it'}</T>
    {d2 > .2 && <g style={{ opacity: seg(d2, .2, .8) }}><T x={479} y={328} a="middle" c="gold">{ru() ? 'крупный: лимитные покупки' : 'big player: limit buys'}</T><T x={270} y={306} a="end" s={{ fill: LOSS }}>{ru() ? 'стопы → рыночные продажи' : 'stops → market sells'}</T></g>}
    {d3 > .5 && <g style={{ opacity: seg(d3, .5, 1) }}><T x={606} y={118} a="end" c="gold" s={{ fontSize: 14 }}>{ru() ? 'продавцы кончились → разворот' : 'sellers exhausted → reversal'}</T><T x={606} y={100} a="end" c="fib">{ru() ? 'снос без закрепа + закреп выше = M2' : 'sweep without hold + hold above = M2'}</T></g>}
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Крупному нужна ликвидность — цена идёт к ней' : 'The big player needs liquidity — price goes to it'}</T>
  </Stage>
}

function S_Heat({ p }) {
  return <div className="mt-scene ls-3d"><Suspense fallback={<div className="ls-3d-load">{ru() ? 'Загружаю 3D…' : 'Loading 3D…'}</div>}><Heat p={p} /></Suspense>
    <div className="ls-3d-cap">{ru() ? 'Высота = объём лимитных заявок · золото = цена · тяни мышью, чтобы покрутить' : 'Height = resting limit size · gold = price · drag to rotate'}</div></div>
}

const S_Map = ({ p }) => <MindMap p={p} center={L('Цена', 'Price')} formula={L('Цена идёт туда, где агрессия сильнее ликвидности', 'Price goes where aggression beats liquidity')} nodes={[
  { k: L('Лимитные', 'Limit orders'), at: [150, 96], c: WIN, sub: [L('Ждут в стакане', 'Wait in the book'), L('Это ликвидность', 'They are liquidity'), L('Стопы и отложки', 'Stops and pendings'), L('Сами не двигают', 'Don\'t move price')] },
  { k: L('Рыночные', 'Market orders'), at: [490, 96], c: LOSS, sub: [L('Бьют по стакану', 'Hit the book'), L('Это агрессия', 'They are aggression'), L('Пробои, стопы, новости', 'Breakouts, stops, news'), L('Двигают цену', 'Move price')] },
  { k: L('Участники', 'Participants'), at: [320, 322], c: GOLD, sub: [L('Маркет-мейкеры', 'Market makers'), L('Фонды', 'Funds'), L('Алго / HFT', 'Algo / HFT'), L('Ритейл', 'Retail')] },
]} />

const P = (ru, en) => L(ru, en)
export const MARKET = { code: '1', name: L('Как устроен рынок', 'How the market works'),
  idea: L('Цена — это не линия на графике, а результат встречи ордеров. Лимитные ордера ждут и образуют ликвидность, рыночные — бьют по ним и двигают цену. Крупным участникам нужна ликвидность, поэтому цена идёт туда, где она лежит.', 'Price is not a line on a chart but the result of orders meeting. Limit orders wait and form liquidity; market orders hit them and move price. Big players need liquidity, so price goes where it rests.'),
  formula: [[L('Ликвидность', 'Liquidity'), L('лимитные ордера — ждут', 'limit orders — wait')], [L('Агрессия', 'Aggression'), L('рыночные ордера — двигают', 'market orders — move')]],
  shared: [
    { t: L('Стакан: где ждут ордера', 'The order book: where orders wait'), d: L('Лимитные ордера стоят в стакане и ждут. Это и есть ликвидность.', 'Limit orders rest in the book and wait. That is liquidity.'), C: S_Book,
      body: [P('Рынок — это место, где встречаются ордера. Их два типа. ==Лимитный ордер== ждёт в стакане по конкретной цене: «куплю по 21 000», «продам по 21 000.25». ==Рыночный ордер== исполняется сразу, по лучшей цене, которая есть прямо сейчас.', 'A market is where orders meet. There are two kinds. A ==limit order== waits in the book at a set price. A ==market order== fills immediately at the best price available now.'),
        P('Все лимитные ордера вместе — это ==ликвидность==. Снизу стоят покупатели (==бид==), сверху продавцы (==аск==). Расстояние между лучшим бидом и лучшим аском называется ==спред==.', 'All limit orders together are ==liquidity==. Buyers sit below (==bid==), sellers above (==ask==). The gap between best bid and best ask is the ==spread==.'),
        P('Важно: ==лимитные ордера сами цену не двигают==. Они просто ждут. Пока никто не бьёт по стакану, цена стоит, сколько бы там ни было заявок.', 'Key point: ==limit orders do not move price==. They wait. Until someone hits the book, price stands still however many orders rest there.')],
      key: L('Лимитные ордера = ликвидность (ждут). Рыночные = агрессия (действуют).', 'Limit orders = liquidity (wait). Market orders = aggression (act).') },
    { t: L('Рыночный ордер двигает цену', 'A market order moves price'), d: L('Рыночная покупка съедает уровни аска один за другим — каждый съеденный уровень это тик вверх.', 'A market buy eats ask levels one by one — every level eaten is a tick up.'), C: S_Eat,
      body: [P('Цена двигается только тогда, когда ==рыночный ордер съедает уровень в стакане==. Покупатель с рыночным ордером на 120 лотов забирает всё, что стоит на лучшем аске, потом на следующем уровне, и так пока ордер не исполнится.', 'Price moves only when ==a market order eats a level of the book==. A 120-lot market buy takes everything at the best ask, then the next level, until it is filled.'),
        P('Каждый съеденный уровень — это тик вверх. ==Последняя сделка и есть цена==, которую ты видишь на графике. Свеча — просто запись того, какие уровни съели за период.', 'Each eaten level is a tick up. ==The last trade is the price== you see on the chart. A candle is just a record of which levels were eaten in that period.'),
        P('Отсюда главное: цену двигает ==агрессия (рыночные ордера)==, а ==ликвидность (лимитные) её тормозит==.', 'So: price is moved by ==aggression (market orders)== and ==slowed by liquidity (limit orders)==.')],
      key: L('Цена — это место последней сделки. Движение — это съеденные уровни.', 'Price is where the last trade happened. Movement is levels being eaten.') },
    { t: L('Тонкий стакан — быстрое движение', 'Thin book — fast move'), d: L('Один и тот же ордер в плотном стакане сдвигает цену на тик, в тонком — на семь.', 'The same order moves a thick book one tick and a thin book seven.'), C: S_Thin,
      body: [P('Один и тот же рыночный ордер двигает цену по-разному. В ==плотном стакане== 120 лотов съедают уровень-два. В ==тонком== пролетают семь-восемь уровней.', 'The same market order moves price differently. In a ==thick book== 120 lots eat a level or two. In a ==thin== one they fly through seven or eight.'),
        P('Поэтому ==цену двигает не сила покупателя, а отсутствие продавцов на пути==. Резкие импульсы бывают там, где ликвидности мало: на новостях (маркет-мейкеры убирают заявки), на открытии, в обеденные часы.', 'So ==price is moved not by buyer strength but by the absence of sellers in the way==. Sharp moves happen where liquidity is thin: on news (market makers pull quotes), at the open, at lunch.'),
        P('Для нас это значит: ==импульс через пустоту — не обязательно сила==. А медленное движение через плотную зону, наоборот, показывает настоящий интерес.', 'For us: ==a burst through emptiness is not necessarily strength==, while slow progress through a dense zone shows real interest.')],
      key: L('Скорость движения = агрессия ÷ ликвидность на пути.', 'Speed of a move = aggression ÷ liquidity in the way.') },
    { t: L('Где лежит ликвидность', 'Where liquidity rests'), d: L('Над хаями и под лоями — стопы и ордера на пробой. Плюс круглые уровни и границы консолидаций.', 'Above highs and below lows — stops and breakout orders. Plus round numbers and range edges.'), C: S_Pools,
      body: [P('Ликвидность распределена неравномерно — она ==собирается в предсказуемых местах==. Над локальными максимумами стоят стопы шортистов и покупки на пробой (==buy stops==). Под минимумами — стопы лонгистов и продажи на пробой (==sell stops==).', 'Liquidity is not spread evenly — it ==gathers in predictable places==. Above highs sit short stops and breakout buys (==buy stops==); below lows, long stops and breakout sells (==sell stops==).'),
        P('Другие места концентрации: ==круглые уровни== (21 000 на NQ, 4 000 на золоте), ==границы консолидаций==, ==равные максимумы и минимумы==. Чем очевиднее уровень для толпы, тем больше там заявок.', 'Other pools: ==round numbers== (21,000 on NQ, 4,000 on gold), ==range edges==, ==equal highs and lows==. The more obvious a level to the crowd, the more orders sit there.'),
        P('Это и есть наши инструменты: ==strong high/low (I1), консолидация (I4), круглые значения (I5)==. Всё это карта того, где лежит ликвидность.', 'These are our tools: ==strong high/low (I1), consolidation (I4), round numbers (I5)== — a map of where liquidity rests.')],
      key: L('Очевидный для толпы уровень = скопление ликвидности.', 'A level obvious to the crowd = a pool of liquidity.') },
    { t: L('Кто двигает цену', 'Who moves price'), d: L('Крупному нужны продавцы в одном месте — он берёт их под минимумом, где срабатывают стопы.', 'A big player needs sellers in one place — he finds them below the low where stops trigger.'), C: S_Sweep,
      body: [P('Крупный участник не может купить 2 000 контрактов «по рынку»: он сам улетит ценой вверх и купит дорого. Ему нужны ==продавцы в одном месте==. Где они? Под минимумом, где стоят стопы лонгистов.', 'A big player cannot buy 2,000 contracts at market — he would push price up and fill badly. He needs ==sellers in one place==. Where? Below the low, where long stops sit.'),
        P('Цена заходит под минимум, ==стопы срабатывают и превращаются в рыночные продажи==. Крупный в этот момент стоит лимитными покупками и забирает весь этот поток по хорошей цене и без проскальзывания.', 'Price dips below the low, ==stops trigger and become market sells==. The big player waits with limit buys and absorbs that flow at a good price with no slippage.'),
        P('Когда продавцы закончились, давить некому — цена разворачивается. Это ==снятие ликвидности (sweep)==, и именно его мы ловим моделью M2: ==снос минимума без закрепления и закрепление выше==.', 'When sellers run out there is no one left to push — price reverses. That is a ==liquidity sweep==, exactly what model M2 catches: ==a sweep of the low without a hold, then a hold above==.')],
      key: L('Крупному нужна ликвидность — поэтому перед разворотом цена идёт к ней.', 'Big players need liquidity — so before a reversal price goes to it.') },
    { t: L('Карта ликвидности в 3D', 'The liquidity map in 3D'), d: L('Высота — объём заявок на цене. Цена ходит от стены к стене и съедает их.', 'Height is resting size at a price. Price walks from wall to wall and eats them.'), C: S_Heat,
      body: [P('Так ликвидность выглядит на тепловой карте (как в Bookmap): ==высота столбика — объём лимитных заявок== на этой цене в этот момент. Высокие стены стоят на круглых уровнях и над/под экстремумами.', 'This is liquidity on a heatmap (like Bookmap): ==bar height is resting limit size== at that price and time. Tall walls stand at round numbers and beyond extremes.'),
        P('Цена (золотая линия) ==идёт от одной стены к другой==: либо съедает стену и проходит дальше, либо отскакивает. Съеденная стена исчезает — ликвидность забрали.', 'Price (the gold line) ==walks from one wall to another==: it either eats a wall and goes on, or bounces. An eaten wall disappears — the liquidity was taken.'),
        P('Смотри не на свечи, а на то, ==где лежит ликвидность и кому выгодно туда пойти==. Это и есть ответ на вопрос «куда пойдёт цена».', 'Look not at candles but at ==where liquidity rests and who benefits from going there==. That answers "where will price go".')],
      key: L('Цена движется от ликвидности к ликвидности.', 'Price moves from liquidity to liquidity.') },
    { t: L('Майндкарта: как устроен рынок', 'Mind map: how the market works'), d: L('Лимитные ордера держат, рыночные толкают, участники решают, где и когда.', 'Limit orders hold, market orders push, participants decide where and when.'), C: S_Map,
      body: [P('Цена — результат борьбы двух сил: ==рыночные ордера (агрессия)== толкают, ==лимитные ордера (ликвидность)== держат. Кто сильнее на конкретном уровне, туда и движение.', 'Price is the result of two forces: ==market orders (aggression)== push, ==limit orders (liquidity)== hold. Whoever is stronger at a level wins the move.'),
        P('Участники: ==маркет-мейкеры== дают ликвидность и зарабатывают на спреде; ==фонды и крупные== набирают позиции и ищут ликвидность; ==алго и HFT== реагируют за миллисекунды; ==ритейл== ставит стопы в очевидных местах и становится ликвидностью для крупных.', 'Participants: ==market makers== provide liquidity and earn the spread; ==funds and big players== build positions and hunt liquidity; ==algos and HFT== react in milliseconds; ==retail== puts stops in obvious places and becomes liquidity for the big ones.'),
        P('Наша задача — ==не быть ликвидностью, а торговать вместе с тем, кто её забирает==.', 'Our job is ==not to be the liquidity but to trade with whoever takes it==.')],
      key: L('Не будь ликвидностью — торгуй вместе с тем, кто её забирает.', 'Don\'t be the liquidity — trade with whoever takes it.') },
  ] }
