import { Stage, T, L, tx, ru, dustLine, dustBox, ease, seg, fmt, Slider, MindMap, Checklist, GOLD, WIN, LOSS, W } from './lessonKit'

// Lesson 13 — execution and the platform: order types, brackets, slippage, the platform stack, pre-trade check, multiple accounts, fat-finger protection.
const BLUE = '#8fb8ff', P = L

// ——— 1. order types on a ladder ———
const ORD = [[110, 'Sell Limit', L('продать выше рынка — ждёт', 'sell above market — waits'), LOSS], [150, 'Buy Stop', L('купить выше рынка — на пробой', 'buy above market — on a breakout'), WIN], [205, 'Market', L('сейчас, по лучшей цене', 'now, at the best price'), GOLD], [260, 'Sell Stop', L('продать ниже рынка — стоп/пробой', 'sell below market — stop/breakout'), LOSS], [300, 'Buy Limit', L('купить ниже рынка — ждёт', 'buy below market — waits'), WIN]]
function S_Orders({ p }) {
  return <Stage label="order types" draw={ctx => { dustBox(ctx, 200, 203, 240, 4, '#fff', 2, 1.5, 1); ORD.forEach(([y, , , c], i) => { const t = ease(seg(p, i * .15, .35 + i * .15)); if (t) dustBox(ctx, 200, y - 8, 120 * t, 16, c, 10 + i, i === 2 ? 1.4 : .9, 3) }) }}>
    <T x={444} y={208} a="start" c="tag" s={{ fill: '#fff' }}>{ru() ? 'текущая цена' : 'current price'}</T>
    {ORD.map(([y, n, d, c], i) => <g key={i} style={{ opacity: seg(p, i * .15, .35 + i * .15) }}><T x={190} y={y + 4} a="end" c="tag" s={{ fill: c, fontWeight: 700 }}>{n}</T>{i !== 2 && <T x={330} y={y + 4} a="start" c="fib">{tx(d)}</T>}{i === 2 && <T x={190} y={y + 20} a="end" c="fib">{tx(d)}</T>}</g>)}
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Лимит ждёт цену, стоп срабатывает при проходе, маркет — сразу' : 'A limit waits for price, a stop triggers on a pass, a market fills now'}</T>
    <T x={W / 2} y={360} c="fib">{ru() ? 'лимит = ликвидность (без проскальзывания), маркет и стоп = агрессия (с проскальзыванием)' : 'limit = liquidity (no slippage), market and stop = aggression (with slippage)'}</T>
  </Stage>
}

// ——— 2. bracket / OCO ———
function S_Bracket({ p }) {
  const a = seg(p, 0, .4), b = seg(p, .4, .8), c = seg(p, .8, 1), path = [[80, 230], [150, 215], [220, 205], [280, 200], [330, 170], [380, 140], [430, 110]]
  return <Stage label="bracket" draw={ctx => { dustBox(ctx, 220, 202, 360 * ease(a), 3, '#fff', 2, 1.5, 1); if (a > .5) { dustBox(ctx, 220, 110, 360 * ease(seg(a, .5, 1)), 3, WIN, 3, 1.5, 1); dustBox(ctx, 220, 262, 360 * ease(seg(a, .5, 1)), 3, LOSS, 4, 1.5, 1) }
      if (b) dustLine(ctx, path.slice(0, Math.max(2, Math.ceil(path.length * b))), { seed: 5, per: 4, color: GOLD }); if (c) dustBox(ctx, 220, 262, 360, 3, '#333', 6, c * 3, 1) }}>
    <T x={214} y={206} a="end" c="tag" s={{ fill: '#fff' }}>{ru() ? 'вход' : 'entry'}</T><T x={214} y={114} a="end" s={{ fill: WIN }}>{ru() ? 'тейк (лимит)' : 'target (limit)'}</T><T x={214} y={266} a="end" s={{ fill: LOSS, opacity: 1 - c * .6 }}>{ru() ? 'стоп (стоп-ордер)' : 'stop (stop order)'}</T>
    {c > 0 && <T x={440} y={300} c="gold" s={{ opacity: c }}>{ru() ? 'тейк исполнился → стоп отменился сам (OCO)' : 'target filled → stop cancelled itself (OCO)'}</T>}
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Брекет: вход сразу со стопом и тейком, один отменяет другой' : 'A bracket: entry with stop and target attached, one cancels the other'}</T>
    <T x={W / 2} y={370} c="fib">{ru() ? 'шаблон брекета в платформе = стоп никогда не забыт' : 'a bracket template in the platform = a stop never forgotten'}</T>
  </Stage>
}

// ——— 3. slippage cost ———
function S_Slip({ p, st, set, part }) {
  const slipR = st.xslip * .25 / st.xstop, perYear = slipR * st.xtr * 12, ev = .1
  if (part === 'ctl') return <div className="ls-ctl">
    <Slider label={ru() ? 'Проскальзывание, тиков' : 'Slippage, ticks'} value={st.xslip} min={0} max={8} onChange={v => set({ xslip: v })} />
    <Slider label={ru() ? 'Стоп, пунктов NQ' : 'Stop, NQ points'} value={st.xstop} min={5} max={60} onChange={v => set({ xstop: v })} />
    <Slider label={ru() ? 'Сделок в месяц' : 'Trades a month'} value={st.xtr} min={10} max={80} onChange={v => set({ xtr: v })} />
    <div className="ls-out"><span>{ru() ? 'на сделку' : 'per trade'} <b className="neg">−{slipR.toFixed(3)}R</b></span><span>{ru() ? 'за год' : 'a year'} <b className="neg">−{perYear.toFixed(1)}R</b></span><span>{ru() ? 'EV +0.10R →' : 'EV +0.10R →'} <b className={ev - slipR > 0 ? 'pos' : 'neg'}>{fmt(ev - slipR, 3)}R</b></span>
      <small>{ru() ? 'Тик NQ = 0.25 пункта. Чем короче стоп, тем больше доля проскальзывания в R.' : 'An NQ tick = 0.25 points. The tighter the stop, the bigger slippage\'s share of R.'}</small></div></div>
  const a = ease(seg(p, 0, .7)), w = 400, frac = Math.min(1, slipR / ev)
  return <Stage label="slippage" draw={ctx => { dustBox(ctx, 120, 160, w * a, 50, WIN, 2, .9, 4); dustBox(ctx, 120 + w * (1 - frac) * a, 160, w * frac * a, 50, LOSS, 3, 1.3, 3) }}>
    <T x={120} y={150} a="start" c="tag" s={{ fill: '#fff' }}>{ru() ? 'перевес системы +0.10R на сделку' : 'system edge +0.10R per trade'}</T>
    <T x={120 + w} y={234} a="end" s={{ fill: LOSS }}>{ru() ? `съедено проскальзыванием: ${Math.round(frac * 100)}%` : `eaten by slippage: ${Math.round(frac * 100)}%`}</T>
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Проскальзывание — тихая утечка перевеса' : 'Slippage — a quiet leak of the edge'}</T>
    <T x={W / 2} y={330} c="tag">{ru() ? 'Входи лимитом, где это возможно; рыночным — только когда скорость важнее цены' : 'Enter with limits where possible; with market only when speed beats price'}</T>
  </Stage>
}

// ——— 4. the platform stack ———
function S_Stack({ p }) {
  const rows = [[L('Графики и анализ', 'Charts and analysis'), 'TradingView · replay', BLUE], [L('Исполнение и стакан', 'Execution and DOM'), 'NinjaTrader · Tradovate · …', GOLD], [L('Данные', 'Data feed'), 'Rithmic · CQG · …', '#fff'], [L('Счёт', 'Account'), L('проп / брокер · фьючерсы CME', 'prop / broker · CME futures'), WIN]]
  return <Stage label="platform stack" draw={ctx => rows.forEach(([, , c], i) => { const t = ease(seg(p, i * .18, .4 + i * .18)); dustBox(ctx, 140, 80 + i * 66, 360 * t, 50, c, 10 + i, .45, 6) })}>
    {rows.map(([a, b, c], i) => <g key={i} style={{ opacity: seg(p, i * .18, .4 + i * .18) }}><T x={160} y={102 + i * 66} a="start" c="tag" s={{ fill: c, fontWeight: 700 }}>{tx(a)}</T><T x={160} y={120 + i * 66} a="start" c="fib">{tx(b)}</T></g>)}
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Из чего состоит рабочее место трейдера' : 'What a trader\'s workstation is made of'}</T>
    <T x={W / 2} y={370} c="fib">{ru() ? 'платформу и поток данных часто указывает проп — проверь до покупки' : 'the prop often dictates platform and data feed — check before buying'}</T>
  </Stage>
}

const PRE = [[L('Тот аккаунт?', 'Right account?'), L('проп / лайв / демо — в окне ордера', 'prop / live / demo — in the order window')], [L('Тот контракт?', 'Right contract?'), L('основной (front month), а не истекающий', 'the front month, not the expiring one')], [L('Размер посчитан?', 'Size computed?'), L('риск ÷ (стоп × $/пункт), урок 7', 'risk ÷ (stop × $/point), lesson 7')], [L('Стоп и тейк в брекете?', 'Stop and target in the bracket?'), L('шаблон, а не «поставлю потом»', 'a template, not "I\'ll set it later"')], [L('Нет новостей рядом?', 'No news nearby?'), L('календарь и правила фирмы', 'calendar and firm rules')], [L('Лимиты дня не исчерпаны?', 'Day limits not used up?'), L('стопы, сделки, время', 'stops, trades, time')]]
const S_Pre = ({ p }) => <Checklist p={p} items={PRE} title={L('10 секунд перед кликом', '10 seconds before the click')} foot={L('чек-лист пилота: проговори вслух, пока не станет привычкой', 'a pilot\'s checklist: say it out loud until it\'s a habit')} />

// ——— 6. multiple accounts ———
function S_Multi({ p }) {
  const acc = [[L('Аккаунт A · EOD', 'Account A · EOD'), 1], [L('Аккаунт B · intraday', 'Account B · intraday'), .6], [L('Аккаунт C · близко к DLL', 'Account C · near DLL'), 0]]
  return <Stage label="multiple accounts" draw={ctx => { dustBox(ctx, 80, 170, 80, 60, GOLD, 2, 1, 4); acc.forEach(([, k], i) => { const t = ease(seg(p, .2 + i * .15, .5 + i * .15)); dustLine(ctx, [[160, 200], [160 + 160 * t, 110 + i * 90]], { seed: 5 + i, per: 2, color: k ? GOLD : LOSS, mul: .8 }); if (t >= 1) dustBox(ctx, 330, 90 + i * 90, 140, 40, k ? (k < 1 ? GOLD : WIN) : LOSS, 10 + i, .5, 5) }) }}>
    <T x={120} y={160} c="tag" s={{ fill: '#fff' }}>{ru() ? 'сделка' : 'trade'}</T>
    {acc.map(([l, k], i) => <g key={i} style={{ opacity: seg(p, .4 + i * .15, .6 + i * .15) }}><T x={400} y={114 + i * 90} c="tag" s={{ fill: '#fff', fontSize: 11.5 }}>{tx(l)}</T><T x={490} y={114 + i * 90} a="start" s={{ fill: k ? (k < 1 ? GOLD : WIN) : LOSS, fontSize: 12 }}>{k === 1 ? (ru() ? 'полный размер' : 'full size') : k ? (ru() ? 'размер ×0.6' : 'size ×0.6') : (ru() ? 'пропустить' : 'skip')}</T></g>)}
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Несколько аккаунтов: одна идея, но размер — под правила каждого' : 'Multiple accounts: one idea, but size fitted to each one\'s rules'}</T>
    <T x={W / 2} y={376} c="fib">{ru() ? 'копир сделок копирует ошибки так же точно, как сделки (и корреляцию — урок 4)' : 'a trade copier copies mistakes as faithfully as trades (and correlation — lesson 4)'}</T>
  </Stage>
}

const FAT = [[L('Шаблон брекета по умолчанию', 'A default bracket template'), L('любой вход сразу со стопом', 'every entry comes with a stop')], [L('Лимит позиции в платформе', 'A position cap in the platform'), L('максимум контрактов на счёт', 'max contracts per account')], [L('Подтверждение ордеров', 'Order confirmation'), L('на время обучения — включено', 'switched on while learning')], [L('Горячие клавиши — только выученные', 'Hotkeys — only learned ones'), L('и никогда на «закрыть всё» рядом со «входом»', 'never "flatten all" next to "enter"')], [L('Цвет и имя аккаунта', 'Account colour and name'), L('проп, лайв и демо выглядят по-разному', 'prop, live and demo look different')]]
const S_Fat = ({ p }) => <Checklist p={p} items={FAT} color={LOSS} title={L('Защита от технических ошибок', 'Protection from technical errors')} foot={L('одна ошибка «не тот аккаунт» может стоить месяца работы', 'one "wrong account" error can cost a month of work')} />

const S_Map = ({ p }) => <MindMap p={p} center={L('Исполнение', 'Execution')} formula={L('Правильный ордер, правильный размер, правильный счёт', 'The right order, the right size, the right account')} nodes={[
  { k: L('Ордера', 'Orders'), at: [140, 96], c: BLUE, sub: [L('Лимит, стоп, маркет', 'Limit, stop, market'), L('Брекет / OCO', 'Bracket / OCO'), L('Проскальзывание', 'Slippage')] },
  { k: L('Платформа', 'Platform'), at: [500, 96], c: GOLD, sub: [L('Графики · DOM · данные', 'Charts · DOM · data'), L('Шаблоны и лимиты', 'Templates and caps'), L('Несколько счетов', 'Multiple accounts')] },
  { k: L('Привычки', 'Habits'), at: [320, 322], c: WIN, sub: [L('10 сек. до клика', '10 s before a click'), L('Front month', 'Front month'), L('Стоп сразу', 'Stop at once')] }]} />

export const EXEC = { code: '13', name: L('Исполнение и платформа', 'Execution and platform'),
  idea: L('Между хорошим сетапом и деньгами на счёте стоит исполнение: тип ордера, проскальзывание, правильный аккаунт и контракт, стоп в брекете. Здесь не нужна интуиция — нужны шаблоны и чек-лист, которые убирают технические ошибки.', 'Between a good setup and money in the account sits execution: order type, slippage, the right account and contract, a stop in the bracket. No intuition needed here — just templates and a checklist that remove technical errors.'),
  formula: [[L('Ордера', 'Orders'), L('лимит · стоп · маркет · брекет', 'limit · stop · market · bracket')], [L('Платформа', 'Platform'), L('шаблоны и лимиты', 'templates and caps')], [L('Привычки', 'Habits'), L('10 секунд перед кликом', '10 seconds before the click')]],
  shared: [
    { sec: L('Ордера', 'Orders'), t: L('Типы ордеров', 'Order types'), d: L('Лимит, стоп, маркет — где стоит каждый и когда исполняется.', 'Limit, stop, market — where each sits and when it fills.'), C: S_Orders,
      body: [P('==Лимитный ордер== стоит по твоей цене и ждёт: buy limit — ниже рынка, sell limit — выше. Исполняется ==без проскальзывания==, но может не исполниться вовсе. Это ==ликвидность== (урок 1).', '==A limit order== rests at your price and waits: buy limit below market, sell limit above. It fills ==with no slippage== but may never fill. It is ==liquidity== (lesson 1).'),
        P('==Стоп-ордер== срабатывает, когда цена ==проходит== уровень, и превращается в рыночный: так работают стоп-лоссы и входы на пробой. ==Маркет== исполняется сразу по лучшей доступной цене. Оба — ==агрессия, с проскальзыванием==.', '==A stop order== triggers when price ==passes== a level and becomes a market order: that\'s how stop-losses and breakout entries work. ==A market order== fills now at the best available price. Both are ==aggression, with slippage==.'),
        P('Правило: ==вход лимитом там, где модель позволяет дождаться цены==; маркетом — только когда скорость важнее цены (закреп уже случился, цена уходит).', 'Rule: ==enter with a limit where the model lets you wait for price==; use market only when speed beats price (the hold already happened, price is leaving).')],
      key: L('Лимит — ждёт без проскальзывания. Стоп и маркет — сразу, с проскальзыванием.', 'Limit — waits, no slippage. Stop and market — now, with slippage.') },
    { t: L('Брекет и OCO', 'Bracket and OCO'), d: L('Вход сразу со стопом и тейком; исполнился один — второй отменился.', 'Entry with stop and target attached; one fills — the other cancels.'), C: S_Bracket,
      body: [P('==Брекет== — это вход, к которому сразу привязаны ==стоп и тейк==. Они работают как ==OCO (one cancels other)==: сработал тейк — стоп отменяется сам, и наоборот.', '==A bracket== is an entry with ==a stop and a target== attached. They work as ==OCO (one cancels other)==: the target fills — the stop cancels itself, and vice versa.'),
        P('В платформе настрой ==шаблон брекета по умолчанию== (в NinjaTrader это ATM-стратегия, в Tradovate — bracket). Тогда ==стоп невозможно забыть==, а размер стопа и тейка подставляется сам.', 'Set up ==a default bracket template== in the platform (an ATM strategy in NinjaTrader, a bracket in Tradovate). Then ==a stop can\'t be forgotten==, and stop and target distances fill in automatically.'),
        P('Сделка без стопа «на минуту, пока поставлю» — ==самый частый источник катастрофических убытков== у новичков. Брекет решает это технически.', 'A trade without a stop "for a minute until I set it" is ==the most common source of catastrophic losses== for beginners. A bracket solves it technically.')],
      key: L('Каждый вход — в брекете. Стоп никогда не «потом».', 'Every entry is bracketed. The stop is never "later".') },
    { t: L('Проскальзывание', 'Slippage'), d: L('Сколько перевеса съедают пара тиков — подвигай стоп и тики.', 'How much edge a few ticks eat — move the stop and ticks.'), C: S_Slip, ctl: true,
      body: [P('Каждый тик проскальзывания на стопе и входе ==вычитается из EV==. При стопе 10 пунктов NQ 2 тика проскальзывания — это ==0.05R на сделку==: половина перевеса системы +0.10R.', 'Every tick of slippage on stop and entry ==is subtracted from EV==. With a 10-point NQ stop, 2 ticks of slippage is ==0.05R per trade==: half of a +0.10R edge.'),
        P('Чем ==короче стоп==, тем больше доля проскальзывания в R. Поэтому очень короткие стопы на NQ ==выглядят выгодно в бэктесте и плохо в лайве==.', 'The ==tighter the stop==, the bigger slippage\'s share of R. That\'s why very tight NQ stops ==look great in backtest and poor live==.'),
        P('Что делать: ==входить лимитом==, где можно; не торговать в самые тонкие минуты (новости, обед); ==учитывать проскальзывание в бэктесте== — вычитай 1–2 тика из каждой сделки.', 'What to do: ==enter with limits== where possible; avoid the thinnest minutes (news, lunch); ==include slippage in backtests== — subtract 1–2 ticks per trade.')],
      key: L('Короткий стоп + проскальзывание = невидимая утечка EV.', 'Tight stop + slippage = an invisible EV leak.') },
    { sec: L('Платформа', 'Platform'), t: L('Рабочее место', 'The workstation'), d: L('Графики, исполнение, данные, счёт — четыре слоя.', 'Charts, execution, data, account — four layers.'), C: S_Stack,
      body: [P('Рабочее место — четыре слоя. ==Графики и анализ== (часто TradingView, там же replay для бэктеста). ==Исполнение и стакан (DOM)== — NinjaTrader, Tradovate и другие. ==Поток данных== — Rithmic, CQG и другие. ==Счёт== — проп или брокер.', 'A workstation has four layers. ==Charts and analysis== (often TradingView, with replay for backtests). ==Execution and the DOM== — NinjaTrader, Tradovate and others. ==Data feed== — Rithmic, CQG and others. ==The account== — prop or broker.'),
        P('Многие пропы ==указывают, какую платформу и какой поток данных можно использовать==. Проверь это ==до покупки== аккаунта, а не после.', 'Many props ==specify which platform and data feed you may use==. Check it ==before buying== an account, not after.'),
        P('Минимум настройки: ==шаблон брекета, лимит позиции, понятные имена аккаунтов==. Всё остальное — по вкусу.', 'Minimum setup: ==a bracket template, a position cap, clear account names==. Everything else is taste.')],
      key: L('Проверь платформу и данные фирмы до покупки.', 'Check the firm\'s platform and data before buying.') },
    { t: L('10 секунд перед кликом', '10 seconds before the click'), d: L('Аккаунт, контракт, размер, брекет, новости, лимиты.', 'Account, contract, size, bracket, news, limits.'), C: S_Pre,
      body: [P('Пилоты не полагаются на память — у них ==чек-лист==. Перед каждым входом: ==тот ли аккаунт и контракт== (основной, а не истекающий), ==посчитан ли размер==, стоит ли брекет, нет ли новостей и не исчерпаны ли лимиты дня.', 'Pilots don\'t rely on memory — they have ==a checklist==. Before every entry: ==the right account and contract== (the front month, not the expiring one), ==size computed==, bracket set, no news nearby, day limits not used up.'),
        P('Это занимает ==10 секунд== и почти полностью убирает технические ошибки. Если сетап «убежит» за эти 10 секунд — значит, ==вход был бы погоней==, и пропуск — правильное решение.', 'It takes ==10 seconds== and removes almost all technical errors. If the setup "runs away" in those 10 seconds — ==the entry would have been a chase==, and skipping is right.')],
      key: L('Чек-лист перед каждым входом. Убежал сетап — значит, была погоня.', 'A checklist before every entry. If the setup ran away — it was a chase.') },
    { t: L('Несколько аккаунтов', 'Multiple accounts'), d: L('Одна идея — размер под правила каждого аккаунта.', 'One idea — size fitted to each account\'s rules.'), C: S_Multi,
      body: [P('Когда аккаунтов несколько, сделка одна, но ==размер у каждого свой==: тип просадки, буфер, близость к DLL и порогу выплаты разные (уроки 7–8). Аккаунт у DLL ==пропускает сделку==.', 'With several accounts the trade is one, but ==size differs per account==: drawdown type, buffer, distance to DLL and payout threshold differ (lessons 7–8). An account near its DLL ==skips the trade==.'),
        P('==Копир сделок== удобен, но копирует ошибки так же точно, как сделки, и делает аккаунты ==полностью коррелированными== (урок 4). Проверь, ==разрешает ли фирма копирование== между твоими аккаунтами.', '==A trade copier== is handy but copies mistakes as faithfully as trades and makes accounts ==fully correlated== (lesson 4). Check whether ==the firm allows copying== between your accounts.')],
      key: L('Сделка одна — размер у каждого аккаунта свой.', 'One trade — a different size for each account.') },
    { t: L('Защита от технических ошибок', 'Protection from technical errors'), d: L('Шаблоны, лимиты, подтверждения, горячие клавиши, цвета.', 'Templates, caps, confirmations, hotkeys, colours.'), C: S_Fat,
      body: [P('«Не тот аккаунт», «не та сторона», «лишний ноль в размере» — ==технические ошибки стоят дороже рыночных==, потому что не ограничены стопом.', '"Wrong account", "wrong side", "an extra zero in size" — ==technical errors cost more than market ones== because no stop limits them.'),
        P('Защита — в настройках: ==шаблон брекета, лимит позиции на счёт, подтверждение ордеров== на время обучения, ==разные цвета и имена== для пропа, лайва и демо, горячие клавиши только выученные.', 'Protection lives in settings: ==a bracket template, a per-account position cap, order confirmation== while learning, ==different colours and names== for prop, live and demo, and only well-learned hotkeys.')],
      key: L('Техническую ошибку останавливают настройки, а не внимательность.', 'Settings stop technical errors, not attentiveness.') },
    { t: L('Майндкарта: исполнение', 'Mind map: execution'), d: L('Ордера, платформа, привычки.', 'Orders, platform, habits.'), C: S_Map,
      body: [P('==Ордера==: лимит ждёт без проскальзывания, стоп и маркет — сразу; брекет со стопом всегда. ==Платформа==: графики, DOM, данные, счёт; шаблоны и лимиты. ==Привычки==: 10 секунд перед кликом, основной контракт, никакого «потом поставлю».', '==Orders==: a limit waits with no slippage, stop and market fill now; always a bracket with a stop. ==Platform==: charts, DOM, data, account; templates and caps. ==Habits==: 10 seconds before the click, the front month, no "I\'ll set it later".')],
      key: L('Правильный ордер, размер и счёт — каждый раз.', 'The right order, size and account — every time.') },
  ] }
