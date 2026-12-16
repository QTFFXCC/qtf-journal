// Shared by /api/ai and /api/mcp: load a user's journal by an AI-link token and turn it into AI-friendly views.
// The token is only ever hashed and compared in the database (ai_data); the secret proves the call comes from this server.
export const SB = 'https://nyyidbwfxzvfnxghgpdf.supabase.co', KEY = 'sb_publishable_xjeRDm_pFePNGbaGdzlh6w_y3K3YZpF'

export async function load(token) {
  if (!/^qtf_[0-9a-f]{48}$/.test(String(token || ''))) return null
  if (!process.env.NOTIFY_SECRET) throw new Error('not configured')
  const r = await fetch(`${SB}/rest/v1/rpc/ai_data`, { method: 'POST', headers: { apikey: KEY, authorization: 'Bearer ' + KEY, 'content-type': 'application/json' }, body: JSON.stringify({ p_secret: process.env.NOTIFY_SECRET, p_token: token }) })
  if (!r.ok) { console.error('ai_data', r.status, (await r.text()).slice(0, 200)); throw new Error('load failed') }
  return await r.json()
}

const num = v => (v === '' || v == null || isNaN(+v)) ? null : +v
const flat = x => Array.isArray(x) ? x : [x]
export const codeOf = t => [t.sT, t.sM, ...flat(t.sI)].filter(Boolean).join('+') || (t.setup || '') || '—'
export const hourOf = t => (String(t.time || '').match(/^(\d{1,2})/) || [])[1] ? String(t.time).slice(0, 2).padStart(2, '0') + ':00' : '—'
const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
export const weekdayOf = t => { const d = new Date(String(t.date || '') + 'T12:00:00Z'); return isNaN(d) ? '—' : WD[d.getUTCDay()] }

// compact, consistent trade rows
export function rows(data) {
  const acc = Object.fromEntries((data?.accounts || []).map(a => [a.id, a]))
  return (data?.trades || []).map(t => ({
    date: t.date || null, time: t.time || null, instr: t.instr || null, side: t.side || null, qty: num(t.qty),
    entry: num(t.entry), stop: num(t.stop), exit: num(t.exit), r: num(t.r), pnl: num(t.pnl), fees: num(t.fees),
    code: codeOf(t), setup: t.setup || null, target: t.sTarget || null, rr: t.sRR || null,
    onPlan: t.onPlan == null ? null : !!t.onPlan, mistake: t.mistake || null, emotion: t.emotion || null, rating: t.rating || null,
    maeR: num(t.maeR), mfeR: num(t.mfeR), holdMin: num(t.holdMin), tags: Array.isArray(t.tags) && t.tags.length ? t.tags : null,
    account: acc[t.accountId]?.name || t.account || null, backtest: !!acc[t.accountId]?.backtest, note: t.note ? String(t.note).slice(0, 400) : null,
  }))
}
export function filter(list, a = {}) {
  return list.filter(t => (a.mode === 'live' ? !t.backtest : a.mode === 'backtest' ? t.backtest : true) && (!a.from || (t.date || '') >= a.from) && (!a.to || (t.date || '') <= a.to) && (!a.setup || t.code === a.setup || t.setup === a.setup)
    && (!a.instrument || (t.instr || '').toUpperCase() === String(a.instrument).toUpperCase()) && (!a.account || (t.account || '').toLowerCase().includes(String(a.account).toLowerCase())))
}
export function stats(list) {
  const R = list.map(t => t.r).filter(v => v != null), P = list.map(t => t.pnl).filter(v => v != null), w = R.filter(v => v > 0), l = R.filter(v => v < 0)
  const gw = w.reduce((a, b) => a + b, 0), gl = -l.reduce((a, b) => a + b, 0), op = list.filter(t => t.onPlan != null)
  return { trades: list.length, withR: R.length, winRate: R.length ? +(w.length / R.length * 100).toFixed(1) : null, avgR: R.length ? +(R.reduce((a, b) => a + b, 0) / R.length).toFixed(3) : null,
    totalR: +R.reduce((a, b) => a + b, 0).toFixed(2), avgWinR: w.length ? +(gw / w.length).toFixed(2) : null, avgLossR: l.length ? +(-gl / l.length).toFixed(2) : null,
    profitFactor: gl ? +(gw / gl).toFixed(2) : null, netPnl: +P.reduce((a, b) => a + b, 0).toFixed(2), onPlanPct: op.length ? +(op.filter(t => t.onPlan).length / op.length * 100).toFixed(1) : null }
}
const KEYS = { mode: t => t.backtest ? 'backtest' : 'live', setup: t => t.code, hour: hourOf, weekday: weekdayOf, instrument: t => t.instr || '—', account: t => t.account || '—', onPlan: t => t.onPlan == null ? 'unknown' : t.onPlan ? 'on plan' : 'off plan', emotion: t => t.emotion || '—', mistake: t => t.mistake || 'none', side: t => t.side || '—' }
export const BY = Object.keys(KEYS)
export function breakdown(list, by) {
  const f = KEYS[by] || KEYS.setup, g = {}
  list.forEach(t => { const k = f(t); (g[k] = g[k] || []).push(t) })
  return Object.entries(g).map(([k, v]) => ({ [by]: k, ...stats(v) })).sort((a, b) => b.trades - a.trades)
}
export function accounts(data) {
  return (data?.accounts || []).map(a => ({ name: a.name || null, backtest: !!a.backtest, firm: a.firm || null, size: num(a.size), status: a.status || null, ddType: a.ddType || null, cost: num(a.cost),
    payouts: Array.isArray(a.events) ? a.events.filter(e => e.type === 'payout').reduce((s, e) => s + (+e.amount || 0), 0) : null,
    fees: Array.isArray(a.events) ? a.events.filter(e => e.type === 'fee').reduce((s, e) => s + (+e.amount || 0), 0) : null }))
}
export function playbook(data) {
  return (data?.settings?.playbook || []).map(p => ({ name: p.name || null, code: codeOf(p) === '—' ? null : codeOf(p), instrument: p.instr || null, when: p.when || null, rules: p.rules || p.entry || null, management: p.manage || p.management || null, avoid: p.invalid || p.avoid || null }))
}
export function days(data, a = {}) {
  return (data?.days || []).filter(d => (!a.from || (d.date || '') >= a.from) && (!a.to || (d.date || '') <= a.to))
    .map(d => ({ date: d.date || null, mood: d.mood ?? null, focus: d.focus ?? null, plan: d.plan ? String(d.plan).slice(0, 600) : null, review: d.review ? String(d.review).slice(0, 600) : null })).filter(d => d.plan || d.review || d.mood != null)
}

const cell = v => v == null ? '' : String(v).replace(/\|/g, '/').replace(/\s*\n\s*/g, ' ')
const md = (cols, list) => list.length ? `| ${cols.join(' | ')} |\n|${cols.map(() => '---').join('|')}|\n` + list.map(r => `| ${cols.map(c => cell(r[c])).join(' | ')} |`).join('\n') : '_none_'
export const GUIDE = `This is a trader's journal exported from QTF Journal (journal.qprime.studio). Units: "r" is the result in R (1R = the planned loss at the stop); pnl is in account currency. "code" is the setup code: T = theory, M = entry model, I = tool (e.g. T1+M2+I1). "onPlan" says whether the trade followed the trader's playbook. Use the data to find what works and what leaks (by setup, hour, weekday, on/off plan, mistakes). Be specific, cite numbers, mind small samples (under ~30 trades is not conclusive). This is not financial advice.`

export function markdown(data, lang = 'en') {
  const list = rows(data), s = stats(list), first = list[0]?.date, last = list[list.length - 1]?.date
  const ru = lang === 'ru'
  const parts = [
    `# QTF Journal — ${ru ? 'данные для ИИ' : 'data for AI'}`, `_${ru ? 'Сгенерировано' : 'Generated'}: ${String(data.generated_at || '').slice(0, 16).replace('T', ' ')} UTC · ${list.length} ${ru ? 'сделок' : 'trades'} · ${first || '—'} → ${last || '—'}_`,
    `## ${ru ? 'Как читать' : 'How to read'}\n${GUIDE}`,
    `## ${ru ? 'Лайв против бэктеста' : 'Live vs backtest'}\n${md(['mode', 'trades', 'winRate', 'avgR', 'totalR'], breakdown(list, 'mode'))}`,
    `## Overview\n${md(['trades', 'winRate', 'avgR', 'totalR', 'avgWinR', 'avgLossR', 'profitFactor', 'netPnl', 'onPlanPct'], [s])}`,
    `## By setup\n${md(['setup', 'trades', 'winRate', 'avgR', 'totalR', 'profitFactor', 'onPlanPct'], breakdown(list, 'setup').slice(0, 25))}`,
    `## By hour\n${md(['hour', 'trades', 'winRate', 'avgR', 'totalR'], breakdown(list, 'hour').sort((a, b) => a.hour.localeCompare(b.hour)))}`,
    `## By weekday\n${md(['weekday', 'trades', 'winRate', 'avgR', 'totalR'], breakdown(list, 'weekday'))}`,
    `## On plan vs off plan\n${md(['onPlan', 'trades', 'winRate', 'avgR', 'totalR'], breakdown(list, 'onPlan'))}`,
    `## By instrument\n${md(['instrument', 'trades', 'winRate', 'avgR', 'totalR', 'netPnl'], breakdown(list, 'instrument'))}`,
    `## Mistakes\n${md(['mistake', 'trades', 'avgR', 'totalR'], breakdown(list, 'mistake').slice(0, 15))}`,
    `## Accounts\n${md(['name', 'firm', 'size', 'status', 'ddType', 'cost', 'fees', 'payouts'], accounts(data))}`,
    `## Playbook\n${md(['name', 'code', 'instrument', 'when', 'rules', 'avoid'], playbook(data).map(p => ({ ...p, rules: String(p.rules || '').replace(/\n/g, ' ').slice(0, 200), when: String(p.when || '').replace(/\n/g, ' ').slice(0, 120), avoid: String(p.avoid || '').replace(/\n/g, ' ').slice(0, 120) })))}`,
    `## ${ru ? 'Последние 200 сделок' : 'Last 200 trades'}\n${md(['date', 'time', 'instr', 'side', 'code', 'backtest', 'r', 'pnl', 'onPlan', 'mistake', 'emotion', 'maeR', 'mfeR', 'account'], list.slice(-200))}`,
    `## ${ru ? 'Дневник (последние 30 дней)' : 'Journal days (last 30)'}\n${md(['date', 'mood', 'focus', 'plan', 'review'], days(data).slice(-30).map(d => ({ ...d, plan: String(d.plan || '').replace(/\n/g, ' ').slice(0, 160), review: String(d.review || '').replace(/\n/g, ' ').slice(0, 160) })))}`,
  ]
  return parts.join('\n\n') + '\n'
}
