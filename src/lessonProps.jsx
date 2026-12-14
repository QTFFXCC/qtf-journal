import { useMemo } from 'react'
import { Stage, T, L, tx, ru, dustLine, dustBox, ease, seg, rng, usd, Slider, MindMap, GOLD, WIN, LOSS, W, X0, X1 } from './lessonKit'

// Lesson 8 — prop firms from the inside: business model, stages, drawdown types, consistency, payouts, cost, choosing a firm, ban risks.
const BLUE = '#8fb8ff', P = L

// ——— 1. business model ———
function S_Biz({ p }) {
  const a = seg(p, 0, .55), b = seg(p, .45, .9), r = rng(4)
  return <Stage label="prop business model" draw={ctx => { for (let i = 0; i < 90; i++) { const sx = 40 + (i % 9) * 14, sy = 90 + Math.floor(i / 9) * 22, f = Math.max(0, Math.min(1, a * 1.6 - (i % 9) * .04)); dustBox(ctx, sx + (280 - sx) * f, sy + (200 - sy) * f, 4, 4, '#fff', i, 1.1, 1) }
      dustBox(ctx, 270, 150, 100, 100, GOLD, 2, .4 + a * .5, 4)
      for (let i = 0; i < 8; i++) { const f = ease(b); dustBox(ctx, 370 + f * (180 + (i % 2) * 20), 170 + i * 9, 5, 5, WIN, 50 + i, b * 1.6, 1) } void r }}>
    <T x={140} y={72} c="tag">{ru() ? '100 трейдеров платят за челлендж' : '100 traders pay for a challenge'}</T>
    <T x={320} y={140} c="gold">{ru() ? 'выручка фирмы' : 'firm revenue'}</T>
    {b > 0 && <g style={{ opacity: b }}><T x={570} y={160} a="end" s={{ fill: WIN }}>{ru() ? 'выплаты меньшинству' : 'payouts to the few'}</T><T x={570} y={260} a="end" c="fib">{ru() ? 'остальное — маржа фирмы' : 'the rest — firm margin'}</T></g>}
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Проп зарабатывает на сборах. Правила написаны так, чтобы большинство не дошло.' : 'A prop earns on fees. The rules are written so most don\'t make it.'}</T>
    <T x={W / 2} y={372} c="fib">{ru() ? 'схема; реальные доли у фирм разные' : 'a sketch; real shares differ by firm'}</T>
  </Stage>
}

// ——— 2. stages ———
const STAGES = [[L('Челлендж', 'Evaluation'), L('цель, DD, DLL, мин. дни', 'target, DD, DLL, min days'), '#fff'], [L('Активация', 'Activation'), L('разовый сбор у части фирм', 'a one-off fee at some firms'), GOLD], [L('Funded', 'Funded'), L('свои правила выплат', 'its own payout rules'), WIN], [L('Выплаты', 'Payouts'), L('буфер, мин. дни, лимит', 'buffer, min days, cap'), WIN], [L('Скейлинг / лайв', 'Scaling / live'), L('больше размер, строже контроль', 'more size, tighter control'), BLUE]]
function S_Stages({ p }) {
  return <Stage label="stages" draw={ctx => STAGES.forEach(([, , c], i) => { const t = ease(seg(p, i * .15, .25 + i * .15)); if (t) { dustBox(ctx, 50 + i * 114, 150, 96 * t, 70, c, 10 + i, .55, 5); if (i) dustLine(ctx, [[50 + i * 114 - 16, 185], [50 + i * 114 - 2, 185]], { seed: i, per: 2, color: GOLD }) } })}>
    {STAGES.map(([a, b, c], i) => <g key={i} style={{ opacity: seg(p, i * .15 + .1, .3 + i * .15) }}>{tx(a).split(' / ').map((w, j, arr) => <T key={j} x={98 + i * 114} y={190 + (j - (arr.length - 1) / 2) * 16} c="pt" s={{ fontSize: 12.5, fill: c }}>{w}</T>)}
      {tx(b).replace(/,/g, '').split(' ').reduce((rows, w) => { const l = rows[rows.length - 1]; if (l && (l + ' ' + w).length <= 14) rows[rows.length - 1] = l + ' ' + w; else rows.push(w); return rows }, []).map((w, j) => <T key={j} x={98 + i * 114} y={244 + j * 14} c="fib">{w}</T>)}</g>)}
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Путь в пропе: у каждого этапа свои правила' : 'The prop path: every stage has its own rules'}</T>
    <T x={W / 2} y={350} c="tag">{ru() ? 'Читай правила каждого этапа отдельно: funded часто строже челленджа' : 'Read each stage\'s rules separately: funded is often stricter than the evaluation'}</T>
  </Stage>
}

// ——— 3. drawdown types on one path ———
const PATH = (() => { const r = rng(12), o = []; let v = 0; for (let d = 0; d < 12; d++) { const hi = v + 2 + r() * 6, lo = v - r() * 4, close = lo + (hi - lo) * (r() * .8 + .1); o.push({ open: v, hi, lo, close }); v = close } o[6].hi += 6; o[7].close -= 5; o[8].close -= 4; return o })()
function floors(type, dd) {
  let peak = 0, lock = false; return PATH.map(d => { let fl
    if (type === 'static') fl = -dd
    else if (type === 'intra') { peak = Math.max(peak, d.hi); fl = lock ? 0 : Math.min(0, peak - dd); if (peak - dd >= 0) lock = true }
    else { fl = lock ? 0 : Math.min(0, peak - dd); peak = Math.max(peak, d.close); if (peak - dd >= 0) lock = true }
    return fl })
}
const DDT = [['static', L('Статичная', 'Static')], ['eod', L('Трейлинг EOD', 'EOD trailing')], ['intra', L('Трейлинг intraday', 'Intraday trailing')]]
function S_DD({ p, st, set, part }) {
  const dd = 10, fl = floors(st.ddt, dd), bust = PATH.findIndex((d, i) => d.lo <= fl[i])
  if (part === 'ctl') return <div className="ls-ctl"><div className="seg ls-seg">{DDT.map(([k, l]) => <button key={k} className={st.ddt === k ? 'on' : ''} onClick={() => set({ ddt: k })}>{tx(l)}</button>)}</div>
    <div className="ls-out"><span><b className={bust >= 0 ? 'neg' : 'pos'}>{bust >= 0 ? (ru() ? `слив на день ${bust + 1}` : `busted on day ${bust + 1}`) : (ru() ? 'аккаунт жив' : 'account alive')}</b></span>
      <small>{st.ddt === 'static' ? (ru() ? 'Статичная: уровень слива стоит на месте — стартовый баланс минус DD.' : 'Static: the liquidation level stays put — starting balance minus DD.') : st.ddt === 'eod' ? (ru() ? 'EOD: уровень подтягивается за балансом закрытия дня. Внутридневные колебания не двигают его.' : 'EOD: the level trails the end-of-day balance. Intraday swings don\'t move it.') : (ru() ? 'Intraday: уровень тянется за максимумом в реальном времени — даже за нереализованной прибылью, которую ты потом отдал.' : 'Intraday: the level trails the real-time high — even unrealised profit you later gave back.')} {ru() ? 'На многих фирмах трейлинг останавливается на стартовом балансе.' : 'At many firms trailing stops at the starting balance.'}</small></div></div>
  const sx = i => 70 + i * 44, sy = v => 210 - v * 9, n = Math.round(PATH.length * ease(seg(p, 0, .85))), end = bust >= 0 ? Math.min(n, bust + 1) : n
  return <Stage label="drawdown types" draw={ctx => { for (let i = 0; i < end; i++) { const d = PATH[i]; dustBox(ctx, sx(i) + 18, sy(d.hi), 2, sy(d.lo) - sy(d.hi), '#fff', 10 + i, .8, 1); dustBox(ctx, sx(i) + 12, sy(Math.max(d.open, d.close)), 14, Math.max(2, Math.abs(sy(d.open) - sy(d.close))), d.close >= d.open ? WIN : LOSS, 30 + i, 1.2, 2) }
      dustLine(ctx, fl.slice(0, end).flatMap((v, i) => [[sx(i), sy(v)], [sx(i) + 40, sy(v)]]), { seed: 3, per: 3, color: LOSS }) }}>
    <line x1={60} x2={610} y1={sy(0)} y2={sy(0)} stroke="#fff" strokeOpacity=".2" strokeDasharray="2 4" /><T x={612} y={sy(0) + 4} a="end" c="fib">{ru() ? 'старт' : 'start'}</T>
    {bust >= 0 && end > bust && <T x={sx(bust) + 20} y={sy(PATH[bust].lo) + 24} s={{ fill: LOSS, fontWeight: 700 }}>{ru() ? 'слив' : 'bust'}</T>}
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Один и тот же путь цены — три типа просадки. Переключи справа.' : 'One price path — three drawdown types. Switch on the right.'}</T>
    <T x={W / 2} y={376} c="fib">{ru() ? 'красная линия — уровень слива · свечи — дни' : 'red line — liquidation level · candles — days'}</T>
  </Stage>
}

// ——— 4. intraday trailing eats unrealised profit ———
function S_Unreal({ p }) {
  const pts = [[70, 220], [150, 190], [230, 140], [290, 130], [350, 170], [430, 205], [520, 200], [600, 197]], a = ease(seg(p, 0, .8)), k = Math.max(2, Math.ceil(pts.length * a))
  let m = 999; const flp = pts.slice(0, k).map(([x, y]) => (m = Math.min(m, y), [x, m + 120])), fl = flp[flp.length - 1][1]
  return <Stage label="unrealised profit" draw={ctx => { dustLine(ctx, pts.slice(0, k), { seed: 2, per: 4 }); dustLine(ctx, flp.flatMap(([x, y], i) => i ? [[x, flp[i - 1][1]], [x, y]] : [[x, y]]), { seed: 3, per: 3, color: LOSS }) }}>
    <line x1={60} x2={610} y1={220} y2={220} stroke="#fff" strokeOpacity=".2" strokeDasharray="2 4" /><T x={64} y={214} a="start" c="fib">{ru() ? 'вход' : 'entry'}</T><T x={74} y={356} a="start" s={{ fill: LOSS, fontSize: 11 }}>{ru() ? 'было: −$800' : 'was: −$800'}</T>
    {k > 3 && <T x={290} y={118} c="gold">{ru() ? '+$600 нереализовано' : '+$600 unrealised'}</T>}
    {k > 6 && <T x={600} y={185} a="end" c="tag">{ru() ? 'закрыл +$150' : 'closed +$150'}</T>}
    <T x={600} y={fl + 18} a="end" s={{ fill: LOSS }}>{ru() ? 'уровень слива поднялся на $600 и не вернулся' : 'liquidation level rose $600 and stayed there'}</T>
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Intraday-трейлинг: отданная прибыль съедает буфер навсегда' : 'Intraday trailing: profit you give back eats the buffer for good'}</T>
  </Stage>
}

// ——— 5. consistency rule ———
const DAYS = [420, 180, -150, 1100, 260, 310, -90, 240]
function S_Cons({ p, st, set, part }) {
  const tot = DAYS.reduce((a, b) => a + b, 0), best = Math.max(...DAYS), share = best / tot, need = best / (st.cons / 100), ok = share <= st.cons / 100
  if (part === 'ctl') return <div className="ls-ctl">
    <Slider label={ru() ? 'Правило: лучший день не больше' : 'Rule: best day at most'} value={st.cons} min={20} max={60} step={5} onChange={v => set({ cons: v })} show={v => v + '%'} />
    <div className="ls-out"><span>{ru() ? 'лучший день' : 'best day'} <b>{usd(best)}</b> = <b className={ok ? 'pos' : 'neg'}>{Math.round(share * 100)}%</b></span><span>{ok ? <b className="pos">{ru() ? 'можно выводить' : 'eligible'}</b> : <>{ru() ? 'нужна общая прибыль' : 'need total profit'} <b>{usd(need)}</b> (+{usd(need - tot)})</>}</span>
      <small>{ru() ? 'Один большой день не плохо, но правило заставит наторговать ещё — часто с риском отдать. Ровные дни решают проблему заранее.' : 'One big day isn\'t bad, but the rule makes you trade more — often giving some back. Even days solve it in advance.'}</small></div></div>
  const mx = Math.max(...DAYS.map(Math.abs)), a = ease(seg(p, 0, .7))
  return <Stage label="consistency" draw={ctx => DAYS.forEach((v, i) => { const h = v / mx * 150 * a; dustBox(ctx, 90 + i * 62, v > 0 ? 230 - h : 230, 44, Math.abs(h), v === best ? GOLD : v > 0 ? WIN : LOSS, 10 + i, 1, 4) })}>
    <line x1={80} x2={590} y1={230} y2={230} stroke="#fff" strokeOpacity=".3" />
    <line x1={80} x2={590} y1={230 - (st.cons / 100 * tot) / mx * 150} y2={230 - (st.cons / 100 * tot) / mx * 150} stroke={ok ? WIN : LOSS} strokeDasharray="3 4" />
    <T x={592} y={230 - (st.cons / 100 * tot) / mx * 150 - 6} a="end" s={{ fill: ok ? WIN : LOSS, fontSize: 11 }}>{ru() ? `лимит дня ${st.cons}% от ${usd(tot)}` : `day cap ${st.cons}% of ${usd(tot)}`}</T>
    {DAYS.map((v, i) => <T key={i} x={112 + i * 62} y={v > 0 ? 230 - v / mx * 150 * a - 6 : 230 + Math.abs(v) / mx * 150 * a + 14} c="fib">{usd(v)}</T>)}
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Правило консистентности: один день не может дать слишком большую долю' : 'The consistency rule: one day can\'t carry too big a share'}</T>
  </Stage>
}

// ——— 6. cost per funded account ———
function S_Cost({ p, st, set, part }) {
  const perFunded = st.cfee / (st.cpass / 100) + st.cact
  if (part === 'ctl') return <div className="ls-ctl">
    <Slider label={ru() ? 'Цена челленджа (или подписки за попытку)' : 'Challenge fee (or subscription per try)'} value={st.cfee} min={50} max={600} step={10} onChange={v => set({ cfee: v })} show={usd} />
    <Slider label={ru() ? 'Твой процент прохождения' : 'Your pass rate'} value={st.cpass} min={5} max={80} onChange={v => set({ cpass: v })} show={v => v + '%'} />
    <Slider label={ru() ? 'Активация' : 'Activation'} value={st.cact} min={0} max={300} step={10} onChange={v => set({ cact: v })} show={usd} />
    <div className="ls-out"><span>{ru() ? 'цена одного funded' : 'cost of one funded'} <b>{usd(perFunded)}</b></span>
      <small>{ru() ? 'Сравнивай фирмы не по цене челленджа, а по цене funded-аккаунта и по тому, сколько он в среднем выплачивает (EV prop из уроков 0 и 4).' : 'Compare firms not by fee but by the cost of a funded account and what it pays out on average (EV prop from lessons 0 and 4).'}</small></div></div>
  const tries = Math.min(40, Math.ceil(100 / st.cpass)), a = ease(seg(p, 0, .8))
  return <Stage label="cost per funded" draw={ctx => { for (let i = 0; i < tries * a; i++) dustBox(ctx, 80 + (i % 10) * 34, 110 + Math.floor(i / 10) * 40, 26, 26, i === tries - 1 ? WIN : LOSS, 10 + i, i === tries - 1 ? 1.4 : .8, 3)
      if (a > .9 && st.cact) dustBox(ctx, 80 + (tries % 10) * 34, 110 + Math.floor(tries / 10) * 40, 26, 26, GOLD, 99, 1.2, 3) }}>
    <T x={80} y={92} a="start" c="tag">{ru() ? `в среднем ${tries} попыток на один funded при ${st.cpass}%` : `about ${tries} tries per funded at ${st.cpass}%`}</T>
    <T x={W / 2} y={330} c="pt" s={{ fontSize: 22, fill: GOLD }}>{usd(perFunded)}</T><T x={W / 2} y={352} c="fib">{ru() ? 'реальная цена одного funded-аккаунта' : 'the real cost of one funded account'}</T>
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Настоящая цена — не челлендж, а funded-аккаунт' : 'The real price is not the challenge but the funded account'}</T>
  </Stage>
}

// ——— 7. choosing a firm: radar ———
const AX = [L('Тип просадки', 'Drawdown type'), L('DLL', 'DLL'), L('Консистентность', 'Consistency'), L('Правила выплат', 'Payout rules'), L('Цена funded', 'Funded cost'), L('Надёжность выплат', 'Payout reliability')]
const FA = [.9, .7, .8, .7, .6, .9], FB = [.4, .5, .3, .9, .9, .5]
function S_Radar({ p }) {
  const C = [320, 215], R = 130, pt = (i, v) => { const a = -Math.PI / 2 + i / AX.length * Math.PI * 2; return [C[0] + Math.cos(a) * R * v, C[1] + Math.sin(a) * R * v] }, a = ease(seg(p, .1, .8))
  const poly = vs => [...vs, vs[0]].map((v, i) => pt(i % AX.length, v * a))
  return <Stage label="choosing a firm" draw={ctx => { [.33, .66, 1].forEach((k, j) => dustLine(ctx, [...AX, AX[0]].map((_, i) => pt(i % AX.length, k)), { seed: 5 + j, per: 1, gap: 4, spread: .5, mul: .3 }))
      dustLine(ctx, poly(FB), { seed: 7, per: 3, color: BLUE, mul: .8 }); dustLine(ctx, poly(FA), { seed: 8, per: 4, color: GOLD }) }}>
    {AX.map((l, i) => { const [x, y] = pt(i, 1.18); return <T key={i} x={x} y={y + 4} a={Math.abs(x - C[0]) < 10 ? 'middle' : x > C[0] ? 'start' : 'end'} c="tag" s={{ fontSize: 12 }}>{tx(l)}</T> })}
    <T x={70} y={340} a="start" c="gold">{ru() ? 'Фирма A — сбалансированная' : 'Firm A — balanced'}</T><T x={70} y={358} a="start" s={{ fill: BLUE }}>{ru() ? 'Фирма B — дёшево, но жёсткие правила' : 'Firm B — cheap but harsh rules'}</T>
    <T x={W / 2} y={30} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Выбор фирмы — по шести осям, а не по цене и рекламе' : 'Choose a firm on six axes, not price and ads'}</T>
  </Stage>
}

// ——— checklist (ban risks) ———
const BAN = [[L('Торгуй из страны своего KYC', 'Trade from your KYC country'), L('путешествуешь — уточни правила фирмы заранее', 'travelling — check the firm\'s rules in advance')], [L('Без VPN и подмены IP', 'No VPN or IP masking'), L('включая iCloud Private Relay и рабочие VPN', 'including iCloud Private Relay and work VPNs')], [L('Один человек — свои аккаунты', 'One person — own accounts'), L('не копируй сделки других людей и не давай свои', 'don\'t copy others\' trades or share yours')], [L('Без запрещённых стратегий', 'No banned strategies'), L('арбитраж задержек, торговля на новостях где запрещено, «всё или ничего»', 'latency arbitrage, news trading where banned, all-or-nothing')], [L('Лимит аккаунтов и копитрейдинг', 'Account caps and copy-trading'), L('сколько аккаунтов можно и можно ли копировать между своими', 'how many accounts and whether copying between your own is allowed')], [L('Сохраняй доказательства', 'Keep evidence'), L('выписки, скрины, переписку — на случай спора о выплате', 'statements, screenshots, emails — in case of a payout dispute')]]
function S_Ban({ p }) {
  const y0 = 80, rh = 46
  return <Stage label="ban risks" draw={ctx => BAN.forEach((_, i) => { const t = seg(p, .08 + i * .12, .2 + i * .12); dustBox(ctx, 90, y0 + i * rh - 10, 16, 16, t >= 1 ? GOLD : '#555', 10 + i, t >= 1 ? 1.6 : .6, 1.3) })}>
    {BAN.map(([a, b], i) => <g key={i}><T x={120} y={y0 + i * rh + 3} a="start" c="tag" s={{ fill: '#fff', fontSize: 13, opacity: .5 + .5 * seg(p, .08 + i * .12, .2 + i * .12) }}>{tx(a)}</T><T x={120} y={y0 + i * rh + 19} a="start" c="fib">{tx(b)}</T></g>)}
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Как не потерять выплату на правилах, а не на рынке' : 'How not to lose a payout to the rules rather than the market'}</T>
  </Stage>
}

const S_Map = ({ p }) => <MindMap p={p} center={L('Проп', 'Prop')} formula={L('Знай правила лучше, чем их знает фирма', 'Know the rules better than the firm does')} nodes={[
  { k: L('Устройство', 'How it works'), at: [140, 96], c: BLUE, sub: [L('Доход — сборы', 'Revenue = fees'), L('Этапы и правила', 'Stages and rules'), L('Funded строже', 'Funded is stricter')] },
  { k: L('Просадки', 'Drawdowns'), at: [500, 96], c: LOSS, sub: [L('Статичная', 'Static'), L('Трейлинг EOD', 'EOD trailing'), L('Трейлинг intraday', 'Intraday trailing')] },
  { k: L('Выбор и защита', 'Choice & safety'), at: [320, 322], c: GOLD, sub: [L('Цена funded', 'Funded cost'), L('Консистентность', 'Consistency'), L('Риски бана', 'Ban risks'), L('PropEdge', 'PropEdge')] }]} />

export const PROPS = { code: '8', name: L('Пропы изнутри', 'Prop firms from the inside'),
  idea: L('Проп — это бизнес с правилами, написанными так, чтобы большинство не дошло до выплаты. Наш перевес — знать эти правила лучше: тип просадки, DLL, консистентность, условия выплат и реальную цену funded-аккаунта. Тогда EV prop считается, а не угадывается.', 'A prop is a business whose rules are written so most never reach a payout. Our edge is knowing those rules better: drawdown type, DLL, consistency, payout terms and the real cost of a funded account. Then EV prop is computed, not guessed.'),
  formula: [[L('Просадка', 'Drawdown'), L('статичная · EOD · intraday', 'static · EOD · intraday')], [L('Правила', 'Rules'), L('DLL · консистентность · выплаты', 'DLL · consistency · payouts')], [L('Выбор', 'Choice'), L('цена funded и надёжность', 'funded cost and reliability')]],
  shared: [
    { sec: L('Устройство', 'How it works'), t: L('Бизнес-модель пропа', 'The prop business model'), d: L('Доход фирмы — сборы. Выплаты получает меньшинство.', 'The firm earns on fees. A minority gets paid.'), C: S_Biz,
      body: [P('Основной доход большинства пропов — ==сборы за челленджи, активации и ресеты==. Выплаты получает меньшинство трейдеров, и бизнес работает, пока ==сборов больше, чем выплат==.', 'Most props earn mainly from ==challenge, activation and reset fees==. A minority of traders gets paid, and the business works while ==fees exceed payouts==.'),
        P('Funded-аккаунты у многих фирм — ==симулированные==: твои сделки не идут на реальный рынок, а выплаты платятся из выручки фирмы. Поэтому правила (просадки, лимиты, консистентность) ==работают как фильтр==, отсеивающий большинство.', 'At many firms funded accounts are ==simulated==: your trades don\'t reach the real market and payouts come from firm revenue. So the rules (drawdowns, limits, consistency) ==act as a filter== that screens out most.'),
        P('Это не плохо — это ==условия игры==. Фирма не против того, чтобы ты зарабатывал; она рассчитывает, что большинство нарушит правила раньше. ==Наша задача — понимать правила лучше==, чем средний участник.', 'That isn\'t bad — it\'s ==the terms of the game==. The firm doesn\'t mind you earning; it counts on most breaking the rules first. ==Our job is to understand the rules better== than the average participant.')],
      key: L('Правила пропа — фильтр. Наш перевес — знать их лучше.', 'Prop rules are a filter. Our edge is knowing them better.') },
    { t: L('Этапы: от челленджа до скейлинга', 'Stages: from evaluation to scaling'), d: L('Челлендж, активация, funded, выплаты, скейлинг — у каждого свои правила.', 'Evaluation, activation, funded, payouts, scaling — each with its own rules.'), C: S_Stages,
      body: [P('Типичный путь: ==челлендж== (1 или 2 этапа: цель, макс. просадка, дневной лимит, минимум дней) → у части фирм ==активация== (разовый сбор) → ==funded== → ==выплаты== → ==скейлинг или перевод на лайв==.', 'The usual path: ==evaluation== (1 or 2 steps: target, max drawdown, daily limit, min days) → at some firms ==activation== (a one-off fee) → ==funded== → ==payouts== → ==scaling or a move to live==.'),
        P('Главная ловушка: ==правила funded часто отличаются от челленджа== — другой тип просадки, консистентность, буфер до первой выплаты, лимит контрактов. Трейдер проходит челлендж и сливает funded, потому что ==не перечитал правила==.', 'The main trap: ==funded rules often differ from the evaluation== — another drawdown type, consistency, a buffer before the first payout, a contract cap. A trader passes the evaluation and blows the funded because ==they never re-read the rules==.'),
        P('Перед каждым этапом ==перенеси правила в Симулятор== и пересчитай размер — у разных этапов оптимальный риск разный.', 'Before each stage ==enter the rules into the Simulator== and recompute size — the optimal risk differs per stage.')],
      key: L('Каждый этап — новые правила и новый расчёт размера.', 'Each stage — new rules and a new size calculation.') },
    { sec: L('Просадки', 'Drawdowns'), t: L('Три типа просадки', 'Three drawdown types'), d: L('Статичная, трейлинг EOD, трейлинг intraday — на одном пути цены.', 'Static, EOD trailing, intraday trailing — on one price path.'), C: S_DD, ctl: true,
      body: [P('==Статичная==: уровень слива — стартовый баланс минус DD — ==не двигается никогда==. Самая мягкая: заработал — буфер растёт.', '==Static==: the liquidation level — starting balance minus DD — ==never moves==. The gentlest: earn and the buffer grows.'),
        P('==Трейлинг EOD==: уровень подтягивается за ==балансом закрытия дня==. Внутри дня можно уходить в плюс и обратно — считается только итог дня. ==Трейлинг intraday==: уровень тянется за ==максимумом в реальном времени==, включая нереализованную прибыль. Самый жёсткий.', '==EOD trailing==: the level follows ==the end-of-day balance==. Intraday swings don\'t count — only the day\'s close. ==Intraday trailing==: the level follows ==the real-time high==, unrealised profit included. The harshest.'),
        P('У многих фирм трейлинг ==останавливается на стартовом балансе==: когда уровень слива доходит до него, дальше он не растёт. Переключи типы — на одном и том же пути цены ==аккаунт живёт или сливается в зависимости только от правила==.', 'At many firms trailing ==stops at the starting balance==: once the level reaches it, it moves no further. Switch types — on the same price path ==the account lives or dies depending only on the rule==.')],
      key: L('Тип просадки решает больше, чем её размер.', 'The drawdown type matters more than its size.') },
    { t: L('Intraday-трейлинг ест прибыль', 'Intraday trailing eats profit'), d: L('Отданная нереализованная прибыль сжимает буфер навсегда.', 'Unrealised profit you give back shrinks the buffer for good.'), C: S_Unreal,
      body: [P('Сделка ушла в ==+$600 нереализованной прибыли==, потом откатилась, и ты закрыл +$150. На intraday-трейлинге уровень слива ==поднялся на $600 и не опустился==: ты заработал $150, а буфер потерял $450.', 'A trade ran to ==+$600 unrealised==, then pulled back and you closed +$150. On intraday trailing the liquidation level ==rose $600 and never came down==: you made $150 and the buffer lost $450.'),
        P('Поэтому на таких аккаунтах важны ==управление позицией и фиксация==: частичное закрытие, перенос стопа, ==ближние цели==. Сетапы с глубокими откатами внутри сделки здесь дороже, чем выглядят по статистике.', 'So on these accounts ==trade management and banking== matter: partials, moving the stop, ==nearer targets==. Setups with deep pullbacks inside the trade cost more here than the stats suggest.'),
        P('Если твой плейбук построен на ==далёких целях и широких откатах — выбирай фирмы с EOD или статичной просадкой==.', 'If your playbook relies on ==far targets and wide pullbacks — choose firms with EOD or static drawdown==.')],
      key: L('На intraday-трейлинге отданная прибыль = потерянный буфер.', 'On intraday trailing, profit given back = buffer lost.') },
    { sec: L('Правила', 'Rules'), t: L('Консистентность', 'Consistency'), d: L('Один день не может дать слишком большую долю прибыли.', 'One day can\'t carry too big a share of profit.'), C: S_Cons, ctl: true,
      body: [P('Правило консистентности: ==лучший день не должен давать больше X% общей прибыли== (чаще 20–50%). Иначе выплату не дадут, пока ты не наторгуешь ещё.', 'The consistency rule: ==the best day may not exceed X% of total profit== (often 20–50%). Otherwise no payout until you trade more.'),
        P('Пример: прибыль $2,270, лучший день $1,100 — это 48%. При правиле 30% нужно ==общая прибыль $3,667==, то есть ещё ~$1,400 — и всё это время ==ты рискуешь отдать уже заработанное==.', 'Example: profit $2,270, best day $1,100 — that\'s 48%. Under a 30% rule you need ==$3,667 total==, about $1,400 more — and all that time ==you risk giving back what you made==.'),
        P('Решение — ==ровные дни заранее==: дневной лимит прибыли или стоп после хорошего дня (урок 6). Большой день — не ошибка, но на такой фирме он ==растягивает путь к выплате==.', 'The fix is ==even days in advance==: a daily profit cap or stopping after a good day (lesson 6). A big day isn\'t a mistake, but at such a firm it ==stretches the road to payout==.')],
      key: L('На фирмах с консистентностью торгуй ровными днями.', 'At consistency firms, trade even days.') },
    { t: L('Реальная цена funded-аккаунта', 'The real cost of a funded account'), d: L('Цена челленджа ÷ процент прохождения + активация.', 'Fee ÷ pass rate + activation.'), C: S_Cost, ctl: true,
      body: [P('Цена челленджа $150 — это ==не цена аккаунта==. Если ты проходишь в 25% случаев, один funded стоит ==$150 ÷ 0.25 = $600==, плюс активация.', 'A $150 fee is ==not the price of an account==. If you pass 25% of the time, one funded costs ==$150 ÷ 0.25 = $600==, plus activation.'),
        P('Поэтому сравнивать фирмы нужно ==по цене funded-аккаунта и по тому, сколько он выплачивает в среднем== (EV prop). Дешёвый челлендж с жёсткими правилами часто дороже дорогого с мягкими.', 'So compare firms ==by the cost of a funded account and its average payout== (EV prop). A cheap challenge with harsh rules is often dearer than an expensive one with mild rules.'),
        P('Свой процент прохождения бери ==из журнала==, а не из рекламы фирмы. Пока статистики мало — считай консервативно.', 'Take your pass rate ==from the journal==, not the firm\'s ads. While stats are thin, be conservative.')],
      key: L('Сравнивай цену funded, а не цену челленджа.', 'Compare the funded cost, not the challenge fee.') },
    { sec: L('Выбор', 'Choice'), t: L('Как выбрать фирму', 'How to choose a firm'), d: L('Шесть осей: просадка, DLL, консистентность, выплаты, цена, надёжность.', 'Six axes: drawdown, DLL, consistency, payouts, cost, reliability.'), C: S_Radar,
      body: [P('Выбирай фирму по ==шести осям==: тип просадки, DLL, консистентность, правила выплат (буфер, минимум дней, лимит суммы, сплит), ==цена funded-аккаунта== и ==надёжность выплат== (история, отзывы, споры).', 'Choose on ==six axes==: drawdown type, DLL, consistency, payout rules (buffer, min days, cap, split), ==funded cost== and ==payout reliability== (track record, reviews, disputes).'),
        P('Главный вопрос — ==подходят ли правила под твой плейбук==: далёкие цели и широкие стопы — нужна EOD или статичная просадка; редкие большие дни — без жёсткой консистентности. Фирма с «лучшими условиями» может быть худшей ==именно для твоего стиля==.', 'The key question is ==whether the rules fit your playbook==: far targets and wide stops need EOD or static drawdown; rare big days need no strict consistency. The firm with "the best terms" can be the worst ==for your style==.'),
        P('Сравнение фирм собрано в ==PropEdge==, а финальную проверку делает Симулятор: ==EV prop > 0 с твоей статистикой== — только тогда покупаем.', 'Firm comparisons live in ==PropEdge==, and the Simulator does the final check: ==EV prop > 0 with your stats== — only then we buy.')],
      key: L('Лучшая фирма — та, чьи правила подходят твоему плейбуку.', 'The best firm is the one whose rules fit your playbook.') },
    { t: L('Риски бана и отказа в выплате', 'Ban and payout-denial risks'), d: L('Страна KYC, IP, VPN, чужие сделки, запрещённые стратегии.', 'KYC country, IP, VPN, others\' trades, banned strategies.'), C: S_Ban,
      body: [P('Выплату можно потерять ==не на рынке, а на правилах==. Самые частые причины: торговля ==не из страны KYC==, ==VPN и подмена IP== (включая iCloud Private Relay), копирование сделок других людей или ==общий аккаунт==.', 'You can lose a payout ==to the rules, not the market==. The most common reasons: trading ==outside your KYC country==, ==VPN and IP masking== (iCloud Private Relay included), copying other people\'s trades or ==shared accounts==.'),
        P('Ещё — ==запрещённые стратегии==: арбитраж задержек, торговля на новостях там, где она запрещена, ставки «всё или ничего» одной сделкой. Перечитай раздел правил о запрещённой торговле ==до первой сделки==.', 'Also ==banned strategies==: latency arbitrage, news trading where banned, all-or-nothing single bets. Re-read the prohibited-trading section ==before your first trade==.'),
        P('Путешествуешь — ==уточни правила фирмы заранее== и сохрани переписку. Держи ==выписки, скрины и письма==: в споре о выплате побеждает тот, у кого есть доказательства.', 'Travelling — ==check the firm\'s rules in advance== and keep the emails. Keep ==statements, screenshots and correspondence==: in a payout dispute, whoever has evidence wins.')],
      key: L('Прочитай запрещённое до первой сделки. Храни доказательства.', 'Read what\'s prohibited before your first trade. Keep evidence.') },
    { t: L('Майндкарта: пропы', 'Mind map: prop firms'), d: L('Устройство, просадки, выбор и защита.', 'How it works, drawdowns, choice and safety.'), C: S_Map,
      body: [P('==Устройство==: доход фирмы — сборы, этапы с разными правилами, funded строже челленджа. ==Просадки==: статичная, EOD, intraday — тип важнее размера.', '==How it works==: firm revenue is fees, stages have different rules, funded is stricter. ==Drawdowns==: static, EOD, intraday — the type matters more than the size.'),
        P('==Выбор и защита==: цена funded-аккаунта, консистентность, совместимость с плейбуком и правила, за которые банят. Всё это — ==вход в Симулятор и PropEdge==.', '==Choice and safety==: funded cost, consistency, fit with your playbook and the rules that get you banned. All of it feeds ==the Simulator and PropEdge==.')],
      key: L('Знай правила лучше, чем их знает фирма.', 'Know the rules better than the firm does.') },
  ] }
