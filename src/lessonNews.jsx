import { wrap, Stage, T, L, tx, ru, dustLine, dustBox, ease, seg, rng, gauss, MindMap, Checklist, Table, GOLD, WIN, LOSS, W } from './lessonKit'

// Lesson 11 — news and macro: the calendar, surprise vs forecast, the key US events, the order book on news, three ways to handle it.
const BLUE = '#8fb8ff', P = L

// ——— 1. reading the calendar ———
function S_Cal({ p }) {
  const a = seg(p, 0, .4), b = seg(p, .35, .8)
  const rows = [['08:30', 'CPI m/m', '●●●', '0.3%', '0.2%', '0.4%'], ['10:00', 'ISM Services', '●●', '52.1', '52.5', '51.4'], ['10:30', 'Crude Inventories', '●', '−1.2M', '−0.8M', '+2.1M']]
  return <Stage label="calendar" draw={ctx => { rows.forEach((_, i) => dustBox(ctx, 60, 108 + i * 44, 520 * ease(seg(a, i * .2, .6 + i * .2)), 32, i ? '#fff' : GOLD, 10 + i, i ? .15 : .3, 6))
      if (b) { dustBox(ctx, 528, 108, 56, 32, LOSS, 20, b * 1.2, 3) } }}>
    {[ru() ? 'NY' : 'NY', ru() ? 'Событие' : 'Event', ru() ? 'Важн.' : 'Impact', ru() ? 'Пред.' : 'Prev.', ru() ? 'Прогноз' : 'Forecast', ru() ? 'Факт' : 'Actual'].map((h, i) => <T key={i} x={[80, 150, 330, 400, 460, 530][i] + (i ? 10 : 0)} y={96} a="start" c="fib">{h}</T>)}
    {rows.map((r, i) => <g key={i} style={{ opacity: seg(a, i * .2, .6 + i * .2) }}>{r.map((c, j) => <T key={j} x={[80, 160, 340, 410, 470, 540][j]} y={128 + i * 44} a="start" c="tag" s={{ fill: j === 5 && i === 0 && b ? LOSS : j === 2 ? GOLD : '#fff', fontWeight: j === 5 ? 700 : 400 }}>{c}</T>)}</g>)}
    {b > 0 && <g style={{ opacity: b }}><T x={W / 2} y={280} c="tag" s={{ fill: '#fff' }}>{ru() ? 'Сюрприз = факт − прогноз = 0.4% − 0.2% = +0.2%' : 'Surprise = actual − forecast = 0.4% − 0.2% = +0.2%'}</T><T x={W / 2} y={300} c="fib">{ru() ? 'инфляция выше ожиданий → «ястребиный» сигнал' : 'inflation above expectations → a hawkish signal'}</T></g>}
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Календарь: важность, прошлое, прогноз и факт' : 'The calendar: impact, previous, forecast and actual'}</T>
    <T x={W / 2} y={376} c="fib">{ru() ? 'пример · в журнале — Services → календарь' : 'example · in the journal — Services → calendar'}</T>
  </Stage>
}

// ——— 2. surprise moves price ———
function S_Surprise({ p }) {
  const mk = (seed, dir) => { const r = rng(seed), o = [[120, 210]]; for (let i = 1; i < 40; i++) o.push([120 + i * 12, o[i - 1][1] + gauss(r) * (i < 4 ? 10 : 4) - dir * (i < 6 ? 9 : 1.2)]); return o }
  const lines = [[mk(3, -1), LOSS, L('выше прогноза → NQ вниз', 'above forecast → NQ down')], [mk(4, 0), '#fff', L('как прогноз → шум', 'in line → noise')], [mk(5, 1), WIN, L('ниже прогноза → NQ вверх', 'below forecast → NQ up')]], n = Math.ceil(40 * ease(seg(p, .1, .9)))
  return <Stage label="surprise" draw={ctx => lines.forEach(([pts, c], i) => dustLine(ctx, pts.slice(0, n), { seed: 10 + i, per: 3, color: c }))}>
    <line x1={120} x2={120} y1={70} y2={340} stroke={GOLD} strokeDasharray="3 4" /><T x={116} y={80} a="end" c="gold">08:30</T>
    {n > 30 && lines.map(([pts, c, l], i) => <T key={i} x={600} y={pts[39][1] + 4} a="end" s={{ fill: c, fontSize: 12 }}>{tx(l)}</T>)}
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Цену двигает не цифра, а сюрприз относительно прогноза' : 'Price moves on the surprise vs forecast, not the number'}</T>
    <T x={W / 2} y={376} c="fib">{ru() ? 'пример для инфляции (CPI): рынок уже «заложил» прогноз в цену' : 'example for inflation (CPI): the market has already priced the forecast'}</T>
  </Stage>
}

// ——— 3. key US events ———
const EV = [['CPI', L('инфляция', 'inflation'), L('ежемесячно', 'monthly'), '08:30'], ['PPI', L('инфляция производителей', 'producer inflation'), L('ежемесячно', 'monthly'), '08:30'], ['NFP', L('рынок труда', 'jobs'), L('1-я пятница', '1st Friday'), '08:30'], ['FOMC', L('ставка ФРС + пресс-конф.', 'Fed rate + presser'), L('8 раз в год', '8 a year'), '14:00/14:30'], ['Retail Sales', L('потребитель', 'consumer'), L('ежемесячно', 'monthly'), '08:30'], ['ISM', L('деловая активность', 'business activity'), L('ежемесячно', 'monthly'), '10:00'], ['Jobless Claims', L('пособия', 'jobless claims'), L('каждый четверг', 'every Thursday'), '08:30'], ['GDP', L('рост экономики', 'growth'), L('ежеквартально', 'quarterly'), '08:30']]
const S_Events = ({ p }) => <Table p={p} cols={[L('Событие', 'Event'), L('Что это', 'What'), L('Как часто', 'How often'), 'NY']} rows={EV} x={[70, 290, 440, 560]} colors={EV.map((e, i) => i < 4 ? GOLD : '#fff')} title={L('Главные события США для NQ и золота', 'The key US events for NQ and gold')} foot={L('золотым — самые сильные · время по NY', 'gold — the strongest · NY time')} />

// ——— 4. the book on news ———
function S_Book({ p }) {
  const a = seg(p, 0, .45), b = seg(p, .45, 1), depth = i => (1 - a * .8) * (30 + (i * 13) % 25)
  const r = rng(8), spike = [[330, 200], [340, 120], [345, 260], [352, 150], [360, 230], [380, 190], [420, 175], [480, 180], [560, 170]]
  return <Stage label="book on news" draw={ctx => { for (let i = 0; i < 5; i++) { dustBox(ctx, 200, 90 + i * 18, depth(i), 12, LOSS, 10 + i, 1, 3); dustBox(ctx, 200 - depth(i + 2), 200 + i * 18, depth(i + 2), 12, WIN, 20 + i, 1, 3) }
      if (b) dustLine(ctx, spike.slice(0, Math.max(2, Math.ceil(spike.length * b))), { seed: 4, per: 4, color: GOLD }); void r }}>
    <T x={200} y={76} c="tag">{a > .5 ? (ru() ? 'стакан опустел: заявки сняты' : 'the book emptied: quotes pulled') : (ru() ? 'стакан до новости' : 'the book before the news')}</T>
    {b > .3 && <g style={{ opacity: b }}><T x={470} y={110} c="gold">{ru() ? 'выход новости: прострел в обе стороны' : 'the release: a spike both ways'}</T><T x={470} y={300} c="fib">{ru() ? 'стоп может исполниться хуже — проскальзывание' : 'stops may fill worse — slippage'}</T></g>}
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Перед новостью ликвидность уходит — движение будет рваным' : 'Liquidity leaves before the news — the move will be ragged'}</T>
  </Stage>
}

// ——— 5. three ways ———
function S_Ways({ p }) {
  const ways = [[L('Вне рынка', 'Flat'), L('нет позиций ±15 мин', 'no positions ±15 min'), WIN], [L('Позиция заранее', 'Positioned early'), L('стоп стоит, риск уменьшен', 'stop set, risk reduced'), GOLD], [L('Торговля реакции', 'Trade the reaction'), L('ждём 5–15 мин, сетап по плейбуку', 'wait 5–15 min, a playbook setup'), BLUE]]
  return <Stage label="three ways" draw={ctx => ways.forEach(([, , c], i) => { const t = ease(seg(p, i * .2, .5 + i * .2)); dustBox(ctx, 60 + i * 190, 120, 160 * t, 130, c, 10 + i, .45, 5) })}>
    {ways.map(([a, b, c], i) => <g key={i} style={{ opacity: seg(p, i * .2 + .1, .4 + i * .2) }}><T x={140 + i * 190} y={176} c="pt" s={{ fontSize: 14, fill: c }}>{tx(a)}</T>{wrap(b, 20).map((w, j) => <T key={j} x={140 + i * 190} y={200 + j * 14} c="fib">{w}</T>)}</g>)}
    <T x={W / 2} y={300} c="tag">{ru() ? 'Плохой вариант один: держать позицию на выход новости без плана' : 'The one bad option: holding through a release with no plan'}</T>
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Три способа работать с новостью — выбирай заранее' : 'Three ways to handle news — pick in advance'}</T>
  </Stage>
}

const RULES = [[L('Запрет торговли ±N минут', 'No trading ±N minutes'), L('у части фирм на funded вокруг high impact', 'at some firms on funded around high impact')], [L('Запрет держать позицию', 'No holding through'), L('нельзя иметь открытую позицию на выходе', 'no open position at the release')], [L('Сделки на новостях не в зачёт', 'News trades not counted'), L('прибыль могут вычесть из выплаты', 'profit may be deducted from a payout')], [L('Правила разные для челленджа и funded', 'Rules differ for eval and funded'), L('перечитывай при переходе', 're-read when moving stages')], [L('Список «важных» событий у фирмы свой', 'The firm has its own "major" event list'), L('проверяй их календарь, а не только свой', 'check their calendar, not just yours')]]
const S_Rules = ({ p }) => <Checklist p={p} items={RULES} color={LOSS} title={L('Правила фирм на новости: что проверить', 'Firm news rules: what to check')} foot={L('нарушение = отказ в выплате даже при плюсовой сделке', 'a breach = a denied payout even on a winning trade')} />
const WEEK = [[L('Воскресенье: открыть календарь недели', 'Sunday: open the week\'s calendar'), L('Services → календарь, фильтр USD, high и medium', 'Services → calendar, USD filter, high and medium')], [L('Отметить дни и время событий', 'Mark the event days and times'), L('по NY; день FOMC и CPI — особые', 'in NY time; FOMC and CPI days are special')], [L('Решить стратегию на каждое', 'Choose a way for each'), L('вне рынка / позиция заранее / реакция', 'flat / positioned / reaction')], [L('Проверить правила своих фирм', 'Check your firms\' rules'), L('где запрещено — просто не торгуем', 'where banned — simply don\'t trade')], [L('Записать в план дня', 'Write it into the day plan'), L('время события = время, когда руки от мыши', 'event time = hands-off-the-mouse time')]]
const S_Week = ({ p }) => <Checklist p={p} items={WEEK} title={L('Подготовка к неделе новостей', 'Preparing for a news week')} foot={L('еженедельное письмо от ментора — та же подготовка', 'the mentor\'s weekly letter is the same preparation')} />

const S_Map = ({ p }) => <MindMap p={p} center={L('Новости', 'News')} formula={L('Сюрприз двигает цену, план защищает счёт', 'Surprise moves price, a plan protects the account')} nodes={[
  { k: L('Читать', 'Read'), at: [140, 96], c: BLUE, sub: [L('Важность', 'Impact'), L('Прогноз vs факт', 'Forecast vs actual'), L('Время по NY', 'NY time')] },
  { k: L('Рынок', 'Market'), at: [500, 96], c: LOSS, sub: [L('Ликвидность уходит', 'Liquidity leaves'), L('Прострелы', 'Spikes'), L('Проскальзывание', 'Slippage')] },
  { k: L('План', 'Plan'), at: [320, 322], c: GOLD, sub: [L('Вне рынка', 'Flat'), L('Позиция заранее', 'Positioned'), L('Реакция', 'Reaction'), L('Правила фирм', 'Firm rules')] }]} />

export const NEWS = { code: '11', name: L('Новости и макро', 'News and macro'),
  idea: L('Новости — это моменты, когда ликвидность уходит из стакана, а цена переоценивается за секунды. Двигает её не сама цифра, а сюрприз относительно прогноза. Профессионал не угадывает новость, а заранее решает, как с ней работать, и знает правила своих фирм.', 'News is when liquidity leaves the book and price reprices in seconds. What moves it is not the number but the surprise vs the forecast. A pro doesn\'t guess the news but decides in advance how to handle it — and knows the firm\'s rules.'),
  formula: [[L('Читать', 'Read'), L('сюрприз = факт − прогноз', 'surprise = actual − forecast')], [L('Рынок', 'Market'), L('пустой стакан, прострелы', 'an empty book, spikes')], [L('План', 'Plan'), L('вне рынка · заранее · реакция', 'flat · early · reaction')]],
  shared: [
    { sec: L('Читать', 'Read'), t: L('Как читать календарь', 'How to read the calendar'), d: L('Время, важность, прошлое значение, прогноз и факт.', 'Time, impact, previous, forecast and actual.'), C: S_Cal,
      body: [P('В календаре у каждого события есть ==время (по NY), важность, прошлое значение, прогноз и факт==. Нас интересуют события по ==USD высокой и средней важности== — они двигают NQ и золото.', 'Each calendar event has ==a time (NY), impact, previous value, forecast and actual==. We care about ==USD high and medium impact== — they move NQ and gold.'),
        P('Ключевое понятие — ==сюрприз = факт − прогноз==. Прогноз рынок уже «заложил» в цену заранее. Двигает цену только ==отклонение от ожиданий==.', 'The key idea is ==surprise = actual − forecast==. The market has already priced in the forecast. Only ==the deviation from expectations== moves price.'),
        P('Календарь с реакциями цены на прошлые выходы событий есть в журнале: ==Services → календарь==.', 'A calendar with past price reactions to each release lives in the journal: ==Services → calendar==.')],
      key: L('Двигает не цифра, а сюрприз: факт − прогноз.', 'What moves price is the surprise: actual − forecast.') },
    { t: L('Сюрприз двигает цену', 'The surprise moves price'), d: L('Выше прогноза, как прогноз, ниже прогноза — три реакции.', 'Above, in line, below forecast — three reactions.'), C: S_Surprise,
      body: [P('Для инфляции (CPI, PPI) ==выше прогноза== — значит, ФРС дольше держит ставки высокими: доходности растут, ==NQ и золото обычно под давлением==. ==Ниже прогноза== — наоборот.', 'For inflation (CPI, PPI) ==above forecast== means the Fed keeps rates high longer: yields rise, ==NQ and gold are usually pressured==. ==Below forecast== — the reverse.'),
        P('Если факт ==совпал с прогнозом==, движение часто — просто шум в обе стороны: рынок ничего нового не узнал. Именно здесь больше всего ложных пробоев.', 'If the actual ==matches the forecast==, the move is often just two-way noise: the market learned nothing new. That\'s where most false breaks happen.'),
        P('Важно: реакция ==не всегда логична== — бывает, что «плохая» цифра поднимает рынок. Поэтому мы ==не торгуем угаданную реакцию==, а работаем по плану (шаг 5).', 'Note: the reaction ==isn\'t always logical== — a "bad" number sometimes lifts the market. So we ==don\'t trade a guessed reaction==; we follow the plan (step 5).')],
      key: L('Не угадывай реакцию — готовь план.', 'Don\'t guess the reaction — prepare a plan.') },
    { t: L('Главные события США', 'The key US events'), d: L('CPI, PPI, NFP, FOMC, Retail, ISM, Claims, GDP — время и частота.', 'CPI, PPI, NFP, FOMC, Retail, ISM, Claims, GDP — time and frequency.'), C: S_Events,
      body: [P('Самые сильные события для нас: ==CPI, PPI, NFP и FOMC==. Большинство выходит ==в 08:30 по NY==, FOMC — ==в 14:00==, пресс-конференция председателя ФРС — в 14:30.', 'The strongest events for us: ==CPI, PPI, NFP and FOMC==. Most come out ==at 08:30 NY==, FOMC ==at 14:00==, the Fed chair\'s press conference at 14:30.'),
        P('==NFP== — обычно в первую пятницу месяца. ==Jobless Claims== — каждый четверг. ==FOMC== — 8 раз в год, и в этот день утро часто вялое, а главное движение — после 14:00.', '==NFP== is usually the first Friday of the month. ==Jobless Claims== — every Thursday. ==FOMC== — 8 times a year; that day the morning is often sleepy and the big move comes after 14:00.'),
        P('Выступления членов ФРС тоже могут дать резкую свечу, особенно ==после заседания и перед CPI==.', 'Fed speakers can also spark sharp candles, especially ==after a meeting and before CPI==.')],
      key: L('08:30 и 14:00 по NY — главные часы новостей.', '08:30 and 14:00 NY are the main news hours.') },
    { sec: L('Рынок', 'Market'), t: L('Стакан на новостях', 'The book on news'), d: L('Перед выходом ликвидность уходит, движение рваное, стопы проскальзывают.', 'Before the release liquidity leaves, moves are ragged, stops slip.'), C: S_Book,
      body: [P('За минуты до новости маркет-мейкеры ==снимают заявки из стакана== — никто не хочет стоять лимиткой, когда цена может прыгнуть. Стакан становится ==тонким== (урок 1).', 'Minutes before a release market makers ==pull their quotes==: nobody wants to rest a limit when price may jump. The book turns ==thin== (lesson 1).'),
        P('В момент выхода рыночные ордера бьют по пустому стакану — отсюда ==прострелы в обе стороны==, длинные тени и ==проскальзывание==: стоп может исполниться заметно хуже, чем стоял.', 'At the release, market orders hit an empty book — hence ==spikes both ways==, long wicks and ==slippage==: a stop can fill well beyond where it sat.'),
        P('Поэтому риск на новостях считается ==с запасом на проскальзывание== (урок 7), а дневной лимит должен его выдерживать.', 'So risk around news is sized ==with a slippage cushion== (lesson 7), and the daily limit must absorb it.')],
      key: L('На новостях стоп может исполниться хуже — закладывай запас.', 'On news a stop may fill worse — build in a cushion.') },
    { sec: L('План', 'Plan'), t: L('Три способа работать с новостью', 'Three ways to handle news'), d: L('Вне рынка, позиция заранее или торговля реакции.', 'Flat, positioned early, or trading the reaction.'), C: S_Ways,
      body: [P('==Вне рынка==: за 15 минут до high impact закрываешь позиции и не входишь до 15 минут после. Самый простой и безопасный вариант, особенно на funded.', '==Flat==: close positions 15 minutes before high impact and don\'t enter until 15 minutes after. The simplest and safest, especially on funded.'),
        P('==Позиция заранее==: если сделка уже в плюсе и по плану, оставляешь её, но ==стоп стоит и риск уменьшен== (частично закрыта или стоп в безубытке). ==Торговля реакции==: ждёшь, пока пыль осядет (5–15 минут), и берёшь ==только сетап из плейбука== — например, T1 на расширении после новости.', '==Positioned early==: if a trade is already green and on plan, keep it but ==with the stop set and risk reduced== (partial close or break-even stop). ==Trade the reaction==: wait for the dust to settle (5–15 min) and take ==only a playbook setup== — e.g. T1 on the post-news expansion.'),
        P('Единственный плохой вариант — ==держать позицию на выход новости без плана==: это ставка на монетку с проскальзыванием.', 'The one bad option is ==holding through a release with no plan==: a coin flip with slippage.')],
      key: L('Решай заранее: вне рынка, заранее со стопом или реакция по плейбуку.', 'Decide in advance: flat, early with a stop, or a playbook reaction.') },
    { t: L('Правила фирм на новости', 'Firm news rules'), d: L('Запреты ±N минут, удержание позиции, сделки не в зачёт.', 'Bans ±N minutes, holding, trades not counted.'), C: S_Rules,
      body: [P('У части фирм ==на funded запрещена торговля за несколько минут до и после high impact==, у других нельзя ==держать позицию на выходе==, у третьих ==прибыль с таких сделок вычитают из выплаты==.', 'Some firms ==ban trading a few minutes around high impact on funded==, others ==forbid holding a position at the release==, others ==deduct such trades\' profit from the payout==.'),
        P('Правила челленджа и funded ==часто разные== — перечитывай при переходе (урок 8). И список «важных» событий у фирмы может отличаться от твоего календаря.', 'Evaluation and funded rules ==often differ== — re-read when moving stages (lesson 8). And the firm\'s list of "major" events may differ from your calendar.'),
        P('Нарушение — это ==отказ в выплате даже при плюсовой сделке==. Где запрещено — просто не торгуем.', 'A breach means ==a denied payout even on a winning trade==. Where it\'s banned — we simply don\'t trade.')],
      key: L('Где фирма запрещает — не торгуем, даже если сетап идеальный.', 'Where the firm bans it — we don\'t trade, even with a perfect setup.') },
    { t: L('Подготовка к неделе', 'Preparing for the week'), d: L('Воскресенье: календарь, время, стратегия, правила, план дня.', 'Sunday: calendar, times, strategy, rules, day plan.'), C: S_Week,
      body: [P('Каждое воскресенье ==открой календарь недели==, отметь события USD высокой и средней важности и их время по NY. Дни CPI и FOMC — особые: у них ==свой профиль дня== (урок 3).', 'Every Sunday ==open the week\'s calendar==, mark USD high and medium events and their NY times. CPI and FOMC days are special: they have ==their own day profile== (lesson 3).'),
        P('На каждое событие ==заранее выбери способ==: вне рынка, позиция заранее или реакция. Проверь правила своих фирм и ==запиши всё в план дня==: время события = время, когда руки от мыши.', 'For each event ==choose the way in advance==: flat, early or reaction. Check your firms\' rules and ==write it all into the day plan==: event time = hands-off-the-mouse time.')],
      key: L('Новость в календаре — решение в плане, а не в моменте.', 'A news event on the calendar is a decision in the plan, not in the moment.') },
    { t: L('Майндкарта: новости', 'Mind map: news'), d: L('Читать, рынок, план.', 'Read, market, plan.'), C: S_Map,
      body: [P('==Читать==: важность, прогноз против факта, время по NY. ==Рынок==: перед новостью ликвидность уходит, движение рваное, стопы проскальзывают. ==План==: вне рынка, позиция заранее или реакция по плейбуку — и правила фирм.', '==Read==: impact, forecast vs actual, NY time. ==Market==: liquidity leaves before the news, moves are ragged, stops slip. ==Plan==: flat, positioned early or a playbook reaction — and the firm\'s rules.')],
      key: L('Сюрприз двигает цену, план защищает счёт.', 'Surprise moves price, a plan protects the account.') },
  ] }
