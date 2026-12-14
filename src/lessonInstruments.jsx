import { Stage, T, L, tx, ru, dustLine, dustBox, cut, ease, seg, rng, usd, Slider, GOLD, WIN, LOSS, W, X0, X1 } from './lessonKit'

// Lesson 2 — markets (forex, stocks, indices, crypto) and the contracts we trade them with (futures, perps, CFD).
const BLUE = '#8fb8ff'
const NY = h => X0 + (X1 - X0) * h / 24          // x of an hour on a 24h NY-time bar

// ——— overview matrix ———
const ROWS = [L('Форекс', 'Forex'), L('Акции', 'Stocks'), L('Индексы', 'Indices'), L('Крипта', 'Crypto')]
const COLS = [L('Спот', 'Spot'), L('Фьючерсы', 'Futures'), 'Perps', 'CFD']
const CELLS = [
  [[L('EURUSD · межбанк', 'EURUSD · interbank'), 2], [L('6E · на CME', '6E · on CME'), 1], [L('редко', 'rare'), 0], [L('EURUSD · у брокера', 'EURUSD · at a broker'), 2]],
  [[L('AAPL · на Nasdaq', 'AAPL · on Nasdaq'), 2], [L('редко', 'rare'), 0], [L('редко', 'rare'), 0], [L('AAPL CFD', 'AAPL CFD'), 1]],
  [[L('индекс не купить · ETF QQQ', 'not buyable · ETF QQQ'), 1], [L('NQ, ES · на CME', 'NQ, ES · on CME'), 2], [L('редко', 'rare'), 0], [L('US100, US500', 'US100, US500'), 2]],
  [[L('BTC · на биржах', 'BTC · on exchanges'), 2], [L('BTC · на CME', 'BTC · on CME'), 1], [L('BTC-PERP · главный объём', 'BTC-PERP · main volume'), 2], [L('BTCUSD · у брокера', 'BTCUSD · at a broker'), 1]],
]
function S_Matrix({ p }) {
  const x0 = 150, cw = 118, y0 = 92, rh = 66
  return <Stage label="markets × contracts" draw={ctx => CELLS.forEach((row, r) => row.forEach(([, lvl], c) => { const t = seg(p, .08 + r * .16, .3 + r * .16); if (!t) return
      dustBox(ctx, x0 + c * cw + 6, y0 + r * rh + 6, cw - 12, rh - 12, lvl === 2 ? GOLD : '#fff', 10 + r * 4 + c, t * (lvl === 2 ? .5 : lvl ? .3 : .1), lvl === 2 ? 6 : 9) }))}>
    {COLS.map((c, k) => <T key={k} x={x0 + k * cw + cw / 2} y={y0 - 14} c="pt" s={{ fontSize: 14 }}>{tx(c)}</T>)}
    {ROWS.map((r, k) => <T key={k} x={x0 - 12} y={y0 + k * rh + rh / 2 + 5} a="end" c="pt" s={{ fontSize: 14, opacity: seg(p, .05 + k * .16, .2 + k * .16) }}>{tx(r)}</T>)}
    {CELLS.map((row, r) => row.map(([t, lvl], c) => { const op = seg(p, .15 + r * .16, .35 + r * .16); const words = tx(t).split(' · ')
      return <g key={r + '-' + c} style={{ opacity: op }}>{words.map((w, j) => <T key={j} x={x0 + c * cw + cw / 2} y={y0 + r * rh + rh / 2 + 4 + (j - (words.length - 1) / 2) * 14} c={lvl === 2 ? 'tag' : 'fib'} s={{ fontSize: lvl ? 11.5 : 11, fill: lvl === 2 ? '#fff' : undefined }}>{w}</T>)}</g> }))}
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Рынок — что торгуем. Контракт — как торгуем.' : 'Market — what we trade. Contract — how we trade it.'}</T>
    <T x={W / 2} y={384} c="fib">{ru() ? 'золото — где основной объём' : 'gold — where the main volume is'}</T>
  </Stage>
}

// ——— forex: no central exchange + sessions ———
const BANKS = [[320, 66], [452, 96], [500, 166], [440, 236], [320, 256], [200, 236], [140, 166], [188, 96]]
function S_Forex({ p }) {
  const a = seg(p, 0, .45), b = seg(p, .45, 1), q = ['1.08412', '1.08414', '1.08411', '1.08413', '1.08412', '1.08415', '1.08410', '1.08413']
  return <Stage label="forex" draw={ctx => {
      BANKS.forEach((u, i) => BANKS.forEach((v, j) => { if (j <= i || (j - i) % 3 === 0) return; dustLine(ctx, cut([u, v], a), { seed: i * 9 + j, gap: 4, per: 1, spread: .8, mul: .35 }) }))
      BANKS.forEach((u, i) => dustBox(ctx, u[0] - 10, u[1] - 10, 20, 20, i % 3 ? '#fff' : GOLD, 80 + i, a * 1.3, 3))
      if (b) { const y = 352; [[19, 28, '#fff', .35], [3, 12, BLUE, .5], [8, 17, GOLD, .5]].forEach(([s, e, c, m], k) => { const segs = e > 24 ? [[s, 24], [0, e - 24]] : [[s, e]]
        segs.forEach(([x, z], j) => dustBox(ctx, NY(x), y - 10 - k * 7, NY(z) - NY(x), 6, c, 200 + k * 3 + j, m * b * 2, 3)) })
        dustBox(ctx, NY(8), 324, NY(12) - NY(8), 30, '#fff', 260, b * .6, 5) } }}>
    {BANKS.map((u, i) => <T key={i} x={u[0]} y={u[1] + (u[1] < 166 ? -16 : u[1] > 166 ? 26 : -16)} c="fib" s={{ opacity: a }}>{i % 3 ? (ru() ? 'банк' : 'bank') : 'ECN'} · {q[i]}</T>)}
    <T x={320} y={162} c="pt" s={{ fontSize: 14, opacity: a }}>{ru() ? 'нет единой биржи' : 'no single exchange'}</T>
    <T x={320} y={180} c="fib" s={{ opacity: a }}>{ru() ? 'цены чуть-чуть разные' : 'prices differ slightly'}</T>
    {b > 0 && <g style={{ opacity: b }}>
      {[0, 3, 8, 12, 17, 19, 24].map(h => <T key={h} x={NY(h)} y={374} c="fib">{String(h % 24).padStart(2, '0')}:00</T>)}
      <T x={NY(23.5)} y={326} a="end" c="fib">{ru() ? 'Азия' : 'Asia'}</T><T x={NY(3.2)} y={318} a="start" s={{ fill: BLUE, fontSize: 11 }}>{ru() ? 'Лондон' : 'London'}</T><T x={NY(16.8)} y={311} a="end" s={{ fill: GOLD, fontSize: 11 }}>New York</T>
      <T x={NY(10)} y={392} c="gold">{ru() ? 'пересечение Лондон + NY — пик ликвидности' : 'London + NY overlap — peak liquidity'}</T></g>}
    <T x={W / 2} y={30} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Форекс: внебиржевая сеть банков, 24/5, время NY' : 'Forex: an OTC bank network, 24/5, NY time'}</T>
  </Stage>
}

// ——— stocks: a company split into shares, one exchange, a session, an earnings gap ———
const GAP = [[330, 240], [360, 230], [385, 245], [410, 236], [432, 242], [452, 238], [460, 150], [490, 160], [515, 140], [545, 150], [575, 128], [605, 136]]
function S_Stocks({ p }) {
  const a = seg(p, 0, .4), b = seg(p, .35, .7), c = seg(p, .6, 1), r = rng(3)
  return <Stage label="stocks" draw={ctx => {
      dustBox(ctx, 60, 100, 110, 110, '#fff', 1, (1 - a) * 1.2 + .25, 4)
      for (let i = 0; i < 70 * a; i++) { const sx = 60 + r() * 110, sy = 100 + r() * 110, f = Math.min(1, a * 1.3 - r() * .3); dustBox(ctx, sx + (250 - sx) * Math.max(0, f), sy + (155 - sy) * Math.max(0, f), 2.5, 2.5, GOLD, i, 1) }
      if (b) dustBox(ctx, 230, 120, 50, 70, '#fff', 5, b, 4)
      if (c) { dustLine(ctx, cut(GAP.slice(0, 6), Math.min(1, c * 2)), { seed: 8, per: 4 }); if (c > .5) dustLine(ctx, cut(GAP.slice(6), (c - .5) * 2), { seed: 9, per: 4 }) } }}>
    <T x={115} y={92} c="pt" s={{ fontSize: 14 }}>{ru() ? 'Компания' : 'Company'}</T>
    <T x={115} y={232} c="fib">{ru() ? 'разделена на акции' : 'split into shares'}</T>
    {b > 0 && <g style={{ opacity: b }}><T x={255} y={112} c="pt" s={{ fontSize: 13 }}>{ru() ? 'Биржа' : 'Exchange'}</T><T x={255} y={206} c="fib">NYSE · Nasdaq</T><T x={255} y={220} c="fib">{ru() ? 'один стакан' : 'one book'}</T></g>}
    {c > 0 && <g style={{ opacity: c }}><line x1={456} x2={456} y1={110} y2={270} stroke={GOLD} strokeOpacity=".6" strokeDasharray="2 3" /><T x={462} y={262} a="start" c="gold">{ru() ? 'отчёт ночью → гэп' : 'overnight earnings → gap'}</T>
      <T x={330} y={290} a="start" c="fib">{ru() ? 'день 1' : 'day 1'}</T><T x={560} y={290} a="start" c="fib">{ru() ? 'день 2' : 'day 2'}</T></g>}
    {c > .3 && <g style={{ opacity: seg(c, .3, 1) }}>
      {[[4, 9.5, '#fff', .3, ru() ? 'премаркет' : 'pre'], [9.5, 16, GOLD, .9, ru() ? 'основная 9:30–16:00' : 'regular 9:30–16:00'], [16, 20, '#fff', .3, ru() ? 'пост' : 'post']].map(([s, e, col, o, l], k) =>
        <g key={k}><rect x={NY(s)} y={334} width={NY(e) - NY(s)} height={8} rx={3} fill={col} opacity={o} /><T x={(NY(s) + NY(e)) / 2} y={360} c="fib" s={{ fill: k === 1 ? GOLD : undefined }}>{l}</T></g>)}
      <T x={NY(0)} y={360} a="start" c="fib">NY</T></g>}
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Акция — доля компании. Одна биржа, свои часы, гэпы на новостях.' : 'A share is a piece of a company. One exchange, set hours, gaps on news.'}</T>
  </Stage>
}

// ——— index: weighted basket → one number ———
const STK = (() => { const r = rng(21); return Array.from({ length: 46 }, (_, i) => ({ w: i < 7 ? 14 - i * 1.3 : 2 + r() * 3, x: 70 + r() * 220, y: 80 + r() * 230, s: 30 + i })) })()
const IDX = (() => { const r = rng(4), o = [[380, 220]]; for (let i = 1; i < 30; i++) o.push([380 + i * 7.5, o[i - 1][1] + (r() - .56) * 16]); return o })()
function S_Index({ p }) {
  const a = seg(p, 0, .55), b = seg(p, .45, .85), c = seg(p, .8, 1)
  return <Stage label="index" draw={ctx => {
      STK.forEach((s, i) => { const f = ease(Math.max(0, a * 1.4 - i * .006)), x = s.x + (370 - s.x) * f * .9, y = s.y + (220 - s.y) * f * .9
        dustBox(ctx, x - s.w / 2, y - s.w / 2, s.w, s.w, i < 7 ? GOLD : '#fff', s.s, 1.1 - f * .5, 2.2) })
      if (b) dustLine(ctx, cut(IDX, b), { seed: 2, per: 4 }) }}>
    <T x={180} y={60} c="pt" s={{ fontSize: 14, opacity: 1 - a * .6 }}>{ru() ? '100 компаний' : '100 companies'}</T>
    <T x={180} y={330} c="fib" s={{ opacity: 1 - a * .6 }}>{ru() ? 'размер = вес в индексе (капитализация)' : 'size = index weight (market cap)'}</T>
    {b > 0 && <g style={{ opacity: b }}><T x={490} y={122} c="pt" s={{ fontSize: 14 }}>Nasdaq-100</T><T x={490} y={140} c="fib">{ru() ? 'одно число из корзины' : 'one number from the basket'}</T></g>}
    {c > 0 && <g style={{ opacity: c }}>{[['NQ / MNQ', ru() ? 'фьючерс CME' : 'CME future'], ['QQQ', 'ETF'], ['US100', 'CFD']].map(([a1, b1], k) => <g key={k}><T x={400 + k * 80} y={318} c="gold" s={{ fontSize: 13 }}>{a1}</T><T x={400 + k * 80} y={334} c="fib">{b1}</T></g>)}
      <T x={480} y={296} c="tag">{ru() ? 'сам индекс не купить — торгуют через:' : 'the index itself can\'t be bought — traded via:'}</T></g>}
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Индекс — взвешенная корзина акций. Крупнейшие двигают его сильнее.' : 'An index is a weighted basket. The biggest names move it most.'}</T>
  </Stage>
}

// ——— crypto: fragmented venues, 24/7 ———
function S_Crypto({ p }) {
  const ex = [[150, L('Биржа A', 'Venue A'), '97 412'], [320, L('Биржа B', 'Venue B'), '97 405'], [490, L('Биржа C', 'Venue C'), '97 431']], a = seg(p, 0, .5), b = seg(p, .45, .85), c = seg(p, .8, 1)
  return <Stage label="crypto" draw={ctx => {
      ex.forEach(([x], i) => { const k = ease(a); for (let j = 0; j < 5; j++) { dustBox(ctx, x + 6, 110 + j * 16, (20 + ((i * 7 + j * 13) % 30)) * k, 10, LOSS, 40 + i * 9 + j, 1.1, 4); dustBox(ctx, x - 6 - (20 + ((i * 5 + j * 11) % 30)) * k, 200 + j * 16, (20 + ((i * 5 + j * 11) % 30)) * k, 10, WIN, 60 + i * 9 + j, 1.1, 4) } })
      if (b) { dustLine(ctx, cut([[328, 300], [482, 300]], b), { color: GOLD, seed: 3, per: 3 }); dustLine(ctx, cut([[482, 312], [328, 312]], b), { color: GOLD, seed: 4, per: 3, mul: .5 }) }
      if (c) { const r = rng(9); for (let i = 0; i < 24; i++) { const ang = i / 24 * 6.283 - 1.57; dustBox(ctx, 590 + Math.cos(ang) * 26 - 1.5, 330 + Math.sin(ang) * 26 - 1.5, 3, 3, i * 24 / 24 < 24 * c ? '#fff' : '#333', 300 + i, 1.2 * (r() * .3 + .7), 1) } } }}>
    {ex.map(([x, l, pr], i) => <g key={i} style={{ opacity: seg(p, 0, .3) }}><T x={x} y={92} c="pt" s={{ fontSize: 13 }}>{tx(l)}</T><T x={x} y={196} c="tag" s={{ fill: '#fff' }}>BTC {pr}</T></g>)}
    {b > 0 && <g style={{ opacity: b }}><T x={405} y={290} c="gold">{ru() ? 'арбитраж выравнивает цены' : 'arbitrage aligns prices'}</T><T x={120} y={300} a="start" c="fib">{ru() ? 'ликвидность раздроблена по биржам' : 'liquidity is split across venues'}</T></g>}
    {c > 0 && <g style={{ opacity: c }}><T x={590} y={334} c="pt" s={{ fontSize: 12 }}>24/7</T><T x={548} y={334} a="end" c="fib">{ru() ? 'без закрытия, выходных и гэпов' : 'no close, no weekends, no gaps'}</T></g>}
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Крипта: много бирж, своя цена на каждой, торги без остановки' : 'Crypto: many venues, each with its own price, never closes'}</T>
  </Stage>
}

// ——— futures: contract specs, expiry, convergence, roll ———
export const SPECS = { NQ: [20, .25, 'Nasdaq-100'], MNQ: [2, .25, 'Micro Nasdaq-100'], ES: [50, .25, 'S&P 500'], MES: [5, .25, 'Micro S&P 500'], GC: [100, .1, ru => ru ? 'Золото 100 oz' : 'Gold 100 oz'], MGC: [10, .1, ru => ru ? 'Микро-золото 10 oz' : 'Micro gold 10 oz'] }
const MONTHS = [['H', L('мар', 'Mar')], ['M', L('июн', 'Jun')], ['U', L('сен', 'Sep')], ['Z', L('дек', 'Dec')]]
function S_Futures({ p, st, set, part }) {
  const [pv, tk] = SPECS[st.inst], move = st.ctr * st.pts * pv
  if (part === 'ctl') return <div className="ls-ctl">
    <div className="seg ls-seg">{Object.keys(SPECS).map(k => <button key={k} className={st.inst === k ? 'on' : ''} onClick={() => set({ inst: k })}>{k}</button>)}</div>
    <Slider label={ru() ? 'Контракты' : 'Contracts'} value={st.ctr} min={1} max={20} onChange={v => set({ ctr: v })} />
    <Slider label={ru() ? 'Движение, пунктов' : 'Move, points'} value={st.pts} min={1} max={100} onChange={v => set({ pts: v })} />
    <div className="ls-out"><span>1 {ru() ? 'пункт' : 'point'} = <b>{usd(pv)}</b></span><span>{ru() ? 'тик' : 'tick'} {tk} = <b>${(pv * tk).toFixed(2)}</b></span><span>{ru() ? 'итого' : 'total'} <b className="pos">{usd(move)}</b></span>
      <small>{st.ctr} × {st.pts} {ru() ? 'пт' : 'pt'} × ${pv} = {usd(move)}. {ru() ? 'Одинаковое движение на NQ в 10 раз дороже, чем на MNQ.' : 'The same move on NQ is 10× MNQ.'}</small></div>
  </div>
  const xs = [80, 230, 380, 530], a = seg(p, 0, .7), b = seg(p, .65, 1)
  const spot = Array.from({ length: 60 }, (_, i) => [70 + i * 9.4, 230 + Math.sin(i / 4) * 12 - i * .6]), fut = spot.map(([x, y], i) => { const ph = ((x - 80) % 150) / 150; return [x, y - 30 * (1 - ph)] })
  return <Stage label="futures" draw={ctx => { dustLine(ctx, cut(spot, a), { seed: 3, per: 2, mul: .55 }); dustLine(ctx, cut(fut, a), { seed: 4, per: 4, color: GOLD })
      if (b) dustLine(ctx, cut([[365, 120], [395, 120]], b), { seed: 6, per: 3 }) }}>
    {xs.map((x, k) => <g key={k}><line x1={x} x2={x} y1={90} y2={290} stroke="#fff" strokeOpacity=".2" strokeDasharray="2 4" /><T x={x} y={306} c="fib">{MONTHS[k][0]} · {tx(MONTHS[k][1])}</T></g>)}
    <T x={600} y={190} a="end" c="gold">{ru() ? 'фьючерс' : 'future'}</T><T x={600} y={248} a="end" c="fib">{ru() ? 'базовый актив' : 'underlying'}</T>
    <T x={150} y={112} c="fib">{ru() ? 'к экспирации цены сходятся' : 'prices converge at expiry'}</T>
    {b > 0 && <g style={{ opacity: b }}><T x={380} y={110} c="tag">{ru() ? 'ролл на следующий контракт' : 'roll to the next contract'}</T>
      <T x={W / 2} y={340} c="tag">{ru() ? 'Биржа CME · стандартный контракт · клиринг · гарантийное обеспечение' : 'CME · standard contract · clearing · margin'}</T></g>}
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Фьючерс — стандартный биржевой контракт со сроком' : 'A future is a standard exchange contract with an expiry'}</T>
  </Stage>
}

// ——— perps: no expiry, funding anchors to spot ———
function S_Perp({ p, st, set, part }) {
  const day = st.pos * st.fund / 100 * 3
  if (part === 'ctl') return <div className="ls-ctl">
    <Slider label={ru() ? 'Фандинг за 8 ч' : 'Funding per 8h'} value={st.fund} min={-.05} max={.1} step={.005} onChange={v => set({ fund: v })} show={v => (v > 0 ? '+' : '') + v.toFixed(3) + '%'} />
    <Slider label={ru() ? 'Позиция' : 'Position'} value={st.pos} min={1000} max={200000} step={1000} onChange={v => set({ pos: v })} show={usd} />
    <div className="ls-out"><span>{ru() ? 'лонг платит в день' : 'long pays a day'} <b className={day > 0 ? 'neg' : 'pos'}>{usd(day)}</b></span><span>{ru() ? 'в месяц' : 'a month'} <b className={day > 0 ? 'neg' : 'pos'}>{usd(day * 30)}</b></span>
      <small>{ru() ? 'Положительный фандинг: лонги платят шортам. Отрицательный: наоборот. Обычно начисляется каждые 8 часов, на некоторых биржах каждый час.' : 'Positive funding: longs pay shorts. Negative: the reverse. Usually every 8 hours, hourly on some venues.'}</small></div>
  </div>
  const N = 70, spot = Array.from({ length: N }, (_, i) => [60 + i * 7.9, 210 - Math.sin(i / 9) * 30]), prem = i => 22 * Math.sin(i / 6.5), perp = spot.map(([x, y], i) => [x, y - prem(i)]), a = seg(p, 0, .85), n = Math.floor(N * a)
  return <Stage label="perps" draw={ctx => { dustLine(ctx, spot.slice(0, n + 1), { seed: 2, per: 2, mul: .5 }); dustLine(ctx, perp.slice(0, n + 1), { seed: 3, per: 4, color: GOLD })
      for (let i = 4; i < n; i += 9) { const up = prem(i) > 0; dustLine(ctx, [[spot[i][0], perp[i][1]], [spot[i][0], spot[i][1]]], { seed: 50 + i, per: 2, spread: 1, color: up ? LOSS : WIN, mul: .8 }) } }}>
    <T x={612} y={Math.min(perp[N - 1][1], spot[N - 1][1]) - 14} a="end" c="gold">perp</T><T x={612} y={Math.max(perp[N - 1][1], spot[N - 1][1]) + 22} a="end" c="fib">{ru() ? 'спот' : 'spot'}</T>
    <T x={70} y={320} a="start" s={{ fill: LOSS }}>{ru() ? 'perp выше спота → лонги платят шортам' : 'perp above spot → longs pay shorts'}</T>
    <T x={70} y={338} a="start" s={{ fill: WIN }}>{ru() ? 'perp ниже спота → шорты платят лонгам' : 'perp below spot → shorts pay longs'}</T>
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Perp — фьючерс без экспирации. Цену к споту привязывает фандинг.' : 'A perp is a future with no expiry. Funding ties it to spot.'}</T>
  </Stage>
}

// ——— CFD: the broker is your counterparty ———
function S_CFD({ p }) {
  const a = seg(p, 0, .5), b = seg(p, .45, 1), r = rng(5)
  return <Stage label="cfd" draw={ctx => {
      dustBox(ctx, 120, 150, 60, 60, '#fff', 1, a * 1.1, 4)
      for (let i = 0; i < 26; i++) { const ang = i / 26 * 6.283, rx = 150 + Math.cos(ang) * 95, ry = 180 + Math.sin(ang) * 95; dustBox(ctx, rx - 4, ry - 4, 8, 8, i ? '#fff' : GOLD, 10 + i, a * (i ? .6 : 1.4), 2)
        dustLine(ctx, cut([[rx, ry], [150 + Math.cos(ang) * 34, 180 + Math.sin(ang) * 34]], a), { seed: 20 + i, gap: 5, per: 1, spread: .6, mul: .35 }) }
      if (b) { dustBox(ctx, 440, 150, 70, 60, BLUE, 2, b * 1.1, 4); dustBox(ctx, 350, 172, 16, 16, GOLD, 3, b * 1.4, 2)
        dustLine(ctx, cut([[368, 175], [438, 175]], b), { seed: 4, per: 3, color: GOLD }); dustLine(ctx, cut([[438, 188], [368, 188]], b), { seed: 5, per: 3, color: BLUE })
        dustLine(ctx, cut([[512, 180], [590, 180]], b), { seed: 6, per: 2, mul: .4 }); void r } }}>
    <T x={150} y={60} c="pt" s={{ fontSize: 14, opacity: a }}>{ru() ? 'Биржа (фьючерсы)' : 'Exchange (futures)'}</T>
    <T x={150} y={184} c="fib" s={{ opacity: a }}>{ru() ? 'стакан' : 'book'}</T>
    <T x={150} y={302} c="fib" s={{ opacity: a }}>{ru() ? 'ты — один из тысяч' : 'you are one of thousands'}</T>
    {b > 0 && <g style={{ opacity: b }}><T x={430} y={60} c="pt" s={{ fontSize: 14 }}>CFD</T>
      <T x={358} y={164} c="gold">{ru() ? 'ты' : 'you'}</T><T x={475} y={184} c="tag" s={{ fill: '#fff' }}>{ru() ? 'брокер' : 'broker'}</T>
      <T x={475} y={230} c="fib">{ru() ? 'твоя сторона сделки' : 'the other side of your trade'}</T>
      <T x={600} y={146} a="end" c="fib">{ru() ? 'может хеджировать' : 'may hedge'}</T>
      <T x={430} y={270} c="tag">{ru() ? 'цена = котировка брокера' : 'price = broker\'s quote'}</T>
      <T x={430} y={288} c="tag">{ru() ? 'издержки: спред + своп за ночь' : 'costs: spread + overnight swap'}</T>
      <T x={430} y={306} c="fib">{ru() ? 'объём — только тиковый, стакана нет' : 'tick volume only, no real book'}</T></g>}
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'CFD — договор с брокером на разницу цены. Актива и биржи нет.' : 'A CFD is a contract with a broker on the price difference. No asset, no exchange.'}</T>
  </Stage>
}

// ——— comparison table ———
const CMP = [
  [L('Где', 'Where'), L('Биржа (CME)', 'Exchange (CME)'), L('Крипто-биржа', 'Crypto venue'), L('Брокер', 'Broker')],
  [L('Контрагент', 'Counterparty'), L('Клиринговая палата', 'Clearing house'), L('Биржа и трейдеры', 'Venue & traders'), L('Брокер', 'The broker')],
  [L('Срок', 'Term'), L('Экспирация, ролл', 'Expiry, roll'), L('Бессрочно', 'No expiry'), L('Бессрочно', 'No expiry')],
  [L('Издержки', 'Costs'), L('Комиссия + спред', 'Commission + spread'), L('Комиссия + фандинг', 'Fee + funding'), L('Спред + своп', 'Spread + swap')],
  [L('Объём и стакан', 'Volume & book'), L('Настоящие', 'Real'), L('Настоящие (по бирже)', 'Real (per venue)'), L('Тиковый объём', 'Tick volume')],
  [L('Часы', 'Hours'), L('~23/5', '~23/5'), L('24/7', '24/7'), L('Как у брокера', 'Broker\'s hours')],
  [L('Пропы', 'Prop firms'), L('Topstep, Earn2Trade', 'Topstep, Earn2Trade'), L('Vest', 'Vest'), L('FTMO, FundedNext', 'FTMO, FundedNext')],
]
function S_Compare({ p }) {
  const x0 = 150, cw = 160, y0 = 86, rh = 38
  return <Stage label="comparison" draw={ctx => { [0, 1, 2].forEach(c => dustBox(ctx, x0 + c * cw + 8, y0 - 26, cw - 16, 4, [GOLD, '#fff', BLUE][c], 5 + c, seg(p, 0, .2) * 1.5, 2)) }}>
    {[L('Фьючерсы', 'Futures'), 'Perps', 'CFD'].map((h, c) => <T key={c} x={x0 + c * cw + cw / 2} y={y0 - 34} c="pt" s={{ fontSize: 15 }}>{tx(h)}</T>)}
    {CMP.map((row, r) => { const op = seg(p, .1 + r * .1, .25 + r * .1); return <g key={r} style={{ opacity: op }}>
      <line x1={40} x2={x0 + 3 * cw} y1={y0 + r * rh + rh - 8} y2={y0 + r * rh + rh - 8} stroke="#fff" strokeOpacity=".07" />
      <T x={x0 - 10} y={y0 + r * rh + 14} a="end" c="fib" s={{ fontSize: 11.5 }}>{tx(row[0])}</T>
      {row.slice(1).map((v, c) => <T key={c} x={x0 + c * cw + cw / 2} y={y0 + r * rh + 14} c="tag" s={{ fill: r === 4 && c < 2 ? WIN : r === 4 ? LOSS : undefined }}>{tx(v)}</T>)}</g> })}
    <T x={W / 2} y={30} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Один актив — три способа его торговать' : 'One asset — three ways to trade it'}</T>
  </Stage>
}

const P = L
export const INSTRUMENTS = { code: '2', name: L('Рынки и инструменты', 'Markets and instruments'),
  idea: L('Рынок — это то, что мы торгуем: валюты, акции, индексы, крипта. Инструмент — то, как мы это торгуем: спот, фьючерс, perp или CFD. Один и тот же Nasdaq можно торговать тремя способами, и у каждого свои часы, издержки и прозрачность ликвидности.', 'A market is what we trade: currencies, stocks, indices, crypto. An instrument is how we trade it: spot, future, perp or CFD. The same Nasdaq can be traded three ways, each with its own hours, costs and liquidity transparency.'),
  formula: [[L('Рынок', 'Market'), L('что торгуем', 'what we trade')], [L('Инструмент', 'Instrument'), L('как торгуем', 'how we trade it')]],
  shared: [
    { t: L('Карта: рынки × инструменты', 'Map: markets × instruments'), d: L('Четыре рынка и четыре способа их торговать. Золотом — где основной объём.', 'Four markets, four ways to trade them. Gold marks the main volume.'), C: S_Matrix,
      body: [P('Сначала разделим два понятия. ==Рынок== — это базовый актив: валюта, акция, индекс, криптовалюта. ==Инструмент== — контракт, через который ты этот актив торгуешь: ==спот, фьючерс, perp или CFD==.', 'First, two ideas. A ==market== is the underlying: a currency, a share, an index, a coin. An ==instrument== is the contract you trade it through: ==spot, future, perp or CFD==.'),
        P('Спот — покупка самого актива. Фьючерс, perp и CFD — ==деривативы==: ты не владеешь активом, а зарабатываешь на изменении его цены. Зато можно легко шортить и торговать с плечом.', 'Spot is buying the asset itself. Futures, perps and CFDs are ==derivatives==: you don\'t own the asset, you profit from its price change — and can short and use leverage easily.'),
        P('Главное, что нужно запомнить: у каждого рынка ==свой «родной» инструмент с основным объёмом==. Для индексов это фьючерсы CME, для крипты — perps, для форекса — межбанк и брокеры. Там, где основной объём, лучше всего видно ликвидность.', 'Remember: each market has ==a "home" instrument where the main volume is==. Indices — CME futures; crypto — perps; forex — interbank and brokers. Where the volume is, liquidity is easiest to read.')],
      key: L('Рынок — что торгуем, инструмент — как. Ищи, где основной объём.', 'Market is what, instrument is how. Look for where the main volume is.') },
    { t: L('Форекс', 'Forex'), d: L('Внебиржевая сеть банков, торги 24/5, пик ликвидности — Лондон + Нью-Йорк.', 'An OTC bank network, open 24/5, peak liquidity at London + New York.'), C: S_Forex,
      body: [P('Форекс — крупнейший рынок в мире, но у него ==нет единой биржи==. Это сеть банков, ECN и брокеров, которые котируют друг другу цены. Поэтому у разных брокеров цена EURUSD может отличаться на доли пипса, а ==настоящего общего объёма никто не видит==.', 'Forex is the largest market in the world, but it has ==no single exchange==. It is a network of banks, ECNs and brokers quoting each other, so EURUSD can differ by fractions of a pip between brokers, and ==nobody sees the true total volume==.'),
        P('Торгуются ==пары==: EURUSD — сколько долларов стоит 1 евро. Минимальный шаг — ==пипс== (0.0001, у пар с иеной 0.01). Стандартный ==лот== — 100 000 базовой валюты: на EURUSD 1 лот = ==$10 за пипс==.', 'Currencies trade in ==pairs==: EURUSD is how many dollars one euro costs. The step is a ==pip== (0.0001, 0.01 for yen pairs). A standard ==lot== is 100,000 of the base currency: on EURUSD 1 lot = ==$10 a pip==.'),
        P('Рынок работает ==24 часа 5 дней в неделю== и идёт по сессиям: Азия, Лондон, Нью-Йорк. Самая высокая ликвидность — на ==пересечении Лондона и Нью-Йорка, примерно 08:00–12:00 по NY==.', 'It runs ==24 hours, 5 days a week== in sessions: Asia, London, New York. Liquidity peaks at the ==London–New York overlap, about 08:00–12:00 NY time==.')],
      key: L('Форекс — без биржи и общего стакана. Ликвидность зависит от сессии.', 'Forex has no exchange or shared book. Liquidity depends on the session.') },
    { t: L('Акции', 'Stocks'), d: L('Доля компании на бирже с одним стаканом, фиксированные часы и гэпы на отчётах.', 'A piece of a company on an exchange with one book, fixed hours and earnings gaps.'), C: S_Stocks,
      body: [P('Акция — ==доля в компании==. Её торгуют на бирже (NYSE, Nasdaq), где ==стакан централизован==, и объём настоящий. На цену влияют отчёты компании, новости отрасли и общий рынок.', 'A share is ==a piece of a company==. It trades on an exchange (NYSE, Nasdaq) with ==a central book== and real volume. Price is driven by earnings, sector news and the broad market.'),
        P('У акций ==фиксированные часы==: основная сессия ==9:30–16:00 по NY==, плюс премаркет и постмаркет с тонкой ликвидностью. Отчёты выходят вне сессии, поэтому на следующий день бывают ==гэпы== — цена открывается далеко от вчерашнего закрытия.', 'Stocks have ==fixed hours==: the regular session is ==9:30–16:00 NY==, plus thin pre- and post-market. Earnings come out of hours, so the next day often opens with a ==gap== far from yesterday\'s close.'),
        P('Для нас акции важны как ==основа индексов==: когда крупнейшие компании отчитываются, двигается весь Nasdaq.', 'For us stocks matter as ==the building blocks of indices==: when the biggest companies report, the whole Nasdaq moves.')],
      key: L('Акция = доля компании. Одна биржа, свои часы, гэпы на отчётах.', 'A share = a piece of a company. One exchange, set hours, earnings gaps.') },
    { t: L('Индексы', 'Indices'), d: L('Взвешенная корзина акций. Сам индекс не купить — торгуют фьючерс, ETF или CFD.', 'A weighted basket of stocks. You can\'t buy the index itself — you trade a future, ETF or CFD.'), C: S_Index,
      body: [P('Индекс — ==одно число, посчитанное из корзины акций==. Nasdaq-100 — 100 крупнейших нефинансовых компаний Nasdaq, S&P 500 — 500 крупных компаний США. Вес каждой зависит от ==капитализации==: крупнейшие компании двигают индекс сильнее всех.', 'An index is ==one number computed from a basket of stocks==. Nasdaq-100 is the 100 largest non-financial Nasdaq companies; S&P 500 is 500 large US companies. Each weight depends on ==market cap==, so the biggest names move the index most.'),
        P('==Сам индекс купить нельзя== — это просто расчёт. Его торгуют через инструменты: ==фьючерсы NQ/MNQ и ES/MES на CME==, ETF (QQQ, SPY) или CFD (US100, US500).', '==The index itself can\'t be bought== — it\'s just a calculation. It is traded through instruments: ==NQ/MNQ and ES/MES futures on CME==, ETFs (QQQ, SPY) or CFDs (US100, US500).'),
        P('Основной объём по индексам — ==во фьючерсах CME==. Именно поэтому мы торгуем NQ: там настоящий стакан, настоящий объём и почти круглосуточная торговля.', 'The main index volume is ==in CME futures==. That is why we trade NQ: a real book, real volume and nearly round-the-clock hours.')],
      key: L('Индекс — расчёт, а не товар. Торгуем его фьючерсами, где основной объём.', 'An index is a calculation, not a product. We trade it via futures, where the volume is.') },
    { t: L('Крипта', 'Crypto'), d: L('Десятки бирж, своя цена на каждой, торги 24/7. Основной объём — в perps.', 'Dozens of venues, each with its own price, open 24/7. Main volume is in perps.'), C: S_Crypto,
      body: [P('В крипте ==нет одной главной биржи==: Bitcoin торгуется на десятках площадок, и у каждой свой стакан и своя цена. Разницу быстро закрывают ==арбитражники==, поэтому цены почти одинаковые, но ==ликвидность раздроблена==.', 'Crypto has ==no single main exchange==: Bitcoin trades on dozens of venues, each with its own book and price. ==Arbitrageurs== close the gaps quickly, so prices stay close, but ==liquidity is fragmented==.'),
        P('Рынок работает ==24/7==: без закрытия, выходных и гэпов. Волатильность выше, чем у индексов и форекса, а в выходные ликвидность тоньше — резкие движения случаются чаще.', 'It runs ==24/7==: no close, no weekends, no gaps. Volatility is higher than indices or forex, and weekend liquidity is thinner, so sharp moves are more common.'),
        P('Основной объём часто идёт не в споте, а в ==бессрочных фьючерсах (perps)== — о них дальше.', 'Much of the volume trades not on spot but in ==perpetual futures (perps)== — next.')],
      key: L('Крипта — 24/7, раздроблена по биржам, основной объём в perps.', 'Crypto is 24/7, split across venues, with most volume in perps.') },
    { t: L('Фьючерсы', 'Futures'), d: L('Стандартный биржевой контракт со сроком. Посчитай стоимость пункта для NQ, MNQ, ES, GC.', 'A standard exchange contract with an expiry. Work out point value for NQ, MNQ, ES, GC.'), C: S_Futures, ctl: true,
      body: [P('Фьючерс — ==стандартный контракт на бирже== (у нас CME): купить или продать актив по цене сейчас, с расчётом в будущем. Всё стандартизировано: ==размер контракта, шаг цены (тик), стоимость пункта, дата экспирации==.', 'A future is ==a standard exchange contract== (CME for us): buy or sell an asset at today\'s price, settled later. Everything is standard: ==contract size, tick, point value, expiry==.'),
        P('У индексных фьючерсов ==квартальные экспирации==: март (H), июнь (M), сентябрь (U), декабрь (Z). К экспирации цена фьючерса сходится со спотом, а за несколько дней до неё объём переходит в следующий контракт — это ==ролл==.', 'Index futures expire ==quarterly==: March (H), June (M), September (U), December (Z). At expiry the future converges to spot; days before, volume moves to the next contract — the ==roll==.'),
        P('Стоимость движения: ==NQ — $20 за пункт, MNQ — $2==, ES — $50, MES — $5, золото GC — $100, MGC — $10. Сделки идут через ==клиринговую палату==: она гарантирует расчёты, а ты вносишь гарантийное обеспечение (маржу). Подвигай калькулятор.', 'Point values: ==NQ $20, MNQ $2==, ES $50, MES $5, gold GC $100, MGC $10. Trades go through ==a clearing house== that guarantees settlement; you post margin. Try the calculator.')],
      key: L('Фьючерс: биржа, стандарт, экспирация. Знай стоимость пункта своего контракта.', 'Futures: exchange, standard, expiry. Know your contract\'s point value.') },
    { t: L('Perps — бессрочные фьючерсы', 'Perps — perpetual futures'), d: L('Без экспирации. Цену к споту привязывает фандинг — посчитай, сколько он стоит.', 'No expiry. Funding ties the price to spot — see what it costs.'), C: S_Perp, ctl: true,
      body: [P('Perp — ==фьючерс без даты экспирации==, его придумали крипто-биржи. Позицию можно держать сколько угодно, ролл не нужен. Но раз нет экспирации, цене нечем сходиться со спотом — эту роль играет ==фандинг==.', 'A perp is ==a future with no expiry==, invented by crypto exchanges. You can hold it as long as you like with no roll. With no expiry there is nothing to pull it to spot — that is ==funding\'s== job.'),
        P('Если perp дороже спота (толпа в лонгах), ==лонги платят шортам==. Если дешевле, ==шорты платят лонгам==. Обычно платёж каждые 8 часов. Это толкает цену perp обратно к споту.', 'If the perp trades above spot (crowd is long), ==longs pay shorts==. Below spot, ==shorts pay longs==. Usually every 8 hours. This pushes the perp back to spot.'),
        P('Для трейдера фандинг — ==скрытая издержка== при долгом удержании, а экстремальный фандинг ==показывает перекос толпы==: все в одной стороне — значит, ликвидность для разворота есть. Плюс у perps ==ликвидации==: при высоком плече позиция закрывается принудительно.', 'For a trader funding is ==a hidden cost== on long holds, and extreme funding ==shows crowd imbalance==: everyone on one side means fuel for a reversal. Perps also have ==liquidations==: at high leverage a position is closed by force.')],
      key: L('Perp = фьючерс без срока + фандинг. Фандинг — и издержка, и индикатор толпы.', 'Perp = future without expiry + funding. Funding is both a cost and a crowd gauge.') },
    { t: L('CFD — контракт на разницу', 'CFD — contract for difference'), d: L('Договор с брокером: актива и биржи нет, брокер — твоя сторона сделки.', 'A contract with a broker: no asset, no exchange, the broker is your counterparty.'), C: S_CFD,
      body: [P('CFD — ==договор с брокером== о том, что вы рассчитаетесь на разнице цены. Нет ни актива, ни биржи: ==цена — это котировка самого брокера==, а твоя сделка часто остаётся у него внутри (брокер — твоя противоположная сторона).', 'A CFD is ==a contract with a broker== to settle on the price difference. No asset, no exchange: ==the price is the broker\'s own quote==, and your trade often stays in-house (the broker takes the other side).'),
        P('Плюсы: ==маленькие размеры==, любые рынки в одном терминале, удобно для форекса и CFD-пропов. Минусы: ==нет настоящего стакана и объёма== (только тиковый), спред и ==своп за перенос через ночь==, цены могут немного отличаться от биржи. В США CFD для частных лиц запрещены.', 'Pros: ==tiny sizes==, every market in one terminal, handy for forex and CFD prop firms. Cons: ==no real book or volume== (tick volume only), spread and an ==overnight swap==, prices can differ slightly from the exchange. CFDs are banned for US retail.'),
        P('Для нашего подхода это важно: ==чтение ликвидности по стакану и объёму работает на биржевых инструментах==. На CFD мы опираемся на цену и уровни, а объём берём с фьючерса.', 'This matters for us: ==reading liquidity from the book and volume works on exchange instruments==. On CFDs we rely on price and levels and take volume from the future.')],
      key: L('CFD — это договор с брокером, а не биржа. Объём смотри на фьючерсе.', 'A CFD is a contract with a broker, not an exchange. Read volume from the future.') },
    { t: L('Сравнение: фьючерсы, perps, CFD', 'Comparison: futures, perps, CFD'), d: L('Где торгуются, кто контрагент, срок, издержки, объём, часы и пропы.', 'Where they trade, counterparty, term, costs, volume, hours and prop firms.'), C: S_Compare,
      body: [P('Один и тот же актив можно торговать разными контрактами, и ==выбор контракта меняет правила игры==: издержки, часы, прозрачность ликвидности и даже то, кто стоит на другой стороне сделки.', 'The same asset can be traded through different contracts, and ==the contract changes the rules==: costs, hours, liquidity transparency, even who is on the other side.'),
        P('==Фьючерсы== — честный биржевой стакан и объём, клиринг, экспирации. ==Perps== — 24/7 без срока, но с фандингом и ликвидациями. ==CFD== — удобные размеры у брокера, но без настоящего объёма и со свопами.', '==Futures== — an honest exchange book and volume, clearing, expiries. ==Perps== — 24/7 with no expiry, but funding and liquidations. ==CFDs== — convenient sizes at a broker, but no real volume and swaps.'),
        P('Пропы тоже делятся по инструментам: ==фьючерсные (Topstep, Earn2Trade), perp-пропы (Vest), CFD-пропы (FTMO, FundedNext)==. У каждого типа свои правила и свой EV prop — это мы считаем в Симуляторе.', 'Prop firms split the same way: ==futures (Topstep, Earn2Trade), perps (Vest), CFD (FTMO, FundedNext)==. Each type has its own rules and EV prop — we compute that in the Simulator.')],
      key: L('Контракт меняет правила: издержки, часы, объём и контрагента.', 'The contract changes the rules: costs, hours, volume and counterparty.') },
  ] }
