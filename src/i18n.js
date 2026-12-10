// Russian interface. The app is written in English; when Russian is on, a light layer swaps every
// UI phrase it knows (text, placeholders, tooltips, aria-labels) as React renders it. Your own data —
// trade notes, task titles, names — is never touched unless it is exactly a UI phrase.
import { MONTHS } from './utils'

const RU = {
  // navigation & page heads
  'Dashboard': 'Дашборд', 'Trades': 'Сделки', 'Journal': 'Журнал', 'Playbook': 'Плейбук', 'Analytics': 'Аналитика', 'Accounts': 'Аккаунты', 'Services': 'Сервисы',
  'Achievements': 'Достижения', 'Share': 'Поделиться', 'Mentoring': 'Менторство', 'Mentor': 'Ментор', 'Data & settings': 'Данные и настройки', 'Guide': 'Гид',
  'Planner': 'Планер', 'Money': 'Деньги', 'Habits': 'Привычки', 'Trading': 'Трейдинг', 'Life': 'Жизнь', 'Home': 'Дом', 'Stats': 'Стат.', 'Wins': 'Победы',
  'Learn': 'Учёба', 'Settings': 'Настройки', 'Plan': 'План', 'Sim': 'Сим', 'Workspace': 'Пространство',
  'Overview of your performance': 'Обзор твоих результатов', 'Log, review and browse every trade': 'Записывай, разбирай и просматривай каждую сделку',
  'Daily plan, rules checklist and review': 'План дня, чек-лист правил и разбор', 'Your setups: rules, examples and how each one actually performs': 'Твои сетапы: правила, примеры и как каждый реально работает',
  'Risk-adjusted metrics, MAE/MFE, arguments and which setups work': 'Метрики с учётом риска, MAE/MFE, аргументы и какие сетапы работают',
  'Prop accounts, payouts, history — and the challenge simulator': 'Проп-аккаунты, выплаты, история — и симулятор челленджа', 'Economic calendar and trading tools': 'Экономический календарь и инструменты',
  'All-time payouts and certificate gallery': 'Все выплаты и галерея сертификатов', 'P&L, stats and payout cards for your socials': 'Карточки P&L, статистики и выплат для соцсетей',
  'Homework, lessons and chat with your mentor': 'Домашки, уроки и чат с ментором', 'Your students — journals, stats and feedback': 'Твои ученики — журналы, статистика и отзывы',
  'Tasks, calendar, priorities, goals, focus timer and countdowns': 'Задачи, календарь, приоритеты, цели, фокус-таймер и обратный отсчёт',
  'Income, spending, budgets and analysis — private to you': 'Доходы, расходы, бюджеты и анализ — видишь только ты', 'Daily habits, streaks and how they line up with your trading': 'Ежедневные привычки, серии и их связь с трейдингом',
  'Backup, import, commissions, time zone': 'Бэкап, импорт, комиссии, часовой пояс', 'How everything works, step by step': 'Как всё устроено, шаг за шагом',
  // common
  'All time': 'Всё время', 'Last 7 days': 'Последние 7 дней', 'Last 30 days': 'Последние 30 дней', 'Last 90 days': 'Последние 90 дней', 'This month': 'Этот месяц', 'Year to date': 'С начала года', 'Custom…': 'Свой период…',
  'Add': 'Добавить', '+ Add': '+ Добавить', 'Cancel': 'Отмена', 'Close': 'Закрыть', 'Save': 'Сохранить', 'Delete': 'Удалить', 'Edit': 'Изменить', 'Remove': 'Убрать', 'Done': 'Готово', 'Reset': 'Сброс', 'Skip': 'Пропустить',
  'Start': 'Старт', 'Pause': 'Пауза', 'Resume': 'Продолжить', 'Stop': 'Стоп', 'Next': 'Далее', 'Previous': 'Назад', 'Retry': 'Повторить', 'Send': 'Отправить', 'Submit': 'Сдать', 'Show': 'Показать', 'Hide': 'Скрыть',
  'Loading…': 'Загрузка…', 'Search…': 'Поиск…', 'Today': 'Сегодня', 'Yesterday': 'Вчера', 'Now': 'Сейчас', 'Time': 'Время', 'Note': 'Заметка', 'Note (optional)': 'Заметка (необязательно)', 'Name': 'Название',
  'Title': 'Заголовок', 'Status': 'Статус', 'Type': 'Тип', 'Amount': 'Сумма', 'Amount $': 'Сумма $', 'Period': 'Период', 'Week': 'Неделя', 'Month': 'Месяц', 'Format': 'Формат', 'Text': 'Текст', 'None': 'Нет', 'All': 'Все',
  'Other': 'Другое', 'Custom': 'Своё', 'Open': 'Открыт', 'Closed': 'Закрыт', 'Saved': 'Сохранено', 'Saving…': 'Сохранение…', 'Cloud': 'Облако', 'Not saved — retrying': 'Не сохранено — повторяю', 'Offline — not saved': 'Нет сети — не сохранено',
  'Mon': 'Пн', 'Tue': 'Вт', 'Wed': 'Ср', 'Thu': 'Чт', 'Fri': 'Пт', 'Sat': 'Сб', 'Sun': 'Вс', 'Previous month': 'Предыдущий месяц', 'Next month': 'Следующий месяц', 'Move up': 'Выше', 'Move down': 'Ниже', 'Dismiss': 'Закрыть',
  'No data yet.': 'Пока нет данных.', 'Not enough trades yet.': 'Пока мало сделок.', 'drag to turn': 'тяни, чтобы вращать', 'win': 'плюс', 'loss': 'минус', 'minutes held': 'минут в сделке', 'entry time': 'время входа',
  'Sign out': 'Выйти', 'Sign in': 'Войти', 'Email': 'Почта', 'Password': 'Пароль', 'Create account': 'Создать аккаунт', 'Create an account': 'Создать аккаунт', 'Sign in to your journal': 'Вход в журнал', 'Create your journal': 'Создай свой журнал',
  'Reset your password': 'Сброс пароля', 'Send reset link': 'Отправить ссылку', 'Set a new password': 'Новый пароль', 'New password': 'Новый пароль', 'Save password': 'Сохранить пароль', 'Wrong email or password': 'Неверная почта или пароль',
  'Enter a valid email': 'Введи корректную почту', 'Password reset link sent — open it from your email.': 'Ссылка для сброса отправлена — открой её из письма.', 'Loading your journal…': 'Загружаю журнал…', 'Loading journal…': 'Загружаю журнал…',
  'Could not load your journal': 'Не удалось загрузить журнал', 'Your journal is stored only in your account — sign in on any device to open it.': 'Журнал хранится только в твоём аккаунте — войди с любого устройства.',
  // dashboard
  'Customize': 'Настроить', 'Reset layout': 'Сбросить раскладку', 'Add a block': 'Добавить блок', 'Move, resize or remove blocks. Changes save as you go.': 'Двигай, меняй размер или убирай блоки. Всё сохраняется сразу.',
  'Key numbers': 'Ключевые цифры', 'Equity · next 50 replayed': 'Эквити · следующие 50', 'Calendar': 'Календарь', 'P&L by half hour': 'P&L по получасам', 'Hold time × result': 'Время в сделке × результат', 'Entry time × result': 'Время входа × результат',
  'Edge vs break-even': 'Эдж против безубытка', 'By weekday': 'По дням недели', 'By instrument': 'По инструментам', 'By theory + model': 'По теории + модели', 'Cost of mistakes': 'Цена ошибок',
  'Net P&L': 'Чистый P&L', 'To the target': 'До цели', 'Funded profit': 'Прибыль funded', 'Room to floor': 'Запас до дна', 'Win rate': 'Винрейт', 'Profit factor': 'Профит-фактор', 'Expectancy': 'Матожидание', 'Pass odds': 'Шанс пройти', 'Survive odds': 'Шанс выжить', 'Max drawdown': 'Макс. просадка',
  'a trade': 'на сделку', 'next 50 trades, replayed': 'след. 50 сделок, симуляция', 'no losses yet': 'убытков пока нет', 'All trades': 'Все сделки', 'Signal': 'Сигнал', 'Your edge vs break-even': 'Твой эдж против безубытка',
  'EV per trade': 'EV на сделку', 'Edge per $1 risked': 'Эдж на $1 риска', 'EV ÷ avg loss': 'EV ÷ ср. убыток', 'Confidence (t-stat)': 'Уверенность (t-стат)', 'Trades to prove it': 'Сделок для доказательства',
  'Edge is statistically solid': 'Эдж статистически надёжен', 'Promising — not proven yet': 'Перспективно — но ещё не доказано', 'Positive but could be luck': 'Плюс, но может быть удачей', 'No edge in this sample': 'На этой выборке эджа нет', 'Too few trades to judge': 'Слишком мало сделок для вывода',
  'no rules': 'нет правил', 'No trades yet today.': 'Сегодня сделок пока нет.', 'Trades today': 'Сделок сегодня', 'Day loss vs limit': 'Убыток дня к лимиту', 'Losses in a row': 'Убытков подряд', 'Oversized trades today': 'Слишком крупные сделки сегодня',
  'No daily limits yet. Set max trades, daily loss and loss streak in Data & settings — this panel checks them live.': 'Дневных лимитов пока нет. Задай макс. сделок, дневной убыток и серию убытков в «Данные и настройки» — панель проверяет их в реальном времени.',
  'liquidation level breached': 'уровень ликвидации пробит', "Today's news (ET)": 'Новости сегодня (NY)', 'No USD news today.': 'Сегодня новостей по USD нет.', 'Full calendar →': 'Весь календарь →', 'High-impact news soon': 'Скоро важная новость', 'Next high-impact': 'Следующая важная',
  'Loading the economic calendar…': 'Загружаю экономический календарь…', 'Economic calendar is unavailable right now.': 'Экономический календарь сейчас недоступен.', 'all day': 'весь день',
  'No trades yet. Add your first trade or load demo data in Data.': 'Сделок пока нет. Добавь первую или загрузи демо-данные в «Данные».', 'No mistakes tagged yet — tag them on trades to see what they cost.': 'Ошибки пока не отмечены — отмечай их в сделках, чтобы видеть их цену.',
  // trades
  '+ Trade': '+ Сделка', 'Import': 'Импорт', 'Table': 'Таблица', 'Gallery': 'Галерея', 'Instrument': 'Инструмент', 'Instr.': 'Инстр.', 'Side': 'Сторона', 'Account': 'Аккаунт', 'Setup': 'Сетап', 'Qty': 'Кол-во', 'Arguments': 'Аргументы', 'Argument': 'Аргумент',
  'Result': 'Результат', 'Win': 'Плюс', 'Loss': 'Минус', 'Long': 'Лонг', 'Short': 'Шорт', 'New trade': 'Новая сделка', 'Entry': 'Вход', 'Exit': 'Выход', 'Emotion': 'Эмоция', 'Mistake': 'Ошибка', 'Screenshot': 'Скриншот', 'Paste a screenshot': 'Вставь скриншот',
  'Full form': 'Полная форма', 'Quick': 'Быстро', 'Entry arguments (tags)': 'Аргументы входа (теги)', '+ custom argument (Enter)': '+ свой аргумент (Enter)', 'Why you took it, what you learned…': 'Почему взял, что понял…',
  'e.g. 250': 'напр. 250', 'e.g. 950 or 9:50': 'напр. 950 или 9:50', 'Pick parts below or paste a code': 'Выбери части ниже или вставь код', 'Paste code, e.g. T1+M2+I1+0.5+1:1/NQ 9:50 — Enter': 'Вставь код, напр. T1+M2+I1+0.5+1:1/NQ 9:50 — Enter',
  'No screenshot': 'Без скриншота', 'No matching trades': 'Нет подходящих сделок', 'Delete this trade?': 'Удалить эту сделку?', 'Feedback on this trade': 'Отзыв на сделку', 'Off-plan': 'Вне плана', 'off-plan': 'вне плана',
  'Calm': 'Спокойствие', 'Confident': 'Уверенность', 'FOMO': 'FOMO', 'Fear': 'Страх', 'Greed': 'Жадность', 'Tilt': 'Тильт', 'Bored': 'Скука',
  'Early entry': 'Ранний вход', 'Late entry': 'Поздний вход', 'Moved stop': 'Сдвинул стоп', 'Oversized': 'Большой объём', 'Overtrading': 'Овертрейдинг', 'Missed setup': 'Пропустил сетап',
  'Range fade': 'Фейд диапазона', 'Breakout': 'Пробой', 'Trend pullback': 'Откат по тренду', 'Reversal': 'Разворот', 'News': 'Новости',
  'Liquidity sweep': 'Снятие ликвидности', 'Session open': 'Открытие сессии', 'Range edge': 'Граница диапазона', 'Level retest': 'Ретест уровня', 'HTF bias': 'Bias старшего ТФ', 'Volume': 'Объём', 'Divergence': 'Дивергенция',
  // import
  'Import trades from your platform': 'Импорт сделок с платформы', 'Choose CSV': 'Выбрать CSV', 'or drop the file here': 'или перетащи файл сюда', 'Works with:': 'Поддерживается:',
  'Use the file’s account column when a name matches': 'Брать аккаунт из файла, если название совпадает', 'Held': 'Держал',
  // playbook
  'Plays': 'Сетапы', 'Building blocks': 'Строительные блоки', '+ New play': '+ Новый сетап', 'Save play': 'Сохранить сетап', 'Play name': 'Название сетапа', 'Name, e.g. London sweep → NY reversal': 'Название, напр. Снятие Лондона → разворот NY',
  'When it shows up': 'Когда появляется', 'Entry rules': 'Правила входа', '+ Rule': '+ Правило', 'Management & exit': 'Сопровождение и выход', "Don't take it when": 'Не брать, когда', 'Example charts': 'Примеры графиков', 'Example chart': 'Пример графика',
  'Context: session, HTF bias, what price has to do first': 'Контекст: сессия, bias старшего ТФ, что цена должна сделать сначала', 'Stop, partials, target, when you move to break-even': 'Стоп, частичные, цель, когда переносишь в безубыток',
  'News in 15 min, already 2 losses today, range too small…': 'Новости через 15 мин, уже 2 убытка сегодня, диапазон слишком мал…', 'Write down your setups once.': 'Запиши свои сетапы один раз.',
  'A play is a combination of your building blocks (e.g. T1 + M2) with the rules you follow, what invalidates it and example charts. Every trade tagged with those codes is counted, so each play shows its real win rate and expectancy.': 'Сетап — это комбинация твоих блоков (напр. T1 + M2) с правилами, условиями отмены и примерами графиков. Каждая сделка с этими кодами учитывается, поэтому у сетапа виден реальный винрейт и матожидание.',
  'Plays ranked': 'Рейтинг сетапов', 'All your plays by net P&L from the journal.': 'Все сетапы по чистому P&L из журнала.', 'Theory': 'Теория', 'Entry model': 'Модель входа', 'Tools': 'Инструменты', 'Target': 'Цель', 'what it means': 'что значит',
  'The codes your trades are tagged with. Plays are combinations of these. Renaming a code doesn\'t change trades already logged with the old one.': 'Коды, которыми помечены сделки. Сетапы — их комбинации. Переименование кода не меняет уже записанные сделки.',
  'Pick at least one building block — that’s how trades get matched.': 'Выбери хотя бы один блок — по ним подбираются сделки.',
  // analytics
  'Overview': 'Обзор', 'Setups': 'Сетапы', 'Recap': 'Итоги', 'Add at least 3 trades to see analytics.': 'Добавь хотя бы 3 сделки, чтобы увидеть аналитику.',
  'Sharpe (annualized)': 'Шарп (годовой)', 'Sortino (annualized)': 'Сортино (годовой)', 'SQN (Van Tharp)': 'SQN (Ван Тарп)', 'Payoff ratio': 'Payoff (выигрыш/проигрыш)', 'Recovery factor': 'Фактор восстановления', 'Green days': 'Зелёные дни', 'Prop risk / trade': 'Проп-риск / сделка',
  'Avg MAE': 'Средний MAE', 'Avg MFE': 'Средний MFE', 'Edge ratio': 'Edge ratio', 'Capture (wins)': 'Захват (плюсовые)', 'Trades by plan': 'Сделки по плану', 'Expectancy — by plan': 'Матожидание — по плану', 'Expectancy — off plan': 'Матожидание — вне плана', 'Net P&L of off-plan trades': 'P&L сделок вне плана',
  'Drawdown (underwater)': 'Просадка', 'R distribution': 'Распределение R', 'Entry arguments — statistics': 'Аргументы входа — статистика', 'P&L by hour · New York time': 'P&L по часам · время NY',
  'How many trades ended at each R. Below the line: losing buckets.': 'Сколько сделок закрылось на каждом R. Ниже линии — убыточные.', 'Tag your trades with arguments — per-argument stats will appear here': 'Помечай сделки аргументами — здесь появится статистика по каждому',
  'Expect.': 'Матож.', 'Best combinations': 'Лучшие комбинации', 'Weakest combinations': 'Слабейшие комбинации', 'Heatmap': 'Тепловая карта', 'Rank by': 'Сортировать по', 'Min trades': 'Мин. сделок', 'Time bucket': 'Окно времени', 'Combine': 'Комбинировать',
  'Each part on its own': 'Каждая часть отдельно', 'All combinations · click a row to see its trades': 'Все комбинации · нажми строку, чтобы увидеть сделки', 'Not enough trades per combination yet.': 'Пока мало сделок на комбинацию.', 'Full setup': 'Весь сетап', 'Target + RR': 'Цель + RR',
  'No trades with setup codes yet. Open a trade and pick T / M / I / Target / RR in the Setup builder, or paste a code like T1+M2+I1+0.5+1:1/NQ 9:50.': 'Сделок с кодами сетапов пока нет. Открой сделку и выбери T / M / I / Target / RR или вставь код вроде T1+M2+I1+0.5+1:1/NQ 9:50.',
  'Make a card for the channel': 'Сделать карточку для канала', 'Daily P&L': 'P&L по дням', 'Takeaways': 'Выводы', 'Your takeaway': 'Твой вывод', 'What will you do differently next week?': 'Что изменишь на следующей неделе?', 'Rules': 'Правила', 'Mistakes': 'Ошибки',
  'Generated from your trades, setups, mistakes and journal for this period.': 'Собрано из твоих сделок, сетапов, ошибок и журнала за период.', 'From the Journal checklist.': 'Из чек-листа журнала.', 'Days with every rule kept': 'Дни со всеми правилами',
  'Avg P&L, rules kept': 'Средний P&L, правила соблюдены', 'Avg P&L, a rule broken': 'Средний P&L, правило нарушено', 'Tick your rules in the Journal and this shows how they paid off.': 'Отмечай правила в журнале — здесь будет видно, как они окупаются.',
  'No setup codes on this period’s trades.': 'У сделок этого периода нет кодов сетапов.', 'No trades in this period.': 'Нет сделок за период.', 'Trades': 'Сделки', 'vs previous': 'к прошлому',
  // accounts
  '+ Buy accounts': '+ Купить аккаунты', 'Buy accounts': 'Купить аккаунты', 'Simulator': 'Симулятор', 'Net': 'Итог', 'Payouts': 'Выплаты', 'Spent': 'Потрачено', 'Pass rate': 'Процент прохождения', 'Funded → paid': 'Funded → выплата', 'Cost per funded': 'Цена за funded',
  'Cash flow': 'Денежный поток', 'By firm': 'По фирмам', 'Firm': 'Фирма', 'Accts': 'Акк.', 'Pass': 'Прошёл', 'Paid': 'Выплачено', 'Paid out': 'Выплачено', 'Active': 'Активные', 'Room to liquidation': 'Запас до ликвидации',
  'Challenge balance': 'Баланс челленджа', 'Funded balance': 'Баланс funded', 'Breached': 'Пробит', 'Funded': 'Funded', 'Passed': 'Пройден', 'Blown': 'Слит', 'Failed': 'Провален', 'Challenge': 'Челлендж', 'Evaluation': 'Оценка', 'Instant funded': 'Мгновенный funded',
  '+ Payout': '+ Выплата', '+ Reset / fee': '+ Сброс / комиссия', 'Set payout rules → see when you can withdraw': 'Задай правила выплат → увидишь, когда можно выводить', 'Payout ready': 'Выплата доступна', 'Next payout': 'Следующая выплата', 'Edit rules': 'Изменить правила', 'Close rules': 'Скрыть правила',
  'Winning days': 'Прибыльные дни', 'Consistency': 'Консистентность', 'Buffer + profit': 'Буфер + прибыль', 'Min trading days': 'Мин. торговых дней', 'A day counts from $': 'День засчитывается от $', 'Profit needed $': 'Нужная прибыль $', 'Buffer to keep $': 'Буфер $', 'Consistency %': 'Консистентность %',
  'Withdraw up to %': 'Вывод до %', 'Max per payout $': 'Макс. за выплату $', 'Your split %': 'Твой сплит %', 'Templates are typical setups, not any firm’s official terms — check your firm’s current payout policy and adjust.': 'Шаблоны — типичные схемы, а не официальные условия фирм. Сверься с текущими правилами своей фирмы.',
  'No active accounts. Add a prop account to track target progress and drawdown.': 'Активных аккаунтов нет. Добавь проп-аккаунт, чтобы следить за целью и просадкой.', 'Log purchase costs and payouts with dates to see the curve.': 'Записывай покупки и выплаты с датами, чтобы увидеть кривую.',
  'Passed and blown accounts land here. Mark an account as Passed or Blown in its history.': 'Сюда попадают пройденные и слитые аккаунты. Отметь аккаунт как пройденный или слитый в его истории.', 'Phase': 'Фаза', 'Size': 'Размер', 'Bought': 'Куплен', 'Spent ': 'Потрачено ',
  // services
  'Economic calendar': 'Экономический календарь', 'This week': 'Эта неделя', 'Next week': 'Следующая неделя', 'New York time': 'Время Нью-Йорка', 'My time': 'Моё время', 'Search: CPI, FOMC, NFP…': 'Поиск: CPI, FOMC, NFP…', 'High': 'Высокая', 'Medium': 'Средняя', 'Low': 'Низкая', 'Holiday': 'Выходной',
  'Cur.': 'Вал.', 'Event': 'Событие', 'Forecast': 'Прогноз', 'All day': 'Весь день', 'Loading the calendar…': 'Загружаю календарь…', 'No events match these filters.': 'Нет событий под эти фильтры.', 'Next week’s calendar is usually published at the end of this week.': 'Календарь следующей недели обычно публикуют в конце текущей.',
  'The calendar feed is unavailable right now — try again in a few minutes.': 'Календарь сейчас недоступен — попробуй через пару минут.', 'Add a countdown in Planner': 'Добавить отсчёт в Планер',
  'Source: ForexFactory public calendar, refreshed every 30 minutes. Actual values aren’t in this feed — check your platform at release. ◷ adds the event to Planner → Countdown.': 'Источник: открытый календарь ForexFactory, обновление раз в 30 минут. Фактических значений тут нет — смотри в платформе в момент выхода. ◷ добавляет событие в Планер → Отсчёт.',
  // share
  'Card': 'Карточка', 'Background': 'Фон', 'Plain': 'Простой', 'Hide dollar amounts': 'Скрыть суммы в долларах', 'Download PNG': 'Скачать PNG', 'Copy image': 'Копировать картинку', 'Headline (optional)': 'Заголовок (необязательно)', '@handle or t.me/channel': '@ник или t.me/канал', 'Brand name': 'Название бренда',
  'Stats · pick up to 6': 'Статистика · до 6 пунктов', 'Square · post': 'Квадрат · пост', 'Story · 9:16': 'Сторис · 9:16', 'Wide · X / Telegram': 'Широкий · X / Telegram', '7 days': '7 дней', '30 days': '30 дней', 'This year': 'Этот год',
  'Copied — paste it into Telegram, X or Discord.': 'Скопировано — вставь в Telegram, X или Discord.', 'Copy isn’t supported here — use Download.': 'Копирование тут не поддерживается — скачай файл.',
  // planner
  'Tasks': 'Задачи', 'Matrix': 'Матрица', 'Goals': 'Цели', 'Focus': 'Фокус', 'Countdown': 'Отсчёт', 'Focus today': 'Фокус сегодня', 'Do now': 'Сделать сейчас', 'Next countdown': 'Ближайший отсчёт', 'add one in Countdown': 'добавь в «Отсчёт»',
  'Important': 'Важно', 'Urgent': 'Срочно', 'Overdue': 'Просрочено', 'Next 7 days': 'Ближайшие 7 дней', 'Later': 'Позже', 'No date': 'Без даты', 'No goal': 'Без цели', 'New task': 'Новая задача', 'Due date': 'Срок',
  'Add a task — try “Call broker tomorrow !”': 'Добавь задачу — например «Позвонить брокеру завтра !»', 'Add a task for this day': 'Задача на этот день', 'Nothing open. Add what you need to get done — start with today.': 'Открытых задач нет. Добавь, что нужно сделать — начни с сегодня.',
  'Schedule': 'Запланировать', 'Delegate': 'Делегировать', 'Drop': 'Отказаться', 'Important · urgent': 'Важно · срочно', 'Important · not urgent': 'Важно · не срочно', 'Urgent · not important': 'Срочно · не важно', 'Neither': 'Ни то, ни другое', 'important · urgent': 'важно · срочно',
  'Goal': 'Цель', 'Goal, e.g. $10k in payouts': 'Цель, напр. $10k выплат', 'Target (optional)': 'Цель (необязательно)', 'Unit ($, books, kg)': 'Единица ($, книги, кг)', 'Unit': 'Единица', 'Deadline': 'Дедлайн', 'Add goal': 'Добавить цель', 'Mark reached': 'Отметить достигнутой', 'Reopen': 'Вернуть',
  'Now at…': 'Сейчас…', 'no deadline': 'без дедлайна', 'due today': 'срок сегодня', 'No goals yet. Two or three for this quarter is plenty.': 'Целей пока нет. Двух-трёх на квартал достаточно.', 'goal deadline': 'дедлайн цели',
  'With a target, update the number as you go. Without one, progress comes from the tasks you link to it.': 'С числовой целью обновляй число по ходу. Без неё прогресс считается по привязанным задачам.',
  'Short break': 'Короткий перерыв', 'Long break': 'Длинный перерыв', 'focus': 'фокус', 'break': 'перерыв', 'No task': 'Без задачи', 'Task for this session': 'Задача на сессию', 'Time by task': 'Время по задачам', 'Focus · last 14 days': 'Фокус · последние 14 дней',
  'Pick a task before you start and its focus time adds up here.': 'Выбери задачу перед стартом — её время фокуса будет копиться здесь.', 'Keeps running when you switch pages — the time also shows in the browser tab. Every 4th break is a long one.': 'Таймер не останавливается при переходе между страницами, время видно во вкладке браузера. Каждый 4-й перерыв — длинный.',
  'Event, e.g. Payout request, NFP, flight home': 'Событие, напр. запрос выплаты, NFP, перелёт домой', 'Event date': 'Дата события', 'Event time': 'Время события', 'Add countdown': 'Добавить отсчёт', 'passed': 'прошло',
  'Add an event to count down to — payout dates, news, a trip.': 'Добавь событие для отсчёта — даты выплат, новости, поездку.', 'days': 'дн.', 'hours': 'ч', 'min': 'мин', 'sec': 'сек', 'Free day.': 'Свободный день.', 'countdown': 'отсчёт',
  // money
  'Expense': 'Расход', 'Income': 'Доход', 'Left this month': 'Осталось за месяц', 'Savings rate': 'Норма сбережений', 'Month pace': 'Темп месяца', 'Daily spending': 'Траты по дням', 'Budgets': 'Бюджеты', 'Insights': 'Выводы', 'Last 6 months': 'Последние 6 месяцев',
  'Entries': 'Записи', 'Recurring bills': 'Регулярные платежи', '+ Edit types': '+ Свои типы', 'New category': 'Новая категория', 'New expense type': 'Новый тип расхода', 'New income type': 'Новый тип дохода', 'Include trading': 'Учитывать трейдинг', 'trading': 'трейдинг',
  'Food': 'Еда', 'Transport': 'Транспорт', 'Bills': 'Счета', 'Health': 'Здоровье', 'Shopping': 'Покупки', 'Fun': 'Развлечения', 'Education': 'Образование', 'Family': 'Семья', 'Salary': 'Зарплата', 'Coaching': 'Менторство', 'Gift': 'Подарок', 'Prop fees': 'Проп-расходы',
  'of income kept': 'дохода сохранено', 'set budgets below': 'задай бюджеты ниже', 'limit': 'лимит', 'e.g. Rent': 'напр. Аренда', 'amount': 'сумма', 'rate': 'курс',
  'Log a few days of spending and this fills in.': 'Запиши траты за несколько дней — здесь появятся выводы.', 'Nothing logged this month. Add your first expense above — type an amount, tap a category, press Enter.': 'В этом месяце записей нет. Добавь первую трату выше — сумма, категория, Enter.',
  'How much you spent each day this month.': 'Сколько ты тратил каждый день месяца.', 'Set a monthly limit per category. The bar fills as you spend; it turns red past the limit.': 'Задай месячный лимит по категориям. Полоса заполняется по мере трат и краснеет после лимита.',
  'Plain-language read of this month compared with the one before.': 'Простыми словами: этот месяц против прошлого.', 'Income (solid with dots), spending (dashed) and what was left (thin).': 'Доход (сплошная с точками), траты (пунктир) и остаток (тонкая).',
  'Rent, subscriptions, phone — add them once, then tick each month when paid.': 'Аренда, подписки, телефон — добавь один раз и отмечай каждый месяц.', 'Set the dollar rate to bring in payouts and prop fees — they’re in USD.': 'Укажи курс доллара, чтобы подтянуть выплаты и проп-расходы — они в USD.',
  // habits
  'This week': 'Эта неделя', 'streak': 'серия', 'Best streak': 'Лучшая серия', 'days in a row': 'дней подряд', 'Trading on kept days': 'Трейдинг в дни с привычками', '16 weeks': '16 недель', 'New habit, e.g. Workout': 'Новая привычка, напр. Тренировка', 'Add habit': 'Добавить привычку',
  'habits checked': 'привычек отмечено', 'all done — nice': 'всё сделано — отлично', 'completion': 'выполнение', 'Tap a dot to check a day in or out. Dim days aren\'t scheduled for that habit.': 'Нажми на точку, чтобы отметить день. Тусклые дни не запланированы для этой привычки.',
  'No habits yet. Add one below or pick a suggestion — start with two or three, not ten.': 'Привычек пока нет. Добавь ниже или выбери из предложенных — начни с двух-трёх, а не десяти.',
  'Wrote a plan before the open': 'Написал план до открытия', 'Journaled after the session': 'Заполнил журнал после сессии', 'No trades outside my setups': 'Никаких сделок вне моих сетапов', 'Workout': 'Тренировка', 'Read 20 minutes': 'Читать 20 минут', 'Asleep by 23:00': 'Сон до 23:00', 'No phone first hour': 'Без телефона первый час',
  // look & data
  'All your money': 'Все твои деньги', 'this month': 'за месяц', 'since': 'с', 'Fix the total': 'Поправить сумму', 'Set how much you have': 'Указать, сколько у меня есть',
  'Type what you have across cash, cards and accounts today — growth is tracked from here.': 'Впиши, сколько у тебя сейчас наличными, на картах и счетах — рост будет считаться от этой суммы.',
  'What you have in total. Tell it once how much you have today — every income and expense you log moves it up or down from there, past months included, so you see the growth. Trading payouts and prop fees count too if linked. “Fix the total” re-syncs with reality any time; your entries stay as they are.': 'Сколько у тебя всего. Один раз укажи, сколько есть сегодня — каждый доход и расход двигает сумму вверх или вниз, в том числе в прошлых месяцах, так видно рост. Выплаты и оплаты пропов тоже учитываются, если трейдинг подключён. «Поправить сумму» сверяет с реальностью в любой момент, записи не меняются.',
  'Total': 'Всего', 'How much money you have now': 'Сколько у тебя денег сейчас',
  'The radio keeps cutting out — your connection may be too slow right now. Try Sounds, they work offline.': 'Радио постоянно прерывается — похоже, интернет сейчас слишком медленный. Включи Звуки, они работают без сети.', 'Tap play again to start the sound.': 'Нажми ещё раз, чтобы включить звук.', 'Connection is slow — switched to a lighter stream.': 'Интернет медленный — переключил на более лёгкий поток.',
  'Paste a Spotify link': 'Вставь ссылку на Spotify', 'That doesn’t look like a Spotify link.': 'Это не похоже на ссылку Spotify.', 'Full tracks play if you’re signed in to Spotify in this browser, otherwise 30-second previews.': 'Треки играют целиком, если ты вошёл в Spotify в этом браузере, иначе — 30-секундные отрывки.', 'Spotify · ambient for concentration': 'Spotify · эмбиент для концентрации', 'Spotify · chill beats': 'Spotify · спокойные биты', 'Spotify · calm piano': 'Spotify · спокойное пианино', 'Close Spotify': 'Закрыть Spotify', 'Spotify link': 'Ссылка на Spotify',
  'Paste a Yandex or Apple Music link': 'Вставь ссылку Яндекс Музыки или Apple Music', 'Yandex or Apple Music link': 'Ссылка Яндекс Музыки или Apple Music', 'Yandex Music · Apple Music': 'Яндекс Музыка · Apple Music', 'Paste a link to a track, album or playlist from music.yandex or music.apple.com.': 'Нужна ссылка на трек, альбом или плейлист с music.yandex или music.apple.com.', 'Signed in to Yandex Plus or Apple Music in this browser — full tracks; otherwise previews.': 'Если в этом браузере ты вошёл в Яндекс Плюс или Apple Music — треки целиком, иначе отрывки.',
  'Handbook — what each release means': 'Справочник — что значит каждая новость', 'Search: CPI, NFP, Fed…': 'Поиск: CPI, NFP, ФРС…', 'Search the handbook': 'Поиск по справочнику', 'top mover': 'двигает сильнее всего',
  'Typical reaction when the number comes out higher than forecast. Lower than forecast — usually the opposite. It’s a tendency, not a rule: what matters is the surprise versus what the market expected.': 'Типичная реакция, если цифра вышла выше прогноза. Ниже прогноза — обычно наоборот. Это тенденция, а не правило: важна неожиданность относительно ожиданий рынка.',
  'Actual': 'Факт', 'vs forecast': 'к прогнозу', 'above': 'выше', 'below': 'ниже', 'in line': 'в прогноз', 'How price reacted': 'Как реагировала цена', 'Past releases': 'Прошлые выходы', 'Date': 'Дата', 'chart →': 'график →',
  'Higher than forecast usually:': 'Выше прогноза обычно:', 'Gold': 'Золото', 'release': 'выход', '5-min candles · NY time': '5-мин свечи · время NY', '1-hour candles · NY time': 'часовые свечи · время NY', 'Loading prices…': 'Загружаю цены…', 'No data': 'Нет данных',
  'The price reaction appears here right after the release. Until then, pick an earlier release below.': 'Реакция цены появится сразу после выхода. А пока выбери прошлый выход ниже.',
  'No price data for this date (5-minute bars go back about 60 days, hourly — two years).': 'Нет цен на эту дату (5-минутки есть примерно за 60 дней, часовые — за два года).',
  'No earlier releases saved yet — the archive started in December 2026 and grows with every release.': 'Прошлых выходов пока нет — архив начат в декабре 2026 и пополняется с каждым выходом.',
  'No handbook note for this one yet. Low and medium events usually move the market only when the number is far from the forecast.': 'В справочнике пока нет этой новости. Слабые и средние новости обычно двигают рынок, только если цифра сильно отличается от прогноза.',
  'Actual values from Myfxbook right after release; prices from Yahoo Finance. Tap an event for its price reaction and past releases. ◷ adds it to Planner → Countdown.': 'Факт — с Myfxbook сразу после выхода, цены — Yahoo Finance. Нажми на событие, чтобы увидеть реакцию цены и прошлые выходы. ◷ добавляет его в Планер → Обратный отсчёт.',
  'Loading the history…': 'Загружаю историю…', 'History is unavailable right now.': 'История сейчас недоступна.', 'History of this number turns on once the free FRED key is added to the site settings.': 'История значений включится, когда в настройки сайта будет добавлен бесплатный ключ FRED.',
  'First-print values and release dates from FRED (St. Louis Fed). Moves: hourly bars from about 30 min before to 90 min after the release.': 'Значения в момент выхода и даты — FRED (ФРБ Сент-Луиса). Движения — по часовым барам примерно от 30 минут до и до 90 минут после выхода.',
  'Hold time, min': 'Время в сделке, мин', 'Result, R': 'Результат, R', 'MAE, R — went against you': 'MAE, R — сколько шло против', 'MFE, R — went in your favor': 'MFE, R — сколько шло в плюс', 'MAE vs result (R)': 'MAE и результат (R)', 'MFE vs result (R)': 'MFE и результат (R)',
  'entry / exit / stop, fees, hold time, tags, emotion': 'вход / выход / стоп, комиссии, время в сделке, теги, эмоции',
  'Market statistics · edgeful': 'Статистика рынка · edgeful', 'Ticker': 'Тикер', 'History': 'История', 'Report': 'Отчёт', 'Load': 'Загрузить', 'Pre-session pack': 'Пакет перед сессией', '+ Last days': '+ Последние дни', '− Hide last days': '− Скрыть дни',
  'Gap fill': 'Закрытие гэпа', 'Initial balance (60m)': 'Initial balance (60 мин)', 'Opening range breakout': 'Пробой диапазона открытия', 'Previous day range': 'Диапазон вчерашнего дня', 'Overnight range': 'Ночной диапазон', 'Gap fill by weekday': 'Гэп по дням недели', 'Green / red days by weekday': 'Зелёные / красные дни по дням недели',
  'Pick an instrument to load (one edgeful call, then cached for 12 hours).': 'Выбери инструмент (один запрос в edgeful, потом 12 часов из кэша).',
  'Recordings': 'Записи уроков', 'Library': 'Библиотека', 'homework to check': 'домашки на проверку', 'overdue homework': 'просроченные домашки', 'unread messages': 'непрочитанные сообщения', 'recordings not watched yet': 'записи ещё не просмотрены', 'All clear — nothing waiting for you.': 'Всё чисто — ничего не ждёт.',
  '+ Lesson recording': '+ Запись урока', '+ Lesson recording for this student': '+ Запись урока для этого ученика', 'New lesson recording': 'Новая запись урока', 'Edit recording': 'Изменить запись', 'For': 'Для кого', 'Play the recording': 'Смотреть запись',
  'Mark as watched': 'Отметить просмотренным', '✓ Watched': '✓ Просмотрено', 'Discuss this lesson': 'Обсудить урок', 'Hide discussion': 'Скрыть обсуждение', 'Homework from this lesson': 'Домашка по этому уроку', '+ Give homework from this lesson': '+ Дать домашку по этому уроку',
  'Recordings of your lessons with your mentor will appear here.': 'Здесь появятся записи твоих уроков с ментором.', 'No recordings for this student yet.': 'Для этого ученика записей пока нет.', 'No video link yet.': 'Ссылки на видео пока нет.', 'Open the recording ↗': 'Открыть запись ↗',
  'No recordings yet. Upload the call to YouTube (unlisted), Google Drive or Loom, then add the link here — the student gets it with chapters and notes.': 'Записей пока нет. Загрузи созвон на YouTube (по ссылке), Google Drive или Loom и добавь ссылку сюда — ученик получит её с таймкодами и заметками.',
  'Key takeaways, rules discussed, links…': 'Главные выводы, разобранные правила, ссылки…', 'Homework title': 'Название домашки', 'Jump to this moment': 'Перейти к этому моменту',
  'Steps': 'Шаги', 'Templates': 'Шаблоны', 'From lesson': 'По уроку', 'Steps — the student ticks them off as they go': 'Шаги — ученик отмечает их по ходу', 'Edit homework': 'Изменить домашку', 'Save changes': 'Сохранить изменения',
  'Ask about this': 'Спросить про это', 'Discussion': 'Обсуждение', 'Discussion with the student': 'Обсуждение с учеником', 'Show more': 'Показать ещё', 'Weekly review': 'Разбор недели', 'Backtest 20 setups': 'Бэктест 20 сетапов', 'Trade breakdown': 'Разбор сделок', 'Rules check': 'Проверка правил', 'Lesson recording': 'Запись урока',
  'Invites': 'Приглашения', 'Invite a student': 'Пригласить ученика', 'Invite code': 'Код приглашения', 'From your mentor': 'От твоего ментора', 'I have an invite': 'У меня есть приглашение', 'Uses': 'Использований', 'Valid': 'Действует',
  'Create invite and copy link': 'Создать и скопировать ссылку', 'Copy link': 'Скопировать ссылку', '✓ Copied': '✓ Скопировано', 'Revoke': 'Отозвать', 'No invites yet.': 'Приглашений пока нет.', 'anyone with the link': 'любой по ссылке', 'Code': 'Код', 'Used': 'Использовано', 'Valid until': 'Действует до', 'used': 'использовано', 'expired': 'истекло', 'revoked': 'отозвано', '2 days': '2 дня', '2 weeks': '2 недели', '2 months': '2 месяца', 'This account is blocked.': 'Этот аккаунт заблокирован.',
  'Sign-up is closed: only people with an invite can create an account. Send them the link — the code is filled in for them, and they’re assigned to the mentor you pick.': 'Регистрация закрыта: создать аккаунт можно только по приглашению. Отправь ученику ссылку — код подставится сам, и он сразу будет закреплён за выбранным ментором.',
  'Registration is by invitation only — enter the invite code from your mentor.': 'Регистрация только по приглашению — введи код от своего ментора.',
  'This invite code is not valid, already used or expired — ask your mentor for a new one.': 'Код приглашения неверный, уже использован или истёк — попроси у ментора новый.',
  'QTF Journal is private: accounts are created by invitation from a mentor.': 'QTF Journal закрытый: аккаунты создаются по приглашению ментора.',
  ' market': ' рынок',
  'Your week': 'Твоя неделя',
  'last 7 days vs the 7 before': 'последние 7 дней против 7 до них',
  'Copy report for Telegram': 'Скопировать отчёт для Telegram',
  'Talking points': 'О чём поговорить',
  'Flags': 'Флаги',
  'No red flags this week.': 'Красных флагов за неделю нет.',
  'Nothing open.': 'Ничего не открыто.',
  'open →': 'открыть →',
  'Summary': 'Итог',
  'Watch out': 'Обрати внимание',
  'Nothing to worry about this week.': 'На этой неделе всё в порядке.',
  'By plan': 'По плану',
  'Journal days': 'Дни в журнале',
  'Rules kept': 'Правила соблюдены',
  'Flags first': 'Сначала с флагами',
  'students with red flags': 'ученики с красными флагами',
  'What works and what doesn’t': 'Что работает, а что нет',
  '✓ Homework given': '✓ Домашка выдана',
  'Live': 'Реальные',
  'Live trading': 'Реальная торговля',
  'Backtest': 'Бэктест',
  'Backtest account': 'Бэктест-аккаунт',
  '— its trades don’t count in your main statistics, reports or Money': '— его сделки не входят в основную статистику, отчёты и Money',
  'Backtest accounts are for practice and replay (FX Replay, bar replay, sim). Their trades stay in your journal but don’t count in Dashboard, Analytics, reports or Money — switch to “Backtest” in Trades or Analytics to see them.': 'Бэктест-аккаунты — для практики и реплея (FX Replay, bar replay, симулятор). Их сделки остаются в журнале, но не входят в Дашборд, Аналитику, отчёты и Money — чтобы их увидеть, переключись на «Бэктест» в Сделках или Аналитике.',
  'No backtest accounts. Add one with “+ Buy accounts” → type Backtest, or mark any account as backtest in its settings.': 'Бэктест-аккаунтов нет. Добавь через «+ Купить аккаунты» → тип Бэктест или отметь любой аккаунт как бэктест в его настройках.',
  'Avg R': 'Средний R',
  'Compare sizes': 'Сравнить размеры',
  'EV / day': 'EV / день',
  'Funded → payout': 'Фандед → выплата',
  'Fee → 1st payout': 'Оплата → 1-я выплата',
  'Funded → first payout': 'Фандед → первая выплата',
  'Fee → first payout': 'Оплата → первая выплата',
  'EV per trading day': 'EV за торговый день',
  'Days to pass': 'Дней до прохождения',
  'Most money per attempt': 'Больше всего денег за попытку',
  'Fastest money (EV per day)': 'Быстрее всего деньги (EV в день)',
  'Quickest to the first payout': 'Быстрее всего до первой выплаты',
  'Most likely to get paid': 'Чаще всего получает выплату',
  'Lowest risk of ruin': 'Наименьший риск разорения',
  'Trade-off': 'Компромисс',
  'Fastest money (EV / day)': 'Быстрее всего деньги (EV / день)',
  'Quickest first payout': 'Быстрее первая выплата',
  'clear': 'сбросить',
  'Compare — tick 2–5 rows': 'Сравнить — отметь 2–5 строк',
  'Fee': 'Взнос',
  'Max DD': 'Макс. просадка',
  'Funded DD': 'Просадка фандеда',
  'Payout at': 'Выплата от',
  'Payout amount': 'Сумма выплаты',
  'Risk / trade': 'Риск / сделка',
  'Size ×': 'Размер ×',
  'Reset from current rules': 'Сбросить по текущим правилам',
  'Save all to leaderboard': 'Сохранить всё в лидерборд',
  'EV per attempt': 'EV за попытку',
  'EV per trading day — speed': 'EV за торговый день — скорость',
  'Gets paid, %': 'Получает выплату, %',
  'Days from fee to first payout': 'Дней от оплаты до первой выплаты',
  'Starts from your current rules, scaled to each size. Firms don’t scale everything evenly — edit the fee, drawdown and payout of each size to match your firm before running.': 'Берёт твои текущие правила и масштабирует под каждый размер. Фирмы масштабируют не всё пропорционально — перед запуском поправь взнос, просадку и выплату для каждого размера под свою фирму.',
  'Brightest cell = best in the row. Days and risk: lower is better; everything else: higher is better.': 'Самая яркая ячейка — лучшая в строке. Дни и риск: меньше лучше; остальное: больше лучше.',
  'trading days on the funded account': 'торговых дней на фандед-аккаунте',
  'nobody got paid': 'никто не получил выплату',
  'instant funding': 'мгновенное финансирование',
  'Out of 100 accounts': 'Из 100 аккаунтов',
  'Passed the challenge': 'Прошли челлендж',
  'Got at least one payout': 'Получили хотя бы одну выплату',
  'You pay': 'Ты платишь',
  'You get back': 'Ты получаешь',
  'Net on 100 accounts': 'Итог на 100 аккаунтов',
  'How long it takes': 'Сколько это занимает',
  '· trading days, average of paid accounts': '· торговые дни, среднее по аккаунтам с выплатой',
  'Funded → 1st payout': 'Фандед → 1-я выплата',
  'What one attempt ends with': 'Чем заканчивается одна попытка',
  'Nobody got paid in this simulation, so there is no cycle to show.': 'В этой симуляции никто не получил выплату — показывать нечего.',
  'EV per trading day vs sizing — speed of money': 'EV за торговый день от размера позиции — скорость денег',
  'Days from fee to first payout vs sizing — lower is faster': 'Дней от оплаты до выплаты от размера позиции — меньше значит быстрее',
  'EV / attempt': 'EV / попытка',
  'To payout': 'До выплаты',
  'Gets paid': 'Выплата',
  'small loss': 'небольшой минус',
  'Cycle': 'Цикл',
  'One account': 'Один аккаунт',
  'Several sizes': 'Несколько размеров',
  '▶ Simulate all sizes': '▶ Симулировать все размеры',
  'Details': 'Подробнее',
  '✓ Saved': '✓ Сохранено',
  'Scale risk with size': 'Масштабировать риск',
  'reset edits': 'сбросить правки',
  'Pick at least one size.': 'Выбери хотя бы один размер.',
  '+ size, $': '+ размер, $',
  'DLL 0 = no daily loss limit. Each size starts from the rules on the left, scaled. Firms don’t scale everything evenly — fix the fee, drawdown and payout of each size to match your firm.': 'DLL 0 = без дневного лимита. Каждый размер берёт правила слева и масштабирует их. Фирмы масштабируют не всё пропорционально — поправь взнос, просадку, DLL и выплату каждого размера под свою фирму.',
  'Funded DLL': 'DLL фандед',
  'Target 2': 'Цель 2',
  'Max DD 2': 'Макс. DD 2',
  'DLL 2': 'DLL 2',
  'Focus music': 'Музыка для фокуса', 'Keeps playing on every page': 'Играет на любой странице', 'Live radio': 'Живое радио', 'Sounds · work offline': 'Звуки · работают без интернета', 'Your YouTube': 'Свой YouTube',
  'Brown noise': 'Коричневый шум', 'deep, like a distant waterfall': 'глубокий, как далёкий водопад', 'Rain': 'Дождь', 'steady rain on a window': 'ровный дождь за окном', 'Pink noise': 'Розовый шум', 'softer than white noise': 'мягче белого шума',
  'chilled electronic': 'спокойная электроника', 'instrumental hip-hop': 'инструментальный хип-хоп', 'deep ambient': 'глубокий эмбиент', 'atmospheric, no beats': 'атмосферный, без битов', 'mid-tempo electronica': 'электроника, средний темп',
  'Paste a YouTube link': 'Вставь ссылку на YouTube', 'Play': 'Играть', 'Radio by SomaFM — free and listener-supported.': 'Радио — SomaFM, бесплатное, живёт на донатах слушателей.',
  'That doesn’t look like a YouTube video link.': 'Это не похоже на ссылку на видео YouTube.', 'This station is not answering — try another one.': 'Станция не отвечает — попробуй другую.', 'Could not start the radio — check your connection.': 'Радио не запустилось — проверь интернет.',
  'Play focus music': 'Включить музыку', 'Stop music': 'Выключить музыку', 'Choose music': 'Выбрать музыку', 'Stop YouTube': 'Остановить YouTube', 'YouTube link': 'Ссылка на YouTube',
  'Look': 'Оформление', 'Community choice': 'Выбор сообщества', 'Picked by the QTF team, free for everyone. Tap one to wear it.': 'Отобрано командой QTF, доступно всем. Нажми, чтобы поставить.', 'Your pictures': 'Твои картинки', 'Picture · tap to set the focal point': 'Картинка · нажми, чтобы задать фокус', 'Picture covers': 'Картинка занимает', 'Full page': 'Всю страницу', 'Behind the top': 'Только верх', 'Cards': 'Карточки',
  'Our own scenes, all drawn from dots. They move slowly and drift a little with your cursor.': 'Наши сцены, нарисованные точками. Медленно движутся и слегка смещаются за курсором.', 'Flow': 'Поток', 'Dust': 'Пыль', 'Terrain': 'Рельеф', 'Orbit': 'Орбита', 'Candles': 'Свечи', 'Horizon': 'Горизонт', 'Winter': 'Зима', 'Spring': 'Весна', 'Summer': 'Лето', 'Autumn': 'Осень',
  'Solid': 'Плотные', 'Glass': 'Стекло', 'Tint': 'Тонированные', 'Clear': 'Прозрачные', 'Window': 'Окно',
  'How see-through the cards are: left shows more background, right makes cards solid and text easiest to read.': 'Насколько прозрачны карточки: влево — больше фона, вправо — плотнее и текст читается легче.',
  'Preferences': 'Предпочтения', 'Time zone your entry times are in': 'Часовой пояс твоих записей', 'Font': 'Шрифт', 'Language': 'Язык', 'Risk rules — live alerts': 'Правила риска — живые предупреждения', 'My rules — daily checklist': 'Мои правила — ежедневный чек-лист', '+ Add rule': '+ Правило',
  'Max risk per trade $': 'Макс. риск на сделку $', 'Daily loss limit $': 'Дневной лимит убытка $', 'Max trades per day': 'Макс. сделок в день', 'Stop after N losses in a row': 'Стоп после N убытков подряд', 'Warn when room to liquidation ≤ %': 'Предупреждать при запасе до ликвидации ≤ %',
  'Demo data': 'Демо-данные', 'Load demo': 'Загрузить демо', 'Load sample trades and accounts to explore.': 'Загрузи пример сделок и аккаунтов, чтобы всё посмотреть.', 'Danger zone': 'Опасная зона', 'Wipe journal': 'Стереть журнал', 'Delete all trades, accounts and journal days.': 'Удалить все сделки, аккаунты и дни журнала.',
  'Backup & export': 'Бэкап и экспорт', 'Export CSV': 'Экспорт CSV', 'Backup JSON (with images)': 'Бэкап JSON (с картинками)', 'Commissions (round turn, per contract)': 'Комиссии (круг, за контракт)',
  'Default is New York — log times like “NQ 9:50” as exchange time. If you enter local times, pick your zone and analytics will convert to New York.': 'По умолчанию Нью-Йорк — записывай время как на бирже, «NQ 9:50». Если пишешь местное время, выбери свой пояс, аналитика переведёт в NY.',
  'The journal is stored only in your account, nothing is kept in this browser. Signing out clears it from the screen.': 'Журнал хранится только в твоём аккаунте, в браузере ничего не остаётся. При выходе он исчезает с экрана.',
  // guide
  'Getting started': 'С чего начать', 'Add a prop account': 'Добавь проп-аккаунт', 'Log your first trade': 'Запиши первую сделку', 'Set daily risk limits': 'Задай дневные лимиты риска', 'Write a day in the Journal': 'Заполни день в журнале', 'Make a share card': 'Сделай карточку', 'Log an expense': 'Запиши трату', 'Add a habit': 'Добавь привычку', 'Plan a task': 'Запланируй задачу',
  'Log a trade': 'Запись сделки', 'Prop accounts': 'Проп-аккаунты', 'Journal & rules': 'Журнал и правила', 'Analytics, Recap & Simulator': 'Аналитика, итоги и симулятор', 'Services · economic calendar': 'Сервисы · экономический календарь', 'Share cards': 'Карточки для соцсетей',
  // journal & mentoring (short)
  'Days journaled': 'Дней в журнале', 'Rules kept today': 'Правила соблюдены сегодня', 'Rule adherence': 'Соблюдение правил', 'Bias': 'Bias', 'Mood': 'Настроение',
  'Pre-session plan — bias, levels, which setups, max trades': 'План до сессии — bias, уровни, какие сетапы, макс. сделок', 'Post-session review — what happened, did I follow the plan': 'Разбор после сессии — что было, следовал ли плану', 'Lesson for tomorrow': 'Урок на завтра',
  'Students': 'Ученики', 'Homework': 'Домашки', 'Lessons': 'Уроки', 'Users & roles': 'Пользователи и роли', 'Search students…': 'Поиск учеников…', 'Chat with your mentor': 'Чат с ментором', 'Write a comment…': 'Напиши комментарий…', 'read-only': 'только чтение',
}

// sentences from the tooltips (help.js) and the guide
Object.assign(RU, {
  'Sum of all closed trades in the selected period, after commissions.': 'Сумма всех закрытых сделок за период, после комиссий.',
  'Profit still needed on the focus account to hit its evaluation target.': 'Сколько прибыли ещё нужно на основном аккаунте до цели челленджа.',
  'How far your balance can fall before the account hits its drawdown (liquidation) level.': 'Насколько может упасть баланс до уровня просадки (ликвидации).',
  'Share of trades that closed in profit.': 'Доля сделок, закрытых в плюс.',
  'Gross profit ÷ gross loss. Above 1 you make money; 1.5+ is solid, 2+ is strong.': 'Валовая прибыль ÷ валовый убыток. Выше 1 — зарабатываешь; 1.5+ хорошо, 2+ сильно.',
  'Average result per trade. Positive means each new trade is worth this much on average.': 'Средний результат на сделку. Плюс — каждая новая сделка в среднем стоит столько.',
  'Share of 600 simulated next-50-trade paths (resampled from your own trades) that hit the target before the floor.': 'Доля из 600 смоделированных путей на 50 сделок (из твоих же сделок), которые дошли до цели раньше дна.',
  'Share of simulated next-50-trade paths that never touch the drawdown floor.': 'Доля смоделированных путей на 50 сделок, которые ни разу не коснулись дна просадки.',
  'Largest peak-to-trough drop of your equity curve.': 'Самое большое падение кривой капитала от пика.',
  'Average daily return ÷ its volatility, annualized. Above 1 is good, above 2 is very good.': 'Средняя дневная доходность ÷ её волатильность, в годовом выражении. Выше 1 хорошо, выше 2 очень хорошо.',
  'Like Sharpe, but only penalizes downside days — upside volatility isn\'t treated as risk.': 'Как Шарп, но штрафует только убыточные дни — рост не считается риском.',
  'System Quality Number (Van Tharp): how reliably your R-multiples beat zero. Above 2 good, above 3 excellent.': 'System Quality Number (Ван Тарп): насколько стабильно твои R выше нуля. Выше 2 хорошо, выше 3 отлично.',
  'Fraction of capital the Kelly formula would risk per trade. Use half or less — prop drawdown limits are much tighter.': 'Доля капитала, которую формула Келли рисковала бы на сделку. Используй половину или меньше — лимиты просадки в пропах гораздо жёстче.',
  'Average winning trade ÷ average losing trade.': 'Средний выигрыш ÷ средний проигрыш.', 'Net profit ÷ max drawdown. How many times over your profit covers your worst dip.': 'Чистая прибыль ÷ макс. просадка. Во сколько раз прибыль перекрывает худшее падение.',
  'Share of trading days that ended in profit.': 'Доля торговых дней, закрытых в плюс.', 'Suggested max risk per trade so your worst losing streak can\'t blow the account\'s drawdown.': 'Рекомендуемый макс. риск на сделку, чтобы худшая серия убытков не слила аккаунт.',
  'Maximum Adverse Excursion: how far trades go against you before closing, on average.': 'Maximum Adverse Excursion: насколько в среднем сделка идёт против тебя до закрытия.',
  'Maximum Favorable Excursion: how far trades go in your favor at best, on average.': 'Maximum Favorable Excursion: насколько в среднем сделка максимум идёт в твою сторону.',
  'MFE ÷ MAE. Above 1 means price tends to move your way more than against you after entry.': 'MFE ÷ MAE. Выше 1 — после входа цена чаще идёт в твою сторону, чем против.',
  'On winning trades, the share of the best available move (MFE) you actually kept.': 'В плюсовых сделках — какую долю лучшего движения (MFE) ты реально забрал.',
  'Share of trades taken according to your written plan.': 'Доля сделок, взятых по твоему письменному плану.', 'Average result of trades that followed your plan.': 'Средний результат сделок по плану.', 'Average result of trades that broke your plan.': 'Средний результат сделок вне плана.',
  'What trading outside your plan made or cost in total.': 'Сколько всего принесла или стоила торговля вне плана.', 'Payouts received minus everything spent on evaluations, resets and fees.': 'Полученные выплаты минус всё потраченное на челленджи, сбросы и комиссии.',
  'Total withdrawn from funded accounts.': 'Всего выведено с funded-аккаунтов.', 'Evaluation fees, resets and activation fees.': 'Оплата челленджей, сбросов и активаций.', 'Share of finished evaluations you passed (blown ones count against).': 'Доля завершённых челленджей, которые ты прошёл (слитые идут в минус).',
  'Share of funded accounts that produced at least one payout.': 'Доля funded-аккаунтов, давших хотя бы одну выплату.', 'Everything spent ÷ number of funded accounts you got.': 'Всё потраченное ÷ число полученных funded-аккаунтов.',
  'Share of simulated attempts that hit the profit target before breaching a rule.': 'Доля смоделированных попыток, дошедших до цели раньше нарушения правил.', 'Share of simulated attempts that pass phase 1 and phase 2.': 'Доля смоделированных попыток, прошедших обе фазы.',
  'Of the funded accounts in the simulation, the share that reach at least one payout.': 'Доля funded-аккаунтов в симуляции, которые дошли хотя бы до одной выплаты.',
  'Expected money per evaluation bought: payouts × odds − fees. Positive means buying attempts pays over time.': 'Ожидаемые деньги на один купленный челлендж: выплаты × шанс − расходы. Плюс — покупка попыток окупается со временем.',
  'Average payouts per paid account minus what it cost to get one.': 'Средние выплаты на аккаунт с выплатой минус стоимость его получения.', 'Chance your bankroll runs out before evaluations start paying.': 'Шанс, что банкролл кончится раньше, чем челленджи начнут окупаться.',
  'Chance you spend the whole bankroll on attempts without a single payout.': 'Шанс потратить весь банкролл на попытки без единой выплаты.', 'Median bankroll after this many attempts, with the 10–90% range.': 'Медианный банкролл после стольких попыток, с диапазоном 10–90%.',
  'Share of simulated bankrolls that finish above where they started, and that double.': 'Доля смоделированных банкроллов, закончивших выше старта, и доля удвоившихся.',
  'Your equity so far, then 300 possible next-50-trade paths made by resampling your own results. Drag to turn, double-click to reset.': 'Твоя кривая капитала и 300 возможных путей на следующие 50 сделок, собранных из твоих же результатов. Тяни, чтобы вращать, двойной клик — сброс.',
  'Each dot is a trade: filled = win, hollow = loss. The shaded side is where your win rate drops the most.': 'Каждая точка — сделка: закрашенная = плюс, пустая = минус. Затенённая зона — где винрейт падает сильнее всего.',
  'Net P&L of trades entered in each 30-minute window.': 'Чистый P&L сделок, открытых в каждом 30-минутном окне.',
  'Compares your win rate with the win rate you need to break even at your average win/loss. The t-stat says how unlikely your edge is to be luck.': 'Сравнивает твой винрейт с винрейтом безубытка при твоём среднем выигрыше/проигрыше. t-стат показывает, насколько маловероятно, что эдж — удача.',
  'Checks your firm\'s payout conditions against trades since the last payout. Templates are typical setups — edit them to your firm\'s current rules.': 'Проверяет условия выплаты фирмы по сделкам с последней выплаты. Шаблоны — типичные схемы, поправь под текущие правила своей фирмы.',
  'Type and press Enter. “!” = important, “!!” = important + urgent, “today”, “tomorrow”, “fri” or “12/20” set the date.': 'Пиши и жми Enter. «!» — важно, «!!» — важно и срочно, «сегодня», «завтра», «fri» или «12/20» задают дату.',
  'Open tasks that are both important and urgent (top-left of the Eisenhower matrix).': 'Открытые задачи, которые и важны, и срочны (левый верхний угол матрицы Эйзенхауэра).',
  'Income minus expenses for the month.': 'Доходы минус расходы за месяц.', 'Share of this month\'s income you kept. 20%+ is a healthy habit.': 'Доля дохода месяца, которую ты сохранил. 20%+ — здоровая привычка.',
  'What you\'ll have spent by month end if you keep spending at today\'s daily average.': 'Сколько потратишь к концу месяца, если продолжишь тратить в нынешнем среднем темпе.',
  'Payouts from your funded accounts count as income; challenge purchases, resets and activation fees as expenses. They come from Accounts automatically — edit them there.': 'Выплаты с funded-аккаунтов идут в доход; покупки челленджей, сбросы и активации — в расход. Подтягиваются из «Аккаунтов» автоматически — редактируй там.',
  'Share of due check-ins you completed over the last 30 days.': 'Доля выполненных отметок за последние 30 дней.',
  'Average daily P&L on days you kept every habit vs days you missed one. Needs a few weeks of both to mean anything.': 'Средний P&L дня, когда все привычки выполнены, против дней с пропуском. Нужно несколько недель данных.',
  'Each dot is a day: bright = done, faint = missed, empty = not scheduled.': 'Каждая точка — день: яркая = сделано, тусклая = пропуск, пустая = не запланировано.',
  'Plain-language read of this month compared with the one before.': 'Простыми словами: этот месяц против прошлого.',
  'Trades → + Trade. The quick form asks only for what matters: instrument, Win/Loss and amount, time, account and setup.': 'Сделки → + Сделка. Быстрая форма спрашивает только главное: инструмент, плюс/минус и сумму, время, аккаунт и сетап.',
  'Time: type 950 → 09:50, or 2:05pm. Tap Today / Yesterday for the date.': 'Время: пиши 950 → 09:50 или 2:05pm. Дата — кнопки «Сегодня» / «Вчера».',
  'Setup codes like T1+M2 are your building blocks (theory + model). Pick up to two theories when they combine.': 'Коды вроде T1+M2 — твои строительные блоки (теория + модель). Можно выбрать до двух теорий, если они совмещаются.',
  'Paste a chart screenshot with Ctrl/⌘+V anywhere in the form. “+ More details” opens R, MAE/MFE, mistakes and notes — the form remembers which view you prefer.': 'Вставляй скриншот графика Ctrl/⌘+V в любом месте формы. «+ Больше деталей» открывает R, MAE/MFE, ошибки и заметки — форма запоминает твой выбор.',
  'Accounts → + Buy accounts: pick firm and size, set how many, done. Prices are remembered per firm/size.': 'Аккаунты → + Купить аккаунты: выбери фирму и размер, количество — готово. Цены запоминаются.',
  'On a card: “Passed → funded” archives the challenge and opens a separate funded account with the same rules (you’ll be asked about an activation fee).': 'На карточке «Passed → funded» отправляет челлендж в архив и открывает отдельный funded с теми же правилами (спросит про плату за активацию).',
  'Log every payout, reset and blown account from the card — Net, pass rate and cost per funded update by themselves.': 'Записывай каждую выплату, сброс и слив прямо с карточки — итог, процент прохождения и цена за funded считаются сами.',
  'Each trade belongs to one account, so challenge and funded P&L never mix.': 'Каждая сделка привязана к одному аккаунту, поэтому P&L челленджа и funded не смешиваются.',
  'Customize (top right) lets you add, remove, move and resize blocks. The layout is saved to your account.': '«Настроить» (справа вверху) — добавляй, убирай, двигай и меняй размер блоков. Раскладка сохраняется в аккаунте.',
  'Equity · next 50 replayed: your curve plus 300 possible futures made by reshuffling your own trades. Drag to turn it.': 'Эквити · следующие 50: твоя кривая и 300 возможных вариантов будущего из твоих же сделок. Тяни, чтобы вращать.',
  'Today checks your daily limits live once you set them in Data & settings → Risk rules.': 'Панель «Сегодня» проверяет дневные лимиты в реальном времени, когда они заданы в «Данные и настройки» → Правила риска.',
  'Every (i) explains what a number means — hover on desktop, tap on phone.': 'Каждая (i) объясняет цифру — наведи на компьютере, нажми на телефоне.',
  'Journal: write the plan before the session, tick your rules after it. Analytics then compares P&L on days you kept vs broke them.': 'Журнал: пиши план до сессии, отмечай правила после. Аналитика сравнит P&L в дни с соблюдением и нарушением.',
  'Data & settings → My rules is your checklist; Risk rules are hard limits (trades/day, daily loss, loss streak) that warn you live.': 'Данные и настройки → Мои правила — твой чек-лист; Правила риска — жёсткие лимиты (сделок в день, дневной убыток, серия убытков) с живыми предупреждениями.',
  'Trading → Services: the full week of economic news with forecast and previous values, filtered by currency and impact, in New York time or yours.': 'Трейдинг → Сервисы: вся неделя экономических новостей с прогнозом и предыдущим значением, фильтры по валюте и важности, время NY или твоё.',
  'Analytics: Sharpe, SQN, MAE/MFE and per-argument stats. Tag trades with entry arguments to see which ones carry your edge.': 'Аналитика: Шарп, SQN, MAE/MFE и статистика по аргументам. Помечай сделки аргументами, чтобы видеть, какие дают эдж.',
  'Analytics → Recap: your week or month vs the one before, setups, rules, mistakes and auto takeaways — plus a share card for the channel.': 'Аналитика → Итоги: неделя или месяц против прошлого, сетапы, правила, ошибки и автовыводы — плюс карточка для канала.',
  'Accounts → Simulator: enter a firm’s rules and it replays your real trades thousands of times — pass odds, EV per attempt, risk of ruin. Save results to the leaderboard to compare firms.': 'Аккаунты → Симулятор: введи правила фирмы — он прогонит твои реальные сделки тысячи раз: шанс прохождения, EV на попытку, риск разорения. Сохраняй в рейтинг, чтобы сравнивать фирмы.',
  'Share: choose P&L, Stats or All-time payouts, the period, the format (post, story, wide) and a background.': 'Поделиться: выбери P&L, статистику или все выплаты, период, формат (пост, сторис, широкий) и фон.',
  '“Hide dollar amounts” swaps money for R, win rate and counts — good for public channels.': '«Скрыть суммы» заменяет деньги на R, винрейт и количество — удобно для публичных каналов.',
  'Share sends it straight to apps on your phone; on desktop use Download or Copy image and paste into Telegram/X/Discord.': 'На телефоне «Поделиться» сразу отправляет в приложения; на компьютере — скачай или скопируй и вставь в Telegram/X/Discord.',
  'Life → Planner holds tasks, a calendar, the Eisenhower matrix, goals, a focus timer and countdowns in one place.': 'Жизнь → Планер: задачи, календарь, матрица Эйзенхауэра, цели, фокус-таймер и отсчёты в одном месте.',
  'Quick add understands shortcuts: “!” important, “!!” important + urgent, “today”, “tomorrow”, a weekday like “fri”, or a date like “12/20”.': 'Быстрое добавление понимает сокращения: «!» важно, «!!» важно и срочно, «сегодня», «завтра», день недели вроде «fri» или дату «12/20».',
  'Matrix: drag tasks between quadrants (or use the small menu on phone). Spend most of your time in “Schedule” — important, not urgent.': 'Матрица: перетаскивай задачи между квадрантами (на телефоне — через меню). Больше всего времени проводи в «Запланировать» — важно, не срочно.',
  'Goals: give a target (e.g. 10000 $) and update the number, or leave it empty and link tasks — progress comes from tasks done.': 'Цели: задай число (напр. 10000 $) и обновляй его или оставь пустым и привяжи задачи — прогресс посчитается по ним.',
  'Focus: 25/5 by default, every 4th break is long. Pick a task first so its time adds up. The timer keeps running while you use the rest of the app.': 'Фокус: по умолчанию 25/5, каждый 4-й перерыв длинный. Выбери задачу, чтобы время копилось. Таймер идёт, пока ты пользуешься остальным приложением.',
  'Type an amount, tap a category, press Enter — that’s one expense. Switch to Income for payouts and salary. “+ Edit types” adds or removes your own categories.': 'Сумма, категория, Enter — вот и трата. Переключись на «Доход» для выплат и зарплаты. «+ Свои типы» добавляет и убирает категории.',
  'Insights compares the month with the last one: what grew, your biggest category and expense, weekends vs weekdays, and a 6-month trend.': '«Выводы» сравнивают месяц с прошлым: что выросло, главная категория и трата, выходные против будней и тренд за 6 месяцев.',
  'Budgets: set a monthly limit per category; Month pace tells you where you’ll land at today’s spending rate.': 'Бюджеты: месячный лимит по категориям; «Темп месяца» показывает, куда придёшь при нынешних тратах.',
  'Recurring bills: add rent and subscriptions once, tick them off each month.': 'Регулярные платежи: добавь аренду и подписки один раз и отмечай каждый месяц.',
  'Money and Habits are private — mentors never see them.': '«Деньги» и «Привычки» приватны — менторы их не видят.',
  'Add a habit and choose which weekdays it’s due. Tap the dots to check days in or out.': 'Добавь привычку и выбери дни недели. Нажимай на точки, чтобы отмечать дни.',
  'Streaks count only scheduled days. “Trading on kept days” compares your P&L on days you kept every habit vs days you didn’t.': 'Серии считают только запланированные дни. «Трейдинг в дни с привычками» сравнивает P&L в дни, когда всё выполнено, и когда нет.',
  'Data & settings → Look: background scenes (incl. seasons) or your own picture, Dim, Grain, Readability (card transparency) and card style.': 'Данные и настройки → Оформление: фоновые сцены (и времена года) или своя картинка, затемнение, зерно, читаемость (прозрачность карточек) и стиль карточек.',
})

const plural = (n, one, few, many) => { const a = Math.abs(n) % 100, b = a % 10; return a > 10 && a < 20 ? many : b > 1 && b < 5 ? few : b === 1 ? one : many }
const PATTERNS = [
  [/^Save all (\d+)$/, (m, n) => `Сохранить все ${n}`], [/^Press ▶ to simulate (\d+) sizes? at once\.$/, (m, n) => `Нажми ▶, чтобы симулировать ${n} размера сразу.`],
  [/^Compare (\d+)$/, (m, n) => `Сравнить ${n}`], [/^Compare · (\d+)$/, (m, n) => `Сравнение · ${n}`], [/^Compare sizes of (.+)$/, (m, n) => `Сравнить размеры: ${n === 'this account type' ? 'этот тип аккаунта' : n}`],
  [/^▶ Simulate (\d+) sizes$/, (m, n) => `▶ Симулировать ${n} размеров`], [/^then every (.+)d$/, (m, n) => `дальше каждые ${n} дн.`], [/^median (\d+)d · full cycle in trading days$/, (m, n) => `медиана ${n} дн. · полный цикл в торговых днях`],
  [/^≈(.+) \/ month per account · attempt lasts (\d+)d$/, (m, a, b) => `≈${a} / месяц на аккаунт · попытка длится ${b} дн.`], [/^(.+) of attempts pass$/, (m, a) => `${a} попыток проходят`],
  [/^(\d+) days from fee to money$/, (m, n) => `${n} дней от оплаты до денег`], [/^(.+) of attempts get paid$/, (m, a) => `${a} попыток получают выплату`], [/^(.+) per attempt$/, (m, a) => `${a} за попытку`],
  [/^↻ Recalculate (\d+) older runs? \(adds payout timing\)$/, (m, n) => `↻ Пересчитать старые прогоны (${n}) — добавит время до выплаты`],
  [/^Backtest · (\d+)$/, (m, n) => `Бэктест · ${n}`],
  [/^Result, (R|\$)$/, (m, u) => `Результат, ${u}`], [/^What works for (.+) and what doesn’t$/, (m, n) => `Что работает у ${n}, а что нет`], [/^Homework on “(.+)”$/, (m, x) => `Домашка на «${x}»`],
  [/^(\d+) trades · in (R|\$) · average (.+)$/, (m, n, u, a) => `${n} сделок · в ${u} · в среднем ${a}`], [/^(\d+) open · (\d+) done this week $/, (m, a, b) => `${a} открыто · ${b} сделано за неделю `],
  [/^Insights appear after (\d+) more trades?.*$/, (m, n) => `Инсайты появятся ещё через ${n} сделок — нужно достаточно истории, чтобы выводы были честными.`],
  [/^Nothing stands out yet.*$/, () => 'Пока ничего не выделяется — результаты ровные по времени, сетапам и дням. Продолжай вести журнал.'],
  [/^Type the dollar rate — without it trading payouts can’t be counted in (.+)\.$/, (m, c) => `Укажи курс доллара — без него выплаты нельзя посчитать в ${c}.`],
  [/^Recordings · (\d+) new$/, (m, n) => `Записи уроков · ${n} новых`], [/^Recordings · (\d+)$/, (m, n) => `Записи уроков · ${n}`], [/^Library · (.+)$/, (m, n) => `Библиотека · ${n}`],
  [/^Attach trades from your journal( · (\d+) picked)?$/, (m, a, n) => `Прикрепить сделки из журнала${n ? ` · выбрано ${n}` : ''}`], [/^Trades attached · (\d+)$/, (m, n) => `Прикреплено сделок · ${n}`],
  [/^Steps done: (\d+)\/(\d+)$/, (m, a, b) => `Шагов выполнено: ${a}/${b}`], [/^(\d+)\/(\d+) watched$/, (m, a, b) => `${a}/${b} посмотрели`], [/^Share with (\d+|…) students?$/, (m, n) => `Отправить ученикам: ${n}`],
  [/^The number over the last (\d+) releases( · fcst = forecast for this one)?$/, (m, n, f) => `Значение за последние ${n} выходов${f ? ' · fcst = прогноз на этот выход' : ''}`],
  [/^How (.+) moved in the hour after each release$/, (m, a) => `Как двигался ${a === 'Gold' ? 'золото' : a} в течение часа после каждого выхода`],
  [/^Number (rose|fell) vs previous \((\d+)×\)$/, (m, d, n) => `Значение ${d === 'rose' ? 'выросло' : 'снизилось'} к прошлому (${n}×)`],
  [/^(.+) up (\d+|—)% of times$/, (m, a, p) => `${a === 'Gold' ? 'Золото' : a} росло в ${p}% случаев`],
  [/^avg (.+)$/, (m, v) => `в среднем ${v}`],
  [/^(\d+) trades?$/, (m, n) => `${n} ${plural(+n, 'сделка', 'сделки', 'сделок')}`],
  [/^(\d+) of (\d+) trades$/, (m, a, b) => `${a} из ${b} сделок`],
  [/^(\d+) of (\d+)$/, (m, a, b) => `${a} из ${b}`],
  [/^(\d+) open$/, (m, n) => `${n} откр.`], [/^(\d+) active$/, (m, n) => `${n} активн.`], [/^(\d+) reached$/, (m, n) => `${n} достигнуто`],
  [/^(\d+) entries$/, (m, n) => `${n} ${plural(+n, 'запись', 'записи', 'записей')}`], [/^(\d+) sessions$/, (m, n) => `${n} ${plural(+n, 'сессия', 'сессии', 'сессий')}`],
  [/^(\d+) min$/, (m, n) => `${n} мин`], [/^(\d+) days$/, (m, n) => `${n} ${plural(+n, 'день', 'дня', 'дней')}`], [/^(\d+) days left$/, (m, n) => `осталось ${n} ${plural(+n, 'день', 'дня', 'дней')}`],
  [/^(\d+) days over$/, (m, n) => `просрочено на ${n} ${plural(+n, 'день', 'дня', 'дней')}`], [/^(\d+) events?$/, (m, n) => `${n} ${plural(+n, 'событие', 'события', 'событий')}`],
  [/^in (\d+) min$/, (m, n) => `через ${n} мин`], [/^in (\d+)h (\d+)m$/, (m, h, mm) => `через ${h} ч ${mm} мин`], [/^in (\d+)d$/, (m, d) => `через ${d} дн.`],
  [/^in (\d+) days$/, (m, n) => `через ${n} ${plural(+n, 'день', 'дня', 'дней')}`], [/^(\d+) days ago$/, (m, n) => `${n} ${plural(+n, 'день', 'дня', 'дней')} назад`],
  [/^(\d+) done · (\d+) left$/, (m, a, b) => `${a} сделано · ${b} осталось`], [/^(\d+) overdue$/, (m, n) => `${n} просрочено`], [/^nothing overdue$/, () => 'просрочек нет'],
  [/^(\d+) of (\d+) days green$/, (m, a, b) => `${a} из ${b} дней в плюсе`], [/^· (\d+) of (\d+) days green$/, (m, a, b) => `· ${a} из ${b} дней в плюсе`],
  [/^rules (\d+) of (\d+) kept$/, (m, a, b) => `правил соблюдено: ${a} из ${b}`], [/^was (.+)$/, (m, v) => `было ${v}`], [/^best (.+)$/, (m, v) => `лучший ${v}`],
  [/^Week (\d+) · (.+)$/, (m, w, r) => `Неделя ${w} · ${r}`], [/^(\d+) trades · (\d+)%$/, (m, a, b) => `${a} сделок · ${b}%`],
]
const PREFIX = [['Delete ', 'Удалить '], ['Remove ', 'Убрать '], ['Remove category ', 'Убрать категорию '], ['Move ', 'Переместить '], ['Focus on ', 'Фокус на '], ['Progress for ', 'Прогресс: '],
  ['Remind me: ', 'Напомнить: '], ['Mark paid: ', 'Отметить оплату: '], ['Paid: ', 'Оплачено: '], ['Add to ', 'Добавить в '], ['Rule ', 'Правило '], ['Done: ', 'Готово: '], ['Undo: ', 'Вернуть: ']]


// fragments that sit next to numbers in the same line (React renders them as separate text nodes)
Object.assign(RU, {
  'Dash': 'Дашборд', 'trades': 'сделок', 'trade': 'сделка', 'trades ·': 'сделок ·', 'trades)': 'сделок)', 'trades.': 'сделок.', 'entries': 'записей', 'a day': 'в день', 'a day vs': 'в день против', 'days': 'дн.', 'days left': 'дн. осталось', 'days over': 'дн. просрочено',
  'traded': 'наторговано', 'since funded': 'с момента funded', 'left': 'осталось', 'Active ·': 'Активные ·', 'History ·': 'История ·', 'Payouts & purchases ·': 'Выплаты и покупки ·', '/ target': '/ цель', 'target': 'цель',
  'is your biggest category:': '— главная категория:', 'Largest single expense:': 'Самая крупная трата:', 'Spending is': 'Траты', 'Income is': 'Доход', 'vs last month (': 'к прошлому месяцу (', 'vs last month.': 'к прошлому месяцу.', 'vs last month).': 'к прошлому месяцу).',
  'Grew the most:': 'Сильнее всего выросло:', 'On weekends you spend': 'В выходные ты тратишь', 'on weekdays.': 'в будни.', 'You kept': 'Ты сохранил', 'You overspent by': 'Перерасход', 'of income': 'дохода', 'more than you earned': 'больше, чем заработал', 'Trading this month:': 'Трейдинг в этом месяце:',
  'payouts −': 'выплаты −', 'prop fees)': 'проп-расходы)', 'Unpaid this month:': 'Не оплачено в этом месяце:', 'Dim ·': 'Затемнение ·', 'Grain ·': 'Зерно ·', 'Readability ·': 'Читаемость ·', 'auto': 'авто', 'reset': 'сброс',
  'Wearing ✓': 'Выбрана ✓', 'Picture': 'Картинка', 'JPG or PNG, up to 5. Private to you — stored in your account. Tap one to wear it.': 'JPG или PNG, до 5 штук. Видишь только ты — хранятся в твоём аккаунте. Нажми, чтобы поставить.',
  'no costs logged': 'расходы не записаны', 'payouts · avg': 'выплат · в среднем', 'accounts bought': 'куплено аккаунтов', 'passed ·': 'пройдено ·', 'blown in eval': 'слито на челлендже', 'funded got paid': 'funded с выплатой', 'active ·': 'активных ·', 'blown': 'слито',
  'avg win / avg loss': 'ср. выигрыш / ср. убыток', 'net P&L / max drawdown': 'чистый P&L / макс. просадка', 'penalizes downside days only': 'штрафует только убыточные дни', 'how far trades go against you': 'насколько сделки идут против тебя', 'how far trades go in your favor': 'насколько сделки идут в твою сторону',
  'share of MFE you keep': 'доля MFE, которую забираешь', 'MFE / MAE, > 1 means entry edge': 'MFE / MAE, > 1 значит эдж на входе', 'what deviating from the plan cost or made': 'сколько стоило или принесло отклонение от плана', 'trading days': 'торговых дней',
  'N capped at 100 · > 2 good, > 3 excellent': 'N ограничено 100 · > 2 хорошо, > 3 отлично', 'by plan ·': 'по плану ·', 'off plan': 'вне плана', '% win · PF': '% плюс · PF', '% win': '% плюс',
  'With your average win / loss of': 'При твоём среднем выигрыше / проигрыше', 'you need': 'нужно', 'winners to break even. You’re': 'прибыльных сделок для безубытка. Ты', "winners to break even. You're": 'прибыльных сделок для безубытка. Ты', 'above it.': 'выше.', 'below it.': 'ниже.',
  'avg': 'в среднем', '≥ 2 ≈ not luck': '≥ 2 ≈ не удача', 'proven with': 'доказано на', 'break-even': 'безубыток', 'you': 'ты',
  'Funded rules used:': 'Правила funded:', 'How it adds up:': 'Как складывается:', 'per funded account': 'за funded-аккаунт', 'per paid account': 'за аккаунт с выплатой', 'per attempt': 'за попытку',
  'already in your journal — skipped': 'уже есть в журнале — пропущено', 'new': 'новых', 'with an unknown symbol → “Other”': 'с неизвестным символом → «Other»', 'fill(s) still open — not imported': 'исполнений ещё открыто — не импортировано',
  'Times are shown in your journal zone (': 'Время показано в зоне журнала (', '). Setups, R and notes can be added afterwards.': '). Сетапы, R и заметки можно добавить потом.', 'Import': 'Импорт',
  'Plays ·': 'Сетапы ·', 'min this week': 'мин за неделю', 'done ·': 'сделано ·', 'left ·': 'осталось ·', 'last payout': 'последняя выплата', 'Last payout': 'Последняя выплата', 'available to request': 'можно запросить', 'profit since last payout': 'прибыли с последней выплаты',
  'above start · buffer': 'выше старта · буфер', 'nothing above the buffer yet': 'выше буфера пока ничего', '→ you get': '→ ты получишь', 'days of $': 'дней от $', 'trading day': 'торговый день',
  'Best setup:': 'Лучший сетап:', 'Weakest:': 'Самый слабый:', 'Best window': 'Лучшее окно', 'Biggest leak: “': 'Главная утечка: «', '” cost': '» стоила', 'Trades taken after two losses in a row:': 'Сделки после двух убытков подряд:', 'Days with every rule kept:': 'Дни со всеми правилами:',
  'on average vs': 'в среднем против', 'when a rule broke.': 'когда правило нарушено.', '. A hard stop after 2 losses would have saved that.': '. Жёсткий стоп после 2 убытков сэкономил бы это.', '. Take it only with every rule in place, or pause it.': '. Бери его только при всех правилах или поставь на паузу.',
  '— change it on the Recap page.': '— меняется на странице «Итоги».', 'Recap': 'Итоги', 'Plain': 'Простой', 'P&L': 'P&L', 'Payouts & purchases': 'Выплаты и покупки', 'won': 'плюс', 'lost': 'минус', 'Past': 'После', 'Before': 'До', 'Floor': 'Дно', 'middle': 'середина',
  'active': 'активных', 'sessions': 'сессий', 'reached': 'достигнуто', 'open': 'откр.', 'done': 'сделано', '% of spending.': '% трат.', 'on': '·', 'payouts': 'выплат', 'days in a row': 'дней подряд',
  'Days': 'Дни', 'Rules': 'Правила', '⚙ Commissions': '⚙ Комиссии', 'Moved': 'Переехало', 'Remove rule': 'Убрать правило', 'Rule': 'Правило',
  'Shown as a bar on Dashboard, Trades and Journal, and as warnings when you log a trade. 0 = off.': 'Показываются полосой на Дашборде, в Сделках и Журнале и как предупреждения при записи сделки. 0 = выкл.',
  'Ticked in the Journal each day; analytics shows how P&L differs on days you kept every rule.': 'Отмечаются в журнале каждый день; аналитика показывает, как меняется P&L в дни со всеми правилами.',
  'Used to turn gross into net P&L — in the trade form and when importing gross reports. Enter your broker / firm rates.': 'Нужны, чтобы считать чистый P&L — в форме сделки и при импорте отчётов до комиссий. Укажи ставки брокера / фирмы.',
  'Commissions are now in Trades (⚙ Commissions), risk limits and the daily checklist in Journal → Rules, setup building blocks in Playbook.': 'Комиссии теперь в Сделках (⚙ Комиссии), лимиты риска и чек-лист — в Журнал → Правила, строительные блоки сетапов — в Плейбуке.',
  'Download a copy of everything — trades, accounts, journal days and certificates — to keep on your computer.': 'Скачай копию всего — сделок, аккаунтов, дней журнала и сертификатов — и храни у себя.',
  'Set your daily risk rules in': 'Задай дневные правила риска в', 'Journal → Rules': 'Журнал → Правила', 'to get live alerts here.': ', чтобы видеть здесь живые предупреждения.', 'Import': 'Импорт', 'Language': 'Язык',
  'No daily limits yet. Set max trades, daily loss and loss streak in Journal → Rules — this panel checks them live.': 'Дневных лимитов пока нет. Задай макс. сделок, дневной убыток и серию убытков в Журнал → Правила — панель проверяет их в реальном времени.',
  'Today checks your daily limits live once you set them in Journal → Rules.': 'Панель «Сегодня» проверяет дневные лимиты в реальном времени, когда они заданы в Журнал → Правила.',
  'Journal → Rules: “My rules” is your daily checklist; risk rules are hard limits (trades/day, daily loss, loss streak) that warn you live. Commissions live in Trades → ⚙ Commissions.': 'Журнал → Правила: «Мои правила» — ежедневный чек-лист; правила риска — жёсткие лимиты (сделок в день, дневной убыток, серия убытков) с живыми предупреждениями. Комиссии — в Сделки → ⚙ Комиссии.',
  'Middle of 300 replays:': 'Середина из 300 симуляций:', 'over the next 50 trades.': 'на следующих 50 сделках.', 'Equity · next 50 trades replayed': 'Эквити · следующие 50 сделок',
})
const PATTERNS2 = [
  [/^Amount, (.+)$/, (m, c) => `Сумма, ${c}`],
  [/^Best setup: (.+) — (.+) over (\d+) trades\.$/, (m, a, b, n) => `Лучший сетап: ${a} — ${b} за ${n} ${plural(+n, 'сделку', 'сделки', 'сделок')}.`],
  [/^Weakest: (.+) — (.+)\. Take it only with every rule in place, or pause it\.$/, (m, a, b) => `Самый слабый: ${a} — ${b}. Бери его только при всех правилах или поставь на паузу.`],
  [/^Net (.+) vs (.+) the (week|month) before; win rate (\d+)% \(([+-]?\d+) pts\)\.$/, (m, a, b, k, w, d) => `Итог ${a} против ${b} за прошлый ${k === 'week' ? 'неделю' : 'месяц'}; винрейт ${w}% (${d} п.)`],
  [/^Best window (\S+) NY \((.+?)\)(?:; worst (\S+) \((.+)\))?\.$/, (m, a, b, c, d) => `Лучшее окно ${a} NY (${b})${c ? `; худшее ${c} (${d})` : ''}.`],
  [/^Biggest leak: “(.+)” cost (.+)\.$/, (m, a, b) => `Главная утечка: «${a}» стоила ${b}.`],
  [/^Trades taken after two losses in a row: (\d+), (.+)\. A hard stop after 2 losses would have saved that\.$/, (m, n, v) => `Сделок после двух убытков подряд: ${n}, ${v}. Жёсткий стоп после 2 убытков сэкономил бы это.`],
  [/^Days with every rule kept: (.+) on average vs (.+) when a rule broke\.$/, (m, a, b) => `Дни со всеми правилами: в среднем ${a} против ${b}, когда правило нарушено.`],
  [/^No trades in this period\.$/, () => 'Нет сделок за период.'],
  [/^(\d+) new$/, (m, n) => `${n} новых`], [/^Import (\d+) trades?$/, (m, n) => `Импортировать ${n} ${plural(+n, 'сделку', 'сделки', 'сделок')}`],
  [/^(\d+) of (\d+) days of \$(.+)\+$/, (m, a, b, c) => `${a} из ${b} дней от $${c}`], [/^~(\d+) trading days?$/, (m, n) => `~${n} ${plural(+n, 'торговый день', 'торговых дня', 'торговых дней')}`],
  [/^(\d+) trades · (\d+)%$/, (m, a, b) => `${a} ${plural(+a, 'сделка', 'сделки', 'сделок')} · ${b}%`],
  [/^Active · (\d+)$/, (m, n) => `Активные · ${n}`], [/^History · (\d+)$/, (m, n) => `История · ${n}`], [/^Payouts & purchases · (\d+)$/, (m, n) => `Выплаты и покупки · ${n}`], [/^Plays · (\d+)$/, (m, n) => `Сетапы · ${n}`],
  [/^(\d+) trades? with setups · (\d+) combinations?$/, (m, a, b) => `${a} сделок с сетапами · ${b} комбинаций`],
]
PATTERNS2.forEach(p => PATTERNS.push(p))

let lang = 'en', obs = null
const orig = new WeakMap(), origAttr = new WeakMap(), touched = new Set()
export function tr(s) {
  if (lang !== 'ru' || !s) return s
  const lead = s.match(/^\s*/)[0], tail = s.match(/\s*$/)[0], k = s.trim()
  if (!k) return s
  if (RU[k] != null) return lead + RU[k] + tail
  for (const [re, f] of PATTERNS) { const m = k.match(re); if (m) return lead + f(...m) + tail }
  return s
}
const trAttr = s => { if (lang !== 'ru' || !s) return s; const t = tr(s); if (t !== s) return t; const p = PREFIX.slice().sort((a, b) => b[0].length - a[0].length).find(([en]) => s.startsWith(en)); return p ? p[1] + (tr(s.slice(p[0].length))) : s }
const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'CODE'])
function fixText(n) {
  const p = n.parentNode; if (!p || SKIP.has(p.nodeName) || p.closest?.('[data-noi18n],[contenteditable]')) return
  const v = n.nodeValue, t = tr(v); if (t !== v) { orig.set(n, v); touched.add(n); n.nodeValue = t; if (touched.size > 6000) for (const x of touched) if (!x.isConnected) touched.delete(x) }
}
function fixEl(el) {
  for (const a of ['placeholder', 'title', 'aria-label']) { const v = el.getAttribute?.(a); if (v) { const t = trAttr(v); if (t !== v) { const o = origAttr.get(el) || {}; o[a] = v; origAttr.set(el, o); touched.add(el); el.setAttribute(a, t) } } }
  if (el.nodeName === 'OPTION' && el.firstChild) fixText(el.firstChild)
}
function walk(root) {
  if (root.nodeType === 3) return fixText(root)
  if (root.nodeType !== 1) return
  fixEl(root)
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT)
  for (let n = w.nextNode(); n; n = w.nextNode()) n.nodeType === 3 ? fixText(n) : fixEl(n)
}

// dates: 'en-US' formatting becomes Russian; ISO keys ('en-CA') stay as they are
const EN_MONTHS = [...MONTHS], RU_MONTHS = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь']
const D = Date.prototype, native = { d: D.toLocaleDateString, s: D.toLocaleString, t: D.toLocaleTimeString }
function patchDates(on) {
  for (const [k, f] of [['toLocaleDateString', native.d], ['toLocaleString', native.s], ['toLocaleTimeString', native.t]])
    D[k] = on ? function (loc, o) { return f.call(this, loc === 'en-US' ? 'ru-RU' : loc, o) } : f
}

export function setLang(next) {
  const prev = lang; lang = next === 'ru' ? 'ru' : 'en'
  document.documentElement.lang = lang
  MONTHS.splice(0, 12, ...(lang === 'ru' ? RU_MONTHS : EN_MONTHS))
  patchDates(lang === 'ru')
  if (lang === 'ru') {
    if (!obs) {
      obs = new MutationObserver(list => { for (const m of list) {
        if (m.type === 'characterData') fixText(m.target)
        else if (m.type === 'attributes') fixEl(m.target)
        else m.addedNodes.forEach(walk)
      } })
      obs.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'title', 'aria-label'] })
    }
    walk(document.body)
  } else if (prev === 'ru') {                     // put every original English string back where we changed it
    obs?.disconnect(); obs = null
    for (const n of touched) {
      if (!n.isConnected) continue
      if (n.nodeType === 3 && orig.has(n)) n.nodeValue = orig.get(n)
      const o = n.nodeType === 1 && origAttr.get(n); if (o) for (const [a, v] of Object.entries(o)) n.setAttribute(a, v)
    }
    touched.clear()
  }
}
export const getLang = () => lang
