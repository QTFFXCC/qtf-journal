// Shared by every page: language, the header and footer, logos, score colours, Supabase reads, and the visit counter
// (a random id kept in this browser, the page, the referring site's host and the screen class; no IP, no location).
export const SB = 'https://nyyidbwfxzvfnxghgpdf.supabase.co'
export const KEY = 'sb_publishable_xjeRDm_pFePNGbaGdzlh6w_y3K3YZpF'

const COMMON = {
  en: { skip: 'Skip to content', nRank: 'Rankings', nPayouts: 'Payouts', nChanges: 'Rule changes', nMethod: 'Method', nJournal: 'Journal', lang: 'RU', langAria: 'Переключить на русский',
    legal: 'Scores are opinion, not financial advice. Firm names and logos belong to their owners.', fRank: 'Rankings', fChanges: 'Rule changes', fMethod: 'Method',
    kChanged: 'Changed', kAdded: 'New rules', kRemoved: 'Removed', source: 'Source page', ago: 'ago', today: 'Today', yesterday: 'Yesterday' },
  ru: { skip: 'К содержанию', nRank: 'Рейтинг', nPayouts: 'Выплаты', nChanges: 'Изменения правил', nMethod: 'Методика', nJournal: 'Журнал', lang: 'EN', langAria: 'Switch to English',
    legal: 'Оценки — мнение, а не финансовый совет. Названия и логотипы фирм принадлежат их владельцам.', fRank: 'Рейтинг', fChanges: 'Изменения правил', fMethod: 'Методика',
    kChanged: 'Изменено', kAdded: 'Новые правила', kRemoved: 'Удалено', source: 'Страница фирмы', ago: 'назад', today: 'Сегодня', yesterday: 'Вчера' },
}

export let lang = (() => { try { const s = localStorage.getItem('qtf-props-lang'); if (s) return s } catch {} return /^(ru|uz|kk|uk|be)/i.test(navigator.language || '') ? 'ru' : 'en' })()
let DICT = COMMON
export const useDict = d => { DICT = { en: { ...COMMON.en, ...d.en }, ru: { ...COMMON.ru, ...d.ru } } }
export const t = k => DICT[lang]?.[k] ?? DICT.en[k] ?? k
export const tx = v => v == null ? '' : typeof v === 'string' ? v : (v[lang] ?? v.en)
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
export const tone = v => v >= 85 ? 5 : v >= 75 ? 4 : v >= 65 ? 3 : v >= 55 ? 2 : 1
export const fmtDate = (d, opt = { day: 'numeric', month: 'short', year: 'numeric' }) => new Date(d).toLocaleDateString(lang === 'ru' ? 'ru-RU' : 'en-GB', opt)

// a firm's logo; the initials stand in when the image fails
export const logo = (f, sm) => `<span class="logo${sm ? ' logo--sm' : ''}">${f.domain ? `<img src="/api/logo?d=${encodeURIComponent(f.domain)}" alt="" loading="lazy" width="34" height="34" data-initials="${esc(f.name.slice(0, 2))}">` : `<span>${esc(f.name.slice(0, 2))}</span>`}</span>`
addEventListener('error', e => {
  const img = e.target
  if (img?.tagName === 'IMG' && img.dataset.initials) { const s = img.parentElement; s.classList.add('logo--txt'); s.textContent = img.dataset.initials }
}, true)

// the QTF mark, same as QTF Journal ("Stipple": a Q of dots, the tail one solid dot); the dots gather once per load
let gathered = false
export function mark(size = 28) {
  const g = !gathered; gathered = true
  const n = 20, r = 2.7, dots = Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2 - Math.PI / 2; return [30 + 17 * Math.cos(a), 30 + 17 * Math.sin(a), i] })
  return `<svg class="qmark${g ? ' gather' : ''}" width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">
    <defs><linearGradient id="qm-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2a2d"/><stop offset="1" stop-color="#0b0b0c"/></linearGradient></defs>
    <rect x=".5" y=".5" width="63" height="63" rx="16" fill="url(#qm-g)" stroke="rgba(255,255,255,.18)"/>
    <g transform="translate(-1.5 -1.5) scale(1.05)">${dots.map(([x, y, i]) => `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${r}" fill="#f5f5f7" style="--i:${i};--dx:${(Math.cos(i * 2.4) * 22).toFixed(1)}px;--dy:${(Math.sin(i * 3.7) * 22).toFixed(1)}px"/>`).join('')}
    <circle class="qmark__tail" cx="49" cy="49" r="6" fill="#f5f5f7"/></g></svg>`
}

export function header(active) {
  const el = document.getElementById('top'); if (!el) return
  const cur = k => active === k ? ' aria-current="page"' : ''
  el.innerHTML = `<div class="wrap top__bar">
    <a class="brand" href="/" aria-label="QTF Props">${mark(28)}<span>QTF <b>Props</b></span></a>
    <nav class="top__nav" aria-label="Main">
      <a href="/"${cur('rank')} data-track="nav:rankings">${esc(t('nRank'))}</a>
      <a href="/payouts"${cur('payouts')} data-track="nav:payouts">${esc(t('nPayouts'))}</a>
      <a href="/changes"${cur('changes')} data-track="nav:changes">${esc(t('nChanges'))}<span class="count" id="chg-count" hidden></span></a>
      <a href="/#method" data-track="nav:method">${esc(t('nMethod'))}</a>
    </nav>
    <div class="top__end">
      <button class="chipx" type="button" id="lang-btn" aria-label="${esc(t('langAria'))}" data-track="lang">${esc(t('lang'))}</button>
      <a class="chipx chipx--ink" href="https://journal.qprime.studio" data-track="out:journal">${esc(t('nJournal'))} <span aria-hidden="true">↗</span></a>
    </div></div>`
  el.querySelector('#lang-btn').onclick = () => { lang = lang === 'ru' ? 'en' : 'ru'; try { localStorage.setItem('qtf-props-lang', lang) } catch {}; document.dispatchEvent(new Event('qtf:lang')) }
  robot().then(r => { const c = document.getElementById('chg-count'); if (c && r?.changes30) { c.textContent = r.changes30; c.hidden = false } })
}

export function footer() {
  const el = document.getElementById('foot'); if (!el) return
  el.innerHTML = `<div class="wrap foot__row">
    <span class="foot__brand">${mark(20)}<span>© 2026 QTF · ${esc(t('legal'))}</span></span>
    <nav aria-label="Footer"><a href="/">${esc(t('fRank'))}</a><a href="/payouts">${esc(t('nPayouts'))}</a><a href="/changes">${esc(t('fChanges'))}</a><a href="/#method">${esc(t('fMethod'))}</a><a href="https://journal.qprime.studio">QTF Journal</a></nav></div>`
}

const rest = (path, opt = {}) => fetch(SB + path, { ...opt, headers: { apikey: KEY, authorization: 'Bearer ' + KEY, 'content-type': 'application/json', ...(opt.headers || {}) } }).then(r => r.ok ? r.json() : null).catch(() => null)
let robotP
export const robot = () => (robotP ||= rest('/rest/v1/rpc/prop_robot', { method: 'POST', body: '{}' }))
export const changes = (limit = 200) => rest(`/rest/v1/prop_changes?select=id,at,firm,url,label,kind,pairs,added,removed&order=at.desc&limit=${limit}`).then(x => x || [])

// the visit counter
const vid = (() => { try { let v = localStorage.getItem('qtf-props-vid'); if (!v) { v = crypto.randomUUID(); localStorage.setItem('qtf-props-vid', v) } return v } catch { return 'anon' } })()
const device = () => innerWidth < 640 ? 'mobile' : innerWidth < 1024 ? 'tablet' : 'desktop'
const refHost = () => { try { const h = new URL(document.referrer).host; return h && h !== location.host ? h : '' } catch { return '' } }
export function track(kind, target = '') {
  if (/^(localhost|127\.)/.test(location.hostname) || navigator.webdriver) return
  const body = JSON.stringify({ p_kind: kind, p_page: location.pathname.replace(/\.html$/, '') || '/', p_target: target, p_ref: kind === 'view' ? refHost() : '', p_vid: vid, p_device: device(), p_lang: lang })
  fetch(SB + '/rest/v1/rpc/prop_track', { method: 'POST', keepalive: true, headers: { apikey: KEY, authorization: 'Bearer ' + KEY, 'content-type': 'application/json' }, body }).catch(() => {})
}
export function startTracking() {
  track('view')
  document.addEventListener('click', e => { const a = e.target.closest('[data-track]'); if (!a) return; const k = a.dataset.track; track(k.startsWith('filter:') || k.startsWith('sort:') ? 'filter' : k === 'lang' ? 'lang' : 'click', k) }, true)
}

// words of a before → after pair, the changed ones marked
export function wordDiff(a, b) {
  const A = a.split(/(\s+)/), B = b.split(/(\s+)/)
  let i = 0; while (i < A.length && i < B.length && A[i] === B[i]) i++
  let j = 0; while (j < A.length - i && j < B.length - i && A[A.length - 1 - j] === B[B.length - 1 - j]) j++
  const pre = A.slice(0, i).join(''), suf = A.slice(A.length - j).join(''), da = A.slice(i, A.length - j).join(''), db = B.slice(i, B.length - j).join('')
  return { before: esc(pre) + (da ? `<del>${esc(da)}</del>` : '') + esc(suf), after: esc(pre) + (db ? `<ins>${esc(db)}</ins>` : '') + esc(suf) }
}
export function changeHtml(c, firm) {
  const k = { changed: 'kChanged', added: 'kAdded', removed: 'kRemoved' }[c.kind] || 'kChanged'
  const pairs = (c.pairs || []).map(p => { const d = wordDiff(p.before, p.after); return `<div class="pair"><p class="ln ln--del"><span>${d.before}</span></p><p class="ln ln--add"><span>${d.after}</span></p></div>` }).join('')
  const add = (c.added || []).map(l => `<p class="ln ln--add"><span>${esc(l)}</span></p>`).join('')
  const del = (c.removed || []).map(l => `<p class="ln ln--del"><span>${esc(l)}</span></p>`).join('')
  return `<article class="chg">${firm ? logo(firm) : '<span></span>'}
    <div><div class="chg__title"><b>${esc(c.firm)}</b><span class="sep">/</span><span>${esc(c.label)}</span><span class="kind kind--${esc(c.kind)}">${esc(t(k))}</span></div>
      <div class="diff">${pairs}${add}${del}</div>
      <p class="chg__src"><a href="${esc(c.url)}" rel="nofollow noopener" target="_blank" data-track="source:${esc(c.firm)}">${esc(t('source'))} ↗</a></p></div>
    <time class="chg__when" datetime="${esc(c.at)}">${new Date(c.at).toLocaleTimeString(lang === 'ru' ? 'ru-RU' : 'en-GB', { hour: '2-digit', minute: '2-digit' })}</time></article>`
}
export const dayLabel = at => { const d = new Date(at), n = new Date(); const k = x => x.toDateString(); if (k(d) === k(n)) return t('today'); n.setDate(n.getDate() - 1); if (k(d) === k(n)) return t('yesterday'); return fmtDate(at, { day: 'numeric', month: 'long', year: 'numeric' }) }
