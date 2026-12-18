// QTF Props — the rankings page: table (logos, coloured scores, a profile per program), country and search filters,
// tier columns, the latest rule changes, the method and the questions. Data in data.js + catalog.js; EN / RU.
import { CHECKED, ALL_FIRMS, MARKETS, TIERS, WEIGHTS, CRITERIA, TIER_RANK, programs, money } from './data.js'
import { useDict, t, tx, esc, tone, logo, header, footer, robot, changes, changeHtml, fmtDate, startTracking } from './common.js'
import * as C from './common.js'
import { rose, wireRose } from './profile.js'

useDict({
  en: {
    limited: 'Mostly from the QTF tier: price, ROI and reviews not collected yet.', cRoi: 'ROI', cReviews: 'Reviews', cCostsL: 'Costs', hsearch: 'Find a firm: Topstep, FTMO, Breakout…', hgo: 'Show', riseLine: (v, n) => `Paid through Rise, 30 days: ${v} · ${n} payouts`, kPaid30: 'Paid on-chain, 30 days', picksH: 'Top program in each market', topIn: m => `Top in ${m}`, open: 'Open', sTier: 'Tier, then score', profH: 'Score profile', profHint: 'Point at a criterion to see why it scored so.', tierL: 'tier',
    country: 'Your country', anyCountry: 'Any country', search: 'Search a firm', hiddenN: n => `${n} more not available in your country.`, noMatch: 'Nothing matches the filters.',
    avOk: 'Available in', avNo: 'Not available in', avQ: 'Countries not checked yet',
    ctryH: 'Countries', restrictedN: n => `Not available in ${n} countries:`, noRestr: 'No restricted countries listed.', ctryUnknown: 'Not checked yet. See the firm’s own terms before buying.', ctrySrc: 'Source',
    hq: 'Based in', est: 'Founded', refAcc: 'Reference account', maxSplit: 'Max split', rating: 'Rating', tierWhy: 'Why this tier', qtfTier: 'Tier set by QTF',
    whyTier: k => `From the QTF tier ${k}: no full write-up for this program yet.`, whyPrice: (p, m) => `${p} — fee per $1K of account, compared with other ${m} programs.`, whyRoi: v => `Funded capital × profit split per $1 of fee: about ${v}.`,
    whyRev: (r, s, n) => `${r} on ${s}${n ? ` (${n} reviews)` : ''}.`, noData: 'No data yet.', partner: 'Disclosure: QTF is a Vest Markets partner.', more: n => `+${n} more`, less: 'Show less',
    wRoi: 'ROI: funded capital × split per $ of fee', wReviews: 'Reviews: trader ratings on PropFirmMatch or Trustpilot', derivedNote: 'For firms without a full write-up, payout record and rules follow the QTF tier; price, ROI and reviews come from their data.',
    h1: 'Prop firm rankings, <em>payouts first</em>',
    lede: 'Every program scored on payout record, rules, price, ROI, reviews and trading costs, then placed in a tier from S to D. Rule changes are read from the firms’ own pages every 6 hours.',
    kPrograms: 'Programs', kFirms: 'Firms', kPages: 'Pages watched', kLast: 'Rules checked', checkedOn: 'Prices and rules checked', heroAria: 'Tiers S to D as glass slabs, each program a lit bead on its tier',
    rankH: 'Rankings by program', rankP: 'Open a row for the reasons behind each score, the rules and the costs.', sortBy: 'Sort by', sTotal: 'Total score', all: 'All',
    cPayout: 'Payout record', cRules: 'Rules', cPrice: 'Price', cCosts: 'Costs', thFirm: 'Firm', thMarket: 'Market', thTier: 'Tier', thFrom: 'From', thSplit: 'Split', thScore: 'Score', thMore: 'Details', cap: 'Prop firm programs with their scores',
    whyH: 'Why these scores', factsH: 'Rules and costs', pcH: 'Strong and weak', models: 'Models', price: 'Price', rules: 'Rules', split: 'Profit split', payouts: 'Payouts', costs: 'Commission and spread',
    visit: 'Visit', override: 'Tier set by hand', notOffered: 'not offered',
    tiersH: 'Tier list', tiersP: 'S trustworthy · A doing great · B average · C pays, worst rules · D avoid', empty: 'No program yet',
    latestH: 'Latest rule changes', latestP: 'Read from the firms’ own pages every 6 hours; a change is shown once two checks agree.', allChanges: 'All rule changes',
    noChanges: 'No rule changes yet', noChangesP: 'The robot reads the firms’ pages every 6 hours. A change appears here once two checks agree.',
    methodH: 'How the score works', methodP: 'Six criteria, one weighted formula. The tier is QTF’s own verdict.',
    wPayout: 'Payout record: paid on time, for how long, denied payouts', wRules: 'Rules: targets, drawdown type, consistency, caps', wPrice: 'Price: cost per account, refunds, activation fees', wCosts: 'Commission and spread: what each trade costs',
    rS: 'payout record 88+ and total 75+', rA: 'total 70+', rB: 'everything else that pays', rC: 'pays (60+), rules under 45', rD: 'payout record under 35',
    faqH: 'Questions',
    q1: 'Why does the payout record weigh 40%?', a1: 'A cheap challenge with easy rules is worth nothing if the firm does not pay. Price and costs only matter once payouts are certain.',
    q2: 'Why can one firm be in two tiers?', a2: 'Each market is its own program with its own rules and payout history, so E8 perps can sit higher than E8 futures.',
    q3: 'How are rule changes found?', a3: 'A robot reads each firm’s rules, pricing and terms pages every 6 hours and compares the text. A change is published when two checks in a row agree, so a page that is mid-update does not count.',
    q4: 'Do firms pay to be listed?', a4: 'No. Links go straight to the firm’s own site; no tier is for sale.',
    q5: 'Where do the numbers come from?', a5: 'From each firm’s own rules and pricing pages, read on the date shown at the top. Payout totals are the firms’ own figures.',
    q6: 'Which countries can buy?', a6: 'Pick your country above the table: programs that do not accept it are hidden. Lists come from propfirmmatch.com; where a firm is marked “not checked”, read its own terms first.',
  },
  ru: {
    limited: 'В основном по тиру QTF: цена, ROI и отзывы ещё не собраны.', cRoi: 'ROI', cReviews: 'Отзывы', cCostsL: 'Издержки', hsearch: 'Найти фирму: Topstep, FTMO, Breakout…', hgo: 'Показать', riseLine: (v, n) => `Выплачено через Rise за 30 дней: ${v} · ${n} выплат`, kPaid30: 'Выплачено on-chain, 30 дней', picksH: 'Лучшая программа на каждом рынке', topIn: m => `Лучшее: ${m}`, open: 'Открыть', sTier: 'Тир, затем балл', profH: 'Профиль баллов', profHint: 'Наведите на критерий, чтобы увидеть причину балла.', tierL: 'тир',
    country: 'Ваша страна', anyCountry: 'Любая страна', search: 'Поиск фирмы', hiddenN: n => `Ещё ${n} недоступны в вашей стране.`, noMatch: 'Под фильтры ничего не подходит.',
    avOk: 'Доступно:', avNo: 'Недоступно:', avQ: 'Страны ещё не проверены',
    ctryH: 'Страны', restrictedN: n => `Недоступно в ${n} странах:`, noRestr: 'Запрещённых стран не указано.', ctryUnknown: 'Ещё не проверено. Перед покупкой посмотрите условия на сайте фирмы.', ctrySrc: 'Источник',
    hq: 'Где', est: 'Основана', refAcc: 'Эталонный аккаунт', maxSplit: 'Макс. сплит', rating: 'Рейтинг', tierWhy: 'Почему такой тир', qtfTier: 'Тир поставлен QTF',
    whyTier: k => `По тиру QTF ${k}: подробного разбора этой программы пока нет.`, whyPrice: (p, m) => `${p} — комиссия на $1K аккаунта в сравнении с другими программами (${m}).`, whyRoi: v => `Капитал × сплит на $1 комиссии: около ${v}.`,
    whyRev: (r, s, n) => `${r} на ${s}${n ? ` (${n} отзывов)` : ''}.`, noData: 'Данных пока нет.', partner: 'Раскрытие: QTF — партнёр Vest Markets.', more: n => `ещё ${n}`, less: 'Свернуть',
    wRoi: 'ROI: капитал × сплит на $ комиссии', wReviews: 'Отзывы: рейтинг трейдеров на PropFirmMatch или Trustpilot', derivedNote: 'У фирм без подробного разбора выплаты и правила следуют тиру QTF; цена, ROI и отзывы — из их данных.',
    h1: 'Рейтинг проп-фирм, <em>сначала выплаты</em>',
    lede: 'Каждая программа получает баллы за выплаты, правила, цену, ROI, отзывы и издержки, затем тир от S до D. Изменения правил читаем со страниц самих фирм каждые 6 часов.',
    kPrograms: 'Программ', kFirms: 'Фирм', kPages: 'Страниц под наблюдением', kLast: 'Правила проверены', checkedOn: 'Цены и правила проверены', heroAria: 'Тиры от S до D стеклянными плитами, каждая программа — светящаяся точка на своём тире',
    rankH: 'Рейтинг программ', rankP: 'Откройте строку: причины каждого балла, правила и издержки.', sortBy: 'Сортировка', sTotal: 'Общий балл', all: 'Все',
    cPayout: 'Выплаты', cRules: 'Правила', cPrice: 'Цена', cCosts: 'Издержки', thFirm: 'Фирма', thMarket: 'Рынок', thTier: 'Тир', thFrom: 'От', thSplit: 'Сплит', thScore: 'Балл', thMore: 'Подробнее', cap: 'Программы проп-фирм и их баллы',
    whyH: 'Почему такие баллы', factsH: 'Правила и издержки', pcH: 'Сильное и слабое', models: 'Модели', price: 'Цена', rules: 'Правила', split: 'Сплит', payouts: 'Выплаты', costs: 'Комиссия и спред',
    visit: 'Сайт', override: 'Тир поставлен вручную', notOffered: 'нет',
    tiersH: 'Тир-лист', tiersP: 'S надёжные · A хорошо работают · B средние · C платят, худшие правила · D избегать', empty: 'Пока пусто',
    latestH: 'Последние изменения правил', latestP: 'Читаем страницы фирм каждые 6 часов; изменение показываем, когда две проверки подряд совпали.', allChanges: 'Все изменения правил',
    noChanges: 'Изменений пока нет', noChangesP: 'Робот читает страницы фирм каждые 6 часов. Изменение появится здесь, когда две проверки подряд совпадут.',
    methodH: 'Как считается балл', methodP: 'Шесть критериев, одна формула с весами. Тир — собственная оценка QTF.',
    wPayout: 'Выплаты: платят ли вовремя, как долго, отказы', wRules: 'Правила: цели, тип просадки, консистенция, лимиты', wPrice: 'Цена: стоимость аккаунта, возвраты, активация', wCosts: 'Комиссия и спред: сколько стоит каждая сделка',
    rS: 'выплаты 88+ и общий 75+', rA: 'общий 70+', rB: 'всё остальное, что платит', rC: 'платит (60+), правила ниже 45', rD: 'выплаты ниже 35',
    faqH: 'Вопросы',
    q1: 'Почему история выплат весит 40%?', a1: 'Дешёвый челлендж с лёгкими правилами ничего не стоит, если фирма не платит. Цена и издержки важны, только когда выплаты гарантированы.',
    q2: 'Почему одна фирма бывает в разных тирах?', a2: 'Каждый рынок — отдельная программа со своими правилами и историей выплат, поэтому перпы E8 могут стоять выше фьючерсов E8.',
    q3: 'Как находятся изменения правил?', a3: 'Робот каждые 6 часов читает страницы правил, цен и условий каждой фирмы и сравнивает текст. Изменение публикуется, когда две проверки подряд совпали, поэтому страница в процессе обновления не считается.',
    q4: 'Платят ли фирмы за место?', a4: 'Нет. Ссылки ведут на сайт фирмы напрямую; тиры не продаются.',
    q5: 'Откуда цифры?', a5: 'Со страниц правил и цен самих фирм, прочитанных в дату вверху страницы. Суммы выплат — данные самих фирм.',
    q6: 'Из каких стран можно купить?', a6: 'Выберите свою страну над таблицей: программы, которые её не принимают, скроются. Списки — с propfirmmatch.com; если у фирмы стоит «не проверено», сначала прочитайте её условия.',
  },
})

const P = programs()
const ORDER = ['S', 'A', 'B', 'C', 'D']
const LAB = { payout: 'cPayout', rules: 'cRules', price: 'cPrice', roi: 'cRoi', reviews: 'cReviews', costs: 'cCostsL' }
const ISO = 'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS XK YE YT ZA ZM ZW'.split(' ')
const state = { market: 'all', sort: 'tier', q: '', open: new Set(), tiersOpen: new Set(), country: (() => { try { return localStorage.getItem('qtf-props-ctry') || '' } catch { return '' } })() }
let latest = [], payouts = null

const cname = code => { try { return new Intl.DisplayNames([C.lang], { type: 'region' }).of(code) || code } catch { return code } }
const sc = v => v == null ? '<span class="dash">—</span>' : `<span class="sc" data-s="${tone(v)}"><b>${v}</b><i style="--v:${v}"></i></span>`
const tierB = (k, lg) => `<span class="tier${lg ? ' tier--lg' : ''}" data-t="${k}" aria-label="Tier ${k}">${k}</span>`
const avail = p => !state.country ? null : !p.restricted ? 'q' : p.restricted.includes(state.country) ? 'no' : 'ok'

function renderStatic() {
  document.documentElement.lang = C.lang
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n) })
  document.querySelectorAll('[data-i18n-html]').forEach(el => { el.innerHTML = t(el.dataset.i18nHtml) })
  document.querySelectorAll('[data-i18n-aria]').forEach(el => el.setAttribute('aria-label', t(el.dataset.i18nAria)))
  document.querySelectorAll('[data-i18n-ph]').forEach(el => el.setAttribute('placeholder', t(el.dataset.i18nPh)))
  document.getElementById('updated').textContent = `${t('checkedOn')} ${fmtDate(CHECKED)}`
  document.getElementById('k-programs').textContent = P.length
  document.getElementById('k-firms').textContent = ALL_FIRMS.length
  const sel = document.getElementById('ctry')
  const codes = ISO.map(c => [c, cname(c)]).sort((a, b) => a[1].localeCompare(b[1], C.lang))
  sel.innerHTML = `<option value="">${esc(t('anyCountry'))}</option>` + codes.map(([c, n]) => `<option value="${c}"${state.country === c ? ' selected' : ''}>${esc(n)}</option>`).join('')
  header('rank'); footer()
}

function sorted() {
  const k = state.sort, q = state.q.trim().toLowerCase()
  return P.filter(p => (state.market === 'all' || p.market === state.market) && (!q || (p.firm.name + ' ' + p.name).toLowerCase().includes(q)))
    .sort((a, b) => k === 'tier' ? (TIER_RANK[a.tier] - TIER_RANK[b.tier]) || (a.limited - b.limited) || (b.total - a.total)
      : k === 'total' ? b.total - a.total || TIER_RANK[a.tier] - TIER_RANK[b.tier]
      : ((b.scores[k] ?? -1) - (a.scores[k] ?? -1)) || b.total - a.total)
}

function renderTable() {
  const mk = document.getElementById('mkt')
  mk.innerHTML = [['all', t('all'), P.length], ...Object.entries(MARKETS).map(([k, v]) => [k, tx(v), P.filter(p => p.market === k).length])]
    .map(([k, l, n]) => `<button type="button" aria-pressed="${state.market === k}" data-m="${k}" data-track="filter:${k}">${esc(l)}<span class="n">${n}</span></button>`).join('')
  const list = sorted(), shown = list.filter(p => avail(p) !== 'no'), hidden = list.length - shown.length
  const tb = document.querySelector('#rank tbody')
  if (!shown.length) { tb.innerHTML = `<tr><td colspan="12"><div class="empty"><b>${esc(t('noMatch'))}</b></div></td></tr>`; document.getElementById('hidden-note').hidden = true; return }
  tb.innerHTML = shown.map((p, i) => {
    const open = state.open.has(p.id), f = p.firm, av = avail(p)
    return `<tr class="row" id="prog-${p.id}" tabindex="0" aria-expanded="${open}" aria-controls="d-${p.id}" data-id="${p.id}">
      <td class="pos">${i + 1}</td>
      <td class="c-firm"><span class="firm" title="${esc(f.name)} · ${esc(p.name)}">${logo(f)}<span class="firm__name">${esc(f.name)}<span class="firm__prog">${esc(p.name)}${av === 'q' ? ' · ?' : ''}</span></span></span></td>
      <td class="c-mkt"><span class="mkt">${esc(tx(MARKETS[p.market]))}</span></td>
      <td class="c-tier">${tierB(p.tier)}</td>
      ${CRITERIA.filter(k => k !== 'costs').map(k => `<td class="c-sc" data-label="${esc(t(LAB[k]))}">${sc(p.scores[k])}</td>`).join('')}
      <td class="c-price" data-label="${esc(t('thFrom'))}"><span class="cell-sub num">${esc(p.short?.price || '—')}</span></td>
      <td class="r c-total"><span class="total${p.limited ? ' total--ltd' : ''}" data-s="${tone(p.total)}"${p.limited ? ` title="${esc(t('limited'))}"` : ''}>${p.limited ? '~' : ''}${p.total}</span></td>
      <td class="c-chev"><svg class="chev" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5l3 3 3-3" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></td>
    </tr>
    <tr class="detail" id="d-${p.id}"${open ? '' : ' hidden'}><td colspan="12">${open ? detail(p) : ''}</td></tr>`
  }).join('')
  const hn = document.getElementById('hidden-note')
  hn.hidden = !hidden; hn.textContent = hidden ? t('hiddenN')(hidden) + ` (${cname(state.country)})` : ''
  state.open.forEach(id => { const p = P.find(x => x.id === id); if (p) wireRose(document.getElementById('rose-' + id), crit(p)) })
}

function crit(p) {
  const m = tx(MARKETS[p.market]).toLowerCase()
  return CRITERIA.map(k => {
    let why = p.why?.[k] ? tx(p.why[k]) : ''
    if (k === 'payout' || k === 'rules') { if (p.derived?.includes(k)) why = t('whyTier')(p.tier) }
    if (k === 'price' && p.ref) why = t('whyPrice')(`${p.ref.cur || '$'}${money(p.ref.price)} · ${p.ref.size}K`, m) + (why ? ' ' + why : '')
    if (k === 'roi' && p.ref) why = t('whyRoi')(Math.round(p.ref.size * 1000 * ((typeof p.split === 'number' ? p.split : p.splitPct) || 85) / 100 / p.ref.price))
    if (k === 'reviews' && p.rating != null) why = t('whyRev')(p.rating, p.ratingSrc, p.reviews)
    if (p.scores[k] == null) why = t('noData')
    return { key: k, label: t(LAB[k]), value: p.scores[k], why }
  })
}

function detail(p) {
  const f = p.firm, mine = latest.filter(c => c.firm === f.name).slice(0, 1), av = avail(p)
  const facts = p.models
    ? [['models', p.models], ['price', p.price], ['split', p.split], ['payouts', p.payouts], ['rules', p.rules], ['costs', p.costs]].map(([k, v]) => [t(k), tx(v)])
    : [[t('hq'), p.hq], [t('est'), p.est], [t('refAcc'), p.ref ? `${p.ref.cur || '$'}${money(p.ref.price)} · ${p.ref.size}K` : null], [t('maxSplit'), p.split ? p.split + '%' : null], [t('rating'), p.rating != null ? `${p.rating} · ${p.ratingSrc}${p.reviews ? ` (${p.reviews})` : ''}` : null]].filter(x => x[1] != null)
  const flag = av === 'ok' ? `<span class="flag flag--ok">✓ ${esc(t('avOk'))} ${esc(cname(state.country))}</span>` : av === 'no' ? `<span class="flag flag--no">✕ ${esc(t('avNo'))} ${esc(cname(state.country))}</span>` : av === 'q' ? `<span class="flag flag--q">? ${esc(t('avQ'))}</span>` : ''
  const ctry = p.restricted ? (p.restricted.length ? `<p class="ctry">${esc(t('restrictedN')(p.restricted.length))} ${p.restricted.map(cname).sort((a, b) => a.localeCompare(b, C.lang)).map(esc).join(', ')}${p.note ? '; ' + esc(p.note) : ''}</p>` : `<p class="ctry">${esc(t('noRestr'))}</p>`) : `<p class="ctry">${p.note ? esc(p.note) + '. ' : ''}${esc(t('ctryUnknown'))}</p>`
  return `<div class="dgrid">
    <div class="dcard"><h4>${esc(t('profH'))}</h4>${rose(p.id, crit(p), p.total, p.tier, { tier: t('tierL').toUpperCase(), hint: t('profHint') })}</div>
    <div class="dcard"><h4>${esc(t('factsH'))}</h4>${facts.length ? `<dl class="facts">${facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : `<p class="ctry">${esc(t('noData'))}</p>`}
      ${p.tierWhy || p.qtfTier ? `<p class="override" style="margin:12px 0 0">${esc(t('qtfTier'))}: ${p.tier}${p.tierWhy ? ' — ' + esc(tx(p.tierWhy)) : ''}</p>` : ''}
      ${p.derived?.length ? `<p class="derived">${esc(t('derivedNote'))}</p>` : ''}
      ${(() => { const x = payouts?.firms?.find(y => y.firm === f.id); return x ? `<p class="flag flag--ok" style="margin-top:12px">${esc(t('riseLine')('$' + Math.round(x.sum).toLocaleString('en-US'), x.n))}</p> <a class="derived" href="/payouts" style="display:block">${esc(t('nPayouts'))} →</a>` : '' })()}</div>
    <div class="dcard">
      ${p.pros ? `<h4>${esc(t('pcH'))}</h4><ul class="pc pc--pro">${p.pros.map(x => `<li>${esc(tx(x))}</li>`).join('')}</ul><ul class="pc pc--con" style="margin:10px 0 14px">${p.cons.map(x => `<li>${esc(tx(x))}</li>`).join('')}</ul>` : ''}
      <h4>${esc(t('ctryH'))}</h4>${flag}${ctry}
      ${mine.length ? `<p class="chg__src" style="margin:12px 0 0">${esc(t('latestH'))}: <a href="/changes#${esc(f.id)}">${esc(mine[0].label)}, ${esc(fmtDate(mine[0].at))}</a></p>` : ''}
      ${f.id === 'vest' ? `<p class="derived">${esc(t('partner'))}</p>` : ''}
      ${p.site || f.site ? `<a class="btn btn--gold" href="${esc(p.site || f.site)}" rel="nofollow noopener" target="_blank" data-track="visit:${esc(p.id)}">${esc(t('visit'))} ${esc(f.name)} ↗</a>` : ''}</div>
  </div>`
}

function renderTiers() {
  document.getElementById('tierlist').innerHTML = ORDER.map(k => {
    const items = P.filter(p => p.tier === k).sort((a, b) => b.total - a.total), [name, desc] = TIERS[k][C.lang] || TIERS[k].en
    const open = state.tiersOpen.has(k), cut = open ? items : items.slice(0, 8)
    return `<div class="tcol" data-t="${k}"><div class="tcol__head">${tierB(k, true)}<div><b>${esc(name)} <span class="num" style="display:inline;color:var(--faint)">${items.length}</span></b><span>${esc(desc)}</span></div></div>
      ${items.length ? cut.map(p => `<a class="tchip" href="#prog-${p.id}" data-goto="${p.id}" data-track="tier:${p.id}">${logo(p.firm, true)}<span>${esc(p.name)}</span><b class="num" data-s="${tone(p.total)}" style="color:var(--c)">${p.total}</b></a>`).join('') : `<span class="tempty">${esc(t('empty'))}</span>`}
      ${items.length > 8 ? `<button type="button" class="tmore" data-tier="${k}">${esc(open ? t('less') : t('more')(items.length - 8))}</button>` : ''}</div>`
  }).join('')
}

function renderLatest() {
  const el = document.getElementById('latestlist'), byName = Object.fromEntries(ALL_FIRMS.map(f => [f.name, f]))
  el.innerHTML = latest.length ? `<div class="feed">${latest.slice(0, 4).map(c => changeHtml(c, byName[c.firm])).join('')}</div>`
    : `<div class="empty"><b>${esc(t('noChanges'))}</b>${esc(t('noChangesP'))}</div>`
}

function renderMethod() {
  const col = { payout: 'var(--gold)', rules: 'var(--tA)', price: 'var(--tB)', roi: 'var(--s4)', reviews: '#c08cf2', costs: 'var(--tC)' }
  const lab = { payout: 'wPayout', rules: 'wRules', price: 'wPrice', roi: 'wRoi', reviews: 'wReviews', costs: 'wCosts' }
  document.getElementById('wbar').innerHTML = Object.entries(WEIGHTS).map(([k, w]) => `<div style="flex:${w};background:${col[k]}">${Math.round(w * 100)}%</div>`).join('')
  document.getElementById('wlist').innerHTML = Object.entries(WEIGHTS).map(([k, w]) => `<li style="--c:${col[k]}"><i></i><b>${Math.round(w * 100)}%</b><span>${esc(t(lab[k]))}</span></li>`).join('') + `<li style="grid-template-columns:1fr"><span class="derived" style="margin:4px 0 0">${esc(t('derivedNote'))}</span></li>`
  document.getElementById('trules').innerHTML = ORDER.map(k => `<li>${tierB(k)}<span>${esc((TIERS[k][C.lang] || TIERS[k].en)[1])}</span><span>${esc((TIERS[k][C.lang] || TIERS[k].en)[0])}</span></li>`).join('')
  document.getElementById('faqlist').innerHTML = [1, 2, 3, 4, 5, 6].map(i => `<details><summary>${esc(t('q' + i))}</summary><p>${esc(t('a' + i))}</p></details>`).join('')
}

function renderPicks() {
  document.getElementById('picks').innerHTML = Object.entries(MARKETS).map(([m, ml]) => {
    const p = P.filter(x => x.market === m && !x.limited).sort((a, b) => (TIER_RANK[a.tier] - TIER_RANK[b.tier]) || b.total - a.total)[0]
    if (!p) return ''
    return `<a class="pick" href="#prog-${p.id}" data-goto="${p.id}" data-track="pick:${p.id}">
      <span class="pick__m">${esc(t('topIn')(tx(ml)))}</span>
      <span class="pick__row">${logo(p.firm)}<span class="pick__n"><b>${esc(p.firm.name)}</b><span>${esc(p.name)}</span></span>${tierB(p.tier)}<span class="total" data-s="${tone(p.total)}">${p.total}</span></span>
      <span class="pick__f"><span>${esc(p.short?.price || '')}</span><span>${esc(p.short?.split ? t('maxSplit') + ' ' + p.short.split : '')}</span></span></a>`
  }).join('')
}
const all = () => { renderStatic(); renderPicks(); renderTable(); renderTiers(); renderLatest(); renderMethod() }
all()
document.addEventListener('qtf:lang', all)

// table: market, country, search, sort, open a row (click, Enter or Space)
document.getElementById('mkt').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (!b) return; state.market = b.dataset.m; renderTable() })
document.getElementById('sort').addEventListener('change', e => { state.sort = e.target.value; C.track('filter', 'sort:' + state.sort); renderTable() })
document.getElementById('ctry').addEventListener('change', e => { state.country = e.target.value; try { localStorage.setItem('qtf-props-ctry', state.country) } catch {}; C.track('filter', 'country:' + (state.country || 'any')); renderTable() })
let qt; document.getElementById('q').addEventListener('input', e => { state.q = e.target.value; renderTable(); clearTimeout(qt); qt = setTimeout(() => state.q && C.track('filter', 'search'), 1200) })
const toggle = id => {
  const p = P.find(x => x.id === id), d = document.getElementById('d-' + id), r = document.querySelector(`tr.row[data-id="${id}"]`)
  if (state.open.has(id)) { state.open.delete(id); d.hidden = true; r.setAttribute('aria-expanded', 'false'); return }
  state.open.add(id); C.track('click', 'open:' + id)
  d.firstElementChild.innerHTML = detail(p); d.hidden = false; r.setAttribute('aria-expanded', 'true')
  wireRose(document.getElementById('rose-' + id), crit(p))
}
const tb = document.querySelector('#rank tbody')
tb.addEventListener('click', e => { if (e.target.closest('a, .rose')) return; const r = e.target.closest('tr.row'); if (r) toggle(r.dataset.id) })
tb.addEventListener('keydown', e => { const r = e.target.closest('tr.row'); if (r && e.target === r && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); toggle(r.dataset.id) } })
const goto = id => {
  if (state.market !== 'all' || state.q || (state.country && avail(P.find(p => p.id === id)) === 'no')) { state.market = 'all'; state.q = ''; document.getElementById('q').value = ''; if (avail(P.find(p => p.id === id)) === 'no') { state.country = ''; document.getElementById('ctry').value = '' } renderTable() }
  if (!state.open.has(id)) toggle(id)
  document.getElementById('prog-' + id)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' })
}
document.getElementById('picks').addEventListener('click', e => { const a = e.target.closest('[data-goto]'); if (!a) return; e.preventDefault(); goto(a.dataset.goto) })
document.getElementById('hsearch').addEventListener('submit', e => {
  e.preventDefault(); const v = document.getElementById('hq').value.trim()
  state.q = v; document.getElementById('q').value = v; renderTable(); C.track('filter', 'hsearch')
  document.getElementById('rankings').scrollIntoView({ behavior: 'smooth', block: 'start' })
})
document.getElementById('tierlist').addEventListener('click', e => {
  const m = e.target.closest('.tmore'); if (m) { const k = m.dataset.tier; state.tiersOpen.has(k) ? state.tiersOpen.delete(k) : state.tiersOpen.add(k); renderTiers(); return }
  const a = e.target.closest('[data-goto]'); if (!a) return
  const id = a.dataset.goto
  if (state.market !== 'all' || state.q || (state.country && avail(P.find(p => p.id === id)) === 'no')) { state.market = 'all'; state.q = ''; document.getElementById('q').value = ''; if (avail(P.find(p => p.id === id)) === 'no') { state.country = ''; document.getElementById('ctry').value = '' } renderTable() }
  if (!state.open.has(id)) toggle(id)
})

robot().then(r => { if (r?.last) document.getElementById('k-last').innerHTML = `${new Date(r.last).toLocaleTimeString(C.lang === 'ru' ? 'ru-RU' : 'en-GB', { hour: '2-digit', minute: '2-digit' })}<small>${esc(fmtDate(r.last, { day: 'numeric', month: 'short' }))}</small>` })
changes(20).then(x => { latest = x; renderLatest() })
fetch(`${C.SB}/rest/v1/rpc/prop_payout_stats`, { method: 'POST', headers: { apikey: C.KEY, authorization: 'Bearer ' + C.KEY, 'content-type': 'application/json' }, body: '{"p_days":30}' })
  .then(r => r.ok ? r.json() : null).then(d => { payouts = d; if (d?.total?.n) document.getElementById('k-paid').textContent = '$' + Math.round(d.total.sum).toLocaleString('en-US') }).catch(() => {})
startTracking()
// a shared link to a program opens it
const h = location.hash.match(/^#prog-(.+)$/); if (h && P.find(p => p.id === h[1])) { toggle(h[1]); requestAnimationFrame(() => document.getElementById('prog-' + h[1])?.scrollIntoView({ block: 'start' })) }

// the hero scene; the SVG still stays on any failure
import('./hero3d.js').then(m => m.mountHero(document.getElementById('hero3d'), P)).catch(() => {})
