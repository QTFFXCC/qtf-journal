import { wrap, Stage, T, L, tx, ru, dustLine, dustBox, ease, seg, rng, MindMap, Checklist, GOLD, WIN, LOSS, W } from './lessonKit'

// Lesson 14 — the trader's path: stages with gates, readiness criteria, scaling, money after a payout, long-run metrics, traps, the whole course map.
const BLUE = '#8fb8ff', P = L

// ——— 1. stages with gates ———
const ST = [[L('Ученик', 'Student'), L('бэктест, плейбук', 'backtest, playbook')], [L('Эвал', 'Evaluation'), L('1–2 аккаунта', '1–2 accounts')], [L('Funded', 'Funded'), L('первая выплата', 'first payout')], [L('Стабильность', 'Consistency'), L('3+ выплаты подряд', '3+ payouts in a row')], [L('Портфель', 'Portfolio'), L('несколько фирм', 'several firms')], [L('Капитал', 'Capital'), L('лайв, свои деньги', 'live, own money')]]
function S_Stairs({ p }) {
  return <Stage label="trader path" draw={ctx => ST.forEach((_, i) => { const t = ease(seg(p, i * .13, .3 + i * .13)); if (!t) return; dustBox(ctx, 50 + i * 95, 320 - (i + 1) * 40, 85, (i + 1) * 40 * t, i < 2 ? '#fff' : i < 4 ? GOLD : WIN, 10 + i, .4 + i * .08, 5)
      if (i) dustBox(ctx, 50 + i * 95 - 6, 320 - (i + 1) * 40 - 14, 4, 14, LOSS, 30 + i, t * 1.6, 1) })}>
    {ST.map(([a, b], i) => <g key={i} style={{ opacity: seg(p, i * .13 + .1, .3 + i * .13) }}><T x={92 + i * 95} y={320 - (i + 1) * 40 - 24} c="pt" s={{ fontSize: 12.5 }}>{tx(a)}</T>{wrap(b, 12).map((w, j) => <T key={j} x={92 + i * 95} y={338 + j * 13} c="fib">{w}</T>)}</g>)}
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Путь трейдера: ступени и ворота между ними' : 'The trader\'s path: steps and gates between them'}</T>
    <T x={W / 2} y={380} c="fib">{ru() ? 'красные отметки — критерии перехода, а не время или желание' : 'red marks are transition criteria, not time or desire'}</T>
  </Stage>
}

const READY = [[L('Плейбук: 2–5 сетапов с EV > 0', 'Playbook: 2–5 plays with EV > 0'), L('по 100+ сделок бэктеста на каждый', '100+ backtest trades each')], [L('Форвард: 50 сделок по плану', 'Forward: 50 trades on plan'), L('≥ 90% сделок «по плану» в журнале', '≥ 90% of trades marked "on plan"')], [L('Риск посчитан под фирму', 'Risk computed for the firm'), L('Симулятор: EV prop > 0', 'Simulator: EV prop > 0')], [L('Правила остановки работают', 'Stop rules work'), L('ни одного нарушения дневного лимита за месяц', 'no daily-limit breach for a month')], [L('Ревью каждую неделю', 'A review every week'), L('4 недели подряд без пропусков', '4 weeks in a row without missing one')]]
const S_Ready = ({ p }) => <Checklist p={p} items={READY} color={WIN} title={L('Готов к эвалу? Пять критериев', 'Ready for an evaluation? Five criteria')} foot={L('не выполнен хоть один — эвал будет дорогим бэктестом', 'miss even one — the evaluation becomes an expensive backtest')} />

// ——— 3. scaling ———
function S_Scale({ p }) {
  const good = [1, 1, 2, 2, 3, 3, 4, 4, 5], bad = [1, 3, 6, 6, 2, 1, 4, 1, 0], a = ease(seg(p, 0, .85)), n = Math.max(2, Math.ceil(good.length * a)), sx = i => 80 + i * 60, sy = v => 300 - v * 36
  return <Stage label="scaling" draw={ctx => { dustLine(ctx, good.slice(0, n).flatMap((v, i) => [[sx(i), sy(v)], [sx(i) + 60, sy(v)]]), { seed: 2, per: 4, color: WIN }); dustLine(ctx, bad.slice(0, n).flatMap((v, i) => [[sx(i), sy(v) + 3], [sx(i) + 60, sy(v) + 3]]), { seed: 3, per: 3, color: LOSS, mul: .8 }) }}>
    <T x={600} y={sy(5) - 10} a="end" s={{ fill: WIN }}>{ru() ? '+1 аккаунт после каждой выплаты' : '+1 account after each payout'}</T>
    <T x={sx(2) + 30} y={sy(6) - 10} s={{ fill: LOSS }}>{ru() ? '«пошло — докупил 5»' : '"it\'s working — bought 5"'}</T>
    {[0, 2, 4, 6].map(v => <T key={v} x={70} y={sy(v) + 4} a="end" c="fib">{v}</T>)}<T x={70} y={sy(7)} a="end" c="fib">{ru() ? 'аккаунтов' : 'accounts'}</T>
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Масштаб — по одной ступени, после выплаты, а не после серии плюсов' : 'Scale one step at a time — after a payout, not after a win streak'}</T>
    <T x={W / 2} y={350} c="fib">{ru() ? 'месяцы →' : 'months →'}</T>
  </Stage>
}

// ——— 4. money after a payout ———
function S_Money({ p }) {
  const parts = [[L('Жизнь и подушка', 'Living and a cushion'), .4, WIN], [L('Бюджет на аккаунты', 'Account budget'), .2, GOLD], [L('Налоги — по законам твоей страны', 'Taxes — by your country\'s law'), .15, LOSS], [L('Долгосрочные цели', 'Long-term goals'), .25, BLUE]]
  let acc = 0; const a = ease(seg(p, 0, .8))
  return <Stage label="money after payout" draw={ctx => parts.forEach(([, v, c], i) => { const x = 80 + acc * 480; acc += v; dustBox(ctx, x, 150, v * 480 * a, 70, c, 10 + i, .9, 4) })}>
    {(() => { let s = 0; return parts.map(([l, v, c], i) => { const x = 80 + (s + v / 2) * 480; s += v; return <g key={i} style={{ opacity: seg(p, .3 + i * .15, .6 + i * .15) }}><T x={x} y={i % 2 ? 250 : 140} c="tag" s={{ fill: c, fontSize: 12 }}>{tx(l)}</T><T x={x} y={i % 2 ? 266 : 124} c="fib">{Math.round(v * 100)}%</T></g> }) })()}
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Выплата — не выигрыш, а зарплата. У неё есть план.' : 'A payout isn\'t a win but a salary. It has a plan.'}</T>
    <T x={W / 2} y={330} c="fib">{ru() ? 'пример распределения — адаптируй под себя; по налогам — к специалисту' : 'an example split — adapt it; for taxes — ask a professional'}</T>
  </Stage>
}

// ——— 5. long-run metrics ———
const MET = [[L('Чистый итог', 'Net result'), L('выплаты − все расходы', 'payouts − all costs'), WIN], [L('Цена одного funded', 'Cost per funded'), L('расходы ÷ funded', 'costs ÷ funded'), GOLD], [L('Funded → выплата', 'Funded → paid'), L('доля funded с выплатой', 'share of funded that paid'), GOLD], [L('% сделок по плану', '% of trades on plan'), L('из журнала, по месяцам', 'from the journal, monthly'), BLUE], [L('EV в R по месяцам', 'EV in R by month'), L('сравнить с бэктестом', 'compare with backtest'), BLUE]]
function S_Metrics({ p }) {
  return <Stage label="long-run metrics" draw={ctx => MET.forEach(([, , c], i) => { const t = ease(seg(p, i * .14, .35 + i * .14)); dustBox(ctx, 70 + (i % 3) * 172, 80 + Math.floor(i / 3) * 130, 160 * t, 100, c, 10 + i, .35, 6) })}>
    {MET.map(([a, b, c], i) => <g key={i} style={{ opacity: seg(p, i * .14 + .1, .4 + i * .14) }}><T x={150 + (i % 3) * 172} y={124 + Math.floor(i / 3) * 130} c="tag" s={{ fill: c, fontWeight: 700, fontSize: 12 }}>{tx(a)}</T><T x={150 + (i % 3) * 172} y={144 + Math.floor(i / 3) * 130} c="fib">{tx(b)}</T></g>)}
    <T x={W / 2} y={36} c="gold" s={{ fontSize: 14 }}>{ru() ? 'Пять цифр, по которым видно, что ты растёшь' : 'Five numbers that show you\'re growing'}</T>
    <T x={W / 2} y={360} c="fib">{ru() ? 'первые три — во вкладке Accounts, две последние — в Analytics' : 'the first three live in Accounts, the last two in Analytics'}</T>
  </Stage>
}

const TRAPS = [[L('Прыжки между системами', 'Hopping between systems'), L('статистика не набирается никогда — урок 5', 'stats never build — lesson 5')], [L('Масштаб до стабильности', 'Scaling before consistency'), L('больше аккаунтов = больше ошибок того же типа', 'more accounts = more of the same errors')], [L('Отыгрыш покупками', 'Revenge buying'), L('новый аккаунт сразу после слива — урок 6', 'a new account right after a blow-up — lesson 6')], [L('Торговля в одиночку', 'Trading alone'), L('без ревью и ментора ошибки повторяются месяцами', 'without review and a mentor errors repeat for months')], [L('Выгорание', 'Burnout'), L('торговля весь день без окон и выходных', 'trading all day with no windows or days off')]]
const S_Traps = ({ p }) => <Checklist p={p} items={TRAPS} color={LOSS} title={L('Пять ловушек на пути', 'Five traps along the way')} foot={L('почти все сливы на пути — из этого списка, а не из рынка', 'almost every blow-up on the way comes from this list, not the market')} />

// ——— 7. the whole course ———
const COURSE = [['0', L('Как зарабатывать', 'How money is made')], ['1', L('Рынок', 'The market')], ['2', L('Инструменты', 'Instruments')], ['3', 'NQ · XAUUSD'], ['4', L('Вероятности', 'Probability')], ['5', L('Плейбук', 'Playbook')], ['6', L('Психология', 'Psychology')], ['7', L('Риск', 'Risk')], ['8', L('Пропы', 'Prop firms')], ['9', L('Бэктест', 'Backtest')], ['10', L('Журнал', 'Journal')], ['11', L('Новости', 'News')], ['12', L('Контекст', 'Context')], ['13', L('Исполнение', 'Execution')], ['14', L('Путь', 'The path')]]
function S_Course({ p }) {
  const C = [320, 205], R = 150, pos = i => { const a = -Math.PI / 2 + i / COURSE.length * Math.PI * 2; return [C[0] + Math.cos(a) * R * 1.25, C[1] + Math.sin(a) * R] }
  return <Stage label="the whole course" draw={ctx => COURSE.forEach((_, i) => { const t = seg(p, i * .05, .2 + i * .05); if (!t) return; const [x, y] = pos(i); dustLine(ctx, [C, [C[0] + (x - C[0]) * t, C[1] + (y - C[1]) * t]], { seed: 10 + i, gap: 4, per: 1, spread: .6, mul: .35, color: i < 4 ? BLUE : i < 8 ? GOLD : WIN }); if (t >= 1) dustBox(ctx, x - 4, y - 4, 8, 8, i < 4 ? BLUE : i < 8 ? GOLD : WIN, 40 + i, 1.6, 1) })}>
    <circle cx={C[0]} cy={C[1]} r="40" fill="#0b0b0c" stroke="#fff" strokeOpacity=".4" /><T x={C[0]} y={C[1] + 5} c="pt" s={{ fontSize: 14 }}>QTF</T>
    {COURSE.map(([c, l], i) => { const [x, y] = pos(i); return <T key={i} x={x + (x > C[0] + 5 ? 9 : x < C[0] - 5 ? -9 : 0)} y={y + (Math.abs(x - C[0]) < 6 ? -10 : 4)} a={x > C[0] + 5 ? 'start' : x < C[0] - 5 ? 'end' : 'middle'} c="tag" s={{ fontSize: 11.5, opacity: seg(p, i * .05 + .1, .25 + i * .05) }}>{c} · {tx(l)}</T> })}
    <T x={W / 2} y={386} c="fib">{ru() ? 'синий — основы рынка · золото — система и риск · зелёный — практика' : 'blue — market basics · gold — system and risk · green — practice'}</T>
  </Stage>
}

export const PATH = { code: '14', name: L('Путь трейдера', 'The trader\'s path'),
  idea: L('Путь от первого бэктеста до портфеля аккаунтов — это ступени с воротами между ними. На следующую ступень переходят не по времени и не по желанию, а по выполненным критериям: статистика, исполнение, риск. Так путь становится медленнее на старте и намного быстрее на дистанции.', 'The path from the first backtest to a portfolio of accounts is steps with gates between them. You move up not by time or desire but by meeting criteria: stats, execution, risk. That makes the start slower and the distance much faster.'),
  formula: [[L('Ступени', 'Steps'), L('ученик → эвал → funded → портфель', 'student → eval → funded → portfolio')], [L('Ворота', 'Gates'), L('критерии, а не время', 'criteria, not time')], [L('Масштаб', 'Scale'), L('по одному после выплаты', 'one at a time after a payout')]],
  shared: [
    { sec: L('Путь', 'Path'), t: L('Ступени и ворота', 'Steps and gates'), d: L('Ученик → эвал → funded → стабильность → портфель → капитал.', 'Student → eval → funded → consistency → portfolio → capital.'), C: S_Stairs,
      body: [P('Путь трейдера: ==ученик== (бэктест, плейбук) → ==эвал== (1–2 аккаунта) → ==funded и первая выплата== → ==стабильность== (выплаты подряд) → ==портфель аккаунтов== в разных фирмах → ==свой капитал в лайве==.', 'The trader\'s path: ==student== (backtest, playbook) → ==evaluation== (1–2 accounts) → ==funded and the first payout== → ==consistency== (payouts in a row) → ==a portfolio of accounts== across firms → ==own capital live==.'),
        P('Между ступенями — ==ворота с критериями==. Самая дорогая ошибка — перепрыгивать: покупать эвалы без плейбука, масштабироваться без стабильных выплат. ==Каждый прыжок оплачивается сливами==.', 'Between steps are ==gates with criteria==. The costliest mistake is skipping: buying evaluations without a playbook, scaling without steady payouts. ==Every skip is paid for in blow-ups==.'),
        P('Хорошая новость: ворота ==измеримы== — всё считается в журнале, Симуляторе и вкладке Accounts.', 'The good news: the gates are ==measurable== — everything is computed in the journal, the Simulator and the Accounts tab.')],
      key: L('На следующую ступень — по критериям, а не по желанию.', 'Move up by criteria, not by desire.') },
    { t: L('Готов к эвалу?', 'Ready for an evaluation?'), d: L('Пять критериев: плейбук, форвард, риск, остановки, ревью.', 'Five criteria: playbook, forward, risk, stops, review.'), C: S_Ready,
      body: [P('Перед первым эвалом: ==плейбук из 2–5 сетапов с EV > 0== по 100+ сделок бэктеста, ==форвард-тест: 50 сделок, ≥ 90% по плану==, риск посчитан в Симуляторе ==(EV prop > 0)==, правила остановки соблюдаются, ревью каждую неделю.', 'Before the first evaluation: ==a playbook of 2–5 plays with EV > 0== on 100+ backtest trades each, ==a forward test: 50 trades, ≥ 90% on plan==, risk computed in the Simulator ==(EV prop > 0)==, stop rules followed, a weekly review.'),
        P('Если хоть один критерий не выполнен, эвал превращается в ==дорогой бэктест==: ты платишь фирме за то, что мог бесплатно проверить на replay.', 'If any criterion is missing, the evaluation becomes ==an expensive backtest==: you pay the firm for what you could have checked for free in replay.')],
      key: L('Эвал — это экзамен, а не тренировка.', 'An evaluation is an exam, not practice.') },
    { sec: L('Масштаб', 'Scale'), t: L('Как масштабироваться', 'How to scale'), d: L('+1 аккаунт после выплаты, а не после серии плюсов.', '+1 account after a payout, not after a win streak.'), C: S_Scale,
      body: [P('Масштаб — это ==больше аккаунтов==, а не больший риск на одном. Правило: ==+1 аккаунт после каждой выплаты==, когда предыдущие стабильно идут по плану.', 'Scaling means ==more accounts==, not more risk on one. Rule: ==+1 account after each payout==, once the existing ones run steadily on plan.'),
        P('Классическая ошибка — «пошло, докуплю пять»: после серии плюсов (эффект «денег казино», урок 6) резкий рост числа аккаунтов, ==первая же серия стопов бьёт по всем сразу== (корреляция, урок 4), и счёт откатывается к нулю.', 'The classic mistake: "it\'s working, I\'ll buy five" — after a win streak (the house-money effect, lesson 6) the account count jumps, ==the very next losing streak hits them all at once== (correlation, lesson 4), and you\'re back to zero.'),
        P('Диверсифицируй ==по фирмам, инструментам и времени старта==, а не копированием одной и той же сделки.', 'Diversify ==across firms, instruments and start dates==, not by copying the same trade.')],
      key: L('Масштаб — по одному аккаунту, после выплаты.', 'Scale one account at a time, after a payout.') },
    { t: L('Деньги после выплаты', 'Money after a payout'), d: L('Выплата — это зарплата: жизнь и подушка, бюджет на аккаунты, налоги, цели.', 'A payout is a salary: living and cushion, account budget, taxes, goals.'), C: S_Money,
      body: [P('Выплата — ==не выигрыш, а зарплата== за выполненную работу. У неё должен быть ==план распределения== до того, как деньги пришли: на жизнь и финансовую подушку, ==бюджет на новые аккаунты==, налоги, долгосрочные цели.', 'A payout is ==not a win but a salary== for work done. It needs ==a distribution plan== before the money arrives: living costs and a cushion, ==a budget for new accounts==, taxes, long-term goals.'),
        P('Доли на схеме — ==пример, а не рекомендация==: адаптируй под свою ситуацию. По налогам — уточняй правила своей страны у специалиста.', 'The shares in the chart are ==an example, not advice==: adapt them to your situation. For taxes — check your country\'s rules with a professional.'),
        P('Главное — ==бюджет на аккаунты фиксирован== (урок 6): выплата не означает «теперь можно купить ещё десять».', 'The key point: ==the account budget is fixed== (lesson 6): a payout doesn\'t mean "now I can buy ten more".')],
      key: L('План распределения выплаты — до того, как она пришла.', 'Plan the payout split before it arrives.') },
    { t: L('Метрики на дистанции', 'Long-run metrics'), d: L('Чистый результат, цена funded, funded → выплата, % по плану, EV по месяцам.', 'Net result, funded cost, funded → paid, % on plan, EV by month.'), C: S_Metrics,
      body: [P('На дистанции смотри на ==пять цифр==: чистый результат по пропам (выплаты минус все расходы), ==цена одного funded==, доля funded-аккаунтов с выплатой, ==процент сделок по плану== и EV в R по месяцам.', 'Over the long run watch ==five numbers==: net prop result (payouts minus all costs), ==the cost per funded==, the share of funded accounts that paid, ==the percent of trades on plan== and EV in R by month.'),
        P('Первые три считаются во вкладке ==Accounts==, последние две — в ==Analytics==. Если ==% по плану растёт, а цена funded падает== — ты на правильном пути, даже если месяц был красным.', 'The first three live in the ==Accounts== tab, the last two in ==Analytics==. If ==% on plan rises and the funded cost falls== — you\'re on the right path, even after a red month.')],
      key: L('Растёт % по плану и падает цена funded — ты растёшь.', '% on plan up and funded cost down — you\'re growing.') },
    { t: L('Пять ловушек', 'Five traps'), d: L('Прыжки между системами, ранний масштаб, отыгрыш покупками, одиночество, выгорание.', 'System hopping, early scaling, revenge buying, isolation, burnout.'), C: S_Traps,
      body: [P('Почти все сливы на пути — ==не из рынка, а из этого списка==: прыжки между системами (статистика не набирается), масштаб до стабильности, ==отыгрыш покупками аккаунтов==.', 'Almost every blow-up on the way comes ==not from the market but from this list==: system hopping (stats never build), scaling before consistency, ==revenge-buying accounts==.'),
        P('Ещё две — ==торговля в одиночку== (без ревью и обратной связи ошибки повторяются месяцами) и ==выгорание==: торговля весь день, без окон и выходных. Профессионал торгует ==в своё окно== и отдыхает так же системно, как торгует.', 'Two more: ==trading alone== (without review and feedback errors repeat for months) and ==burnout==: trading all day, with no windows or days off. A pro trades ==in their window== and rests as systematically as they trade.')],
      key: L('Сливы на пути — из этого списка, а не из рынка.', 'Blow-ups on the path come from this list, not the market.') },
    { t: L('Весь курс', 'The whole course'), d: L('15 уроков «Основ» — одна система.', '15 Basics lessons — one system.'), C: S_Course,
      body: [P('==Основы рынка== (уроки 0–3): как делаются деньги, как устроен рынок, инструменты, NQ и золото. ==Система и риск== (4–7): вероятности, плейбук, психология, риск. ==Практика== (8–14): пропы, бэктест, журнал, новости, контекст, исполнение и путь.', '==Market basics== (lessons 0–3): how money is made, how the market works, instruments, NQ and gold. ==System and risk== (4–7): probability, playbook, psychology, risk. ==Practice== (8–14): prop firms, backtesting, journal, news, context, execution and the path.'),
        P('А дальше — ==теории, модели и инструменты== на вкладках Methods: это и есть содержимое твоего плейбука.', 'Next come ==theories, models and tools== on the Methods tabs: they are what fills your playbook.')],
      key: L('Перевес × исполнение × риск × дистанция.', 'Edge × execution × risk × distance.') },
  ] }
