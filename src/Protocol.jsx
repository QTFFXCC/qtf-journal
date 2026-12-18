import { useMemo, useState } from 'react'
import { getLang } from './i18n'
import { money, todayStr } from './utils'
import { DEFAULT_RULES } from './risk'
import { Thread } from './Thread'

// Journal → Protocol: what to do when you break your own system. One card per problem:
// 01 cause (inside you / outside — the external factors), 02 how it unfolds (the chain and its early signs),
// 03 how to solve it (right now · the review after · the rule that closes the hole). Below: a log of your own cases,
// so you see which problem and which outside trigger cost you the most.
const L = (ru, en) => ({ ru, en })
const tx = v => v == null ? '' : typeof v === 'string' ? v : (getLang() === 'ru' ? v.ru : v.en)
const ru = () => getLang() === 'ru'

// outside triggers you tick when logging a case (short, so the stats read well)
const TRIG = {
  sleep: L('Недосып', 'Poor sleep'), tired: L('Усталость', 'Fatigue'), cash: L('Нужны деньги', 'Money pressure'), home: L('Личное / конфликт', 'Personal / conflict'),
  news: L('Новости, волатильность', 'News, volatility'), social: L('Чужие выплаты, чаты', 'Others’ payouts, chats'), sale: L('Скидка на аккаунты', 'Account sale'),
  losses: L('Серия стопов', 'Losing streak'), wins: L('Серия плюсов', 'Winning streak'), bored: L('Скука', 'Boredom'), noplan: L('Не было плана', 'No plan'),
  health: L('Самочувствие', 'Feeling unwell'), travel: L('Поездка, другое место', 'Travel, new place'), stim: L('Кофеин / алкоголь', 'Caffeine / alcohol'), deadline: L('Дедлайн, близко к цели', 'Deadline, close to target'), rush: L('Спешка, мало времени', 'Rushing, short on time'),
}

const P = [
  { id: 'tilt', name: L('Залудил — тильт', 'Tilted — revenge trading'), mistake: 'Overtrading', trig: ['losses', 'sleep', 'cash', 'home', 'social', 'stim'],
    inner: [L('Минус воспринимается как личное поражение, а не цена бизнеса', 'A loss feels like a personal defeat, not a business cost'), L('Желание «вернуть своё» сегодня — привязка к результату дня', 'The urge to “win it back” today — tied to the day’s result'), L('Самоуверенность после серии плюсов', 'Overconfidence after a winning streak')],
    outer: [L('Недосып, усталость, голод', 'Poor sleep, fatigue, hunger'), L('Финансовое давление: аренда, долги, нужна выплата', 'Money pressure: rent, debt, a payout you need'), L('Конфликт дома, личные проблемы', 'Conflict at home, personal problems'), L('Чужие выплаты в чатах и соцсетях', 'Other people’s payouts in chats and socials'), L('Стоп выбили на новости или проскальзыванием — «несправедливо»', 'A stop hit by news or slippage — “unfair”')],
    chain: [L('Стоп или серия минусов', 'A stop or a losing streak'), L('«Надо отбить сегодня»', '“I have to win it back today”'), L('Вход без сетапа, объём больше, сделки чаще', 'Entries without a setup, bigger size, faster'), L('Минус дня в 2–5 раз больше плана, слитый аккаунт', 'A day 2–5× worse than the plan, a blown account')],
    signs: [L('Вход через 1–3 минуты после стопа', 'Entering 1–3 minutes after a stop'), L('Смотришь на P&L, а не на график', 'Watching P&L instead of the chart'), L('Объём «чуть-чуть побольше»', 'Size “just a bit bigger”'), L('Злость, жар, сжатая челюсть', 'Anger, heat, a clenched jaw')],
    now: [L('Закрой позицию и платформу. Встань и отойди минимум на 20 минут', 'Close the position and the platform. Stand up and walk away for at least 20 minutes'), L('Дневной лимит = конец дня. «Последней сделки» нет', 'Daily limit = end of the day. There is no “one last trade”'), L('Напиши одной строкой, что чувствуешь и какой был план', 'Write one line: what you feel and what the plan was'), L('Сообщи ментору или партнёру по ответственности', 'Tell your mentor or accountability partner')],
    after: [L('Найди в журнале момент, когда ушёл с плана — первая сделка после первого стопа', 'Find the moment you left the plan — the first trade after the first stop'), L('Отметь эти сделки ошибкой Overtrading и посчитай, сколько они стоили', 'Tag those trades Overtrading and add up what they cost'), L('Найди внешний фактор: как спал, что было утром, что с деньгами', 'Find the outside factor: sleep, the morning, money')],
    rules: [L('После 2 стопов подряд — конец торгового дня', 'After 2 stops in a row — the trading day is over'), L('После стопа — пауза 15 минут без графика', 'After a stop — 15 minutes away from the chart'), L('Дневной лимит выставлен в платформе (авто-блокировка)', 'Daily loss limit set in the platform (auto-lock)'), L('Сон меньше 6 часов — ½ риска или день отдыха', 'Under 6 hours of sleep — half risk or a day off')] },

  { id: 'euphoria', name: L('Эйфория и спешка после серии побед', 'Euphoria and rushing after a winning streak'), mistake: 'Early entry', trig: ['wins', 'rush', 'social', 'deadline', 'stim'],
    inner: [L('Чувство «я сейчас читаю рынок» — открытость к риску растёт с каждым плюсом', 'The feeling “I’m reading the market now” — appetite for risk grows with every win'), L('Удача принимается за навык: серия кажется доказательством, а не дисперсией', 'Luck taken for skill: the streak feels like proof, not variance'), L('Хочется «добить» хороший день или неделю', 'Wanting to “max out” a good day or week'), L('Спешка: кажется, что каждая упущенная минута — упущенные деньги', 'Rushing: every minute out feels like money missed')],
    outer: [L('Серия плюсов, близкая цель челленджа или выплата', 'A winning streak, a challenge target or payout within reach'), L('Похвала, реакция в чатах, свой пост с профитом', 'Praise, reactions in chats, your own profit post'), L('Мало времени: сессия кончается, дела, дорога', 'Short on time: the session is ending, errands, travel'), L('Быстрый рынок после новостей — всё кажется сетапом', 'A fast market after news — everything looks like a setup'), L('Кофеин, недосып после бессонной «удачной» ночи', 'Caffeine, little sleep after a “lucky” night')],
    chain: [L('Несколько плюсов подряд', 'A few wins in a row'), L('«Сегодня мой день, можно ещё»', '“It’s my day, I can do more”'), L('Входы без полного сетапа, раньше подтверждения, больше сделок, иногда больше объём', 'Entries without the full setup, before confirmation, more trades, sometimes bigger size'), L('Плюс дня или недели отдан обратно, часто с минусом сверху', 'The day’s or week’s profit given back, often plus a loss')],
    signs: [L('После плюса сразу ищешь следующий вход', 'Right after a win you hunt for the next entry'), L('Входишь до закрытия свечи подтверждения', 'Entering before the confirmation candle closes'), L('Сделок уже больше обычного, а ты «только разогрелся»', 'More trades than usual and you feel “just warmed up”'), L('Считаешь, сколько будет к вечеру или к выплате', 'Counting what you’ll have by evening or by payout'), L('Пропускаешь чек-лист: «и так видно»', 'Skipping the checklist: “it’s obvious”')],
    now: [L('Цель дня или 2 плюса подряд — закрой платформу. Хороший день заканчивается вовремя', 'Day target hit or 2 wins in a row — close the platform. A good day ends on time'), L('Перед следующим входом пройди чек-лист сетапа вслух, пункт за пунктом', 'Before the next entry go through the setup checklist out loud, item by item'), L('Спешишь — пропусти этот вход. Сетап, который нужно ловить бегом, не твой', 'Rushing — skip this entry. A setup you have to chase at a run isn’t yours'), L('Риск не трогай: после серии он остаётся тем же', 'Leave risk alone: after a streak it stays the same')],
    after: [L('Найди первую сделку, которую ты бы не взял в обычный день', 'Find the first trade you wouldn’t have taken on a normal day'), L('Посчитай, сколько из плюса серии ушло на сделки после неё', 'Count how much of the streak’s profit went to the trades after it'), L('Отметь такие сделки Early entry или Overtrading', 'Tag those trades Early entry or Overtrading'), L('Посмотри в Аналитике результат сделок после 2–3 плюсов подряд', 'Check in Analytics how trades after 2–3 wins in a row perform')],
    rules: [L('Цель дня достигнута — конец торгового дня', 'Day target reached — the trading day is over'), L('После 2 плюсов подряд — только A+ сетап или стоп на сегодня', 'After 2 wins in a row — only an A+ setup or done for the day'), L('Вход только после закрытия свечи подтверждения', 'Entry only after the confirmation candle closes'), L('Меньше 10 минут до конца окна — новых сделок нет', 'Under 10 minutes left in the window — no new trades'), L('Серия плюсов не меняет риск', 'A winning streak never changes risk')] },

  { id: 'buy', name: L('Купил аккаунты вне системы', 'Bought accounts outside the system'), trig: ['sale', 'losses', 'social', 'cash', 'deadline'],
    inner: [L('Аккаунт — «ещё одна попытка», а не бизнес-расход', 'An account is “one more try”, not a business expense'), L('Надежда отбиться одним быстрым челленджем', 'Hoping one fast challenge wins it all back'), L('Азарт от самой покупки', 'The rush of buying itself')],
    outer: [L('Распродажи и промокоды на 80–90%', '80–90% sales and promo codes'), L('Только что слил аккаунт', 'You just blew an account'), L('Чужие выплаты, реклама фирм', 'Other people’s payouts, firm ads'), L('После выплаты деньги кажутся «свободными»', 'After a payout the money feels “free”'), L('Нет лимита на аккаунты в бюджете', 'No account budget')],
    chain: [L('Слив или скидка', 'A blown account or a sale'), L('«Куплю и быстро пройду»', '“I’ll buy and pass fast”'), L('2–5 аккаунтов без плана, торговля в тот же день', '2–5 accounts with no plan, traded the same day'), L('Те же ошибки на большем числе счетов, минус бюджета', 'The same mistakes on more accounts, a hole in the budget')],
    signs: [L('Покупка в тот же день, что слив', 'Buying the same day you blew one'), L('Покупаешь больше, чем можешь вести по плану', 'Buying more than you can run by your plan'), L('Не знаешь шанс пройти и EV этой фирмы', 'You don’t know your pass odds and EV at this firm')],
    now: [L('В день слива не открывай сайты фирм', 'On the day you blow an account, don’t open firm websites'), L('Если уже купил — не торгуй на новых счетах сегодня', 'If you already bought — don’t trade the new accounts today'), L('Проверь возврат: многие фирмы возвращают деньги до первой сделки', 'Check for a refund: many firms refund before the first trade')],
    after: [L('Внеси покупку в Аккаунты и Деньги — посмотри цену одного funded', 'Log the purchase in Accounts and Money — see the cost per funded'), L('Сравни с планом закупок на месяц', 'Compare with the month’s purchase plan'), L('Запиши, что толкнуло: скидка, слив или выплата', 'Write down what pushed you: a sale, a blow-up or a payout')],
    rules: [L('Бюджет на аккаунты на месяц фиксирован (в Деньгах)', 'A fixed monthly account budget (in Money)'), L('Покупка только по плану и через 24 часа после решения', 'Buy only by plan, 24 hours after deciding'), L('Новый аккаунт — только при шансе пройти в симуляторе от 50%', 'A new account only with 50%+ pass odds in the simulator'), L('Не больше N активных челленджей одновременно', 'No more than N active challenges at a time')] },

  { id: 'offtime', name: L('Торговал, когда не надо', 'Traded when I shouldn’t have'), mistake: 'Off-plan', trig: ['bored', 'noplan', 'news', 'health', 'tired', 'travel'],
    inner: [L('Скука, нужно действие', 'Boredom, a need for action'), L('«Работа» = сидеть в позиции', '“Working” = being in a position'), L('Страх упустить день', 'Fear of missing the day'), L('Нет чётких критериев торгового дня', 'No clear criteria for a trading day')],
    outer: [L('Не было плана с вечера', 'No plan from the night before'), L('Красные новости в окне (CPI, FOMC, NFP)', 'High-impact news in the window (CPI, FOMC, NFP)'), L('Праздник, низкая ликвидность', 'Holiday, thin liquidity'), L('Работа, учёба, семья — торговля урывками', 'Work, study, family — trading in snatches'), L('Плохое самочувствие', 'Feeling unwell')],
    chain: [L('Открыл график вне окна или без плана', 'Opened the chart outside the window or with no plan'), L('«Вроде похоже на сетап»', '“It kind of looks like a setup”'), L('Вход с натяжкой', 'A stretched entry'), L('В лучшем случае ноль, чаще стоп и потом тильт', 'Breakeven at best, usually a stop and then tilt')],
    signs: [L('Не можешь назвать код сетапа (T+M) до входа', 'You can’t name the setup code (T+M) before entering'), L('Спускаешься на младший таймфрейм, чтобы «найти» вход', 'Dropping to a lower timeframe to “find” an entry'), L('Окно сессии закончилось, а ты ещё у графика', 'The session window ended and you’re still at the chart')],
    now: [L('Перед кнопкой назови код сетапа и время по NY. Не называется — нет входа', 'Before clicking, say the setup code and the NY time. Can’t — no entry'), L('Вне окна закрой платформу, оставь только алерты', 'Outside the window close the platform, keep only alerts'), L('Самочувствие 1–2 из 5 — сегодня без торговли', 'Feeling 1–2 out of 5 — no trading today')],
    after: [L('Отметь сделку ошибкой Off-plan', 'Tag the trade Off-plan'), L('Сравни сделки в окне и вне окна в Аналитике по часам', 'Compare in-window vs out-of-window trades in Analytics by hour'), L('Найди, что вывело к графику: скука, новость или отсутствие плана', 'Find what pulled you to the chart: boredom, news or no plan')],
    rules: [L('Торгую только в своём окне по NY', 'I trade only in my NY window'), L('Нет плана в журнале — нет торговли', 'No plan in the journal — no trading'), L('За 15 минут до красных новостей и 15 после — без позиций', 'No positions 15 minutes before and after high-impact news'), L('Самочувствие 1–2 из 5 — день отдыха', 'Feeling 1–2 out of 5 — a day off')] },

  { id: 'size', name: L('Превысил риск, увеличил объём', 'Oversized, broke my risk'), mistake: 'Oversized', trig: ['wins', 'deadline', 'cash', 'losses'],
    inner: [L('Хочется ускорить результат', 'Wanting to speed things up'), L('Уверенность «этот точно отработает»', 'Certainty that “this one will work”'), L('Отыгрыш после минуса', 'Making it back after a loss')],
    outer: [L('До цели челленджа немного — хочется закрыть одной сделкой', 'Close to the challenge target — wanting to finish in one trade'), L('Близко дедлайн или нужна выплата', 'A deadline or a payout you need'), L('Путаница в размере: NQ / MNQ, лоты золота', 'Size confusion: NQ vs MNQ, gold lots')],
    chain: [L('«Сейчас точно»', '“This is the one”'), L('Объём ×2–3', 'Size ×2–3'), L('Обычный стоп стоит 2–3 дня работы', 'A normal stop costs 2–3 days of work'), L('Тильт и новый оверсайз', 'Tilt and another oversize')],
    signs: [L('Считаешь, сколько заработаешь, а не сколько потеряешь', 'Counting what you’ll make, not what you’ll lose'), L('Меняешь количество прямо перед входом', 'Changing size right before entry')],
    now: [L('Перед входом назови риск в $. Больше лимита — уменьшай', 'Before entry say the risk in $. Above the limit — cut it'), L('Уже в позиции с оверсайзом — сократи до нормы сейчас, не жди', 'Already in oversized — cut to normal now, don’t wait')],
    after: [L('Отметь Oversized и посчитай, сколько стоил лишний объём', 'Tag it Oversized and count what the extra size cost'), L('Посмотри, что было перед этим: серия плюсов или близкая цель', 'Look at what came before: a winning streak or a close target')],
    rules: [L('Фиксированный риск в $ на сделку', 'A fixed $ risk per trade'), L('Максимум контрактов выставлен в платформе', 'Max contracts set in the platform'), L('Ордера только из шаблонов с готовым объёмом', 'Orders only from templates with preset size'), L('Риск растёт только по правилу (месяц в плюсе), не в моменте', 'Risk grows only by rule (a green month), never in the moment')] },

  { id: 'stop', name: L('Сдвинул или снял стоп, усреднился', 'Moved or pulled the stop, averaged down'), mistake: 'Moved stop', trig: ['cash', 'news', 'deadline', 'losses'],
    inner: [L('Не принимаешь минус как цену бизнеса', 'Not accepting a loss as a business cost'), L('Надежда «сейчас вернётся»', 'Hope that “it’ll come back”'), L('Стоп воспринимается как оценка тебя', 'The stop feels like a verdict on you')],
    outer: [L('Funded-счёт близко к дну — страх потерять', 'A funded account close to the floor — fear of losing it'), L('Новости, резкая волатильность', 'News, sharp volatility'), L('Стоп поставлен «на глаз», и ты в нём не уверен', 'A stop placed by eye that you don’t trust')],
    chain: [L('Цена подходит к стопу', 'Price approaches the stop'), L('«Дам ещё немного места»', '“I’ll give it a bit more room”'), L('Стоп дальше или добор в минус', 'Stop moved away or adding to a loser'), L('Минус 2–5R вместо 1R. Иногда «спасает» — и закрепляет привычку', '−2 to −5R instead of −1R. Sometimes it “saves” you — and that builds the habit')],
    signs: [L('Рука на мыши у стопа', 'Hand on the mouse near the stop'), L('Добавляешь в убыточную позицию', 'Adding to a losing position')],
    now: [L('Стоп двигается только в сторону прибыли', 'The stop only moves toward profit'), L('Сдвинул — верни на место или закрой позицию сейчас', 'Moved it — put it back or close the position now')],
    after: [L('Отметь Moved stop, сравни фактический R с плановым', 'Tag Moved stop, compare actual R with planned'), L('Проверь, где стоял стоп: за структурой по модели или «на глаз»', 'Check where the stop was: behind structure by the model, or by eye')],
    rules: [L('Стоп ставится вместе с входом (bracket / OCO)', 'The stop goes in with the entry (bracket / OCO)'), L('Никакого усреднения в минус', 'Never average down'), L('Стоп — только за уровнем по модели', 'Stops only behind the model’s level')] },

  { id: 'fomo', name: L('Догонял движение (FOMO)', 'Chased the move (FOMO)'), mistake: 'Late entry', trig: ['social', 'news', 'bored', 'losses'],
    inner: [L('Страх упустить', 'Fear of missing out'), L('Сравнение с другими', 'Comparing yourself to others'), L('Вчера упустил такое же — сегодня «не отпущу»', 'Missed one like it yesterday — “not today”')],
    outer: [L('Чаты и сигналы, чужие входы', 'Chats, signals, other people’s entries'), L('Резкое движение на новостях', 'A sharp move on news')],
    chain: [L('Импульс прошёл без тебя', 'The impulse went without you'), L('Вход вдогонку без ретеста', 'Chasing in without a retest'), L('Вход у экстремума, стоп неудобный', 'Entry at the extreme, an awkward stop'), L('Откат выбивает стоп', 'The pullback takes the stop')],
    signs: [L('Вход по рынку после 3+ свечей в одну сторону', 'A market entry after 3+ candles one way'), L('Нет уровня, за который ставить стоп', 'No level to place the stop behind')],
    now: [L('Пропущенное движение — не сделка', 'A missed move is not a trade'), L('Только лимит на ретест уровня или 0.5. Цена ушла — отпусти', 'Only a limit at the retest or 0.5. Price left — let it go')],
    after: [L('Отметь Late entry, сравни такие входы с входами на ретесте', 'Tag Late entry, compare these with retest entries')],
    rules: [L('Вход только лимиткой от уровня модели', 'Entries only by limit at the model’s level'), L('Сигнальные чаты выключены в торговое окно', 'Signal chats muted during the trading window')] },

  { id: 'fear', name: L('Не взял сетап или рано закрыл', 'Skipped a setup or exited early'), mistake: 'Missed setup', trig: ['losses', 'cash', 'deadline', 'tired'],
    inner: [L('След прошлой серии стопов', 'The mark of a recent losing streak'), L('Желание «защитить» плюс дня', 'Wanting to “protect” the day’s profit'), L('Ожидание худшего', 'Expecting the worst')],
    outer: [L('Funded близко к дну', 'Funded close to the floor'), L('Деньги нужны прямо сейчас', 'Needing the money right now'), L('Объём слишком большой для твоей психики', 'Size too big for your nerves')],
    chain: [L('Сетап есть', 'The setup is there'), L('«А вдруг стоп»', '“What if it stops out”'), L('Не входишь или закрываешь на +0.3R', 'You don’t enter, or exit at +0.3R'), L('Стопы полные, плюсы урезаны — EV стратегии ломается', 'Full losses, clipped wins — the strategy’s EV breaks')],
    signs: [L('Двигаешь тейк ближе', 'Moving the target closer'), L('Закрываешь при первом откате', 'Exiting on the first pullback'), L('Ждёшь «ещё одно подтверждение»', 'Waiting for “one more confirmation”')],
    now: [L('Сетап по плану = вход', 'A setup by plan = an entry'), L('Выход только по стопу, тейку или времени из плана', 'Exit only at the stop, the target or the planned time'), L('Убери $ с экрана, оставь R', 'Hide $ on screen, keep R')],
    after: [L('Отметь Missed setup, посчитай упущенные R', 'Tag Missed setup, count the R you left'), L('Проверь объём: страх часто идёт от перерисковки', 'Check the size: fear often comes from too much risk')],
    rules: [L('Риск такой, что стоп не вызывает эмоций', 'Risk small enough that a stop is no event'), L('Тейк ставится сразу и не двигается ближе', 'The target goes in at once and never moves closer')] },

  { id: 'firm', name: L('Нарушил правила фирмы', 'Broke the prop firm’s rules'), trig: ['travel', 'news', 'deadline', 'noplan'],
    inner: [L('Правила не выучены', 'The rules weren’t learned'), L('«Авось не заметят»', '“They won’t notice”'), L('Спешка к выплате', 'Rushing to a payout')],
    outer: [L('У каждой фирмы свои правила: новости, consistency, макс. контрактов, overnight', 'Every firm has its own rules: news, consistency, max contracts, overnight'), L('Фирма поменяла правила', 'The firm changed its rules'), L('Торговля из поездки: другой IP, VPN, другая страна', 'Trading while travelling: another IP, a VPN, another country')],
    chain: [L('Не знал или проигнорировал правило', 'Didn’t know or ignored a rule'), L('Нарушение', 'A breach'), L('Слив счёта или отказ в выплате', 'A failed account or a denied payout')],
    signs: [L('Не можешь по памяти назвать 5 главных правил фирмы', 'You can’t name the firm’s 5 main rules from memory'), L('Торгуешь с нового места или с включённым VPN', 'Trading from a new place or with a VPN on')],
    now: [L('Остановись и проверь правило в официальных документах фирмы', 'Stop and check the rule in the firm’s official docs'), L('Вопросы — письменно в поддержку, сохраняй скриншоты', 'Questions — in writing to support, keep screenshots')],
    after: [L('Запиши нарушенное правило в карточку аккаунта', 'Write the broken rule into the account card'), L('Проверь остальные счета этой фирмы', 'Check your other accounts at the same firm')],
    rules: [L('Перед сессией — чек правил фирмы на этом счёте', 'Before the session — check this account’s firm rules'), L('Запрещённые новости фирмы внесены в календарь', 'The firm’s restricted news in the calendar'), L('Торгую с одного места, VPN выключен', 'Trading from one place, VPN off')] },
]
const BYID = Object.fromEntries(P.map(p => [p.id, p]))

// the universal five steps — the same for any breach
const CORE = [
  [L('Стоп', 'Stop'), L('Прекрати действие: закрой позицию, платформу или сайт. Решения в эмоции не принимаются.', 'End the action: close the position, the platform or the website. No decisions in emotion.')],
  [L('Факт', 'Fact'), L('Что случилось, когда и сколько стоило — в цифрах, без оценки себя.', 'What happened, when and what it cost — in numbers, without judging yourself.')],
  [L('Причина', 'Cause'), L('Один внешний фактор и один внутренний. Внешний почти всегда есть.', 'One outside factor and one inside. There is almost always an outside one.')],
  [L('Механизм', 'Mechanism'), L('Цепочка: триггер → мысль → действие → результат. Где её можно было оборвать.', 'The chain: trigger → thought → action → result. Where it could have been cut.')],
  [L('Правило', 'Rule'), L('Одно конкретное изменение, которое проверяется галочкой. Через 2 недели — посмотреть, сработало ли.', 'One concrete change you can tick off. In 2 weeks — check whether it worked.')],
]

const Arrow = () => <span className="pr-arrow" aria-hidden>→</span>
const blank = id => ({ date: todayStr(), problem: id, trig: [], trades: [], cost: '', what: '', change: '' })
const addD = (d, n) => { const x = new Date(d + 'T12:00'); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10) }
export const reviewsDue = rules => rules.filter(r => r.from === 'protocol' && !r.reviewed && r.added && addD(r.added, 14) <= todayStr())

export default function Protocol({ trades = [], allTrades = trades, settings, setSettings, readOnly, comments }) {
  const [sel, setSel] = useState('tilt'), [form, setForm] = useState(null)
  const p = BYID[sel], inc = settings?.incidents || [], shared = !!settings?.shareCases
  const rules = settings?.rules?.length ? settings.rules : DEFAULT_RULES
  const has = t => rules.some(r => r.text.trim().toLowerCase() === t.trim().toLowerCase())
  const addRule = (t, problem) => setSettings?.(s => { const list = s.rules?.length ? s.rules : DEFAULT_RULES; return list.some(r => r.text === t) ? s : { ...s, rules: [...list, { id: 'r' + Date.now().toString(36), text: t, from: 'protocol', problem, added: todayStr() }] } })
  // rules added from the protocol come up for review 14 days later: did cases of that problem drop?
  const due = reviewsDue(rules)
  const caseCount = (problem, from, to) => inc.filter(c => c.problem === problem && c.date >= from && c.date < to).length
  const review = (id, verdict) => setSettings?.(s => { const list = s.rules?.length ? s.rules : DEFAULT_RULES
    return { ...s, rules: verdict === 'drop' ? list.filter(r => r.id !== id) : list.map(r => r.id === id ? { ...r, reviewed: verdict, reviewedAt: todayStr() } : r) } })
  const dayTrades = form ? allTrades.filter(t => t.date === form.date).sort((a, b) => (a.time || '').localeCompare(b.time || '')) : []
  const pickTrade = id => setForm(f => { const ids = (f.trades || []).includes(id) ? f.trades.filter(x => x !== id) : [...(f.trades || []), id]
    const sum = allTrades.filter(t => ids.includes(t.id)).reduce((a, t) => a + (+t.pnl || 0), 0)
    return { ...f, trades: ids, cost: ids.length ? String(Math.max(0, -sum).toFixed(0)) : f.cost } })

  // cost from your own trades tagged with the matching mistake
  const tagged = useMemo(() => { const m = {}; trades.forEach(t => { if (t.mistake && t.mistake !== 'None') { const x = (m[t.mistake] ||= { n: 0, pnl: 0 }); x.n++; x.pnl += +t.pnl || 0 } }); return m }, [trades])
  const st = useMemo(() => {
    const byP = {}, byT = {}; let cost = 0
    inc.forEach(c => { byP[c.problem] = (byP[c.problem] || 0) + 1; (c.trig || []).forEach(t => { byT[t] = (byT[t] || 0) + 1 }); cost += Math.abs(+c.cost || 0) })
    const last = inc.reduce((a, c) => c.date > a ? c.date : a, '')
    const since = last ? Math.max(0, Math.round((new Date(todayStr()) - new Date(last)) / 864e5)) : null
    const topP = Object.entries(byP).sort((a, b) => b[1] - a[1])[0], topT = Object.entries(byT).sort((a, b) => b[1] - a[1])[0]
    return { byP, byT, cost, since, topP, topT }
  }, [inc])

  const save = () => { if (!form) return; const c = { ...form, id: form.id || 'i' + Date.now().toString(36), cost: Math.abs(+form.cost || 0) }
    setSettings?.(s => { const list = s.incidents || []; return { ...s, incidents: list.some(x => x.id === c.id) ? list.map(x => x.id === c.id ? c : x) : [c, ...list] } })
    if (form.change?.trim() && form.addRule) addRule(form.change.trim(), form.problem); setForm(null) }
  const del = id => setSettings?.(s => ({ ...s, incidents: (s.incidents || []).filter(x => x.id !== id) }))

  const tg = p.mistake && tagged[p.mistake]
  if (readOnly && !shared) return <div className="card empty">{ru() ? 'Ученик пока не открыл свои случаи ментору (Журнал → Протокол → «Показывать мои случаи ментору»).' : 'This student hasn’t shared their protocol cases yet (Journal → Protocol → “Show my cases to my mentor”).'}</div>
  return <div className="pr">
    <div className="card pr-head">
      <h3>{ru() ? 'Протокол решения проблем' : 'Problem-solving protocol'}</h3>
      <p className="note">{ru() ? 'Ошибка — это симптом. Сначала причина (часто снаружи), потом механизм, потом правило, которое закрывает дыру. Выбери, что случилось.' : 'A mistake is a symptom. First the cause (often outside you), then the mechanism, then a rule that closes the hole. Pick what happened.'}</p>
      <div className="pr-core">{CORE.map(([t, d], i) => <div key={i} className="pr-step"><b>{i + 1}</b><div><strong>{tx(t)}</strong><small>{tx(d)}</small></div></div>)}</div>
    </div>

    {!readOnly && due.length > 0 && <div className="card pr-review">
      <h3>{ru() ? 'Проверка правил — прошло 2 недели' : 'Rule review — 2 weeks are up'}</h3>
      {due.map(r => { const b = caseCount(r.problem, addD(r.added, -14), r.added), a = caseCount(r.problem, r.added, addD(r.added, 14)), pr = BYID[r.problem]
        return <div key={r.id} className="pr-rv">
          <div><b>«{r.text}»</b><small>{ru() ? 'добавлено' : 'added'} {r.added}{pr ? ` · ${tx(pr.name)}` : ''}</small>
            <small>{ru() ? `Случаев за 14 дней до: ${b} · после: ${a}` : `Cases 14 days before: ${b} · after: ${a}`} — {a < b ? (ru() ? 'стало меньше' : 'fewer') : a === b && a === 0 ? (ru() ? 'случаев не было' : 'none either way') : (ru() ? 'не помогло' : 'no change')}</small></div>
          <div className="pr-rv-b"><button className="btn sm" onClick={() => review(r.id, 'keep')}>{ru() ? 'Работает — оставить' : 'Works — keep'}</button>
            <button className="btn sm" onClick={() => review(r.id, 'revise')}>{ru() ? 'Пересмотрю' : 'Will revise'}</button>
            <button className="btn sm" onClick={() => review(r.id, 'drop')}>{ru() ? 'Убрать' : 'Remove'}</button></div></div> })}
    </div>}

    <div className="pr-pick" role="tablist">{P.map(x => <button key={x.id} role="tab" aria-selected={sel === x.id} className={'pr-chip' + (sel === x.id ? ' on' : '')} onClick={() => setSel(x.id)}>
      <span>{tx(x.name)}</span>{st.byP[x.id] ? <small>{st.byP[x.id]}× {ru() ? 'в журнале' : 'logged'}</small> : null}</button>)}</div>

    <div className="card pr-card">
      <div className="pr-title"><h3>{tx(p.name)}</h3>
        {tg && <span className="tag" title={ru() ? 'Сделки с этой ошибкой в выбранном периоде' : 'Trades tagged with this mistake in the selected period'}>{tg.n} {ru() ? 'сделок' : 'trades'} · {money(tg.pnl)}</span>}
        {!readOnly && <button className="btn sm" onClick={() => setForm(blank(p.id))}>{ru() ? '+ Записать случай' : '+ Log a case'}</button>}</div>

      <section className="pr-sec"><div className="pr-num">01</div><div className="pr-body">
        <h4>{ru() ? 'Причина' : 'Cause'}</h4>
        <div className="pr-two">
          <div><small className="pr-lbl">{ru() ? 'Снаружи — внешние факторы' : 'Outside — external factors'}</small><ul>{p.outer.map((x, i) => <li key={i}>{tx(x)}</li>)}</ul></div>
          <div><small className="pr-lbl">{ru() ? 'Внутри' : 'Inside'}</small><ul>{p.inner.map((x, i) => <li key={i}>{tx(x)}</li>)}</ul></div>
        </div></div></section>

      <section className="pr-sec"><div className="pr-num">02</div><div className="pr-body">
        <h4>{ru() ? 'Как это происходит' : 'How it unfolds'}</h4>
        <div className="pr-chain">{p.chain.map((x, i) => <span key={i} className="pr-link"><span className={'pr-node' + (i === p.chain.length - 1 ? ' end' : '')}>{tx(x)}</span>{i < p.chain.length - 1 && <Arrow />}</span>)}</div>
        <small className="pr-lbl">{ru() ? 'Ранние сигналы — здесь цепочку ещё можно оборвать' : 'Early signs — the chain can still be cut here'}</small>
        <ul className="pr-signs">{p.signs.map((x, i) => <li key={i}>{tx(x)}</li>)}</ul></div></section>

      <section className="pr-sec"><div className="pr-num">03</div><div className="pr-body">
        <h4>{ru() ? 'Как решить' : 'How to solve it'}</h4>
        <div className="pr-three">
          <div className="pr-box now"><small className="pr-lbl">{ru() ? 'Прямо сейчас' : 'Right now'}</small><ol>{p.now.map((x, i) => <li key={i}>{tx(x)}</li>)}</ol></div>
          <div className="pr-box"><small className="pr-lbl">{ru() ? 'После — разбор' : 'After — the review'}</small><ol>{p.after.map((x, i) => <li key={i}>{tx(x)}</li>)}</ol></div>
          <div className="pr-box"><small className="pr-lbl">{ru() ? 'Система — чтобы не повторилось' : 'System — so it doesn’t repeat'}</small>
            <ul className="pr-rules">{p.rules.map((x, i) => { const t = tx(x), on = has(t); return <li key={i}><span>{t}</span>
              {!readOnly && <button className="btn sm" disabled={on} onClick={() => addRule(t, p.id)} title={ru() ? 'Добавить в чек-лист «Мои правила»' : 'Add to the “My rules” checklist'}>{on ? (ru() ? 'в правилах' : 'in rules') : (ru() ? '+ в правила' : '+ to rules')}</button>}</li> })}</ul></div>
        </div></div></section>
    </div>

    {form && <div className="card pr-form">
      <h3>{ru() ? 'Случай' : 'Case'} · {tx(BYID[form.problem].name)}</h3>
      <div className="form">
        <div><label>{ru() ? 'Дата' : 'Date'}</label><input className="inp" type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} /></div>
        <div><label>{ru() ? 'Проблема' : 'Problem'}</label><select className="inp" value={form.problem} onChange={e => setForm({ ...form, problem: e.target.value })}>{P.map(x => <option key={x.id} value={x.id}>{tx(x.name)}</option>)}</select></div>
        <div><label>{ru() ? 'Сколько стоило, $' : 'What it cost, $'}</label><input className="inp" inputMode="decimal" value={form.cost} onChange={e => setForm({ ...form, cost: e.target.value.replace(/[^\d.]/g, '') })} placeholder="0" /></div>
      </div>
      {dayTrades.length > 0 && <><label className="pr-lbl">{ru() ? 'Сделки этого случая — стоимость посчитается сама' : 'Trades in this case — the cost adds up by itself'}</label>
        <div className="pr-trades">{dayTrades.map(t => { const on = (form.trades || []).includes(t.id); return <button key={t.id} className={'pr-tr' + (on ? ' on' : '')} aria-pressed={on} onClick={() => pickTrade(t.id)}>
          <span>{t.time || '—'}</span><span>{t.instr}{t.mistake && t.mistake !== 'None' ? ' · ' + t.mistake : ''}</span><b className={+t.pnl >= 0 ? 'win' : 'loss'}>{money(+t.pnl || 0)}</b></button> })}</div></>}
      <label className="pr-lbl">{ru() ? 'Что было снаружи и внутри — отметь всё, что подходит' : 'What was going on — tick all that fit'}</label>
      <div className="pr-trig">{[...new Set([...BYID[form.problem].trig, ...Object.keys(TRIG)])].map(k => { const on = form.trig.includes(k); return <button key={k} className={'pr-t' + (on ? ' on' : '')} aria-pressed={on} onClick={() => setForm({ ...form, trig: on ? form.trig.filter(x => x !== k) : [...form.trig, k] })}>{tx(TRIG[k])}</button> })}</div>
      <div className="form" style={{ gridTemplateColumns: '1fr' }}>
        <div><label>{ru() ? 'Как это произошло — цепочка' : 'How it happened — the chain'}</label><textarea className="inp" rows={3} value={form.what} onChange={e => setForm({ ...form, what: e.target.value })} placeholder={ru() ? 'Стоп в 09:52 → хотел отбить → вошёл без сетапа в 09:55…' : 'Stop at 09:52 → wanted it back → entered with no setup at 09:55…'} /></div>
        <div><label>{ru() ? 'Одно изменение, чтобы не повторилось' : 'One change so it doesn’t repeat'}</label><input className="inp" value={form.change} onChange={e => setForm({ ...form, change: e.target.value })} placeholder={tx(BYID[form.problem].rules[0])} /></div>
      </div>
      <label className="pr-check"><input type="checkbox" checked={!!form.addRule} onChange={e => setForm({ ...form, addRule: e.target.checked })} /> {ru() ? 'Добавить это изменение в чек-лист «Мои правила»' : 'Add this change to the “My rules” checklist'}</label>
      <div style={{ display: 'flex', gap: 8, marginTop: 10 }}><button className="btn" onClick={save}>{ru() ? 'Сохранить' : 'Save'}</button><button className="btn" onClick={() => setForm(null)}>{ru() ? 'Отмена' : 'Cancel'}</button></div>
    </div>}

    <div className="card">
      <div className="pr-cases-h"><h3>{readOnly ? (ru() ? 'Случаи ученика' : 'Student’s cases') : (ru() ? 'Мои случаи' : 'My cases')}</h3>
        {!readOnly && comments && <label className="pr-check" style={{ margin: 0 }}><input type="checkbox" checked={shared} onChange={e => setSettings?.(s => ({ ...s, shareCases: e.target.checked }))} /> {ru() ? 'Показывать мои случаи ментору' : 'Show my cases to my mentor'}</label>}</div>
      {!inc.length ? <p className="note">{ru() ? 'Пока пусто. Записывай каждый случай — через месяц станет видно, какая проблема и какой внешний фактор стоят тебе больше всего.' : 'Nothing yet. Log every case — in a month you’ll see which problem and which outside factor cost you the most.'}</p> : <>
        <div className="pr-stats">
          <div><small>{ru() ? 'Случаев' : 'Cases'}</small><b>{inc.length}</b></div>
          <div><small>{ru() ? 'Стоили всего' : 'Cost in total'}</small><b>{money(-st.cost)}</b></div>
          <div><small>{ru() ? 'Чаще всего' : 'Most often'}</small><b className="sm">{st.topP ? tx(BYID[st.topP[0]]?.name) : '—'}</b></div>
          <div><small>{ru() ? 'Главный внешний фактор' : 'Top outside factor'}</small><b className="sm">{st.topT ? `${tx(TRIG[st.topT[0]])} · ${st.topT[1]}×` : '—'}</b></div>
          <div><small>{ru() ? 'Дней без случаев' : 'Days since last case'}</small><b>{st.since ?? '—'}</b></div>
        </div>
        <div className="pr-list">{[...inc].sort((a, b) => b.date.localeCompare(a.date)).map(c => <div key={c.id} className="pr-item">
          <div className="pr-item-h"><b>{c.date}</b><span>{tx(BYID[c.problem]?.name)}</span>{c.cost ? <span className="pr-cost">{money(-c.cost)}</span> : null}
            {!readOnly && <span className="pr-act"><button className="btn sm" onClick={() => setForm({ ...blank(c.problem), ...c })}>{ru() ? 'Изменить' : 'Edit'}</button><button className="btn sm" aria-label={ru() ? 'Удалить' : 'Delete'} onClick={() => del(c.id)}>×</button></span>}</div>
          {c.trig?.length ? <div className="pr-tags">{c.trig.map(t => <span key={t} className="tag">{tx(TRIG[t])}</span>)}</div> : null}
          {c.trades?.length ? <small className="pr-linked">{c.trades.length} {ru() ? 'сделок привязано' : 'trades linked'}</small> : null}
          {c.what && <p>{c.what}</p>}
          {c.change && <p className="pr-change">→ {c.change}</p>}
          {comments && shared && <Thread c={comments} type="case" id={c.id} compact title={readOnly ? (ru() ? 'Комментарий к случаю' : 'Comment on this case') : (ru() ? 'Ментор' : 'Mentor')} placeholder={readOnly ? (ru() ? 'Что заметить в этом случае?' : 'What should they notice here?') : (ru() ? 'Ответить ментору…' : 'Reply to your mentor…')} />}
        </div>)}</div></>}
    </div>
  </div>
}
