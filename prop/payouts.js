// QTF Props — the payout tracker page: firms ranked by what they paid on-chain in the chosen window, the latest payouts
// as a ticker, a 30-day chart. Data from prop_payout_stats (Supabase), filled by api/payouts.js every 20 minutes.
import { ALL_FIRMS, MARKETS } from './data.js'
import * as C from './common.js'
const { useDict, t, tx, esc, logo, header, footer, startTracking, SB, KEY } = C

useDict({
  en: { title: 'Prop firm payouts, read from the blockchain', skip: 'Skip to content',
    lede: 'Every payout a firm sends through Rise is recorded on Arbitrum before the trader withdraws it to a bank, a card or crypto. We read those records every 20 minutes and add them up per firm.',
    r1: '24H', r7: '7D', r30: '30D', rAll: 'All time', all: 'All', byFirm: 'By firm', byFirmP: 'Paid through Rise in the chosen window. Firms that also pay by bank or crypto show less than they pay.',
    thFirm: 'Firm', thPaid: 'Paid', thN: 'Payouts', thAvg: 'Average', thMax: 'Largest', thLast: 'Last payout', thAll: 'All time', kPaid: 'Paid', kN: 'Payouts', kFirms: 'Firms tracked', kSync: 'Last sync',
    days: 'Last 30 days', daysP: 'All tracked firms together, per day.', how: 'How it works', ago: 'ago', now: 'just now',
    status: s => `Tracking ${s} firms on Arbitrum`, empty: 'No payouts yet', emptyP: 'The tracker is collecting the first records. Totals appear after its first sync.',
    how1: 'Source: each firm’s Rise company account on Arbitrum One. A transfer of RiseUSD out of that account is one payout to a trader. Rise is the payroll service most futures firms use; the trader later withdraws to a bank, a card or crypto.',
    how2: 'What it misses: payouts sent outside Rise (bank wires, direct crypto, other processors), so a firm can pay more than shown here. The firm may also use its Rise account for other payments. Counting starts on 20 June 2026, when Rise moved to its RiseUSD ledger.' },
  ru: { title: 'Выплаты проп-фирм, прочитанные с блокчейна', skip: 'К содержанию',
    lede: 'Каждая выплата, которую фирма отправляет через Rise, записывается в Arbitrum до того, как трейдер выведет её на банк, карту или в крипту. Мы читаем эти записи каждые 20 минут и складываем по фирмам.',
    r1: '24ч', r7: '7д', r30: '30д', rAll: 'Всё время', all: 'Все', byFirm: 'По фирмам', byFirmP: 'Выплачено через Rise за выбранный период. Фирмы, которые платят ещё и банком или криптой, показаны меньше, чем платят.',
    thFirm: 'Фирма', thPaid: 'Выплачено', thN: 'Выплат', thAvg: 'Средняя', thMax: 'Крупнейшая', thLast: 'Последняя', thAll: 'За всё время', kPaid: 'Выплачено', kN: 'Выплат', kFirms: 'Фирм в трекере', kSync: 'Синхронизация',
    days: 'Последние 30 дней', daysP: 'Все фирмы вместе, по дням.', how: 'Как это работает', ago: 'назад', now: 'только что',
    status: s => `Следим за ${s} фирмами в Arbitrum`, empty: 'Выплат пока нет', emptyP: 'Трекер собирает первые записи. Суммы появятся после первой синхронизации.',
    how1: 'Источник: аккаунт компании в Rise у каждой фирмы, сеть Arbitrum One. Перевод RiseUSD из этого аккаунта — одна выплата трейдеру. Rise — платёжный сервис, через который платит большинство фьючерсных фирм; трейдер потом выводит на банк, карту или в крипту.',
    how2: 'Что не попадает: выплаты мимо Rise (банк, прямая крипта, другие процессоры), поэтому фирма может платить больше, чем здесь видно. Фирма также может использовать аккаунт Rise для других платежей. Подсчёт идёт с 20 июня 2026, когда Rise перешёл на учёт RiseUSD.' },
})

const FIRM = Object.fromEntries(ALL_FIRMS.map(f => [f.id, f]))
const TRACKED = 13
const state = { days: 30, market: 'all' }
let data = null
const usd = v => '$' + Math.round(+v || 0).toLocaleString('en-US')
const ago = d => { if (!d) return '—'; const m = Math.round((Date.now() - new Date(d)) / 60000); if (m < 1) return t('now'); if (m < 60) return `${m}m ${t('ago')}`; const h = Math.round(m / 60); if (h < 48) return `${h}h ${t('ago')}`; return `${Math.round(h / 24)}d ${t('ago')}` }
const marketsOf = id => new Set((FIRM[id]?.programs || []).filter(p => p.offered !== false).map(p => p.market))

async function load() {
  const r = await fetch(`${SB}/rest/v1/rpc/prop_payout_stats`, { method: 'POST', headers: { apikey: KEY, authorization: 'Bearer ' + KEY, 'content-type': 'application/json' }, body: JSON.stringify({ p_days: state.days }) }).catch(() => null)
  data = r?.ok ? await r.json() : null
  render()
}

function render() {
  document.documentElement.lang = C.lang
  header('payouts'); footer()
  document.title = t('title') + ' — QTF Props'
  for (const [id, k] of [['skip', 'skip'], ['h1', 'title'], ['lede', 'lede'], ['tbl-h', 'byFirm'], ['tbl-p', 'byFirmP'], ['days-h', 'days'], ['days-p', 'daysP'], ['how-h', 'how'], ['how1', 'how1'], ['how2', 'how2']]) document.getElementById(id).textContent = t(k)
  document.getElementById('status').textContent = t('status')(TRACKED)
  document.getElementById('range').innerHTML = [[1, 'r1'], [7, 'r7'], [30, 'r30'], [0, 'rAll']].map(([d, k]) => `<button type="button" aria-pressed="${state.days === d}" data-d="${d}" data-track="filter:range:${d}">${esc(t(k))}</button>`).join('')
  document.getElementById('mk').innerHTML = [['all', t('all')], ...Object.entries(MARKETS).map(([k, v]) => [k, tx(v)])].map(([k, l]) => `<button type="button" aria-pressed="${state.market === k}" data-m="${k}" data-track="filter:pmk:${k}">${esc(l)}</button>`).join('')
  const firms = (data?.firms || []).filter(f => state.market === 'all' || marketsOf(f.firm).has(state.market))
  const tot = data?.total || { sum: 0, n: 0 }
  document.getElementById('pk').innerHTML = [[t('kPaid'), usd(tot.sum)], [t('kN'), (tot.n || 0).toLocaleString('en-US')], [t('kFirms'), TRACKED], [t('kSync'), ago(data?.synced)]].map(([k, v]) => `<div class="kpi"><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')
  const max = Math.max(1, ...firms.map(f => +f.sum))
  document.getElementById('pay').innerHTML = `<thead><tr><th>#</th><th>${esc(t('thFirm'))}</th><th class="r">${esc(t('thPaid'))}</th><th class="r">${esc(t('thN'))}</th><th class="r">${esc(t('thAvg'))}</th><th class="r">${esc(t('thMax'))}</th><th>${esc(t('thLast'))}</th><th class="r">${esc(t('thAll'))}</th></tr></thead><tbody>${firms.length ? firms.map((f, i) => {
    const F = FIRM[f.firm] || { name: f.firm }, all = data.all?.[f.firm]
    return `<tr><td class="pos">${i + 1}</td><td><span class="firm firm--open">${logo(F)}<span class="firm__name">${esc(F.name)}</span></span></td>
      <td class="r"><div class="paybar"><i style="width:${(+f.sum / max * 100).toFixed(1)}%"></i><b class="num">${usd(f.sum)}</b></div></td>
      <td class="r num">${(+f.n).toLocaleString('en-US')}</td><td class="r num">${usd(f.avg)}</td><td class="r num">${usd(f.max)}</td><td class="num cell-sub">${esc(ago(f.last))}</td><td class="r num cell-sub">${all ? usd(all.sum) : '—'}</td></tr>`
  }).join('') : `<tr><td colspan="8"><div class="empty"><b>${esc(t('empty'))}</b>${esc(t('emptyP'))}</div></td></tr>`}</tbody>`
  // 30 days
  const map = Object.fromEntries((data?.days || []).map(x => [x.d, +x.sum])), out = []
  for (let i = 29; i >= 0; i--) { const d = new Date(Date.now() - i * 864e5).toISOString().slice(0, 10); out.push([d, map[d] || 0]) }
  const dm = Math.max(1, ...out.map(x => x[1]))
  document.getElementById('pchart').innerHTML = out.map(([d, v]) => `<div title="${d}: ${usd(v)}"><i style="height:${(v / dm * 100).toFixed(1)}%"></i></div>`).join('')
  document.getElementById('paxis').innerHTML = `<span>${out[0][0].slice(5)}</span><span>${out[29][0].slice(5)}</span>`
  // ticker
  const lt = data?.latest || [], tk = document.getElementById('ticker')
  tk.hidden = !lt.length
  if (lt.length) {
    const row = lt.map(p => `<a class="tick" href="https://arbiscan.io/tx/${esc(p.tx)}" target="_blank" rel="noopener" data-track="tx:${esc(p.firm)}">${logo(FIRM[p.firm] || { name: p.firm }, true)}<b>${esc((FIRM[p.firm] || {}).name || p.firm)}</b><span class="num">${usd(p.amount)}</span><span class="tick__ago">${esc(ago(p.at))}</span></a>`).join('')
    document.getElementById('ticker-track').innerHTML = row + row
  }
}

document.addEventListener('qtf:lang', render)
document.getElementById('range').addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (!b) return; state.days = +b.dataset.d; load() })
document.getElementById('mk').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (!b) return; state.market = b.dataset.m; render() })
document.getElementById('ticker-pause').addEventListener('click', e => { const tk = document.getElementById('ticker'); tk.classList.toggle('is-paused'); e.currentTarget.textContent = tk.classList.contains('is-paused') ? '▶' : '❚❚' })
render(); load(); startTracking()
setInterval(load, 120000)
