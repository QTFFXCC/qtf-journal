// Email notifications. The browser calls this right after it creates something (a comment, homework, a review…).
// The database (notify_event) checks the caller really made it, picks the recipients, applies their email
// preferences, de-dupes and caps volume. This function only renders the email and hands it to Resend.
// POST /api/notify { kind, ref, student? }   Authorization: Bearer <supabase access token>
const SB = 'https://nyyidbwfxzvfnxghgpdf.supabase.co', KEY = 'sb_publishable_xjeRDm_pFePNGbaGdzlh6w_y3K3YZpF'
const APP = 'https://journal.qprime.studio', FROM = 'QTF Journal <notify@mail.qprime.studio>'
const KINDS = new Set(['comment', 'assignment', 'submission', 'review', 'recording', 'test'])

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const T = {
  en: {
    comment: e => [`${e.actor} left you a comment`, `${e.actor} wrote:`], assignment: e => [`New homework: ${e.title}`, 'Your mentor gave you new homework.'],
    submission: e => [`${e.actor} submitted homework: ${e.title}`, `${e.actor} handed in “${e.title}”.`], review: e => [`Homework reviewed: ${e.title}`, `Your mentor reviewed “${e.title}”${e.grade != null ? ` — grade ${e.grade}` : ''}.`],
    recording: e => [`New lesson recording: ${e.title}`, 'A new lesson recording is waiting for you.'], test: () => ['Test email from QTF Journal', 'Email notifications work. This is what comments, homework, reviews and lesson recordings will look like.'], open: 'Open the journal', foot: 'You get this because email notifications are on. Turn them off any time in Data & settings → Email notifications.',
  },
  ru: {
    comment: e => [`${e.actor} оставил комментарий`, `${e.actor} пишет:`], assignment: e => [`Новое домашнее задание: ${e.title}`, 'Ментор выдал тебе новое задание.'],
    submission: e => [`${e.actor} сдал ДЗ: ${e.title}`, `${e.actor} сдал «${e.title}».`], review: e => [`ДЗ проверено: ${e.title}`, `Ментор проверил «${e.title}»${e.grade != null ? ` — оценка ${e.grade}` : ''}.`],
    recording: e => [`Новая запись урока: ${e.title}`, 'Тебя ждёт новая запись урока.'], test: () => ['Тестовое письмо из QTF Journal', 'Уведомления на почту работают. Так будут выглядеть письма о комментариях, ДЗ, проверках и записях уроков.'], open: 'Открыть журнал', foot: 'Письмо пришло, потому что включены уведомления на почту. Отключить: Data & settings → Уведомления на почту.',
  },
}
function render(e, lang) {
  const L = T[lang] || T.en, [subject, lead] = L[e.kind](e)
  const quote = e.text ? `<div style="margin:18px 0 0;padding:14px 16px;border-left:2px solid #555;background:#161616;color:#d6d6d6;font-size:14px;line-height:1.6;white-space:pre-wrap">${esc(e.text)}</div>` : ''
  const html = `<!doctype html><html><body style="margin:0;background:#0a0a0b;padding:32px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif">
<div style="max-width:520px;margin:0 auto;background:#111112;border:1px solid #232325;border-radius:16px;padding:28px">
  <div style="font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:#7a7a7e">QTF Journal</div>
  <h1 style="margin:14px 0 0;font-size:20px;line-height:1.35;color:#f4f4f5;font-weight:600">${esc(subject)}</h1>
  <p style="margin:10px 0 0;color:#a1a1a6;font-size:14px;line-height:1.6">${esc(lead)}</p>${quote}
  <a href="${APP}" style="display:inline-block;margin-top:22px;padding:11px 18px;border-radius:999px;background:#f4f4f5;color:#0a0a0b;text-decoration:none;font-size:14px;font-weight:600">${L.open}</a>
</div>
<p style="max-width:520px;margin:16px auto 0;color:#5c5c60;font-size:11px;line-height:1.5;text-align:center">${esc(L.foot)}</p></body></html>`
  const text = `${subject}\n\n${lead}${e.text ? '\n\n' + e.text : ''}\n\n${L.open}: ${APP}\n\n${L.foot}`
  return { subject, html, text }
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' })
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '')
  const { kind, ref, student } = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {})
  if (!token) return res.status(401).json({ error: 'sign in' })
  if (!KINDS.has(kind) || (kind !== 'test' && !/^[0-9a-f-]{36}$/i.test(String(ref || ''))) || (student && !/^[0-9a-f-]{36}$/i.test(student))) return res.status(400).json({ error: 'bad request' })
  if (!process.env.RESEND_API_KEY || !process.env.NOTIFY_SECRET) return res.status(503).json({ error: 'email is not set up' })

  let ev
  try {
    const r = await fetch(`${SB}/rest/v1/rpc/${kind === 'test' ? 'notify_test' : 'notify_event'}`, { method: 'POST', headers: { apikey: KEY, authorization: 'Bearer ' + token, 'content-type': 'application/json' },
      body: JSON.stringify(kind === 'test' ? { p_secret: process.env.NOTIFY_SECRET } : { p_secret: process.env.NOTIFY_SECRET, p_kind: kind, p_ref: ref, ...(student ? { p_student: student } : {}) }) })
    ev = await r.json(); if (!r.ok) { console.error('notify rpc', r.status, JSON.stringify(ev).slice(0, 300)); return res.status(403).json({ error: 'not allowed' }) }
  } catch (e) { console.error('notify rpc failed', e?.message); return res.status(503).json({ error: 'database unavailable' }) }
  const to = Array.isArray(ev?.to) ? ev.to : []
  if (!to.length) return res.status(200).json({ sent: 0 })

  // one request per recipient (plain /emails, the most forgiving endpoint); failures are logged with Resend's reason
  let sent = 0; const errors = []
  for (const x of to.slice(0, 50)) {
    const m = render(ev, x.lang === 'ru' ? 'ru' : 'en')
    try {
      const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { authorization: 'Bearer ' + process.env.RESEND_API_KEY, 'content-type': 'application/json' },
        body: JSON.stringify({ from: FROM, to: [x.email], subject: m.subject, html: m.html, text: m.text }) })
      if (r.ok) sent++; else { const t = (await r.text()).slice(0, 300); console.error('resend', r.status, t); errors.push(r.status + ' ' + t) }
    } catch (e) { console.error('resend fetch failed', e?.message); errors.push('fetch ' + (e?.message || '')) }
  }
  console.log('notify', kind, 'to', to.length, 'sent', sent)
  return res.status(errors.length && !sent ? 502 : 200).json({ sent, ...(errors.length ? { errors } : {}) })
}
