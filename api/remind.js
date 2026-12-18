// Planner task reminders by email. pg_cron (Supabase) checks every minute and, when a reminder is due,
// POSTs here with the server secret. remind_due() returns the due reminders and marks them sent in one go.
const SB = 'https://nyyidbwfxzvfnxghgpdf.supabase.co', KEY = 'sb_publishable_xjeRDm_pFePNGbaGdzlh6w_y3K3YZpF'
const APP = 'https://journal.qprime.studio', FROM = 'QTF Journal <notify@mail.qprime.studio>'
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

const T = {
  en: { subj: r => r.lead ? `In ${r.lead} min: ${r.title}${r.at ? ' · ' + r.at : ''}` : `Now: ${r.title}${r.at ? ' · ' + r.at : ''}`, lead: r => r.lead ? `Starts at ${r.at} — in ${r.lead} minutes.` : `It’s ${r.at} — time for this task.`, open: 'Open the planner', foot: 'Task reminder from QTF Journal. Change it on the task, or turn email reminders off in Data & settings → Email notifications.' },
  ru: { subj: r => r.lead ? `Через ${r.lead} мин: ${r.title}${r.at ? ' · ' + r.at : ''}` : `Сейчас: ${r.title}${r.at ? ' · ' + r.at : ''}`, lead: r => r.lead ? `Начало в ${r.at} — через ${r.lead} мин.` : `Уже ${r.at} — время для этой задачи.`, open: 'Открыть планер', foot: 'Напоминание о задаче из QTF Journal. Изменить его можно в самой задаче, отключить письма — в Data & settings → Уведомления на почту.' },
}
export function render(r) {
  const L = T[r.lang === 'ru' ? 'ru' : 'en'], subject = L.subj(r)
  const html = `<!doctype html><html><body style="margin:0;background:#f4f4f5;padding:28px 14px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif">
<div style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #e4e4e7;border-radius:16px;padding:28px">
  <div style="font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:#71717a">QTF Journal · Planner</div>
  <h1 style="margin:12px 0 0;font-size:24px;line-height:1.3;color:#111113;font-weight:650">${esc(r.title)}</h1>
  <p style="margin:10px 0 0;color:#3f3f46;font-size:17px;line-height:1.55">${esc(L.lead(r))}</p>
  <a href="${APP}" style="display:inline-block;margin-top:22px;padding:12px 20px;border-radius:999px;background:#111113;color:#ffffff;text-decoration:none;font-size:15px;font-weight:600">${L.open}</a>
</div>
<p style="max-width:520px;margin:14px auto 0;color:#6b6b70;font-size:12px;line-height:1.5;text-align:center">${esc(L.foot)}</p></body></html>`
  return { subject, html, text: `${r.title}\n${L.lead(r)}\n\n${L.open}: ${APP}\n\n${L.foot}` }
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' })
  if (!process.env.RESEND_API_KEY || !process.env.NOTIFY_SECRET) return res.status(503).json({ error: 'email is not set up' })
  if (req.headers['x-remind-secret'] !== process.env.NOTIFY_SECRET) return res.status(401).json({ error: 'unauthorized' })
  let due = []
  try {
    const r = await fetch(`${SB}/rest/v1/rpc/remind_due`, { method: 'POST', headers: { apikey: KEY, authorization: 'Bearer ' + KEY, 'content-type': 'application/json' }, body: JSON.stringify({ p_secret: process.env.NOTIFY_SECRET }) })
    due = await r.json(); if (!r.ok) { console.error('remind_due', r.status, JSON.stringify(due).slice(0, 200)); return res.status(502).json({ error: 'db' }) }
  } catch (e) { console.error('remind_due failed', e?.message); return res.status(503).json({ error: 'db' }) }
  let sent = 0
  for (const x of (Array.isArray(due) ? due : []).slice(0, 100)) {
    const m = render(x)
    try { const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { authorization: 'Bearer ' + process.env.RESEND_API_KEY, 'content-type': 'application/json' }, body: JSON.stringify({ from: FROM, to: [x.email], subject: m.subject, html: m.html, text: m.text }) })
      if (r.ok) sent++; else console.error('resend', r.status, (await r.text()).slice(0, 200)) } catch (e) { console.error('resend failed', e?.message) }
  }
  console.log('remind', { due: due.length || 0, sent })
  return res.status(200).json({ sent })
}
