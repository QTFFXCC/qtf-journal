// Flags, weekly reports and auto-insights — all computed from a journal (trades + days + settings).
// Shared by the mentor center (for every student) and Analytics (for yourself).
import { setupCode } from './setup'
import { ymd } from './utils'
import { getLang } from './i18n'

const L = (en, ru) => getLang() === 'ru' ? ru : en

const daysAgo = n => { const d = new Date(); d.setDate(d.getDate() - n); return ymd(d) }
const mean = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0
const byTime = (a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || ''))
const hasR = t => t.r !== '' && t.r != null && isFinite(+t.r)

// R when most trades have it, otherwise $ — every insight speaks in one unit
export function unitOf(trades) {
  const withR = trades.filter(hasR).length
  return trades.length && withR >= trades.length * 0.6 ? 'R' : '$'
}
const valOf = unit => t => unit === 'R' ? (hasR(t) ? +t.r : null) : (+t.pnl || 0)
export const fmtU = (v, unit) => unit === 'R' ? `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(2)}R` : `${v > 0 ? '+' : v < 0 ? '−' : ''}$${Math.abs(Math.round(v)).toLocaleString('en-US')}`

function group(trades, key, unit) {
  const v = valOf(unit), g = {}
  for (const t of trades) { const k = key(t); if (k == null || k === '') continue; const x = v(t); if (x == null) continue; (g[k] ||= []).push(x) }
  return Object.entries(g).map(([k, xs]) => ({ k, n: xs.length, avg: mean(xs), sum: xs.reduce((a, b) => a + b, 0), win: xs.filter(x => x > 0).length / xs.length }))
}

// ——— auto-insights: the biggest, sample-backed differences in your own trading ———
export function insights(trades, { minN = 5 } = {}) {
  const T = [...trades].sort(byTime), unit = unitOf(T), v = valOf(unit), all = T.map(v).filter(x => x != null)
  if (all.length < 15) return { unit, list: [], need: 15 - all.length }
  const base = mean(all), out = []
  const push = (o) => out.push({ ...o, gap: Math.abs(o.a - (o.b ?? base)) })
  const best = (gs, label, what) => {
    const ok = gs.filter(g => g.n >= minN); if (ok.length < 2) return
    ok.sort((a, b) => b.avg - a.avg); const hi = ok[0], lo = ok[ok.length - 1]
    if (lo.avg < 0 && lo.avg < base - Math.abs(base) * .5) push({ kind: 'bad', title: L(`${label(lo.k)} costs you`, `${label(lo.k)} — в минус`), text: L(`${fmtU(lo.avg, unit)} per trade over ${lo.n} trades (your average is ${fmtU(base, unit)}).`, `${fmtU(lo.avg, unit)} на сделку за ${lo.n} сделок (в среднем у тебя ${fmtU(base, unit)}).`), act: L(`Consider skipping ${what(lo.k)} or cutting size there.`, `Попробуй не торговать ${what(lo.k)} или снизить там объём.`), a: lo.avg })
    if (hi.avg > base + Math.abs(base) * .5 && hi.avg > 0) push({ kind: 'good', title: L(`${label(hi.k)} is your edge`, `${label(hi.k)} — твоё преимущество`), text: L(`${fmtU(hi.avg, unit)} per trade over ${hi.n} trades, win rate ${Math.round(hi.win * 100)}%.`, `${fmtU(hi.avg, unit)} на сделку за ${hi.n} сделок, винрейт ${Math.round(hi.win * 100)}%.`), act: L(`Prioritise ${what(hi.k)}.`, `Делай упор на ${what(hi.k)}.`), a: hi.avg })
  }
  // time of day (entry hour)
  best(group(T, t => t.time ? +t.time.slice(0, 2) : null, unit), h => L(`Trading at ${h}:00–${h}:59`, `Торговля в ${h}:00–${h}:59`), h => L(`trades at ${h}:00–${h}:59`, `в ${h}:00–${h}:59`))
  // weekday
  const WD = L(['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'])
  best(group(T, t => WD[new Date(t.date + 'T12:00').getDay()], unit), d => d, d => L(`${d}s`, `в этот день (${d.toLowerCase()})`))
  // setup
  best(group(T, t => setupCode(t).split('/')[0] || null, unit), s => L(`Setup ${s}`, `Сетап ${s}`), s => L(`setup ${s}`, `сетап ${s}`))
  // instrument
  best(group(T, t => t.instr, unit), i => i, i => L(i, `на ${i}`))
  // emotion
  const em = group(T, t => t.emotion, unit).filter(g => g.n >= minN && g.k !== 'Calm' && g.k !== 'Confident').sort((a, b) => a.avg - b.avg)[0]
  if (em && em.avg < 0) push({ kind: 'bad', title: L(`Trading in “${em.k}”`, `Торговля в состоянии «${em.k}»`), text: L(`${fmtU(em.avg, unit)} per trade over ${em.n} trades marked ${em.k}.`, `${fmtU(em.avg, unit)} на сделку за ${em.n} сделок с отметкой ${em.k}.`), act: L(`When you notice ${em.k.toLowerCase()}, step away for 15 minutes before the next trade.`, `Заметил ${em.k} — отойди на 15 минут перед следующей сделкой.`), a: em.avg })
  // plan vs off plan
  const on = T.filter(t => t.onPlan === 'yes').map(v).filter(x => x != null), off = T.filter(t => t.onPlan === 'no').map(v).filter(x => x != null)
  if (on.length >= minN && off.length >= 3 && mean(off) < mean(on)) push({ kind: 'bad', title: L('Off-plan trades', 'Сделки вне плана'), text: L(`By plan ${fmtU(mean(on), unit)} per trade (${on.length}), off plan ${fmtU(mean(off), unit)} (${off.length})${off.reduce((a, b) => a + b, 0) < 0 ? `, ${fmtU(off.reduce((a, b) => a + b, 0), unit)} lost in total` : ''}.`, `По плану ${fmtU(mean(on), unit)} на сделку (${on.length}), вне плана ${fmtU(mean(off), unit)} (${off.length})${off.reduce((a, b) => a + b, 0) < 0 ? `, всего потеряно ${fmtU(off.reduce((a, b) => a + b, 0), unit)}` : ''}.`), act: L('Only take trades from your playbook.', 'Бери только сделки из своего плейбука.'), a: mean(off), b: mean(on) })
  // trade number within the day
  const nth = {}; let d0 = '', i = 0
  for (const t of T) { if (t.date !== d0) { d0 = t.date; i = 0 } i++; const x = v(t); if (x != null) (nth[i >= 3 ? 3 : i] ||= []).push(x) }
  if ((nth[1] || []).length >= minN && (nth[3] || []).length >= minN && mean(nth[3]) < mean(nth[1]) && mean(nth[3]) < 0)
    push({ kind: 'bad', title: L('The 3rd trade of the day and later', 'Третья сделка за день и дальше'), text: L(`First trade ${fmtU(mean(nth[1]), unit)}, 3rd and later ${fmtU(mean(nth[3]), unit)} per trade (${nth[3].length} trades).`, `Первая сделка ${fmtU(mean(nth[1]), unit)}, третья и дальше ${fmtU(mean(nth[3]), unit)} на сделку (${nth[3].length} сделок).`), act: L('Cap yourself at 2 trades a day and see what happens.', 'Ограничь себя двумя сделками в день и посмотри на результат.'), a: mean(nth[3]), b: mean(nth[1]) })
  // right after a loss (same day)
  const after = []; for (let k = 1; k < T.length; k++) if (T[k].date === T[k - 1].date && (+T[k - 1].pnl || 0) < 0) { const x = v(T[k]); if (x != null) after.push(x) }
  if (after.length >= minN && mean(after) < base && mean(after) < 0) push({ kind: 'bad', title: L('The trade right after a loss', 'Сделка сразу после убытка'), text: L(`${fmtU(mean(after), unit)} per trade over ${after.length} trades taken after a losing one the same day.`, `${fmtU(mean(after), unit)} на сделку за ${after.length} сделок, взятых после убыточной в тот же день.`), act: L('After a loss: 15-minute pause and a written reason before the next entry.', 'После убытка: пауза 15 минут и письменная причина перед следующим входом.'), a: mean(after) })
  // hold time
  const hold = group(T.filter(t => +t.holdMin > 0), t => +t.holdMin <= 5 ? L('under 5 min', 'до 5 мин') : +t.holdMin <= 30 ? L('5–30 min', '5–30 мин') : L('over 30 min', 'больше 30 мин'), unit)
  best(hold, h => L(`Holding ${h}`, `Удержание ${h}`), h => L(`trades held ${h}`, `сделки с удержанием ${h}`))
  // mistakes
  const ms = group(T.filter(t => t.mistake && t.mistake !== 'None'), t => t.mistake, unit).filter(g => g.n >= 3).sort((a, b) => a.sum - b.sum)[0]
  if (ms && ms.sum < 0) push({ kind: 'bad', title: L(`Most expensive mistake: ${ms.k}`, `Самая дорогая ошибка: ${ms.k}`), text: L(`${ms.n} times, ${fmtU(ms.sum, unit)} in total.`, `${ms.n} раз, всего ${fmtU(ms.sum, unit)}.`), act: L(`Add a rule against “${ms.k.toLowerCase()}” to your daily checklist.`, `Добавь правило против «${ms.k}» в ежедневный чек-лист.`), a: ms.avg })
  out.sort((a, b) => (a.kind === 'bad' ? 0 : 1) - (b.kind === 'bad' ? 0 : 1) || b.gap - a.gap)
  return { unit, base, n: all.length, list: out.slice(0, 8) }
}

// ——— period summary (used by the weekly report) ———
function period(trades, days, from, to, settings) {
  const T = trades.filter(t => t.date >= from && t.date <= to).sort(byTime), unit = unitOf(trades), v = valOf(unit)
  const vals = T.map(v).filter(x => x != null), pnl = T.reduce((a, t) => a + (+t.pnl || 0), 0)
  const planned = T.filter(t => t.onPlan), onPlan = planned.length ? planned.filter(t => t.onPlan === 'yes').length / planned.length : null
  const tradeDays = [...new Set(T.map(t => t.date))]
  const D = (days || []).filter(d => d.id >= from && d.id <= to)
  const journaled = tradeDays.filter(dt => D.some(d => d.id === dt && (d.review || d.plan || Object.keys(d.rules || {}).length))).length
  const rulesN = (settings?.rules || []).length
  const ruleDays = D.filter(d => Object.keys(d.rules || {}).length), kept = rulesN && ruleDays.length ? mean(ruleDays.map(d => Object.values(d.rules).filter(Boolean).length / rulesN)) : null
  const mistakes = {}; for (const t of T) if (t.mistake && t.mistake !== 'None') mistakes[t.mistake] = (mistakes[t.mistake] || 0) + 1
  const topMistake = Object.entries(mistakes).sort((a, b) => b[1] - a[1])[0]
  const setups = group(T, t => setupCode(t).split('/')[0] || null, unit).sort((a, b) => b.sum - a.sum)
  return { T, n: T.length, unit, pnl, res: vals.reduce((a, b) => a + b, 0), avg: mean(vals), win: vals.length ? vals.filter(x => x > 0).length / vals.length : null, onPlan, tradeDays: tradeDays.length, journaled, kept, topMistake, best: setups[0], worst: setups.length > 1 ? setups[setups.length - 1] : null, maxDay: Math.max(0, ...tradeDays.map(dt => T.filter(t => t.date === dt).length)) }
}

// ——— flags: what a mentor should look at today ———
export function flags(d, { hw = [], lastSeen } = {}) {
  const trades = d?.trades || [], days = d?.days || [], R = d?.settings?.risk || {}, out = []
  const from7 = daysAgo(6), T7 = trades.filter(t => t.date >= from7).sort(byTime)
  const perDay = {}; for (const t of T7) (perDay[t.date] ||= []).push(t)
  const allDays = {}; for (const t of trades) (allDays[t.date] ||= 0, allDays[t.date]++)
  const typical = Math.max(3, Math.round(mean(Object.values(allDays)) * 2))
  const cap = +R.maxTrades || typical
  for (const [dt, ts] of Object.entries(perDay)) {
    if (ts.length > cap) out.push({ sev: 2, k: 'overtrade', t: L(`Overtraded on ${dt}: ${ts.length} trades (${R.maxTrades ? 'limit' : 'usual max'} ${cap})`, `Переторговка ${dt}: ${ts.length} сделок (${R.maxTrades ? 'лимит' : 'обычно максимум'} ${cap})`) })
    let run = 0, maxRun = 0; for (const t of ts) { run = (+t.pnl || 0) < 0 ? run + 1 : 0; maxRun = Math.max(maxRun, run) }
    const streakCap = +R.maxLossStreak || 3
    if (maxRun >= streakCap) out.push({ sev: 3, k: 'tilt', t: L(`Possible tilt on ${dt}: ${maxRun} losses in a row and kept trading`, `Похоже на тильт ${dt}: ${maxRun} убытка подряд и продолжал торговать`) })
    const dayPnl = ts.reduce((a, t) => a + (+t.pnl || 0), 0)
    if (+R.dailyLoss && dayPnl < -Math.abs(+R.dailyLoss)) out.push({ sev: 3, k: 'dailyloss', t: L(`Broke the daily loss limit on ${dt}: ${Math.round(dayPnl)}$ (limit −${Math.abs(+R.dailyLoss)}$)`, `Пробил дневной лимит убытка ${dt}: ${Math.round(dayPnl)}$ (лимит −${Math.abs(+R.dailyLoss)}$)`) })
  }
  const planned = T7.filter(t => t.onPlan), off = planned.filter(t => t.onPlan === 'no').length
  if (planned.length >= 4 && off / planned.length > 0.3) out.push({ sev: 2, k: 'offplan', t: L(`${off} of ${planned.length} trades off plan this week`, `${off} из ${planned.length} сделок вне плана за неделю`) })
  const emo = T7.filter(t => ['Tilt', 'FOMO', 'Greed'].includes(t.emotion))
  if (emo.length >= 2) out.push({ sev: 2, k: 'emotion', t: L(`${emo.length} trades marked ${[...new Set(emo.map(t => t.emotion))].join(' / ')} this week`, `${emo.length} сделок с отметкой ${[...new Set(emo.map(t => t.emotion))].join(' / ')} за неделю`) })
  const tdays = Object.keys(perDay), unj = tdays.filter(dt => !days.some(x => x.id === dt && (x.review || x.plan || Object.keys(x.rules || {}).length)))
  if (unj.length >= 2) out.push({ sev: 1, k: 'journal', t: L(`${unj.length} trading days this week without a journal entry`, `${unj.length} торговых дней за неделю без записи в журнале`) })
  const over = hw.filter(s => (s.status === 'assigned' || s.status === 'revision') && s.due && s.due < ymd(new Date()))
  if (over.length) out.push({ sev: 1, k: 'hw', t: L(`${over.length} homework overdue`, `Просрочено домашек: ${over.length}`) })
  const lastTrade = trades.map(t => t.date).sort().pop()
  const seenDays = lastSeen ? (Date.now() - Date.parse(lastSeen)) / 864e5 : 99
  if ((!lastTrade || lastTrade < daysAgo(10)) && seenDays > 7) out.push({ sev: 1, k: 'quiet', t: L(`Quiet: no trades for 10+ days, last seen ${seenDays > 90 ? 'long ago' : Math.floor(seenDays) + 'd ago'}`, `Пропал: нет сделок 10+ дней, заходил ${seenDays > 90 ? 'давно' : Math.floor(seenDays) + ' дн. назад'}`) })
  return out.sort((a, b) => b.sev - a.sev)
}

// ——— weekly report: this week vs last week, talking points, copy-ready text ———
export function weeklyReport(d, { name = 'Student', hw = [], assignments = [] } = {}) {
  const trades = d?.trades || [], days = d?.days || [], st = d?.settings
  const cur = period(trades, days, daysAgo(6), daysAgo(0), st), prev = period(trades, days, daysAgo(13), daysAgo(7), st)
  const u = cur.unit, pts = []
  if (!cur.n) pts.push(L('No trades this week — ask what is going on and whether the plan needs changing.', 'За неделю нет сделок — спроси, что происходит и не нужно ли поменять план.'))
  else {
    if (prev.n) pts.push(cur.res >= prev.res ? L(`Result improved: ${fmtU(cur.res, u)} vs ${fmtU(prev.res, u)} last week.`, `Результат вырос: ${fmtU(cur.res, u)} против ${fmtU(prev.res, u)} на прошлой неделе.`) : L(`Result dropped: ${fmtU(cur.res, u)} vs ${fmtU(prev.res, u)} last week.`, `Результат упал: ${fmtU(cur.res, u)} против ${fmtU(prev.res, u)} на прошлой неделе.`))
    if (cur.onPlan != null) pts.push(cur.onPlan >= 0.8 ? L(`Discipline is good: ${Math.round(cur.onPlan * 100)}% of trades by plan.`, `Дисциплина хорошая: ${Math.round(cur.onPlan * 100)}% сделок по плану.`) : L(`Only ${Math.round(cur.onPlan * 100)}% of trades by plan — the main thing to fix.`, `Только ${Math.round(cur.onPlan * 100)}% сделок по плану — это главное, что нужно исправить.`))
    if (cur.topMistake) pts.push(L(`Most frequent mistake: ${cur.topMistake[0]} (${cur.topMistake[1]}×).`, `Частая ошибка: ${cur.topMistake[0]} (${cur.topMistake[1]}×).`))
    if (cur.best && cur.best.sum > 0) pts.push(L(`Best setup: ${cur.best.k} (${fmtU(cur.best.sum, u)} over ${cur.best.n}).`, `Лучший сетап: ${cur.best.k} (${fmtU(cur.best.sum, u)} за ${cur.best.n}).`))
    if (cur.worst && cur.worst.sum < 0) pts.push(L(`Worst setup: ${cur.worst.k} (${fmtU(cur.worst.sum, u)} over ${cur.worst.n}).`, `Худший сетап: ${cur.worst.k} (${fmtU(cur.worst.sum, u)} за ${cur.worst.n}).`))
    if (cur.tradeDays && cur.journaled < cur.tradeDays) pts.push(L(`Journal kept on ${cur.journaled} of ${cur.tradeDays} trading days.`, `Журнал заполнен в ${cur.journaled} из ${cur.tradeDays} торговых дней.`))
  }
  const fl = flags(d, { hw }), open = hw.filter(s => s.status === 'assigned' || s.status === 'revision'), done = hw.filter(s => s.status === 'reviewed' && s.reviewed_at && s.reviewed_at.slice(0, 10) >= daysAgo(6))
  const title = t => assignments.find(a => a.id === t.assignment_id)?.title || 'homework'
  const pct = x => x == null ? '—' : Math.round(x * 100) + '%'
  const text = L([
    `📊 Weekly report — ${name} (${daysAgo(6)} → ${daysAgo(0)})`, '',
    `Trades: ${cur.n}${prev.n ? ` (last week ${prev.n})` : ''} · Result: ${fmtU(cur.res, u)}${u === 'R' ? ` · $${Math.round(cur.pnl)}` : ''}`,
    `Win rate: ${pct(cur.win)} · By plan: ${pct(cur.onPlan)} · Journal: ${cur.journaled}/${cur.tradeDays} days${cur.kept != null ? ` · Rules kept: ${pct(cur.kept)}` : ''}`,
    '', ...pts.map(p => '• ' + p),
    ...(fl.length ? ['', '⚠️ Flags:', ...fl.map(f => '• ' + f.t)] : []),
    ...(open.length ? ['', `📝 Open homework: ${open.map(title).join(', ')}`] : []),
    ...(done.length ? [`✅ Done this week: ${done.map(title).join(', ')}`] : []),
  ], [
    `📊 Отчёт за неделю — ${name} (${daysAgo(6)} → ${daysAgo(0)})`, '',
    `Сделок: ${cur.n}${prev.n ? ` (прошлая неделя ${prev.n})` : ''} · Результат: ${fmtU(cur.res, u)}${u === 'R' ? ` · $${Math.round(cur.pnl)}` : ''}`,
    `Винрейт: ${pct(cur.win)} · По плану: ${pct(cur.onPlan)} · Журнал: ${cur.journaled}/${cur.tradeDays} дн.${cur.kept != null ? ` · Правила соблюдены: ${pct(cur.kept)}` : ''}`,
    '', ...pts.map(p => '• ' + p),
    ...(fl.length ? ['', '⚠️ Флаги:', ...fl.map(f => '• ' + f.t)] : []),
    ...(open.length ? ['', `📝 Открытые домашки: ${open.map(title).join(', ')}`] : []),
    ...(done.length ? [`✅ Сделано за неделю: ${done.map(title).join(', ')}`] : []),
  ]).join('\n')
  return { cur, prev, pts, flags: fl, open, done, text, unit: u }
}
