// QTF Props — renders the tier list, the comparison table and the firm cards from data.js, switches EN / RU,
// and mounts the three.js hero (its SVG still stays if WebGL is refused).
import { CHECKED, FIRMS, MARKETS, TIERS, WEIGHTS, programs } from './data.js'

const DICT = {
  en: {
    skip: 'Skip to content', navTiers: 'Tiers', navCompare: 'Compare', navFirms: 'Firms', navMethod: 'Method', navJournal: 'Journal',
    cta: 'Compare prop firms', cta2: 'See the tier list', notice: 'Prices and rules checked on 18 December 2026',
    h1: 'Prop firm comparison and tier list',
    lead: 'FTMO and FundedNext, split into CFD, futures and crypto perps. Each program gets a score for payouts, rules, price and trading costs, then a tier from S to D.',
    fPrograms: 'Programs scored', fFirms: 'Firms', fMarkets: 'Markets', heroAria: 'Five tiers, S to D, stacked as glass slabs, each program a lit bead on its tier',
    tiersH: 'Tier list from S to D.', tiersH2: 'Payout record weighs most.', empty: 'No program here yet',
    cmpH: 'Programs side by side.', cmpH2: 'Filter by market, sort by any score.', sortBy: 'Sort by', sTotal: 'Total score', all: 'All markets',
    cPayout: 'Payout record', cRules: 'Rules', cPrice: 'Price', cCosts: 'Commission and spread', thProgram: 'Program', thTier: 'Tier', thScore: 'Score', cmpCap: 'Prop firm programs with their scores',
    firmsH: 'Firms and their programs.', firmsH2: 'One firm, a block per market.', models: 'Models', price: 'Price', rules: 'Rules', split: 'Profit split', payouts: 'Payouts', costs: 'Commission and spread',
    pros: 'Strong', cons: 'Weak', visit: 'Visit', notOffered: 'Not offered', override: 'Tier set by hand',
    methodH: 'How the score works.', methodH2: 'Four criteria, one formula, overrides shown.',
    wPayout: 'Payout record — paid on time, for how long, denied payouts', wRules: 'Rules — targets, drawdown type, consistency, caps', wPrice: 'Price — cost per account, refunds, activation fees', wCosts: 'Commission and spread — what each trade costs',
    rS: 'S — payout record 88+ and total 75+', rA: 'A — total 70+', rB: 'B — everything else that pays', rC: 'C — pays (60+), but rules under 45', rD: 'D — payout record under 35',
    faqH: 'Questions about the tiers',
    q1: 'Why does the payout record weigh 40%?', a1: 'A cheap challenge with easy rules is worth nothing if the firm does not pay. Price and costs only matter once payouts are certain.',
    q2: 'Why is one firm in two tiers?', a2: 'Each market is its own program with its own rules and payout history. FTMO futures started in September 2026, so its record is months old.',
    q3: 'Can a tier change?', a3: 'Yes. Every firm is checked again when it changes rules or prices, and a tier set by hand always says why.',
    q4: 'Do firms pay to be listed?', a4: 'No. Links go straight to the firm’s own site; no tier is for sale.',
    q5: 'Where do the numbers come from?', a5: 'From each firm’s own rules and pricing pages, read on the date shown on its block. Payout totals are the firms’ own figures.',
    q6: 'Why are crypto perps empty?', a6: 'Neither FTMO nor FundedNext offers crypto perpetuals; both trade crypto only as CFDs. Perp firms come in a later update.',
    closeH: 'Pick a firm that pays', closeP: 'Four programs scored today, more firms added every month.',
    lede: 'Prop firm scores from a trader with 100+ payouts since 2020.', fCompare: 'Compare', fTable: 'Table', fScore: 'Scoring', fFaq: 'Questions',
    legal: 'Scores are opinion, not financial advice. Firm names belong to their owners.', checked: 'Checked',
  },
  ru: {
    skip: 'К содержанию', navTiers: 'Тиры', navCompare: 'Сравнение', navFirms: 'Фирмы', navMethod: 'Методика', navJournal: 'Журнал',
    cta: 'Сравнить пропы', cta2: 'Открыть тир-лист', notice: 'Цены и правила проверены 18 декабря 2026',
    h1: 'Сравнение проп-фирм и тир-лист',
    lead: 'FTMO и FundedNext, отдельно CFD, фьючерсы и крипто-перпы. Каждая программа получает балл за выплаты, правила, цену и торговые издержки, затем тир от S до D.',
    fPrograms: 'Программ оценено', fFirms: 'Фирм', fMarkets: 'Рынков', heroAria: 'Пять тиров от S до D стеклянными плитами, каждая программа — светящаяся точка на своём тире',
    tiersH: 'Тир-лист от S до D.', tiersH2: 'Больше всего весит история выплат.', empty: 'Пока нет программ',
    cmpH: 'Программы рядом.', cmpH2: 'Фильтр по рынку, сортировка по любому баллу.', sortBy: 'Сортировка', sTotal: 'Общий балл', all: 'Все рынки',
    cPayout: 'Выплаты', cRules: 'Правила', cPrice: 'Цена', cCosts: 'Комиссия и спред', thProgram: 'Программа', thTier: 'Тир', thScore: 'Балл', cmpCap: 'Программы проп-фирм и их баллы',
    firmsH: 'Фирмы и их программы.', firmsH2: 'Одна фирма, блок на каждый рынок.', models: 'Модели', price: 'Цена', rules: 'Правила', split: 'Сплит', payouts: 'Выплаты', costs: 'Комиссия и спред',
    pros: 'Сильное', cons: 'Слабое', visit: 'Сайт', notOffered: 'Не предлагается', override: 'Тир поставлен вручную',
    methodH: 'Как считается балл.', methodH2: 'Четыре критерия, одна формула, ручные правки видны.',
    wPayout: 'Выплаты — платят ли вовремя, как долго, отказы', wRules: 'Правила — цели, тип просадки, консистенция, лимиты', wPrice: 'Цена — стоимость аккаунта, возвраты, активация', wCosts: 'Комиссия и спред — сколько стоит каждая сделка',
    rS: 'S — выплаты 88+ и общий 75+', rA: 'A — общий 70+', rB: 'B — всё остальное, что платит', rC: 'C — платит (60+), но правила ниже 45', rD: 'D — выплаты ниже 35',
    faqH: 'Вопросы о тирах',
    q1: 'Почему история выплат весит 40%?', a1: 'Дешёвый челлендж с лёгкими правилами ничего не стоит, если фирма не платит. Цена и издержки важны, только когда выплаты гарантированы.',
    q2: 'Почему одна фирма в двух тирах?', a2: 'Каждый рынок — отдельная программа со своими правилами и историей выплат. Фьючерсы FTMO стартовали в сентябре 2026, их история — несколько месяцев.',
    q3: 'Может ли тир измениться?', a3: 'Да. Фирму проверяем заново при каждой смене правил или цен, а у тира, поставленного вручную, всегда указана причина.',
    q4: 'Платят ли фирмы за место?', a4: 'Нет. Ссылки ведут на сайт фирмы напрямую; тиры не продаются.',
    q5: 'Откуда цифры?', a5: 'Со страниц правил и цен самих фирм, прочитанных в дату, указанную в блоке фирмы. Суммы выплат — данные самих фирм.',
    q6: 'Почему пусто в крипто-перпах?', a6: 'Ни FTMO, ни FundedNext не предлагают перпетуалы; крипта у обеих только как CFD. Перп-фирмы добавим в следующих обновлениях.',
    closeH: 'Выберите фирму, которая платит', closeP: 'Сегодня оценено четыре программы, новые фирмы добавляем каждый месяц.',
    lede: 'Оценки проп-фирм от трейдера со 100+ выплатами с 2020 года.', fCompare: 'Сравнение', fTable: 'Таблица', fScore: 'Методика', fFaq: 'Вопросы',
    legal: 'Оценки — мнение, а не финансовый совет. Названия фирм принадлежат их владельцам.', checked: 'Проверено',
  },
}

let lang = (() => { try { const s = localStorage.getItem('qtf-props-lang'); if (s) return s } catch {} return /^ru|^uz|^kk|^uk/i.test(navigator.language || '') ? 'ru' : 'en' })()
const t = k => DICT[lang][k] ?? DICT.en[k] ?? k
const tx = v => v == null ? '' : typeof v === 'string' ? v : (v[lang] ?? v.en)
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const ORDER = ['S', 'A', 'B', 'C', 'D'], CRIT = [['payout', 'cPayout'], ['rules', 'cRules'], ['price', 'cPrice'], ['costs', 'cCosts']]
const state = { market: 'all', sort: 'total' }
const P = programs()

const badge = tier => `<span class="tier-badge" data-tier="${tier}">${tier}</span>`
const meter = v => `<span class="meter" style="--v:${v}"><i></i><b>${v}</b></span>`
const date = () => new Date(CHECKED + 'T12:00:00').toLocaleDateString(lang === 'ru' ? 'ru-RU' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' })

function renderStatic() {
  document.documentElement.lang = lang
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n) })
  document.querySelectorAll('[data-i18n-aria]').forEach(el => el.setAttribute('aria-label', t(el.dataset.i18nAria)))
  document.querySelector('[data-lang-toggle]').textContent = lang === 'ru' ? 'EN' : 'RU'
  document.querySelector('[data-lang-toggle]').setAttribute('aria-label', lang === 'ru' ? 'Switch to English' : 'Переключить на русский')
  document.querySelector('[data-lang-toggle-foot]').textContent = lang === 'ru' ? 'English' : 'Русский'
  document.getElementById('f-programs').textContent = P.length
  document.getElementById('f-firms').textContent = FIRMS.length
}

function renderTiers() {
  document.getElementById('tierlist').innerHTML = ORDER.map(k => {
    const [name, desc] = TIERS[k][lang] || TIERS[k].en, items = P.filter(p => p.tier === k).sort((a, b) => b.total - a.total)
    return `<div class="tier-row" data-tier="${k}">
      <div class="tier-key"><span class="tier-letter">${k}</span><div><b>${esc(name)}</b><span>${esc(desc)}</span></div></div>
      <div class="tier-items">${items.length ? items.map(p => `<a class="tchip" href="#prog-${p.id}"><span class="tchip__firm">${esc(p.firm.name)}</span><span class="tchip__prog">${esc(tx(MARKETS[p.market]))}</span><span class="tchip__score">${p.total}</span></a>`).join('') : `<span class="tier-empty">${esc(t('empty'))}</span>`}</div>
    </div>`
  }).join('')
}

function renderCompare() {
  const used = [...new Set(P.map(p => p.market))]
  document.getElementById('cmp-market').innerHTML = [['all', t('all')], ...Object.entries(MARKETS).map(([k, v]) => [k, tx(v)])].map(([k, l]) =>
    `<button type="button" class="chipbtn${state.market === k ? ' on' : ''}" aria-pressed="${state.market === k}" data-market="${k}"${k !== 'all' && !used.includes(k) ? ' data-none' : ''}>${esc(l)}</button>`).join('')
  const rows = P.filter(p => state.market === 'all' || p.market === state.market)
    .sort((a, b) => (state.sort === 'total' ? b.total - a.total : b.scores[state.sort] - a.scores[state.sort]) || ORDER.indexOf(a.tier) - ORDER.indexOf(b.tier))
  document.querySelector('#cmp tbody').innerHTML = rows.length ? rows.map(p => `<tr>
      <th scope="row"><a class="cmp-name" href="#prog-${p.id}"><b>${esc(p.firm.name)}</b><span>${esc(tx(MARKETS[p.market]))} · ${esc(p.name)}</span><span>${esc(tx(p.price).split(',')[0])}</span></a></th>
      <td>${badge(p.tier)}</td>${CRIT.map(([k, l]) => `<td data-label="${esc(t(l))}" title="${esc(tx(p.why[k]))}">${meter(p.scores[k])}</td>`).join('')}<td class="cmp-total">${p.total}</td></tr>`).join('')
    : `<tr><td colspan="7" class="cmp-none">${esc(t('notOffered'))}</td></tr>`
}

function renderFirms() {
  // one section per firm, placed before the method section: a firm takes up to two screens, the list grows by sections
  document.querySelectorAll('main > section.firm').forEach(n => n.remove())
  const html = FIRMS.map((f, i) => `<section class="section firm" id="firm-${f.id}" aria-labelledby="firm-${f.id}-h" style="--h: 2">
    <div class="wrap">
    <div class="section-head firm__head">
      ${i === 0 ? `<p class="t-label">${esc(t('firmsH'))} ${esc(t('firmsH2'))}</p>` : ''}
      <h2 id="firm-${f.id}-h">${esc(f.name)}. <span class="muted">${esc(tx(f.record))}</span></h2>
      <p class="firm__record">${esc(t('checked'))}: ${esc(date())}</p>
    </div>
    <div class="firm__progs">${f.programs.map(p => {
      if (p.offered === false) return `<div class="prog prog--off" id="prog-${p.id}"><div class="prog__top"><span class="prog__market">${esc(tx(MARKETS[p.market]))}</span><span class="tier-badge" data-tier="none">—</span></div><p class="prog__note">${esc(tx(p.note))}</p></div>`
      const q = P.find(x => x.id === p.id)
      return `<div class="prog" id="prog-${p.id}" data-tier="${q.tier}">
        <div class="prog__top"><span class="prog__market">${esc(tx(MARKETS[p.market]))}</span>${badge(q.tier)}</div>
        <h3>${esc(p.name)} <span class="prog__score">${q.total}<small>/100</small></span></h3>
        ${p.override ? `<p class="prog__override">${esc(t('override'))}: ${esc(tx(p.override.why))}</p>` : ''}
        <div class="prog__meters">${CRIT.map(([k, l]) => `<div class="pm"><span>${esc(t(l))}</span>${meter(p.scores[k])}<small>${esc(tx(p.why[k]))}</small></div>`).join('')}</div>
        <dl class="prog__facts">${[['models', p.models], ['price', p.price], ['split', p.split], ['payouts', p.payouts], ['rules', p.rules], ['costs', p.costs]].map(([k, v]) => `<div><dt>${esc(t(k))}</dt><dd>${esc(tx(v))}</dd></div>`).join('')}</dl>
        <div class="prog__pc"><div><b>${esc(t('pros'))}</b><ul>${p.pros.map(x => `<li>${esc(tx(x))}</li>`).join('')}</ul></div><div><b>${esc(t('cons'))}</b><ul>${p.cons.map(x => `<li>${esc(tx(x))}</li>`).join('')}</ul></div></div>
        <a class="btn btn--secondary prog__go" href="${f.site}" rel="nofollow noopener" target="_blank">${esc(t('visit'))} ${esc(f.name)}</a>
      </div>`
    }).join('')}</div>
    </div>
  </section>`).join('')
  document.getElementById('method').insertAdjacentHTML('beforebegin', html)
  document.getElementById('nav-firms-link').href = '#firm-' + FIRMS[0].id
  document.getElementById('nav-firms').innerHTML = FIRMS.map(f => `<div class="menu-col span-3"><p class="t-label">${esc(f.name)}</p>${f.programs.filter(p => p.offered !== false).map(p => { const q = P.find(x => x.id === p.id); return `<a href="#prog-${p.id}">${esc(tx(MARKETS[p.market]))} · ${q.tier}<span>${esc(p.name)}, ${q.total}/100</span></a>` }).join('')}</div>`).join('')
}

function renderMethod() {
  document.getElementById('tierrules').innerHTML = ORDER.map(k => `<li><span class="rows__name">${badge(k)} ${esc(t('r' + k).slice(4))}</span><span class="rows__value">${esc((TIERS[k][lang] || TIERS[k].en)[0])}</span></li>`).join('')
  document.getElementById('faqlist').innerHTML = [1, 2, 4, 5, 6].map(i => `<div class="faq__item"><h3>${esc(t('q' + i))}</h3><p>${esc(t('a' + i))}</p></div>`).join('')
}

const all = () => { renderStatic(); renderTiers(); renderCompare(); renderFirms(); renderMethod() }
all()

document.getElementById('cmp-market').addEventListener('click', e => { const b = e.target.closest('[data-market]'); if (!b) return; state.market = b.dataset.market; renderCompare() })
document.getElementById('cmp-sort').addEventListener('change', e => { state.sort = e.target.value; renderCompare() })
const flip = () => { lang = lang === 'ru' ? 'en' : 'ru'; try { localStorage.setItem('qtf-props-lang', lang) } catch {} all() }
document.querySelector('[data-lang-toggle]').addEventListener('click', flip)
document.querySelector('[data-lang-toggle-foot]').addEventListener('click', flip)

// the hero scene: three.js from the CDN; the SVG still stays on any failure
const host = document.getElementById('hero3d')
import('./hero3d.js').then(m => m.mountHero(host, P)).catch(() => {})
