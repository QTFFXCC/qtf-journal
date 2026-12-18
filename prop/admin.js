// QTF Props admin: sign in with the QTF Journal account; prop_stats() answers only the admin role,
// so the page shows nothing to anyone else even if they open it.
import { SB, KEY, esc, mark } from './common.js'
document.getElementById('adm-brand').insertAdjacentHTML('afterbegin', mark(28))

const sb = window.supabase.createClient(SB, KEY, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'qtf-props-admin' } })
const $ = id => document.getElementById(id)
let days = 30

const fmt = n => Number(n || 0).toLocaleString('ru-RU')
const when = d => d ? new Date(d).toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—'
const list = (id, rows, key) => {
  const max = Math.max(1, ...rows.map(r => r.n))
  $(id).innerHTML = rows.length ? rows.map(r => `<li style="--w:${Math.round(r.n / max * 100)}"><span title="${esc(r[key])}">${esc(r[key] || '—')}</span><b>${fmt(r.n)}</b></li>`).join('') : '<li><span class="muted">пока пусто</span><b></b></li>'
}

async function show() {
  const { data: { session } } = await sb.auth.getSession()
  if (!session) { $('login').hidden = false; $('dash').hidden = true; $('who').innerHTML = ''; return }
  $('who').innerHTML = `<span class="muted" style="font-size:13px">${esc(session.user.email)}</span><button class="btn btn--ghost" type="button" id="out">Выйти</button>`
  $('out').onclick = async () => { await sb.auth.signOut(); show() }
  const { data, error } = await sb.rpc('prop_stats', { p_days: days })
  if (error) { $('login').hidden = false; $('dash').hidden = true; $('err').textContent = /admins only/.test(error.message) ? 'У этого аккаунта нет роли admin.' : 'Ошибка: ' + error.message; return }
  $('login').hidden = true; $('dash').hidden = false
  render(data)
}

function render(d) {
  $('range').innerHTML = [[1, 'Сегодня'], [7, '7 дней'], [30, '30 дней'], [90, '90 дней']].map(([n, l]) => `<button type="button" aria-pressed="${days === n}" data-d="${n}">${l}</button>`).join('')
  $('range-p').textContent = days === 1 ? 'за сегодня' : `за ${days} дней`
  const T = d.totals || {}, D = d.today || {}
  const ctr = T.visitors ? Math.round((T.clicks / T.visitors) * 100) / 100 : 0
  $('cards').innerHTML = [
    ['Уникальные посетители', fmt(T.visitors), `сегодня ${fmt(D.visitors)}`],
    ['Просмотры', fmt(T.views), `сегодня ${fmt(D.views)}`],
    ['Клики', fmt(T.clicks), `${ctr} на посетителя`],
    ['Фильтры и сортировка', fmt(T.filters), ''],
  ].map(([l, v, s]) => `<div class="panel card"><dt>${l}</dt><dd>${v}<small>${s}</small></dd></div>`).join('')

  // days chart: every day of the range, empty days included
  const map = Object.fromEntries((d.days || []).map(x => [x.day, x])), out = []
  for (let i = Math.min(days, 90) - 1; i >= 0; i--) { const dt = new Date(Date.now() - i * 864e5).toISOString().slice(0, 10); out.push(map[dt] || { day: dt, views: 0, visitors: 0, clicks: 0 }) }
  const max = Math.max(1, ...out.map(x => x.views + x.clicks))
  $('chart').innerHTML = out.map(x => `<div title="${x.day}: ${x.visitors} уник., ${x.views} просм., ${x.clicks} кликов"><i style="height:${x.clicks / max * 100}%;background:var(--tB)"></i><i style="height:${Math.max(0, x.views - x.visitors) / max * 100}%"></i><i class="v" style="height:${x.visitors / max * 100}%"></i></div>`).join('')
  $('axis').innerHTML = `<span>${out[0].day.slice(5)}</span><span>${out[out.length - 1].day.slice(5)}</span>`

  list('l-clicks', d.clicks || [], 'target'); list('l-refs', d.refs || [], 'ref'); list('l-filters', d.filters || [], 'target')
  list('l-pages', d.pages || [], 'page'); list('l-devices', d.devices || [], 'device'); list('l-langs', d.langs || [], 'lang')

  $('robot').innerHTML = `<thead><tr><th>Фирма</th><th>Страница</th><th>Статус</th><th>Проверено</th><th>Последнее изменение</th><th>Символов</th></tr></thead><tbody>${(d.robot || []).map(r => `<tr>
    <td>${esc(r.firm)}</td><td><a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.label)} ↗</a></td>
    <td>${r.err ? `<span class="bad">${esc(r.err)}</span>` : r.pending ? '<span class="warn">ждёт подтверждения</span>' : '<span class="ok">OK</span>'}</td>
    <td class="num">${when(r.checked_at)}</td><td class="num">${when(r.changed_at)}</td><td class="num">${fmt(r.chars)}</td></tr>`).join('') || '<tr><td colspan="6" class="muted">Робот ещё не запускался.</td></tr>'}</tbody>`

  $('chg').innerHTML = `<thead><tr><th>Когда</th><th>Фирма</th><th>Страница</th><th>Тип</th><th>Строк</th><th></th></tr></thead><tbody>${(d.changes || []).map(c => `<tr>
    <td class="num">${when(c.at)}</td><td>${esc(c.firm)}</td><td><a href="${esc(c.url)}" target="_blank" rel="noopener">${esc(c.label)} ↗</a></td>
    <td><span class="kind kind--${esc(c.kind)}">${esc(c.kind)}</span></td><td class="num">${c.n}</td>
    <td><button class="btn switch" type="button" data-hide="${c.id}" data-v="${!c.hidden}">${c.hidden ? 'Показать' : 'Скрыть'}</button></td></tr>`).join('') || '<tr><td colspan="6" class="muted">Изменений пока нет.</td></tr>'}</tbody>`
}

$('form').addEventListener('submit', async e => {
  e.preventDefault(); $('err').textContent = ''
  const f = new FormData(e.target)
  const { error } = await sb.auth.signInWithPassword({ email: f.get('email'), password: f.get('password') })
  if (error) { $('err').textContent = 'Не удалось войти: проверь email и пароль.'; return }
  e.target.reset(); show()
})
$('range').addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (!b) return; days = +b.dataset.d; show() })
$('reload').onclick = show
$('chg').addEventListener('click', async e => {
  const b = e.target.closest('[data-hide]'); if (!b) return
  b.disabled = true
  const { error } = await sb.rpc('prop_hide', { p_id: +b.dataset.hide, p_hidden: b.dataset.v === 'true' })
  if (error) { b.textContent = 'Ошибка'; return }
  show()
})
show()
