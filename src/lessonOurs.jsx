import { Stage, T, L, tx, ru, dustLine, dustBox, ease, seg, rng, usd, Slider, MindMap, GOLD, WIN, LOSS, W, X0, X1 } from './lessonKit'

// Lesson 3 — the two instruments we trade: NQ (Nasdaq-100 futures) and XAUUSD (gold).
const BLUE = '#8fb8ff'
const P = L

// ——— why these two: liquidity × volatility map (qualitative) ———
const MAP = [['EURUSD', .9, .2], ['ES', .95, .45], ['NQ', .88, .68, 1], [L('Золото', 'Gold'), .8, .74, 1], ['CL', .6, .78], ['BTC', .55, .93], [L('Малые акции', 'Small caps'), .18, .82], [L('Экзотика FX', 'Exotic FX'), .15, .35]]
function S_Pick({ p }) {
  const sx = v => 90 + v * 500, sy = v => 340 - v * 270
  return <Stage label="liquidity vs volatility" draw={ctx => {
      const a = seg(p, .55, .9); if (a) dustBox(ctx, sx(.7), sy(.85), sx(1) - sx(.7), sy(.55) - sy(.85), GOLD, 3, a * .5, 6)
      MAP.forEach(([, x, y, hi], i) => { const t = seg(p, i * .06, .2 + i * .06); if (t) dustBox(ctx, sx(x) - 7, sy(y) - 7, 14, 14, hi ? GOLD : '#fff', 10 + i, t * (hi ? 1.6 : .9), 1.6) }) }}>
    <line x1={90} x2={600} y1={340} y2={340} stroke="#fff" strokeOpacity=".25" /><line x1={90} x2={90} y1={60} y2={340} stroke="#fff" strokeOpacity=".25" />
    <T x={600} y={360} a="end" c="fib">{ru() ? 'ликвидность →' : 'liquidity →'}</T><T x={84} y={66} a="end" c="fib">{ru() ? 'волатильность' : 'volatility'}</T>
    {MAP.map(([n, x, y, hi], i) => <T key={i} x={sx(x) + 12} y={sy(y) + 4} a="start" c={hi ? 'gold' : 'tag'} s={{ opacity: seg(p, i * .06, .2 + i * .06), fontSize: hi ? 14 : 12, fontWeight: hi ? 700 : 400 }}>{tx(n)}</T>)}
    {p > .6 && <T x={sx(.85)} y={sy(.88) - 6} c="gold" s={{ opacity: seg(p, .6, .9) }}>{ru() ? 'наша зона: ликвидно и движется' : 'our zone: liquid and moving'}</T>}
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Почему NQ и золото: много ликвидности и достаточно движения' : 'Why NQ and gold: deep liquidity and enough movement'}</T>
    <T x={W / 2} y={384} c="fib">{ru() ? 'качественная схема, не точные данные' : 'a qualitative sketch, not exact data'}</T>
  </Stage>
}

// ——— intraday profile: volume bars + volatility line over a CME day 18:00 → 17:00 NY ———
const SLOTS = 46, hourOf = k => (18 + k * .5) % 24
const xOf = k => X0 + (X1 - X0) * k / SLOTS, kOf = h => ((h - 18 + 24) % 24) * 2
function profile(kind, day) {
  const vol = [], vty = []
  for (let k = 0; k < SLOTS; k++) { const h = hourOf(k); let v, s
    if (kind === 'nq') {
      v = h >= 18 || h < 2 ? .12 : h < 3 ? .2 : h < 8 ? .28 : h < 8.5 ? .4 : h < 9.5 ? .5 : h < 10.5 ? 1 : h < 12 ? .7 : h < 13.5 ? .45 : h < 15 ? .58 : h < 16 ? .85 : .28
      s = v * .9; if (h === 8.5) { s += day === 'cpi' ? .9 : .3; v += day === 'cpi' ? .5 : .15 } if (h === 9.5) s += .25; if (h === 10) s += .12
      if (day === 'fomc') { if (h >= 9.5 && h < 14) { v *= .75; s *= .65 } if (h === 14) { v += .7; s += 1 } if (h === 14.5) { v += .55; s += .8 } }
      if (day === 'cpi' && h >= 9 && h < 12) { v *= 1.15; s *= 1.15 }
    } else {
      v = h >= 18 || h < 1 ? .25 : h < 3 ? .3 : h < 5 ? .62 : h < 8 ? .48 : h < 8.5 ? .68 : h < 10.5 ? .92 : h < 13.5 ? .58 : .27
      s = v * .9; if (h === 3) s += .25; if (h === 5.5) { v += .15; s += .1 } if (h === 8.5) { s += day === 'cpi' ? 1 : .4; v += day === 'cpi' ? .5 : .2 } if (h === 10) { v += .2; s += .15 }
      if (day === 'fomc') { if (h >= 8.5 && h < 14) s *= .7; if (h === 14) { v += .6; s += 1 } if (h === 14.5) { v += .45; s += .7 } }
    }
    vol.push(Math.min(1.4, v)); vty.push(Math.min(1.6, s)) }
  return { vol, vty }
}
const MARKS = {
  nq: [[8.5, '08:30', L('данные', 'data')], [9.5, '09:30', L('открытие', 'cash open')], [12, '12:00', L('обед', 'lunch')], [14, '14:00', 'FOMC'], [16, '16:00', L('закрытие', 'close')]],
  xau: [[3, '03:00', L('Лондон', 'London')], [5.5, '05:30', 'AM fix'], [8.5, '08:30', L('данные', 'data')], [10, '10:00', 'PM fix'], [13.5, '13:30', 'COMEX']],
}
const SESS = [[18, 2, L('Азия', 'Asia'), '#fff'], [3, 8, L('Лондон', 'London'), BLUE], [8, 17, 'New York', GOLD]]
export const DAYS = [['norm', L('Обычный день', 'Normal day')], ['cpi', L('День CPI', 'CPI day')], ['fomc', L('День FOMC', 'FOMC day')]]
function Profile({ p, st, set, part, kind }) {
  if (part === 'ctl') return <div className="ls-ctl"><div className="seg ls-seg">{DAYS.map(([k, l]) => <button key={k} className={st.day === k ? 'on' : ''} onClick={() => set({ day: k })}>{tx(l)}</button>)}</div>
    <div className="ls-out"><small>{ru() ? 'Столбики — объём, линия — волатильность. Переключи тип дня и посмотри, как переезжает пик.' : 'Bars are volume, the line is volatility. Switch the day type and watch the peak move.'}</small></div></div>
  const { vol, vty } = profile(kind, st.day), n = Math.round(SLOTS * ease(seg(p, 0, .8))), base = 330, hh = 190, bw = (X1 - X0) / SLOTS
  return <Stage label="intraday profile" draw={ctx => {
      for (let k = 0; k < n; k++) dustBox(ctx, xOf(k) + 1.5, base - vol[k] * hh * .75, bw - 3, vol[k] * hh * .75, '#fff', 100 + k, .75, 3.5)
      dustLine(ctx, vty.slice(0, n).map((v, k) => [xOf(k) + bw / 2, base - v * hh * .85]), { seed: 4, per: 3, color: GOLD })
      SESS.forEach(([a, b, , c], i) => { const x1 = xOf(kOf(a)), x2 = xOf(kOf(b)); dustBox(ctx, x1, 352, x2 - x1, 5, c, 300 + i, 1.2, 2) }) }}>
    {MARKS[kind].map(([h, t, l], i) => { const x = xOf(kOf(h)) + bw / 2; return <g key={i} style={{ opacity: seg(p, .3 + i * .1, .5 + i * .1) }}><line x1={x} x2={x} y1={88} y2={base} stroke={GOLD} strokeOpacity=".35" strokeDasharray="1 3" />
      <T x={x} y={70 - (i % 2) * 26} c="gold" s={{ fontSize: 11 }}>{t}</T><T x={x} y={82 - (i % 2) * 26} c="fib">{tx(l)}</T></g> })}
    {[18, 21, 0, 3, 6, 9, 12, 15].map(h => <T key={h} x={xOf(kOf(h))} y={376} c="fib">{String(h).padStart(2, '0')}:00</T>)}<T x={X1} y={376} c="fib" a="end">17:00</T>
    {SESS.map(([a, , l, c], i) => <T key={i} x={xOf(kOf(a)) + 2} y={348} a="start" s={{ fill: c, fontSize: 10.5 }}>{tx(l)}</T>)}
    <T x={W / 2} y={22} c="gold" s={{ fontSize: 14 }}>{(kind === 'nq' ? 'NQ' : 'XAUUSD') + (ru() ? ' · типичный день по NY · ' : ' · a typical day, NY time · ') + tx(DAYS.find(d => d[0] === st.day)[1])}</T>
    <T x={W / 2} y={392} c="fib">{ru() ? 'схема профиля, не точные данные' : 'a sketch of the profile, not exact data'}</T>
  </Stage>
}

// ——— key-times timeline ———
const TIMES = {
  nq: [['18:00', L('Открытие сессии CME, Азия — тонко', 'CME session opens, Asia — thin'), 0], ['02:00–03:00', L('Франкфурт и Лондон: первые объёмы', 'Frankfurt and London: first volume'), 1], ['08:30', L('Макро США: CPI, NFP, PPI, Retail, Claims', 'US macro: CPI, NFP, PPI, Retail, Claims'), 2], ['09:30', L('Открытие кэш-сессии — пик объёма и волатильности', 'Cash open — peak volume and volatility'), 2], ['10:00', L('Данные: ISM, JOLTS, UoM', 'Data: ISM, JOLTS, UoM'), 1], ['11:30–12:00', L('Закрытие Лондона', 'London close'), 1], ['12:00–13:30', L('Обед: тонко, ложные движения', 'Lunch: thin, false moves'), 0], ['14:00 / 14:30', L('FOMC и пресс-конференция (8 раз в год)', 'FOMC and presser (8 a year)'), 2], ['15:00–16:00', L('Последний час, ребалансировки', 'Last hour, rebalancing'), 1], ['16:00', L('Закрытие кэша, после — отчёты мегакапов', 'Cash close, megacap earnings after'), 1], ['17:00–18:00', L('Перерыв CME', 'CME break'), 0]],
  xau: [['18:00–02:00', L('Азия: Шанхай, Токио, физический спрос', 'Asia: Shanghai, Tokyo, physical demand'), 1], ['03:00', L('Открытие Лондона — сильный импульс', 'London open — a strong push'), 2], ['05:30', L('LBMA AM fix (10:30 Лондона)', 'LBMA AM fix (10:30 London)'), 1], ['08:20', L('Открытие основной сессии COMEX', 'COMEX main session opens'), 1], ['08:30', L('Макро США — золото реагирует резко', 'US macro — gold reacts sharply'), 2], ['09:30', L('Открытие акций — второй импульс', 'Stock open — a second push'), 1], ['10:00', L('LBMA PM fix (15:00 Лондона) + данные', 'LBMA PM fix (15:00 London) + data'), 1], ['13:30', L('Закрытие основной сессии COMEX', 'COMEX main session closes'), 1], ['14:00 / 14:30', L('FOMC и пресс-конференция', 'FOMC and presser'), 2], ['17:00–18:00', L('Перерыв', 'Break'), 0]],
}
function Times({ p, kind }) {
  const list = TIMES[kind], y0 = 62, rh = (360 - y0) / list.length
  return <Stage label="key times" draw={ctx => { const n = list.length * ease(seg(p, 0, .85))
      dustLine(ctx, [[150, y0], [150, y0 + (list.length - 1) * rh * Math.min(1, n / list.length)]], { seed: 2, per: 2, mul: .5 })
      list.forEach(([, , w], i) => { if (i < n) dustBox(ctx, 145, y0 + i * rh - 5, 10, 10, w === 2 ? GOLD : w ? '#fff' : '#666', 40 + i, 1.4, 1.5) }) }}>
    {list.map(([t, d, w], i) => <g key={i} style={{ opacity: seg(p * list.length * 1.2, i, i + 1) }}>
      <T x={134} y={y0 + i * rh + 4} a="end" c={w === 2 ? 'gold' : 'tag'} s={{ fontSize: 12.5, fontWeight: w === 2 ? 700 : 400 }}>{t}</T>
      <T x={168} y={y0 + i * rh + 4} a="start" c="tag" s={{ fill: w === 2 ? '#fff' : w ? undefined : 'rgba(255,255,255,.5)', fontSize: 12.5 }}>{tx(d)}</T></g>)}
    <T x={W / 2} y={34} c="gold" s={{ fontSize: 14 }}>{(kind === 'nq' ? 'NQ' : 'XAUUSD') + (ru() ? ' · ключевые времена, NY' : ' · key times, NY')}</T>
  </Stage>
}

// ——— NQ: what it is ———
const MEGA = ['Apple', 'Microsoft', 'Nvidia', 'Amazon', 'Alphabet', 'Meta', 'Broadcom', 'Tesla']
function S_NQ({ p }) {
  const r = rng(13), rest = Array.from({ length: 92 }, () => [350 + r() * 240, 84 + r() * 130, 2 + r() * 3])
  return <Stage label="NQ" draw={ctx => {
      MEGA.forEach((_, i) => { const t = seg(p, i * .05, .25 + i * .05), s = 34 - i * 2.4; if (t) dustBox(ctx, 60 + (i % 2) * 120, 74 + Math.floor(i / 2) * 64, s, s, GOLD, 10 + i, t * 1.2, 2.2) })
      const t = seg(p, .4, .8); rest.forEach(([x, y, s], i) => { if (i < rest.length * t) dustBox(ctx, x, y, s, s, '#fff', 100 + i, .9, 1.5) }) }}>
    {MEGA.map((m, i) => <T key={i} x={60 + (i % 2) * 120 + 40} y={74 + Math.floor(i / 2) * 64 + 20} a="start" c="tag" s={{ opacity: seg(p, i * .05, .25 + i * .05) }}>{m}</T>)}
    <T x={140} y={62} c="gold">{ru() ? 'мегакапы — основной вес' : 'megacaps — most of the weight'}</T>
    <T x={460} y={70} c="fib" s={{ opacity: seg(p, .4, .7) }}>{ru() ? 'остальные ~90 компаний' : 'the other ~90 companies'}</T>
    {p > .75 && <g style={{ opacity: seg(p, .75, 1) }}>
      {[['NQ', ru() ? '$20/пункт · тик $5' : '$20/pt · tick $5'], ['MNQ', ru() ? '$2/пункт · тик $0.50' : '$2/pt · tick $0.50'], ['CME', ru() ? 'вс–пт 18:00–17:00 NY' : 'Sun–Fri 18:00–17:00 NY'], [ru() ? 'Экспир.' : 'Expiry', ru() ? 'мар · июн · сен · дек' : 'Mar · Jun · Sep · Dec']].map(([a, b], k) =>
        <g key={k}><T x={360} y={256 + k * 24} a="start" c="gold" s={{ fontSize: 12.5 }}>{a}</T><T x={430} y={256 + k * 24} a="start" c="tag">{b}</T></g>)}</g>}
    <T x={W / 2} y={34} c="gold" s={{ fontSize: 14 }}>{ru() ? 'NQ — фьючерс на Nasdaq-100: 100 крупнейших нефинансовых компаний Nasdaq' : 'NQ — the Nasdaq-100 future: the 100 largest non-financial Nasdaq companies'}</T>
  </Stage>
}

// ——— gold: what it is + calculator ———
function S_XAU({ p, st, set, part }) {
  const xau = st.xlot * 100 * st.xmove
  if (part === 'ctl') return <div className="ls-ctl">
    <Slider label={ru() ? 'Лоты XAUUSD' : 'XAUUSD lots'} value={st.xlot} min={.01} max={5} step={.01} onChange={v => set({ xlot: v })} show={v => v.toFixed(2)} />
    <Slider label={ru() ? 'Движение, $' : 'Move, $'} value={st.xmove} min={1} max={60} onChange={v => set({ xmove: v })} show={v => '$' + v} />
    <div className="ls-out"><span>XAUUSD <b className="pos">{usd(xau)}</b></span><span>{ru() ? 'то же на MGC' : 'same on MGC'} <b>{+(st.xlot * 10).toFixed(2)} {ru() ? 'контр.' : 'contr.'}</b></span>
      <small>{ru() ? `1 лот = 100 унций у большинства брокеров: $1 движения = $100 на лот. GC (100 oz) = 1 лот, MGC (10 oz) = 0.1 лота.` : `1 lot = 100 oz at most brokers: a $1 move = $100 a lot. GC (100 oz) = 1 lot, MGC (10 oz) = 0.1 lot.`}</small></div>
  </div>
  const a = seg(p, 0, .5), b = seg(p, .45, 1)
  return <Stage label="XAUUSD" draw={ctx => { dustBox(ctx, 90, 120, 140, 60, GOLD, 1, a * 1.5, 2.5); dustBox(ctx, 110, 100, 100, 22, GOLD, 2, a * 1.3, 2.5)
      if (b) { dustBox(ctx, 360, 96, 220, 34, BLUE, 3, b * .5, 5); dustBox(ctx, 360, 150, 220, 34, '#fff', 4, b * .45, 5); dustBox(ctx, 360, 204, 220, 34, '#fff', 5, b * .3, 5) } }}>
    <T x={160} y={210} c="pt" s={{ fontSize: 14, opacity: a }}>{ru() ? '1 тройская унция' : '1 troy ounce'}</T><T x={160} y={228} c="fib" s={{ opacity: a }}>{ru() ? 'цена в долларах США' : 'priced in US dollars'}</T>
    {b > 0 && <g style={{ opacity: b }}><T x={470} y={117} c="tag" s={{ fill: '#fff' }}>{ru() ? 'XAUUSD — спот/CFD у брокера' : 'XAUUSD — spot/CFD at a broker'}</T>
      <T x={470} y={171} c="tag" s={{ fill: '#fff' }}>{ru() ? 'GC — фьючерс COMEX, 100 oz' : 'GC — COMEX future, 100 oz'}</T>
      <T x={470} y={225} c="tag" s={{ fill: '#fff' }}>{ru() ? 'MGC — микро, 10 oz' : 'MGC — micro, 10 oz'}</T>
      <T x={470} y={270} c="fib">{ru() ? 'основной рынок — Лондон (OTC) и COMEX' : 'main venues — London (OTC) and COMEX'}</T>
      <T x={470} y={288} c="fib">{ru() ? 'GC: $100 за $1 движения, тик 0.10 = $10' : 'GC: $100 per $1 move, tick 0.10 = $10'}</T></g>}
    <T x={W / 2} y={34} c="gold" s={{ fontSize: 14 }}>{ru() ? 'XAUUSD — цена унции золота в долларах' : 'XAUUSD — the dollar price of an ounce of gold'}</T>
  </Stage>
}

// gold vs real yields — mirrored (illustrative)
function S_XAUCorr({ p }) {
  const r = rng(6), N = 80, yl = [], gd = []; let v = 0; for (let i = 0; i < N; i++) { v += (r() - .5) * .18 + Math.sin(i / 11) * .05; yl.push(v); gd.push(-v + (r() - .5) * .25) }
  const n = Math.floor(N * ease(seg(p, 0, .85))), sx = i => 70 + i * 6.8
  return <Stage label="gold vs real yields" draw={ctx => { dustLine(ctx, yl.slice(0, n).map((v, i) => [sx(i), 150 - v * 45]), { seed: 2, per: 3, color: BLUE }); dustLine(ctx, gd.slice(0, n).map((v, i) => [sx(i), 270 - v * 45]), { seed: 3, per: 4, color: GOLD }) }}>
    <T x={70} y={86} a="start" s={{ fill: BLUE }}>{ru() ? 'реальные доходности США (10Y TIPS) / доллар' : 'US real yields (10Y TIPS) / dollar'}</T>
    <T x={70} y={340} a="start" c="gold">{ru() ? 'золото' : 'gold'}</T>
    <T x={600} y={210} a="end" c="tag">{ru() ? 'зеркало: доходности ↑ → золото ↓' : 'mirror: yields ↑ → gold ↓'}</T>
    <T x={W / 2} y={34} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Золото не платит процентов — поэтому оно против ставок и доллара' : 'Gold pays no interest — so it trades against yields and the dollar'}</T>
    <T x={W / 2} y={384} c="fib">{ru() ? 'иллюстрация связи, связь не постоянная' : 'illustration; the link is not constant'}</T>
  </Stage>
}

// comparison + checklist
const CMP = [
  [L('Что это', 'What'), L('Фьючерс на Nasdaq-100', 'Nasdaq-100 future'), L('Унция золота в $', 'An ounce of gold in $')],
  [L('Где', 'Where'), 'CME', L('Лондон OTC, COMEX, брокеры', 'London OTC, COMEX, brokers')],
  [L('Стоимость хода', 'Move value'), L('NQ $20/пт · MNQ $2/пт', 'NQ $20/pt · MNQ $2/pt'), L('1 лот $100/$1 · MGC $10/$1', '1 lot $100/$1 · MGC $10/$1')],
  [L('Главный драйвер', 'Main driver'), L('Ставки, доходности, мегакапы', 'Rates, yields, megacaps'), L('Реальные ставки, доллар, страх', 'Real yields, dollar, fear')],
  [L('Лучшее время', 'Best hours'), L('08:30–11:30 NY', '08:30–11:30 NY'), L('03:00–05:00 и 08:20–11:00 NY', '03:00–05:00 and 08:20–11:00 NY')],
  [L('Опасно', 'Danger'), L('Обед, FOMC, отчёты после 16:00', 'Lunch, FOMC, earnings after 16:00'), L('08:30, FOMC, геополитика', '08:30, FOMC, geopolitics')],
  [L('Характер', 'Character'), L('Импульс от открытия, тренд дня', 'Push from the open, day trend'), L('Резкие снятия ликвидности', 'Sharp liquidity sweeps')],
]
function S_Compare({ p }) {
  const x0 = 150, cw = 236, y0 = 84, rh = 40
  return <Stage label="NQ vs gold" draw={ctx => { [0, 1].forEach(c => dustBox(ctx, x0 + c * cw + 10, y0 - 24, cw - 20, 4, c ? GOLD : '#fff', 5 + c, seg(p, 0, .2) * 1.5, 2)) }}>
    {['NQ', 'XAUUSD'].map((h, c) => <T key={c} x={x0 + c * cw + cw / 2} y={y0 - 32} c="pt" s={{ fontSize: 15, fill: c ? GOLD : '#fff' }}>{h}</T>)}
    {CMP.map((row, r) => <g key={r} style={{ opacity: seg(p, .1 + r * .1, .25 + r * .1) }}>
      <line x1={30} x2={x0 + 2 * cw} y1={y0 + r * rh + rh - 10} y2={y0 + r * rh + rh - 10} stroke="#fff" strokeOpacity=".07" />
      <T x={x0 - 10} y={y0 + r * rh + 12} a="end" c="fib" s={{ fontSize: 11.5 }}>{tx(row[0])}</T>
      {row.slice(1).map((v, c) => <T key={c} x={x0 + c * cw + cw / 2} y={y0 + r * rh + 12} c="tag" s={{ fill: r === 5 ? LOSS : r === 4 ? WIN : undefined }}>{tx(v)}</T>)}</g>)}
    <T x={W / 2} y={28} c="gold" s={{ fontSize: 14 }}>{ru() ? 'NQ и золото: шпаргалка' : 'NQ and gold: a cheat sheet'}</T>
  </Stage>
}

const NQDrivers = ({ p }) => <MindMap p={p} center="NQ" formula={L('NQ = ставки × мегакапы × риск-аппетит', 'NQ = rates × megacaps × risk appetite')} nodes={[
  { k: L('Ставки', 'Rates'), at: [140, 96], c: BLUE, sub: [L('Решения ФРС', 'Fed decisions'), L('Доходность 10Y', '10Y yield'), L('Ожидания снижений', 'Cut expectations')] },
  { k: L('Данные США', 'US data'), at: [500, 96], c: GOLD, sub: [L('CPI, PPI', 'CPI, PPI'), L('NFP, безработица', 'NFP, jobless'), L('Retail, ISM', 'Retail, ISM')] },
  { k: L('Мегакапы и риск', 'Megacaps & risk'), at: [320, 322], c: WIN, sub: [L('Отчёты', 'Earnings'), L('Тема ИИ', 'AI theme'), L('VIX', 'VIX'), L('Геополитика', 'Geopolitics')] }]} />
const XAUDrivers = ({ p }) => <MindMap p={p} center={L('Золото', 'Gold')} formula={L('Золото = против ставок и доллара + страх + спрос', 'Gold = against yields and dollar + fear + demand')} nodes={[
  { k: L('Ставки и доллар', 'Yields & dollar'), at: [140, 96], c: BLUE, sub: [L('Реальные доходности ↓', 'Real yields ↓'), L('DXY ↓', 'DXY ↓'), L('Снижения ставок ФРС', 'Fed cuts')] },
  { k: L('Страх', 'Fear'), at: [500, 96], c: LOSS, sub: [L('Войны, кризисы', 'Wars, crises'), L('Санкции', 'Sanctions'), L('Падение акций', 'Stock selloffs')] },
  { k: L('Спрос и данные', 'Demand & data'), at: [320, 322], c: GOLD, sub: [L('Центробанки', 'Central banks'), L('Китай, Индия', 'China, India'), L('CPI, NFP', 'CPI, NFP'), L('ETF', 'ETFs')] }]} />

export const OURS = { code: '3', name: L('Наши инструменты: NQ и XAUUSD', 'Our instruments: NQ and XAUUSD'),
  idea: L('Мы торгуем два инструмента: NQ — фьючерс на Nasdaq-100, и XAUUSD — золото. У обоих глубокая ликвидность, хорошее движение и понятные часы. Но двигают их разные силы, и лучшее время у них разное — это нужно знать наизусть.', 'We trade two instruments: NQ, the Nasdaq-100 future, and XAUUSD, gold. Both have deep liquidity, good movement and clear hours. But different forces move them and their best hours differ — know them by heart.'),
  formula: [['NQ', L('ставки · данные · мегакапы', 'rates · data · megacaps')], [L('Золото', 'Gold'), L('реальные ставки · доллар · страх', 'real yields · dollar · fear')]],
  branches: [['nq', 'NQ'], ['xau', L('Золото XAUUSD', 'Gold XAUUSD')]],
  shared: [
    { t: L('Почему NQ и золото', 'Why NQ and gold'), d: L('Ликвидно и движется: достаточно движения для RR и достаточно ликвидности для чистых уровней.', 'Liquid and moving: enough movement for RR and enough liquidity for clean levels.'), C: S_Pick,
      body: [P('Для нашего подхода инструмент должен давать две вещи. ==Ликвидность== — чтобы уровни и снятия ликвидности были чистыми, а исполнение без проскальзывания. ==Волатильность== — чтобы за сессию цена проходила расстояние, достаточное для нормального RR.', 'Our approach needs two things from an instrument. ==Liquidity== — so levels and sweeps are clean and fills have no slippage. ==Volatility== — so price covers enough distance in a session for a proper RR.'),
        P('EURUSD очень ликвиден, но двигается мало. Крипта и малые акции двигаются сильно, но ликвидность тоньше и движения рваные. ==NQ и золото — в золотой середине==: огромная ликвидность и сильное дневное движение.', 'EURUSD is very liquid but moves little. Crypto and small caps move a lot but liquidity is thinner and moves are ragged. ==NQ and gold sit in the sweet spot==: huge liquidity and strong daily range.'),
        P('Ещё плюс: оба торгуются ==почти круглосуточно на CME==, и их ==уровни (экстремумы, круглые числа, консолидации) отрабатывают очень чисто== — именно на этом построены наши теории и модели.', 'Another plus: both trade ==almost around the clock on CME==, and their ==levels (extremes, round numbers, ranges) play out very cleanly== — the base of our theories and models.')],
      key: L('Наш инструмент = глубокая ликвидность + достаточная волатильность.', 'Our instrument = deep liquidity + enough volatility.') },
  ],
  branch: {
    nq: [
      { t: L('NQ: что это', 'NQ: what it is'), d: L('Фьючерс CME на Nasdaq-100. Основной вес — мегакапы. $20 за пункт, микро — $2.', 'A CME future on the Nasdaq-100. Megacaps carry most of the weight. $20 a point, micro $2.'), C: S_NQ,
        body: [P('NQ — ==фьючерс E-mini Nasdaq-100== на бирже CME. Nasdaq-100 — 100 крупнейших нефинансовых компаний Nasdaq, и ==около половины веса приходится на мегакапы==: Apple, Microsoft, Nvidia, Amazon, Alphabet, Meta, Broadcom, Tesla. Когда двигаются они, двигается весь индекс.', 'NQ is ==the E-mini Nasdaq-100 future== on CME. The Nasdaq-100 is the 100 largest non-financial Nasdaq companies, and ==roughly half the weight sits in megacaps==: Apple, Microsoft, Nvidia, Amazon, Alphabet, Meta, Broadcom, Tesla. When they move, the index moves.'),
          P('Спецификация: ==NQ — $20 за пункт, тик 0.25 = $5. MNQ — $2 за пункт, тик $0.50== — в 10 раз меньше, удобно для точного сайзинга. Торги ==с воскресенья 18:00 до пятницы 17:00 по NY== с часовым перерывом 17:00–18:00 каждый день.', 'Specs: ==NQ $20 a point, tick 0.25 = $5. MNQ $2 a point, tick $0.50== — ten times smaller, handy for precise sizing. Trading runs ==Sunday 18:00 to Friday 17:00 NY== with a daily 17:00–18:00 break.'),
          P('Экспирации квартальные: ==март, июнь, сентябрь, декабрь==. Примерно за неделю до экспирации объём переходит в следующий контракт — следи, какой контракт сейчас основной, иначе увидишь неправильный объём и уровни.', 'Quarterly expiries: ==March, June, September, December==. About a week before, volume rolls to the next contract — check which is the front month, or you\'ll read the wrong volume and levels.')],
        key: L('NQ = мегакапы. $20/пт, MNQ $2/пт. Торгуй основной контракт.', 'NQ = megacaps. $20/pt, MNQ $2/pt. Trade the front month.') },
      { t: L('NQ: что двигает', 'NQ: what moves it'), d: L('Ставки и доходности, данные США, мегакапы и риск-аппетит.', 'Rates and yields, US data, megacaps and risk appetite.'), C: NQDrivers,
        body: [P('Главный драйвер — ==ставки и доходность 10-летних облигаций==. Технологические компании ценятся за будущие прибыли, а высокие ставки делают будущие деньги дешевле. Поэтому ==рост доходностей обычно давит на NQ, падение — поддерживает==.', 'The main driver is ==rates and the 10-year yield==. Tech is valued on future profits, and high rates make future money worth less. So ==rising yields usually weigh on NQ, falling yields support it==.'),
          P('Отсюда сила ==макро-данных: CPI, PPI, NFP, Retail Sales== и решений ==FOMC== — всё, что меняет ожидания по ставкам. Отдельный драйвер — ==отчёты мегакапов== (Nvidia, Apple, Microsoft): одна компания может сдвинуть весь индекс на проценты.', 'Hence the power of ==macro data: CPI, PPI, NFP, Retail Sales== and ==FOMC== decisions — anything that shifts rate expectations. A separate driver is ==megacap earnings== (Nvidia, Apple, Microsoft): one company can move the whole index by percent.'),
          P('Фон задаёт ==риск-аппетит==: при страхе (рост VIX, геополитика) деньги уходят из технологий. NQ двигается сильнее S&P 500 в обе стороны — это ==индекс с бетой выше рынка==.', 'The backdrop is ==risk appetite==: in fear (VIX up, geopolitics) money leaves tech. NQ moves more than the S&P 500 both ways — it is ==a higher-beta index==.')],
        key: L('Доходности ↑ → NQ ↓. Данные и отчёты мегакапов — главные события.', 'Yields ↑ → NQ ↓. Data and megacap earnings are the big events.') },
      { t: L('NQ: время, ликвидность, волатильность', 'NQ: time, liquidity, volatility'), d: L('Профиль дня по NY. Переключи обычный день, CPI и FOMC.', 'The day\'s profile in NY time. Switch normal, CPI and FOMC days.'), C: p => <Profile {...p} kind="nq" />, ctl: true,
        body: [P('В Азию NQ ==тонкий и медленный==, в Лондон появляется первый объём. Главное начинается в ==08:30 (данные)== и особенно в ==09:30 — открытие кэш-сессии==: первые 30–60 минут дают максимум объёма и волатильности за день. Это наше основное окно.', 'In Asia NQ is ==thin and slow==; London brings first volume. The real action starts at ==08:30 (data)== and especially ==09:30 — the cash open==: the first 30–60 minutes carry the day\'s peak volume and volatility. That is our main window.'),
          P('С ==12:00 до 13:30 — обед==: ликвидность падает, много ложных пробоев. После 14:00 активность возвращается, ==15:00–16:00== — последний час с ребалансировками.', '==12:00–13:30 is lunch==: liquidity drops, many false breaks. Activity returns after 14:00; ==15:00–16:00== is the last hour with rebalancing.'),
          P('В ==день CPI== пик переезжает на 08:30, и всё утро волатильнее. В ==день FOMC== утро вялое, а главное движение — ==в 14:00 и 14:30 (пресс-конференция)==, часто сначала ложное. Переключи тип дня и посмотри.', 'On ==CPI day== the peak moves to 08:30 and the whole morning is more volatile. On ==FOMC day== the morning is sleepy and the big move is ==at 14:00 and 14:30 (presser)==, often fake at first. Switch the day type.')],
        key: L('Основное окно NQ — 08:30–11:30 NY. Обед и FOMC — осторожно.', 'NQ\'s main window is 08:30–11:30 NY. Careful at lunch and FOMC.') },
      { t: L('NQ: ключевые времена', 'NQ: key times'), d: L('Все важные времена дня по NY — выучи наизусть.', 'Every important time of the day in NY — learn them by heart.'), C: p => <Times {...p} kind="nq" />,
        body: [P('Золотым отмечены ==времена, когда цена может резко ускориться==: 08:30, 09:30, FOMC в 14:00/14:30. В эти моменты ==либо стоп уже стоит и риск уменьшен, либо ты вне рынка== — правила своей фирмы по новостям проверь заранее.', 'Gold marks ==times when price can suddenly accelerate==: 08:30, 09:30, FOMC at 14:00/14:30. At these moments ==either your stop is set and risk reduced, or you\'re flat== — check your firm\'s news rules in advance.'),
          P('Серым — ==тонкие периоды== (Азия, обед, перерыв). Модели там срабатывают хуже, а уровни чаще ==пробиваются ложно==.', 'Grey marks ==thin periods== (Asia, lunch, break). Models work worse there and levels ==break falsely== more often.'),
          P('Отчёты мегакапов выходят ==после 16:00==: если держишь позицию после закрытия кэша, проверь календарь отчётов.', 'Megacap earnings come ==after 16:00==: if you hold past the cash close, check the earnings calendar.')],
        key: L('08:30 · 09:30 · 14:00 — главные времена NQ.', '08:30 · 09:30 · 14:00 — NQ\'s key times.') },
    ],
    xau: [
      { t: L('Золото: что это', 'Gold: what it is'), d: L('Цена унции в долларах. Спот/CFD у брокера или фьючерсы GC/MGC на COMEX. Посчитай лот.', 'The dollar price of an ounce. Spot/CFD at a broker or GC/MGC futures on COMEX. Size a lot.'), C: S_XAU, ctl: true,
        body: [P('XAUUSD — ==цена одной тройской унции золота в долларах США==. Основной мировой рынок золота — ==внебиржевой Лондон (LBMA)== и ==фьючерсы COMEX== (часть CME Group). У брокеров золото торгуется как спот или CFD.', 'XAUUSD is ==the US-dollar price of one troy ounce of gold==. The main venues are ==London OTC (LBMA)== and ==COMEX futures== (part of CME Group). Brokers offer gold as spot or CFD.'),
          P('Размеры: у большинства брокеров ==1 лот XAUUSD = 100 унций, $1 движения = $100 на лот==, 0.01 лота = $1. Фьючерс ==GC = 100 унций (тик 0.10 = $10), MGC = 10 унций==. Подвигай калькулятор.', 'Sizes: at most brokers ==1 XAUUSD lot = 100 oz, a $1 move = $100 a lot==, 0.01 lot = $1. Futures: ==GC = 100 oz (tick 0.10 = $10), MGC = 10 oz==. Try the calculator.'),
          P('Золото ==сильно движется в долларах==: дневной ход в десятки долларов — норма. Поэтому ==сайзинг считай от стопа в долларах==, а не от «привычного количества лотов».', 'Gold ==moves a lot in dollar terms==: a daily range of tens of dollars is normal. So ==size from the stop in dollars==, not from a "usual lot size".')],
        key: L('1 лот = 100 oz = $100 за $1. Сайзинг — от стопа.', '1 lot = 100 oz = $100 per $1. Size from the stop.') },
      { t: L('Золото: что двигает', 'Gold: what moves it'), d: L('Реальные ставки, доллар, страх и спрос центробанков.', 'Real yields, the dollar, fear and central-bank demand.'), C: XAUDrivers,
        body: [P('Золото ==не платит процентов==. Когда реальные ставки (доходность минус инфляция) растут, держать золото невыгодно — оно падает. Когда ставки снижаются, золото растёт. Это ==главная связь: реальные доходности ↑ → золото ↓==.', 'Gold ==pays no interest==. When real yields (yield minus inflation) rise, holding gold is costly and it falls; when they drop, gold rises. ==The core link: real yields ↑ → gold ↓==.'),
          P('Золото считается в долларах, поэтому ==сильный доллар (DXY) обычно давит на золото==. А ещё это ==защитный актив==: войны, кризисы, санкции и обвалы акций приводят деньги в золото.', 'Gold is priced in dollars, so ==a strong dollar (DXY) usually weighs on gold==. It is also ==a safe haven==: wars, crises, sanctions and stock selloffs bring money into gold.'),
          P('Долгосрочный фон — ==покупки центробанков== и физический спрос Китая и Индии. Внутри дня золото резко реагирует на ==CPI, NFP и FOMC==: всё, что меняет ожидания по ставкам ФРС.', 'The long-term backdrop is ==central-bank buying== and physical demand from China and India. Intraday, gold reacts sharply to ==CPI, NFP and FOMC==: anything that shifts Fed rate expectations.')],
        key: L('Ставки и доллар ↑ → золото ↓. Страх ↑ → золото ↑.', 'Yields and dollar ↑ → gold ↓. Fear ↑ → gold ↑.') },
      { t: L('Золото против ставок', 'Gold against yields'), d: L('Зеркальная связь с реальными доходностями и долларом.', 'A mirror link with real yields and the dollar.'), C: S_XAUCorr,
        body: [P('На графике — идея связи: когда ==реальные доходности и доллар растут, золото обычно падает==, и наоборот. Поэтому перед сессией полезно посмотреть ==DXY и доходность 10Y==: если они резко двигаются, золото почти наверняка отреагирует.', 'The chart shows the idea: when ==real yields and the dollar rise, gold usually falls==, and vice versa. So before a session glance at ==DXY and the 10Y yield==: if they move hard, gold will likely react.'),
          P('Связь ==не постоянная==: в периоды страха или массовых покупок центробанков золото может расти вместе с доходностями. Поэтому это ==фон, а не сигнал на вход== — вход всё равно только по нашей схеме Theory + Model.', 'The link is ==not constant==: in fear or heavy central-bank buying gold can rise with yields. So it is ==a backdrop, not an entry signal== — entries still come only from Theory + Model.')],
        key: L('DXY и 10Y — фон для золота, а не сигнал.', 'DXY and 10Y are gold\'s backdrop, not a signal.') },
      { t: L('Золото: время, ликвидность, волатильность', 'Gold: time, liquidity, volatility'), d: L('Профиль дня по NY: Лондон, фиксинги, COMEX. Переключи тип дня.', 'The day\'s profile in NY time: London, fixes, COMEX. Switch the day type.'), C: p => <Profile {...p} kind="xau" />, ctl: true,
        body: [P('Золото живее NQ ==в Азию==: Шанхай и Токио дают физический спрос. Первый сильный импульс — ==открытие Лондона в 03:00 по NY==: часто снимается ликвидность азиатского диапазона.', 'Gold is livelier than NQ ==in Asia==: Shanghai and Tokyo bring physical demand. The first strong push is ==the London open at 03:00 NY==, often sweeping the Asian range.'),
          P('Дальше важны ==фиксинги LBMA (05:30 и 10:00 по NY)==, ==открытие основной сессии COMEX в 08:20== и ==данные США в 08:30== — самое волатильное время дня. После ==13:30 (закрытие основной сессии COMEX)== ликвидность заметно падает.', 'Then come ==the LBMA fixes (05:30 and 10:00 NY)==, ==the COMEX main session at 08:20== and ==US data at 08:30== — the most volatile time of the day. After ==13:30 (COMEX main close)== liquidity drops noticeably.'),
          P('В дни CPI и FOMC золото ==реагирует резче NQ==: движения на десятки долларов за минуты. Внимание к переходу на летнее время: ==в марте и конце октября–начале ноября лондонские времена на 1–3 недели сдвигаются на час== относительно NY.', 'On CPI and FOMC days gold ==reacts harder than NQ==: tens of dollars in minutes. Watch daylight saving: ==in March and late Oct–early Nov London times shift by an hour vs NY for 1–3 weeks==.')],
        key: L('Окна золота: 03:00–05:00 и 08:20–11:00 NY.', 'Gold\'s windows: 03:00–05:00 and 08:20–11:00 NY.') },
      { t: L('Золото: ключевые времена', 'Gold: key times'), d: L('Все важные времена дня по NY.', 'Every important time of the day in NY.'), C: p => <Times {...p} kind="xau" />,
        body: [P('Золотым отмечены ==открытие Лондона (03:00), данные США (08:30) и FOMC (14:00/14:30)== — моменты самых резких движений. Белым — фиксинги и сессия COMEX, когда ликвидность растёт и уровни отрабатывают чище.', 'Gold marks ==the London open (03:00), US data (08:30) and FOMC (14:00/14:30)== — the sharpest moments. White marks the fixes and COMEX hours, when liquidity rises and levels play out cleaner.'),
          P('Золото любит ==снимать ликвидность резко==: прошёл стопы за экстремумом и сразу развернулся. Поэтому на золоте особенно важна ==модель M2 (снос без закрепа и закреп обратно)== и спокойствие при проколах.', 'Gold likes ==sharp liquidity sweeps==: runs the stops beyond an extreme and reverses at once. So on gold ==model M2 (sweep without hold, then hold back)== and calm through spikes matter most.')],
        key: L('03:00 · 08:30 · 14:00 — главные времена золота.', '03:00 · 08:30 · 14:00 — gold\'s key times.') },
    ],
  },
  tail: [
    { t: L('Шпаргалка: NQ и золото', 'Cheat sheet: NQ and gold'), d: L('Всё главное в одной таблице.', 'Everything that matters in one table.'), C: S_Compare,
      body: [P('Перед каждой сессией пройди ==чек-лист==: какой сегодня тип дня (обычный, CPI, FOMC, отчёты мегакапов)? Где ключевые времена? Что делают ==доходности и доллар==? Какой контракт NQ сейчас основной?', 'Before every session run the ==checklist==: what kind of day is it (normal, CPI, FOMC, megacap earnings)? Where are the key times? What are ==yields and the dollar== doing? Which NQ contract is the front month?'),
        P('Дальше — только наша схема: ==Theory + Model, две стрелки в одну сторону==. Знание инструмента не даёт сигнала на вход, оно говорит, ==когда торговать и когда лучше не торговать==.', 'Then only our scheme: ==Theory + Model, two arrows the same way==. Knowing the instrument gives no entry; it tells you ==when to trade and when to stay out==.')],
      key: L('Знай свой инструмент: время, драйверы, размер хода.', 'Know your instrument: time, drivers, move size.') },
  ] }
