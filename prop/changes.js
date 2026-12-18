// QTF Props — the rule changes feed: newest first, grouped by day, filter by firm and kind.
import { ALL_FIRMS as FIRMS } from './data.js'
import * as C from './common.js'
const { useDict, t, esc, logo, header, footer, robot, changes, changeHtml, dayLabel, fmtDate, startTracking } = C

useDict({
  en: { title: 'Prop firm rule changes', all: 'All firms', anyKind: 'Any change',
    lede: 'The robot reads each firm’s rules, pricing and terms pages every 6 hours. When the text changes and the next check agrees, the change lands here: the old line, the new line, and a link to the page.',
    status: n => `Watching ${n} pages`, last: 'last check', noneH: 'No rule changes yet', noneP: 'The first check stores each page as it is today. Changes appear after a later check finds different text and the one after agrees.',
    watchH: 'Pages we watch', watchP: 'Each firm’s own pages: rules pages where we have them, otherwise the program’s home page, where prices and headline rules sit.', thFirm: 'Firm', thPage: 'Page', thLink: 'Link', skip: 'Skip to content' },
  ru: { title: 'Изменения правил проп-фирм', all: 'Все фирмы', anyKind: 'Любые',
    lede: 'Робот каждые 6 часов читает страницы правил, цен и условий каждой фирмы. Если текст изменился и следующая проверка это подтвердила, изменение появляется здесь: старая строка, новая строка и ссылка на страницу.',
    status: n => `Следим за ${n} страницами`, last: 'последняя проверка', noneH: 'Изменений пока нет', noneP: 'Первая проверка сохраняет каждую страницу как есть сегодня. Изменения появятся, когда следующая проверка найдёт другой текст, а ещё одна его подтвердит.',
    watchH: 'Страницы под наблюдением', watchP: 'Собственные страницы фирм: страницы правил, где они есть, иначе главная страница программы, где стоят цены и основные правила.', thFirm: 'Фирма', thPage: 'Страница', thLink: 'Ссылка', skip: 'К содержанию' },
})

const byName = Object.fromEntries(FIRMS.map(f => [f.name, f]))
const pages = (() => { const seen = new Set(), out = []
  for (const f of FIRMS) for (const w of (f.watch?.length ? f.watch : f.programs.filter(p => p.site && p.offered !== false).map(p => ({ label: p.name, url: p.site })))) if (!seen.has(w.url)) { seen.add(w.url); out.push({ ...w, f }) }
  return out })()
const state = { firm: (location.hash.slice(1) && FIRMS.find(f => f.id === location.hash.slice(1))?.name) || 'all', kind: 'all' }
let list = [], rb = null

function render() {
  document.documentElement.lang = C.lang
  header('changes'); footer()
  document.title = t('title') + ' — QTF Props'
  document.getElementById('skip').textContent = t('skip')
  document.getElementById('h1').textContent = t('title')
  document.getElementById('lede').textContent = t('lede')
  document.getElementById('status').textContent = t('status')(pages.length) + (rb?.last ? ` · ${t('last')} ${new Date(rb.last).toLocaleString(C.lang === 'ru' ? 'ru-RU' : 'en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}` : '')
  document.getElementById('firms').innerHTML = [['all', t('all')], ...FIRMS.map(f => [f.name, f.name])].map(([k, l]) => `<button type="button" aria-pressed="${state.firm === k}" data-f="${esc(k)}" data-track="filter:firm:${esc(k)}">${esc(l)}<span class="n">${k === 'all' ? list.length : list.filter(c => c.firm === k).length}</span></button>`).join('')
  document.getElementById('kinds').innerHTML = [['all', t('anyKind')], ['changed', t('kChanged')], ['added', t('kAdded')], ['removed', t('kRemoved')]].map(([k, l]) => `<button type="button" aria-pressed="${state.kind === k}" data-k="${k}" data-track="filter:kind:${k}">${esc(l)}</button>`).join('')
  const rows = list.filter(c => (state.firm === 'all' || c.firm === state.firm) && (state.kind === 'all' || c.kind === state.kind))
  let html = '', day = ''
  for (const c of rows) { const d = dayLabel(c.at); if (d !== day) { html += `<h2 class="day">${esc(d)}</h2>`; day = d } html += changeHtml(c, byName[c.firm]) }
  document.getElementById('feed').innerHTML = rows.length ? `<div class="feed">${html}</div>` : `<div class="empty"><b>${esc(t('noneH'))}</b>${esc(t('noneP'))}</div>`
  document.getElementById('watch-h').textContent = t('watchH'); document.getElementById('watch-p').textContent = t('watchP')
  document.getElementById('watch').innerHTML = `<thead><tr><th>${esc(t('thFirm'))}</th><th>${esc(t('thPage'))}</th><th>${esc(t('thLink'))}</th></tr></thead><tbody>${pages.map(p => `<tr><td><span style="display:inline-flex;gap:10px;align-items:center">${logo(p.f, true)}${esc(p.f.name)}</span></td><td>${esc(p.label)}</td><td><a href="${esc(p.url)}" rel="nofollow noopener" target="_blank" data-track="source:${esc(p.f.name)}">${esc(new URL(p.url).pathname)} ↗</a></td></tr>`).join('')}</tbody>`
}

render()
document.addEventListener('qtf:lang', render)
document.getElementById('firms').addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (!b) return; state.firm = b.dataset.f; render() })
document.getElementById('kinds').addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b) return; state.kind = b.dataset.k; render() })
Promise.all([changes(300), robot()]).then(([c, r]) => { list = c; rb = r; render() })
startTracking()
