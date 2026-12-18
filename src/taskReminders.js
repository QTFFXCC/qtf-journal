// Planner task reminders. A task with a date, a time and "remind N min before" gets:
//  • a browser notification + sound while the journal is open in any tab (checked every 15 s);
//  • an email when the journal is closed — the upcoming reminders are synced to Supabase, and a server job sends them.
import { sb } from './cloud'
import { chime } from './focusTimer'

const FIRED = 'qtf-task-fired'
let items = [], lastSent = '', syncT = 0, loop = 0

export const fireAt = t => { if (!t.due || !t.time || t.remind == null || t.remind === '') return null
  const d = new Date(`${t.due}T${t.time}:00`); return isNaN(d) ? null : new Date(d.getTime() - (+t.remind || 0) * 60000) }

export function syncReminders(plans = [], settings = {}) {
  const now = Date.now()
  items = plans.filter(p => p.kind === 'task' && !p.done).map(t => ({ t, f: fireAt(t) })).filter(x => x.f && x.f.getTime() > now - 30 * 60000)
    .map(({ t, f }) => ({ task_id: t.id, fire_at: f.toISOString(), title: t.title, at_label: t.time, lead: +t.remind || 0, email: settings.taskMail !== false }))
  const key = JSON.stringify(items)
  if (key !== lastSent) { clearTimeout(syncT); syncT = setTimeout(async () => {
    try { const { data } = await sb.auth.getSession(); if (!data.session) return; const r = await sb.rpc('sync_task_reminders', { p_items: items }); if (!r.error) lastSent = key } catch {} }, 1500) }
  if (!loop) loop = setInterval(check, 15000)
  check()
}

function check() {
  if (typeof Notification === 'undefined') return
  let fired = {}; try { fired = JSON.parse(localStorage.getItem(FIRED) || '{}') } catch {}
  const now = Date.now(); let changed = false
  for (const x of items) {
    const f = Date.parse(x.fire_at), k = x.task_id + '@' + x.fire_at
    if (f <= now && now - f < 10 * 60000 && !fired[k]) {
      fired[k] = now; changed = true
      try { if (Notification.permission === 'granted') new Notification(x.lead ? `${x.lead} min · ${x.title}` : x.title, { body: x.at_label ? `${x.at_label}` : '', tag: k }) } catch {}
      try { chime(true) } catch {}
    }
  }
  if (changed) { for (const k of Object.keys(fired)) if (now - fired[k] > 3 * 864e5) delete fired[k]; try { localStorage.setItem(FIRED, JSON.stringify(fired)) } catch {} }
}

export const askNotify = () => { try { if (typeof Notification !== 'undefined' && Notification.permission === 'default') Notification.requestPermission().catch(() => {}) } catch {} }
