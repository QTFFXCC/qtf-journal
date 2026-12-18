// QTF Props — the rankings page: table (logos, coloured scores, a detail row per program), tier columns,
// the latest rule changes, the method and the questions. Data in data.js; EN / RU.
import { CHECKED, FIRMS, MARKETS, TIERS, WEIGHTS, programs } from './data.js'
import { useDict, t, tx, esc, tone, logo, header, footer, robot, changes, changeHtml, fmtDate, startTracking } from './common.js'
import * as C from './common.js'

useDict({
  en: {
    h1: 'Prop firm rankings, <em>payouts first</em>',
    lede: 'Every program scored on payout record, rules, price and trading costs, then placed in a tier from S to D. Rule changes are read from the firms’ own pages every 6 hours.',
    kPrograms: 'Programs', kFirms: 'Firms', kPages: 'Pages watched', kLast: 'Last check', checkedOn: 'Prices and rules checked', heroAria: 'Tiers S to D as glass slabs, each program a lit bead on its tier',
    rankH: 'Rankings by program', rankP: 'Open a row for the reasons behind each score, the rules and the costs.', sortBy: 'Sort by', sTotal: 'Total score', all: 'All',
    cPayout: 'Payout record', cRules: 'Rules', cPrice: 'Price', cCosts: 'Costs', thFirm: 'Firm', thMarket: 'Market', thTier: 'Tier', thFrom: 'From', thSplit: 'Split', thScore: 'Score', thMore: 'Details', cap: 'Prop firm programs with their scores',
    whyH: 'Why these scores', factsH: 'Rules and costs', pcH: 'Strong and weak', models: 'Models', price: 'Price', rules: 'Rules', split: 'Profit split', payouts: 'Payouts', costs: 'Commission and spread',
    visit: 'Visit', override: 'Tier set by hand', notOffered: 'not offered',
    tiersH: 'Tier list', tiersP: 'S trustworthy · A doing great · B average · C pays, worst rules · D avoid', empty: 'No program yet',
    latestH: 'Latest rule changes', latestP: 'Read from the firms’ own pages every 6 hours; a change is shown once two checks agree.', allChanges: 'All rule changes',
    noChanges: 'No rule changes yet', noChangesP: 'The robot reads the firms’ pages every 6 hours. A change appears here once two checks agree.',
    methodH: 'How the score works', methodP: 'Four criteria, one weighted formula. A tier set by hand always shows its reason.',
    wPayout: 'Payout record: paid on time, for how long, denied payouts', wRules: 'Rules: targets, drawdown type, consistency, caps', wPrice: 'Price: cost per account, refunds, activation fees', wCosts: 'Commission and spread: what each trade costs',
    rS: 'payout record 88+ and total 75+', rA: 'total 70+', rB: 'everything else that pays', rC: 'pays (60+), rules under 45', rD: 'payout record under 35',
    faqH: 'Questions',
    q1: 'Why does the payout record weigh 40%?', a1: 'A cheap challenge with easy rules is worth nothing if the firm does not pay. Price and costs only matter once payouts are certain.',
    q2: 'Why is one firm in two tiers?', a2: 'Each market is its own program with its own rules and payout history. FTMO futures started in September 2026, so its record is months old.',
    q3: 'How are rule changes found?', a3: 'A robot reads each firm’s rules, pricing and terms pages every 6 hours and compares the text. A change is published when two checks in a row agree, so a page that is mid-update does not count.',
    q4: 'Do firms pay to be listed?', a4: 'No. Links go straight to the firm’s own site; no tier is for sale.',
    q5: 'Where do the numbers come from?', a5: 'From each firm’s own rules and pricing pages, read on the date shown at the top. Payout totals are the firms’ own figures.',
    q6: 'Why are crypto perps empty?', a6: 'Neither FTMO nor FundedNext offers crypto perpetuals; both trade crypto only as CFDs. Perp firms come in a later update.',
  },
  ru: {
    h1: 'Рейтинг проп-фирм, <em>сначала выплаты</em>',
    lede: 'Каждая программа получает баллы за выплаты, правила, цену и торговые издержки, затем тир от S до D. Изменения правил читаем со страниц самих фирм каждые 6 часов.',
    kPrograms: 'Программ', kFirms: 'Фирм', kPages: 'Страниц под наблюдением', kLast: 'Последняя проверка', checkedOn: 'Цены и правила проверены', heroAria: 'Тиры от S до D стеклянными плитами, каждая программа — светящаяся точка на своём тире',
    rankH: 'Рейтинг программ', rankP: 'Откройте строку: причины каждого балла, правила и издержки.', sortBy: 'Сортировка', sTotal: 'Общий балл', all: 'Все',
    cPayout: 'Выплаты', cRules: 'Правила', cPrice: 'Цена', cCosts: 'Издержки', thFirm: 'Фирма', thMarket: 'Рынок', thTier: 'Тир', thFrom: 'От', thSplit: 'Сплит', thScore: 'Балл', thMore: 'Подробнее', cap: 'Программы проп-фирм и их баллы',
    whyH: 'Почему такие баллы', factsH: 'Правила и издержки', pcH: 'Сильное и слабое', models: 'Модели', price: 'Цена', rules: 'Правила', split: 'Сплит', payouts: 'Выплаты', costs: 'Комиссия и спред',
    visit: 'Сайт', override: 'Тир поставлен вручную', notOffered: 'нет',
    tiersH: 'Тир-лист', tiersP: 'S надёжные · A хорошо работают · B средние · C платят, худшие правила · D избегать', empty: 'Пока пусто',
    latestH: 'Последние изменения правил', latestP: 'Читаем страницы фирм каждые 6 часов; изменение показываем, когда две проверки подряд совпали.', allChanges: 'Все изменения правил',
    noChanges: 'Изменений пока нет', noChangesP: 'Робот читает страницы фирм каждые 6 часов. Изменение появится здесь, когда две проверки подряд совпадут.',
    methodH: 'Как считается балл', methodP: 'Четыре критерия, одна формула с весами. У тира, поставленного вручную, всегда видна причина.',
    wPayout: 'Выплаты: платят ли вовремя, как долго, отказы', wRules: 'Правила: цели, тип просадки, консистенция, лимиты', wPrice: 'Цена: стоимость аккаунта, возвраты, активация', wCosts: 'Комиссия и спред: сколько стоит каждая сделка',
    rS: 'выплаты 88+ и общий 75+', rA: 'общий 70+', rB: 'всё остальное, что платит', rC: 'платит (60+), правила ниже 45', rD: 'выплаты ниже 35',
    faqH: 'Вопросы',
    q1: 'Почему история выплат весит 40%?', a1: 'Дешёвый челлендж с лёгкими правилами ничего не стоит, если фирма не платит. Цена и издержки важны, только когда выплаты гарантированы.',
    q2: 'Почему одна фирма в двух тирах?', a2: 'Каждый рынок — отдельная программа со своими правилами и историей выплат. Фьючерсы FTMO стартовали в сентябре 2026, их история — несколько месяцев.',
    q3: 'Как находятся изменения правил?', a3: 'Робот каждые 6 часов читает страницы правил, цен и условий каждой фирмы и сравнивает текст. Изменение публикуется, когда две проверки подряд совпали, поэтому страница в процессе обновления не считается.',
    q4: 'Платят ли фирмы за место?', a4: 'Нет. Ссылки ведут на сайт фирмы напрямую; тиры не продаются.',
    q5: 'Откуда цифры?', a5: 'Со страниц правил и цен самих фирм, прочитанных в дату вверху страницы. Суммы выплат — данные самих фирм.',
    q6: 'Почему пусто в крипто-перпах?', a6: 'Ни FTMO, ни FundedNext не предлагают перпетуалы; крипта у обеих только как CFD. Перп-фирмы добавим позже.',
  },
})

const P = programs()
const ORDER = ['S', 'A', 'B', 'C', 'D'], CRIT = [['payout', 'cPayout'], ['rules', 'cRules'], ['price', 'cPrice'], ['costs', 'cCosts']]
const state = { market: 'all', sort: 'total', open: new Set() }
let latest = []

const sc = v => `<span class="sc" data-s="${tone(v)}"><b>${v}</b><i style="--v:${v}"></i></span>`
const tierB = (k, lg) => `<span class="tier${lg ? ' tier--lg' : ''}" data-t="${k}" aria-label="Tier ${k}">${k}</span>`

function renderStatic() {
  document.documentElement.lang = C.lang
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n) })
  document.querySelectorAll('[data-i18n-html]').forEach(el => { el.innerHTML = t(el.dataset.i18nHtml) })
  document.querySelectorAll('[data-i18n-aria]').forEach(el => el.setAttribute('aria-label', t(el.dataset.i18nAria)))
  document.getElementById('updated').textContent = `${t('checkedOn')} ${fmtDate(CHECKED)}`
  document.getElementById('k-programs').textContent = P.length
  document.getElementById('k-firms').textContent = FIRMS.length
  document.getElementById('k-pages').textContent = FIRMS.reduce((n, f) => n + (f.watch || []).length, 0)
  header('rank'); footer()
}

function renderTable() {
  const mk = document.getElementById('mkt')
  mk.innerHTML = [['all', t('all'), P.length], ...Object.entries(MARKETS).map(([k, v]) => [k, tx(v), P.filter(p => p.market === k).length])]
    .map(([k, l, n]) => `<button type="button" aria-pressed="${state.market === k}" data-m="${k}" data-track="filter:${k}">${esc(l)}<span class="n">${n}</span></button>`).join('')
  const rows = P.filter(p => state.market === 'all' || p.market === state.market)
    .sort((a, b) => (state.sort === 'total' ? b.total - a.total : b.scores[state.sort] - a.scores[state.sort]) || b.total - a.total)
  const tb = document.querySelector('#rank tbody')
  if (!rows.length) { tb.innerHTML = `<tr><td colspan="12"><div class="empty"><b>${esc(t('empty'))}</b>${esc(tx(MARKETS[state.market]))}: ${FIRMS.map(f => f.name).join(', ')} — ${esc(t('notOffered'))}</div></td></tr>`; return }
  tb.innerHTML = rows.map((p, i) => {
    const open = state.open.has(p.id), f = p.firm
    return `<tr class="row" id="prog-${p.id}" tabindex="0" aria-expanded="${open}" aria-controls="d-${p.id}" data-id="${p.id}">
      <td class="pos">${i + 1}</td>
      <td class="c-firm"><span class="firm" title="${esc(f.name)} · ${esc(p.name)}">${logo(f)}<span class="firm__name">${esc(f.name)}<span class="firm__prog">${esc(p.name)}</span></span></span></td>
      <td class="c-mkt"><span class="mkt">${esc(tx(MARKETS[p.market]))}</span></td>
      <td class="c-tier">${tierB(p.tier)}</td>
      ${CRIT.map(([k, l]) => `<td class="c-sc" data-label="${esc(t(l))}">${sc(p.scores[k])}</td>`).join('')}
      <td class="c-price" data-label="${esc(t('thFrom'))}"><span class="cell-sub num">${esc(p.short?.price || '')}</span></td>
      <td class="c-split" data-label="${esc(t('thSplit'))}"><span class="cell-sub num">${esc(p.short?.split || '')}</span></td>
      <td class="r c-total"><span class="total" data-s="${tone(p.total)}">${p.total}</span></td>
      <td class="c-chev"><svg class="chev" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5l3 3 3-3" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg></td>
    </tr>
    <tr class="detail" id="d-${p.id}"${open ? '' : ' hidden'}><td colspan="12">${detail(p)}</td></tr>`
  }).join('')
}

function detail(p) {
  const f = p.firm, mine = latest.filter(c => c.firm === f.name).slice(0, 1)
  return `<div class="dgrid">
    <div class="dcard"><h4>${esc(t('whyH'))}</h4>${p.override ? `<p class="override">${esc(t('override'))}: ${esc(tx(p.override.why))}</p>` : ''}
      <div class="why">${CRIT.map(([k, l]) => `<div data-s="${tone(p.scores[k])}"><span>${esc(t(l))}</span><b>${p.scores[k]}</b><p>${esc(tx(p.why[k]))}</p></div>`).join('')}</div></div>
    <div class="dcard"><h4>${esc(t('factsH'))}</h4><dl class="facts">${[['models', p.models], ['price', p.price], ['split', p.split], ['payouts', p.payouts], ['rules', p.rules], ['costs', p.costs]].map(([k, v]) => `<div><dt>${esc(t(k))}</dt><dd>${esc(tx(v))}</dd></div>`).join('')}</dl></div>
    <div class="dcard"><h4>${esc(t('pcH'))}</h4>
      <ul class="pc pc--pro">${p.pros.map(x => `<li>${esc(tx(x))}</li>`).join('')}</ul>
      <ul class="pc pc--con" style="margin-top:10px">${p.cons.map(x => `<li>${esc(tx(x))}</li>`).join('')}</ul>
      ${mine.length ? `<p class="chg__src" style="margin:12px 0 0">${esc(t('latestH'))}: <a href="/changes#${esc(f.id)}">${esc(mine[0].label)}, ${esc(fmtDate(mine[0].at))}</a></p>` : ''}
      <a class="btn btn--gold" href="${esc(f.site)}" rel="nofollow noopener" target="_blank" data-track="visit:${esc(p.id)}">${esc(t('visit'))} ${esc(f.name)} ↗</a></div>
  </div>`
}

function renderTiers() {
  document.getElementById('tierlist').innerHTML = ORDER.map(k => {
    const items = P.filter(p => p.tier === k).sort((a, b) => b.total - a.total), [name, desc] = TIERS[k][C.lang] || TIERS[k].en
    return `<div class="tcol" data-t="${k}"><div class="tcol__head">${tierB(k, true)}<div><b>${esc(name)}</b><span>${esc(desc)}</span></div></div>
      ${items.length ? items.map(p => `<a class="tchip" href="#prog-${p.id}" data-goto="${p.id}" data-track="tier:${p.id}">${logo(p.firm, true)}<span>${esc(p.firm.name)} · ${esc(tx(MARKETS[p.market]))}</span><b class="num" data-s="${tone(p.total)}" style="color:var(--c)">${p.total}</b></a>`).join('') : `<span class="tempty">${esc(t('empty'))}</span>`}</div>`
  }).join('')
}

function renderLatest() {
  const el = document.getElementById('latestlist'), byName = Object.fromEntries(FIRMS.map(f => [f.name, f]))
  el.innerHTML = latest.length ? `<div class="feed">${latest.slice(0, 4).map(c => changeHtml(c, byName[c.firm])).join('')}</div>`
    : `<div class="empty"><b>${esc(t('noChanges'))}</b>${esc(t('noChangesP'))}</div>`
}

function renderMethod() {
  const col = { payout: 'var(--gold)', rules: 'var(--tA)', price: 'var(--tB)', costs: 'var(--tC)' }, lab = { payout: 'wPayout', rules: 'wRules', price: 'wPrice', costs: 'wCosts' }
  document.getElementById('wbar').innerHTML = Object.entries(WEIGHTS).map(([k, w]) => `<div style="flex:${w};background:${col[k]}">${Math.round(w * 100)}%</div>`).join('')
  document.getElementById('wlist').innerHTML = Object.entries(WEIGHTS).map(([k, w]) => `<li style="--c:${col[k]}"><i></i><b>${Math.round(w * 100)}%</b><span>${esc(t(lab[k]))}</span></li>`).join('')
  document.getElementById('trules').innerHTML = ORDER.map(k => `<li>${tierB(k)}<span>${esc(t('r' + k))}</span><span>${esc((TIERS[k][C.lang] || TIERS[k].en)[0])}</span></li>`).join('')
  document.getElementById('faqlist').innerHTML = [1, 2, 3, 4, 5, 6].map(i => `<details><summary>${esc(t('q' + i))}</summary><p>${esc(t('a' + i))}</p></details>`).join('')
}

const all = () => { renderStatic(); renderTable(); renderTiers(); renderLatest(); renderMethod() }
all()
document.addEventListener('qtf:lang', all)

// table: market filter, sort, open a row (click, Enter or Space)
document.getElementById('mkt').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (!b) return; state.market = b.dataset.m; renderTable() })
document.getElementById('sort').addEventListener('change', e => { state.sort = e.target.value; C.track('filter', 'sort:' + state.sort); renderTable() })
const toggle = id => { state.open.has(id) ? state.open.delete(id) : (state.open.add(id), C.track('click', 'open:' + id)); const r = document.querySelector(`tr.row[data-id="${id}"]`); r.setAttribute('aria-expanded', state.open.has(id)); document.getElementById('d-' + id).hidden = !state.open.has(id) }
const tb = document.querySelector('#rank tbody')
tb.addEventListener('click', e => { if (e.target.closest('a')) return; const r = e.target.closest('tr.row'); if (r) toggle(r.dataset.id) })
tb.addEventListener('keydown', e => { const r = e.target.closest('tr.row'); if (r && e.target === r && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); toggle(r.dataset.id) } })
document.getElementById('tierlist').addEventListener('click', e => {
  const a = e.target.closest('[data-goto]'); if (!a) return
  const id = a.dataset.goto; if (state.market !== 'all' && !P.find(p => p.id === id && p.market === state.market)) { state.market = 'all'; renderTable() }
  if (!state.open.has(id)) toggle(id)
})

robot().then(r => { if (r?.last) document.getElementById('k-last').innerHTML = `${new Date(r.last).toLocaleTimeString(C.lang === 'ru' ? 'ru-RU' : 'en-GB', { hour: '2-digit', minute: '2-digit' })}<small>${esc(fmtDate(r.last, { day: 'numeric', month: 'short' }))}</small>` })
changes(20).then(x => { latest = x; renderLatest(); renderTable() })
startTracking()

// the hero scene; the SVG still stays on any failure
import('./hero3d.js').then(m => m.mountHero(document.getElementById('hero3d'), P)).catch(() => {})
