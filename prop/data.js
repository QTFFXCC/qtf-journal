// QTF Props — the data. One firm, several programs (one per market: cfd | futures | perps).
// Six criteria 0–100 (higher = better for the trader). FTMO and FundedNext carry full write-ups here;
// every other firm comes from catalog.js (facts from propfirmmatch.com and the firms' own sites).
// The tier is QTF's own verdict (qtfTier); without one, the formula below sets it.
import { CATALOG, FACTS } from './catalog.js'

export const CHECKED = '2026-12-18'

export const WEIGHTS = { payout: 0.30, rules: 0.20, price: 0.15, roi: 0.15, reviews: 0.10, costs: 0.10 }
export const CRITERIA = ['payout', 'rules', 'price', 'roi', 'reviews', 'costs']

export const TIERS = {
  S: { en: ['Trustworthy', 'Pays reliably, clear rules. The safe default.'], ru: ['Надёжные', 'Стабильно платит, правила понятные. Безопасный выбор.'] },
  A: { en: ['Doing great', 'Pays and treats traders fairly, with a few trade-offs.'], ru: ['Хорошо работают', 'Платят и честны к трейдерам, есть компромиссы.'] },
  B: { en: ['Average or low', 'Works, but something weighs it down: rules, price, costs or a short record.'], ru: ['Средние или слабые', 'Работает, но что-то тянет вниз: правила, цена, издержки или короткая история.'] },
  C: { en: ['Worst rules, but pays', 'Payouts arrive, yet the rules are built to make you fail.'], ru: ['Худшие правила, но платят', 'Выплаты приходят, но правила сделаны так, чтобы вы слились.'] },
  D: { en: ['Avoid', 'In our view the risk of not being paid, or of unfair rules, is too high.'], ru: ['Избегать', 'По нашей оценке риск не получить выплату или нарваться на нечестные правила слишком высок.'] },
}

// payout record and rules for firms without a full write-up follow QTF's tier for them
const TIER_BASE = { S: { payout: 92, rules: 72 }, A: { payout: 80, rules: 66 }, B: { payout: 66, rules: 58 }, C: { payout: 60, rules: 38 }, D: { payout: 25, rules: 45 } }

export function score(p) {
  let a = 0, w = 0
  for (const [k, wt] of Object.entries(WEIGHTS)) { const v = p.scores[k]; if (v != null) { a += v * wt; w += wt } }
  return w ? Math.round(a / w) : 0
}
export function tierOf(p) {
  if (p.qtfTier) return p.qtfTier
  if (p.override?.tier) return p.override.tier
  const s = p.scores, t = score(p)
  if (s.payout < 35) return 'D'
  if (s.payout >= 60 && s.rules < 45) return 'C'
  if (s.payout >= 88 && t >= 75) return 'S'
  if (t >= 70) return 'A'
  return 'B'
}

export const MARKETS = { cfd: { en: 'CFD / Forex', ru: 'CFD / Форекс' }, futures: { en: 'Futures', ru: 'Фьючерсы' }, perps: { en: 'Crypto perps', ru: 'Крипто-перпы' } }

const L = (en, ru) => ({ en, ru })

export const FIRMS = [
  {
    id: 'ftmo', name: 'FTMO', site: 'https://ftmo.com', domain: 'ftmo.com',
    // pages the rules robot reads every 6 hours (api/watch.js); a change shows on /changes after two checks agree
    watch: [
      { label: 'Trading objectives', url: 'https://ftmo.com/en/trading-objectives/' },
      { label: 'FAQ', url: 'https://ftmo.com/en/faq/' },
      { label: 'Futures', url: 'https://ftmo.com/en/futures/' },
      { label: 'Terms and conditions', url: 'https://ftmo.com/en/terms-and-conditions/' },
    ], founded: 2015, hq: L('Prague, Czech Republic', 'Прага, Чехия'),
    record: L('Since 2015 · $650M+ paid (firm figure) · Trustpilot 4.8', 'С 2015 · $650M+ выплат (по данным фирмы) · Trustpilot 4.8'),
    programs: [
      {
        id: 'ftmo-cfd', qtfTier: 'S', ref: { size: 100, price: 540, cur: '€' }, short: { price: '€540 · 100K', split: '80–90%' }, market: 'cfd', name: 'FTMO Challenge', models: L('2-Step, 1-Step', '2-Step, 1-Step'),
        price: L('€540 for 100K (2-Step), refunded with the first payout', '€540 за 100K (2-Step), возвращается с первой выплатой'),
        rules: L('2-Step: 10% then 5% target, 5% daily and 10% max loss, 4 trading days, no time limit. 1-Step: 10% target, 3% daily, 10% max, best-day rule.', '2-Step: цель 10%, затем 5%, дневной лимит 5% и общий 10%, 4 торговых дня, без лимита по времени. 1-Step: цель 10%, дневной 3%, общий 10%, правило лучшего дня.'),
        split: L('80% rising to 90% (2-Step); 90% (1-Step)', '80% с ростом до 90% (2-Step); 90% (1-Step)'),
        payouts: L('Every 14 days, first request from day 14', 'Раз в 14 дней, первый запрос с 14-го дня'),
        costs: L('FX $5 per lot round turn, indices commission-free, raw spreads', 'FX $5 за лот туда-обратно, индексы без комиссии, raw-спреды'),
        scores: { payout: 92, rules: 68, price: 58, costs: 76 },
        why: {
          payout: L('Eleven years of payouts, the largest record in the industry.', 'Одиннадцать лет выплат — самая длинная история в индустрии.'),
          rules: L('Static drawdown and no deadline; a 10% first target is the hard part.', 'Статичная просадка и нет дедлайна; сложная часть — цель 10% в первой фазе.'),
          price: L('Among the dearest per 100K, softened by the refund.', 'Одна из самых дорогих за 100K, смягчает возврат комиссии.'),
          costs: L('Low FX commission and free indices.', 'Низкая комиссия на FX, индексы бесплатно.'),
        },
        pros: [L('Longest payout record', 'Самая долгая история выплат'), L('No time limit, static drawdown', 'Нет лимита времени, статичная просадка'), L('Fee refunded with the first payout', 'Комиссия возвращается с первой выплатой')],
        cons: [L('High price per account', 'Высокая цена за аккаунт'), L('80% split until scaling on 2-Step', '80% до скейлинга на 2-Step')],
      },
      {
        id: 'ftmo-fut', qtfTier: 'S', short: { price: '$169/mo · 100K', split: '90%' }, market: 'futures', name: 'FTMO Futures', models: L('Growth, Pro', 'Growth, Pro'),
        price: L('$169 a month for 100K Growth, no activation fee', '$169 в месяц за 100K Growth, без активации'),
        rules: L('EOD trailing drawdown, 40% (Growth) or 50% (Pro) consistency in the evaluation only, no overnight or weekend holds.', 'EOD trailing просадка, консистенция 40% (Growth) или 50% (Pro) только в оценке, без переноса через ночь и выходные.'),
        split: L('90%', '90%'),
        payouts: L('Every 4 days (Growth) or 5 days (Pro), caps $2,500–4,000 and $5,000–8,000; Growth withdraws 50% of profit', 'Раз в 4 дня (Growth) или 5 (Pro), лимиты $2 500–4 000 и $5 000–8 000; Growth выводит 50% прибыли'),
        costs: L('$0.50 a side on minis, $0.20 on micros, plus exchange and NFA fees', '$0.50 за сторону на мини, $0.20 на микро, плюс биржевые и NFA'),
        scores: { payout: 74, rules: 60, price: 70, costs: 82 },
        why: {
          payout: L('Strong parent firm, but futures payouts only since September 2026.', 'Сильная материнская фирма, но фьючерсные выплаты только с сентября 2026.'),
          rules: L('Trailing drawdown, payout caps and qualifying days add friction.', 'Трейлинг-просадка, лимиты выплат и квалифицирующие дни добавляют трения.'),
          price: L('Monthly subscription: cheap if you pass fast, dear if you take months.', 'Подписка: дёшево при быстром прохождении, дорого, если идёте месяцами.'),
          costs: L('Some of the lowest per-contract fees.', 'Одни из самых низких комиссий за контракт.'),
        },
        pros: [L('90% split from the first payout', '90% с первой выплаты'), L('No activation fee', 'Нет платы за активацию'), L('Low commissions', 'Низкие комиссии')],
        cons: [L('Futures payout record is months old', 'История фьючерсных выплат — несколько месяцев'), L('Payout caps per request', 'Лимит на каждую выплату')],
      },
      { id: 'ftmo-perps', market: 'perps', name: 'Crypto perps', offered: false, note: L('Not offered. Crypto trades only as CFDs inside the FTMO Challenge.', 'Не предлагается. Крипта торгуется только как CFD внутри FTMO Challenge.') },
    ],
  },
  {
    id: 'fundednext', name: 'FundedNext', site: 'https://fundednext.com', domain: 'fundednext.com',
    watch: [
      { label: 'CFD trading objectives', url: 'https://fundednext.com/general-rules/cfds/trading-objectives' },
      { label: 'CFD challenges', url: 'https://fundednext.com/cfds' },
      { label: 'Futures', url: 'https://fundednext.com/futures' },
      { label: 'Rewards', url: 'https://fundednext.com/reward' },
      { label: 'CFD challenge terms', url: 'https://fundednext.com/cfd-challenge-terms' },
      { label: 'Futures challenge terms', url: 'https://fundednext.com/futures-challenge-terms' },
    ], founded: 2022, hq: L('UAE', 'ОАЭ'),
    record: L('Since 2022 · $325M+ paid (firm figure) · Trustpilot 4.5', 'С 2022 · $325M+ выплат (по данным фирмы) · Trustpilot 4.5'),
    programs: [
      {
        id: 'fn-cfd', qtfTier: 'S', ref: { size: 100, price: 529.99 }, short: { price: '$529.99 · 100K', split: '80–95%' }, market: 'cfd', name: 'Stellar', models: L('2-Step, 1-Step, Lite, Instant', '2-Step, 1-Step, Lite, Instant'),
        price: L('$529.99 for 100K (2-Step)', '$529.99 за 100K (2-Step)'),
        rules: L('2-Step: 8% then 5% target, 5% daily and 10% max loss from the starting balance, no consistency rule, news and weekend holds allowed in the challenge.', '2-Step: цель 8%, затем 5%, дневной 5% и общий 10% от стартового баланса, нет правила консистенции, новости и выходные в челлендже разрешены.'),
        split: L('80% base, up to 95%; 15% of challenge profit paid as a reward', '80% базово, до 95%; 15% прибыли челленджа выплачивается как награда'),
        payouts: L('Bi-weekly, 24-hour processing or $1,000 compensation (firm promise)', 'Раз в две недели, обработка за 24 часа или компенсация $1 000 (обещание фирмы)'),
        costs: L('FX $5 per lot (1-Step, 2-Step), $7 on Instant, indices commission-free', 'FX $5 за лот (1-Step, 2-Step), $7 на Instant, индексы без комиссии'),
        scores: { payout: 72, rules: 76, price: 64, costs: 72 },
        why: {
          payout: L('Large payout volume and a 24-hour promise, with recurring complaints about denied payouts.', 'Большой объём выплат и обещание 24 часов, но повторяющиеся жалобы на отказы.'),
          rules: L('Lower first target and no consistency rule.', 'Ниже цель первой фазы и нет правила консистенции.'),
          price: L('Slightly below FTMO, plus the challenge reward.', 'Немного дешевле FTMO, плюс награда за челлендж.'),
          costs: L('Standard commission, dearer on Instant.', 'Стандартная комиссия, на Instant дороже.'),
        },
        pros: [L('Paid during the challenge (15% reward)', 'Платят уже за челлендж (15%)'), L('No consistency rule', 'Нет правила консистенции'), L('News and weekend holds in the challenge', 'Новости и выходные в челлендже')],
        cons: [L('Payout denials reported, often over location or IP', 'Жалобы на отказы в выплатах, часто из-за локации или IP'), L('Short record, since 2022', 'Короткая история, с 2022')],
      },
      {
        id: 'fn-fut', qtfTier: 'S', short: { price: '$249.99 · 100K', split: '80–95%' }, market: 'futures', name: 'FundedNext Futures', models: L('Rapid, Legacy, Bolt, Flex', 'Rapid, Legacy, Bolt, Flex'),
        price: L('$159.99 for 50K, $249.99 for 100K (Legacy), one-time, no activation fee', '$159.99 за 50K, $249.99 за 100K (Legacy), разово, без активации'),
        rules: L('EOD trailing drawdown, no daily loss limit on the main models, 40% consistency in the challenge; Bolt closes after its 5th payout.', 'EOD trailing просадка, нет дневного лимита на основных моделях, консистенция 40% в челлендже; Bolt закрывается после 5-й выплаты.'),
        split: L('80% (Legacy) to 95% (Flex)', '80% (Legacy) до 95% (Flex)'),
        payouts: L('Per cycle; Rapid caps $800–2,500 until the 5th payout', 'По циклам; на Rapid лимит $800–2 500 до 5-й выплаты'),
        costs: L('About $6–7 a contract round turn', 'Около $6–7 за контракт туда-обратно'),
        scores: { payout: 66, rules: 58, price: 80, costs: 58 },
        why: {
          payout: L('Young division; caps and a closing Bolt account limit what you take home.', 'Молодое направление; лимиты и закрывающийся Bolt ограничивают вывод.'),
          rules: L('Trailing drawdown and consistency in the challenge, caps after it.', 'Трейлинг и консистенция в челлендже, лимиты после.'),
          price: L('One-time fee, cheap per 50K.', 'Разовая оплата, дёшево за 50K.'),
          costs: L('Dearer per contract than most futures firms.', 'Дороже за контракт, чем у большинства фьючерсных фирм.'),
        },
        pros: [L('One-time fee, no activation', 'Разовая оплата, без активации'), L('No daily loss limit on main models', 'Нет дневного лимита на основных моделях')],
        cons: [L('Payout caps per cycle', 'Лимиты на выплату за цикл'), L('High commission per contract', 'Высокая комиссия за контракт')],
      },
      { id: 'fn-perps', market: 'perps', name: 'Crypto perps', offered: false, note: L('Not offered. Crypto trades only as CFDs (0.04% commission) in Stellar.', 'Не предлагается. Крипта только как CFD (комиссия 0.04%) в Stellar.') },
    ],
  },
]

const DETAILED = FIRMS
for (const f of DETAILED) for (const p of f.programs) { const x = FACTS[p.id] || {}; Object.assign(p, { ...x, ...p, splitPct: x.split }) }
export const ALL_FIRMS = [...DETAILED, ...CATALOG]
export const CATALOG_FIRMS = CATALOG

const lg = Math.log
function spread(list, key, invert) {
  // a market's values on a log scale: the best gets 95, the worst 35
  const by = {}
  for (const p of list) { const v = key(p); if (v > 0) (by[p.market] ||= []).push(v) }
  return p => {
    const v = key(p), arr = by[p.market]; if (!(v > 0) || !arr || arr.length < 2) return null
    const lo = lg(Math.min(...arr)), hi = lg(Math.max(...arr)); if (hi === lo) return 70
    const x = (lg(v) - lo) / (hi - lo)
    return Math.round(35 + 60 * (invert ? 1 - x : x))
  }
}
const reviewScore = p => {
  if (p.rating == null) return null
  let s = Math.max(0, Math.min(100, (p.rating - 3) / 2 * 100))
  if (p.reviews != null && p.reviews < 30) s = 60 + (s - 60) * Math.max(0.3, p.reviews / 30)
  return Math.round(s)
}

let cache
// trading costs: futures $ per round turn on a mini, CFD $ per lot, perps % per trade
const clamp = v => Math.max(35, Math.min(95, Math.round(v)))
function costScore(p) {
  if (p.market === 'futures' && p.comm != null) return clamp(97 - 15 * p.comm)
  if (p.market === 'cfd' && p.comm != null) return clamp(95 - 4.6 * p.comm)
  const pct = parseFloat(String(p.fee || '').replace(',', '.'))
  if (p.market === 'perps' && pct > 0) return clamp(95 - 500 * pct)
  return null
}
export const money = v => Number.isInteger(v) ? String(v) : v.toFixed(2)
const pct = p => typeof p.split === 'number' ? p.split : p.splitPct
export function programs() {
  if (cache) return cache
  const list = ALL_FIRMS.flatMap(f => f.programs.filter(p => p.offered !== false).map(p => ({ ...p, firm: f, scores: { ...(p.scores || {}) } })))
  const priceS = spread(list, p => p.ref?.price ? p.ref.price / p.ref.size : null, true)   // fee per $1K of account, so sizes compare
  const roiS = spread(list, p => p.ref?.price ? p.ref.size * 1000 * (pct(p) || 85) / 100 / p.ref.price : null, false)
  for (const p of list) {
    const base = TIER_BASE[p.qtfTier || 'B'], s = p.scores
    p.derived = []
    if (s.payout == null) { s.payout = base.payout; p.derived.push('payout') }
    if (s.rules == null) { s.rules = base.rules; p.derived.push('rules') }
    s.price = priceS(p) ?? s.price ?? null
    s.roi = roiS(p)
    s.reviews = reviewScore(p)
    if (s.costs == null) s.costs = costScore(p)
    if (!p.short && p.ref) p.short = { price: `${p.ref.cur || '$'}${money(p.ref.price)} · ${p.ref.size}K` }
    if (p.short && !p.short.split && pct(p)) p.short.split = pct(p) + '%'
    if (!p.short && pct(p)) p.short = { split: pct(p) + '%' }
    p.dataN = ['price', 'roi', 'reviews', 'costs'].filter(k => s[k] != null).length
    p.limited = p.derived.length > 0 && p.dataN < 2
    p.total = score(p); p.tier = tierOf(p)
  }
  return (cache = list)
}

export const TIER_RANK = { S: 0, A: 1, B: 2, C: 3, D: 4 }
