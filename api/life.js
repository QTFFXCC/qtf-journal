// Life section — morning email digest: overdue and today's tasks, "do now" tasks, countdowns and goal deadlines
// in the next 7 days, today's habits, recurring bills not paid this month. Opt-in in Data & settings.
//   GET  /api/life?cron=1 — Vercel Cron (Authorization: Bearer $CRON_SECRET): everyone who turned it on, once a day
//   POST /api/life        — the signed-in user (Authorization: Bearer <Supabase access token>): send my digest now (a test)
const SB = 'https://nyyidbwfxzvfnxghgpdf.supabase.co', KEY = 'sb_publishable_xjeRDm_pFePNGbaGdzlh6w_y3K3YZpF'
const APP = 'https://journal.qprime.studio', FROM = 'QTF Journal <notify@mail.qprime.studio>'
export const config = { maxDuration: 60 }

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const rpc = async (fn, body) => { const r = await fetch(`${SB}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: KEY, authorization: 'Bearer ' + KEY, 'content-type': 'application/json' }, body: JSON.stringify({ p_secret: process.env.NOTIFY_SECRET, ...body }) })
  const j = await r.json().catch(() => null); if (!r.ok) throw new Error(`${fn} ${r.status} ${JSON.stringify(j).slice(0, 200)}`); return j }

const dayIn = (tz, add = 0) => { let d; try { d = new Intl.DateTimeFormat('en-CA', { timeZone: tz || 'Asia/Tashkent', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()) } catch { d = new Date().toISOString().slice(0, 10) }
  if (!add) return d; const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + add); return x.toISOString().slice(0, 10) }
const diff = (a, b) => Math.round((new Date(a + 'T12:00:00Z') - new Date(b + 'T12:00:00Z')) / 864e5)
const wd = d => (new Date(d + 'T12:00:00Z').getUTCDay() + 6) % 7          // Monday = 0, as in Habits

const TX = {
  en: { subj: (n, d) => `Your day · ${d} — ${n} thing${n === 1 ? '' : 's'} on the list`, hi: 'Good morning. Here is what today holds.', over: 'Overdue', today: 'Due today', now: 'Do now — important and urgent', soon: 'Coming up in 7 days', habits: 'Habits for today', bills: 'Bills not paid this month', in: n => n === 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${n} days`, goal: 'goal', open: 'Open the planner', more: n => `+${n} more`, foot: 'You get this because the Life morning digest is on. Turn it off in Data & settings → Email notifications.' },
  ru: { subj: (n, d) => `Твой день · ${d} — ${n} в списке`, hi: 'Доброе утро. Вот что сегодня.', over: 'Просрочено', today: 'На сегодня', now: 'Сделать сейчас — важно и срочно', soon: 'В ближайшие 7 дней', habits: 'Привычки на сегодня', bills: 'Не оплачено в этом месяце', in: n => n === 0 ? 'сегодня' : n === 1 ? 'завтра' : `через ${n} дн.`, goal: 'цель', open: 'Открыть планер', more: n => `ещё ${n}`, foot: 'Письмо пришло, потому что включена утренняя сводка раздела «Жизнь». Отключить: Data & settings → Уведомления на почту.' },
}

export function build(u) {
  const P = u.prefs || {}, tz = P.tz || 'Asia/Tashkent', L = TX[u.lang === 'ru' ? 'ru' : 'en'], today = dayIn(tz), month = today.slice(0, 7)
  const plans = Array.isArray(u.plans) ? u.plans : [], tasks = plans.filter(p => p.kind === 'task' && !p.done)
  const over = tasks.filter(t => t.due && t.due < today).sort((a, b) => a.due.localeCompare(b.due))
  const due = tasks.filter(t => t.due === today)
  const now = tasks.filter(t => !t.due && t.imp && t.urg)
  const soon = [...plans.filter(p => p.kind === 'count' && p.date >= today && diff(p.date, today) <= 7).map(p => ({ t: p.title, n: diff(p.date, today) })),
    ...plans.filter(p => p.kind === 'goal' && !p.done && p.deadline && p.deadline >= today && diff(p.deadline, today) <= 7).map(p => ({ t: `${p.title} (${L.goal})`, n: diff(p.deadline, today) }))].sort((a, b) => a.n - b.n)
  const habits = (Array.isArray(u.habits) ? u.habits : []).filter(h => !h.days || h.days.length === 7 || h.days.includes(wd(today)))
  const paid = new Set((Array.isArray(u.paid) ? u.paid : []).filter(e => (e.date || '').slice(0, 7) === month).map(e => e.recId))
  const bills = (Array.isArray(u.bills) ? u.bills : []).filter(b => !paid.has(b.id))
  const sections = [
    [L.over, over.map(t => `${t.title} · ${t.due}`)], [L.today, due.map(t => t.title)], [L.now, now.map(t => t.title)],
    [L.soon, soon.map(x => `${x.t} — ${L.in(x.n)}`)], [L.habits, habits.map(h => h.name)], [L.bills, bills.map(b => `${b.name} · ${b.cur || '$'}${b.amount}`)],
  ].filter(([, l]) => l.length)
  const count = over.length + due.length + now.length + soon.length + habits.length + bills.length
  if (!count) return null
  const list = l => l.slice(0, 6).map(x => `<li style="margin:0 0 6px">${esc(x)}</li>`).join('') + (l.length > 6 ? `<li style="color:#71717a">${esc(L.more(l.length - 6))}</li>` : '')
  const body = sections.map(([h, l], i) => `<h2 style="margin:${i ? 22 : 18}px 0 8px;font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:${h === L.over ? '#d92d34' : '#71717a'};font-weight:600">${esc(h)}</h2><ul style="margin:0;padding-left:20px;color:#18181b;font-size:17px;line-height:1.55">${list(l)}</ul>`).join('')
  const subject = L.subj(count, today)
  const html = `<!doctype html><html><body style="margin:0;background:#f4f4f5;padding:28px 14px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif">
<div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e4e4e7;border-radius:16px;padding:28px">
  <div style="font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:#7a7a7e">QTF Journal · Life</div>
  <h1 style="margin:12px 0 0;font-size:22px;line-height:1.35;color:#111113;font-weight:600">${esc(L.hi)}</h1>${body}
  <a href="${APP}" style="display:inline-block;margin-top:24px;padding:12px 20px;border-radius:999px;background:#111113;color:#ffffff;text-decoration:none;font-size:15px;font-weight:600">${L.open}</a>
</div>
<p style="max-width:560px;margin:14px auto 0;color:#6b6b70;font-size:12px;line-height:1.5;text-align:center">${esc(L.foot)}</p></body></html>`
  const text = `${L.hi}\n\n${sections.map(([h, l]) => `${h}\n${l.map(x => '• ' + x).join('\n')}`).join('\n\n')}\n\n${L.open}: ${APP}\n\n${L.foot}`
  return { subject, html, text }
}

async function send(to, m) {
  const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { authorization: 'Bearer ' + process.env.RESEND_API_KEY, 'content-type': 'application/json' },
    body: JSON.stringify({ from: FROM, to: [to], subject: m.subject, html: m.html, text: m.text }) })
  if (!r.ok) throw new Error(r.status + ' ' + (await r.text()).slice(0, 200))
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (!process.env.RESEND_API_KEY || !process.env.NOTIFY_SECRET) return res.status(503).json({ error: 'email is not set up' })
  try {
    if (req.method === 'POST') {                       // "send me my digest now"
      const tok = (req.headers.authorization || '').replace(/^Bearer\s+/i, ''); if (!tok) return res.status(401).json({ error: 'sign in' })
      const ur = await fetch(`${SB}/auth/v1/user`, { headers: { apikey: KEY, authorization: 'Bearer ' + tok } }); if (!ur.ok) return res.status(401).json({ error: 'sign in' })
      const me = await ur.json(), [u] = await rpc('life_digest', { p_uid: me.id })
      if (!u) return res.status(200).json({ sent: 0 })
      const m = build(u); if (!m) return res.status(200).json({ sent: 0, empty: true })
      await send(u.email, m); return res.status(200).json({ sent: 1 })
    }
    if (!process.env.CRON_SECRET || req.headers.authorization !== `Bearer ${process.env.CRON_SECRET}`) return res.status(401).json({ error: 'unauthorized' })
    const users = await rpc('life_digest', {}), done = []; let sent = 0, empty = 0; const errors = []
    for (const u of (users || []).slice(0, 200)) {
      const m = build(u); if (!m) { empty++; done.push(u.uid); continue }
      try { await send(u.email, m); sent++; done.push(u.uid) } catch (e) { errors.push(String(e.message || e).slice(0, 200)) }
    }
    if (done.length) await rpc('life_digest_sent', { p_uids: done })
    console.log('life digest', { users: users?.length || 0, sent, empty, errors: errors.length })
    return res.status(200).json({ sent, empty, errors: errors.length })
  } catch (e) { console.error('life digest failed', e?.message); return res.status(500).json({ error: 'failed' }) }
}
