import { INSTRUMENTS } from './config'
import { hourIn, stats } from './utils'

// Default building blocks — renamed / extended in Data & settings
export const DEFAULT_DIMS = {
  T: [{ code: 'T1', name: '' }, { code: 'T2', name: '' }, { code: 'T3', name: '' }],
  M: [{ code: 'M1', name: '' }, { code: 'M2', name: '' }, { code: 'M3', name: '' }],
  I: [{ code: 'I1', name: '' }, { code: 'I2', name: '' }, { code: 'I3', name: '' }, { code: 'I4', name: '' }],
  target: [{ code: '0.5', name: '' }, { code: 'R', name: '' }],
  rr: [{ code: '1:1', name: '' }, { code: '1:2', name: '' }, { code: '1:3', name: '' }],
}
export const DIM_LABEL = { T: 'Theory', M: 'Entry model', I: 'Tools', target: 'Target', rr: 'RR', instr: 'Instrument', time: 'Time' }
export const hasSetup = t => !!(t.sT || t.sM || (t.sI && t.sI.length) || t.sTarget || t.sRR)

// "T1+M2+I1+0.5+1:1/NQ 9:50"
export function setupCode(t) {
  if (!hasSetup(t)) return t.setup || ''
  const left = [t.sT, t.sM, ...(t.sI || []), t.sTarget, t.sRR].filter(Boolean).join('+')
  const right = [t.instr, t.time ? t.time.replace(/^0(\d)/, '$1') : ''].filter(Boolean).join(' ')
  return right ? `${left}/${right}` : left
}
export function parseSetupCode(str) {
  const out = { sI: [] }, s = String(str).trim(); if (!s) return null
  const [left, right = ''] = s.split('/')
  left.split(/[+\s]+/).filter(Boolean).forEach(tok => {
    const u = tok.toUpperCase()
    if (/^T\d+$/.test(u)) out.sT = [...new Set([...(out.sT ? out.sT.split('+') : []), u])].sort().slice(-2).join('+')
    else if (/^M\d+$/.test(u)) out.sM = u
    else if (/^I\d+$/.test(u)) out.sI.push(u)
    else if (/^\d+(\.\d+)?:\d+(\.\d+)?$/.test(u)) out.sRR = u
    else if (/^(\d+(\.\d+)?R?|R)$/.test(u)) out.sTarget = u.replace(/^(\d+(\.\d+)?)R$/, '$1R')
  })
  right.split(/\s+/).filter(Boolean).forEach(tok => {
    const m = tok.match(/^(\d{1,2})[:.](\d{2})$/)
    if (m) out.time = `${m[1].padStart(2, '0')}:${m[2]}`
    else { const k = Object.keys(INSTRUMENTS).find(k => k.toUpperCase() === tok.toUpperCase() || INSTRUMENTS[k].label.toUpperCase().startsWith(tok.toUpperCase())); if (k) out.instr = k }
  })
  out.sI = [...new Set(out.sI)].sort()
  return out
}

// time bucket in New York time, e.g. "09:30–10:00"
export function timeBucket(t, tz, mins = 30) {
  if (!t.time || !t.date) return ''
  const h = tz && tz !== 'America/New_York' ? hourIn(t.date, t.time, tz) : +t.time.split(':')[0]
  const m = +t.time.split(':')[1] || 0, start = Math.floor((h * 60 + m) / mins) * mins, end = start + mins
  const f = x => `${String(Math.floor(x / 60) % 24).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`
  return `${f(start)}–${f(end)}`
}
export function dimValue(t, d, tz, mins) {
  if (d === 'T') return t.sT || ''
  if (d === 'M') return t.sM || ''
  if (d === 'I') return (t.sI || []).join('+')
  if (d === 'target') return t.sTarget || ''
  if (d === 'rr') return t.sRR || ''
  if (d === 'instr') return t.instr || ''
  if (d === 'time') return timeBucket(t, tz, mins)
  return ''
}
export function comboStats(list, dims, tz, mins) {
  const m = {}
  list.forEach(t => {
    const parts = dims.map(d => dimValue(t, d, tz, mins))
    if (parts.some(p => !p)) return                      // only trades where every chosen part is filled
    const k = parts.join(' · '); (m[k] ||= { key: k, parts, trades: [] }).trades.push(t)
  })
  return Object.values(m).map(g => {
    const s = stats(g.trades)
    const rs = g.trades.map(t => t.r).filter(v => v !== '' && v != null && isFinite(+v)).map(Number)
    return { ...g, n: s.n, pnl: s.total, winrate: s.winrate, pf: s.pf, exp: s.expectancy, avgR: rs.length ? rs.reduce((a, b) => a + b, 0) / rs.length : null, maxDD: s.maxDD }
  })
}
