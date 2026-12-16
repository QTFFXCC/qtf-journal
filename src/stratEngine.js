// Strategy lab engine — pure JS, shared by the browser worker and /api/mcp.
// Honest-backtest rules (The Claude Quant Playbook, ch. 5): a signal computed at the close of bar i is filled at bar i+1
// (no look-ahead), every fill pays commission + slippage, if a bar touches both stop and target we assume the stop,
// gaps through the stop fill at the open. Results are reported in R and $, with in-sample vs out-of-sample,
// double costs, a shuffled-data test and the Sharpe bar raised for the number of variations tried.

export const SYMS = {
  NQ: { pv: 20, tick: 0.25, fee: 4.2 }, MNQ: { pv: 2, tick: 0.25, fee: 1.4 }, ES: { pv: 50, tick: 0.25, fee: 4.2 }, MES: { pv: 5, tick: 0.25, fee: 1.4 },
  GC: { pv: 100, tick: 0.1, fee: 4.6 }, MGC: { pv: 10, tick: 0.1, fee: 1.6 }, SI: { pv: 5000, tick: 0.005, fee: 4.6 }, SIL: { pv: 1000, tick: 0.005, fee: 1.6 },
  XAUUSD: { pv: 100, tick: 0.01, fee: 0, step: 0.01 }, USA100: { pv: 20, tick: 0.001, fee: 4.2, like: ['NQ', 'MNQ'] }, USA500: { pv: 50, tick: 0.001, fee: 4.2, like: ['ES', 'MES'] }, XAGUSD: { pv: 5000, tick: 0.001, fee: 0, step: 0.01 },
}
export const specOf = s => SYMS[s] || { pv: 1, tick: 0.01, fee: 0 }
export const DEFAULT_CFG = { contract: '', risk: 500, sizing: 'risk', qty: 1, fee: null, slip: 1, flat: '16:55', maxPerDay: 3, isSplit: 0.7, from: '', to: '' }

// ——— time: New York clock without a timezone library ———
const fmtNY = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short' })
const offCache = new Map()
export function nyOffset(ms) {                       // minutes to add to UTC to get NY wall time (cached per hour)
  const k = Math.floor(ms / 3600000); let v = offCache.get(k); if (v != null) return v
  const p = Object.fromEntries(fmtNY.formatToParts(new Date(k * 3600000)).map(x => [x.type, x.value]))
  v = Math.round((Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute) - k * 3600000) / 60000); offCache.set(k, v); return v
}
const ZONES = { EST: 'Etc/GMT+5', NY: 'America/New_York', CHI: 'America/Chicago', UTC: 'UTC', TAS: 'Asia/Tashkent', LON: 'Europe/London' }
const fmtCache = new Map(), zoneOff = new Map()
function zoneToUtc(y, mo, d, h, mi, s, zone) {         // naive wall time in a zone → UTC ms
  const guess = Date.UTC(y, mo - 1, d, h, mi, s || 0); if (zone === 'UTC') return guess
  const tz = ZONES[zone] || zone, f = fmtCache.get(tz) || fmtCache.set(tz, new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })).get(tz)
  const off = t => { const k = tz + Math.floor(t / 3600000); let v = zoneOff.get(k); if (v == null) { const p = Object.fromEntries(f.formatToParts(new Date(Math.floor(t / 3600000) * 3600000)).map(x => [x.type, x.value])); v = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second) - Math.floor(t / 3600000) * 3600000; zoneOff.set(k, v) } return v }
  let t = guess - off(guess); t = guess - off(t); return t
}
const pad = n => String(n).padStart(2, '0')
export const ymd = ms => { const d = new Date(ms); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}` }
// trading day: the futures session that starts 18:00 NY belongs to the next date
export const tradingDay = ms => { const ny = ms + nyOffset(ms) * 60000; return ymd(ny + 6 * 3600000) }
export const hhmm = m => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`
export const toMin = s => { const [a, b] = String(s || '').split(':'); return (+a || 0) * 60 + (+b || 0) }

// ——— CSV import (TradingView, NinjaTrader, Databento, generic) ———
export function parseCSV(text, { zone = 'NY', stamp = 'open', tf = 0 } = {}) {
  const lines = text.split(/\r?\n/).filter(l => l.trim()); if (!lines.length) throw new Error('empty file')
  const delim = [';', '\t', ','].find(d => lines[0].split(d).length >= 5) || ','
  const first = lines[0].split(delim).map(s => s.trim().replace(/^"|"$/g, '').toLowerCase())
  const hasHead = first.some(x => /[a-z]/.test(x) && !/^\d{8}/.test(x))
  let col = { t: 0, o: 1, h: 2, l: 3, c: 4, v: 5, t2: -1 }
  if (hasHead) {
    const f = re => first.findIndex(x => re.test(x))
    col = { t: f(/^(time|date|datetime|timestamp|ts_event|ts|date\/time|gmt time|local time)/), t2: -1, o: f(/^open$|^o$/), h: f(/^high$|^h$/), l: f(/^low$|^l$/), c: f(/^close$|^c$|^last$/), v: f(/vol/) }
    const di = first.indexOf('date'), ti = first.indexOf('time')
    if (di >= 0 && ti >= 0 && di !== ti) { col.t = di; col.t2 = ti }
    if ([col.t, col.o, col.h, col.l, col.c].some(x => x < 0)) throw new Error('need columns time, open, high, low, close — got: ' + first.join(', '))
  } else if (lines[0].split(delim).length >= 7 && /^\d{4}[.\-/]\d\d[.\-/]\d\d$/.test(lines[0].split(delim)[0])) col = { t: 0, t2: 1, o: 2, h: 3, l: 4, c: 5, v: 6 }
  const out = []
  for (let i = hasHead ? 1 : 0; i < lines.length; i++) {
    const a = lines[i].split(delim).map(s => s.trim().replace(/^"|"$/g, ''))
    const raw = col.t2 >= 0 ? a[col.t] + ' ' + a[col.t2] : a[col.t], t = parseTime(raw, zone)
    const o = +a[col.o], h = +a[col.h], l = +a[col.l], c = +a[col.c]
    if (!isFinite(t) || !isFinite(o) || !isFinite(c)) continue
    out.push([t, o, Math.max(h, o, c), Math.min(l, o, c), c, col.v >= 0 ? +a[col.v] || 0 : 0])
  }
  if (!out.length) throw new Error('no rows could be read')
  out.sort((x, y) => x[0] - y[0])
  const dts = []; for (let i = 1; i < Math.min(out.length, 3000); i++) { const d = out[i][0] - out[i - 1][0]; if (d > 0) dts.push(d) }
  dts.sort((x, y) => x - y); const step = tf ? tf * 60000 : (dts[dts.length >> 1] || 60000)
  if (stamp === 'close') out.forEach(r => { r[0] -= step })              // NinjaTrader stamps bars at their close
  const ded = out.filter((r, i) => i === 0 || r[0] !== out[i - 1][0])
  return { bars: ded, tf: Math.max(1, Math.round(step / 60000)) }
}
function parseTime(s, zone) {
  s = String(s || '').trim(); if (!s) return NaN
  if (/^\d+(\.\d+)?$/.test(s)) { const n = +s; return n > 1e17 ? n / 1e6 : n > 1e14 ? n / 1e3 : n > 1e11 ? n : n * 1000 }
  let m = s.match(/^(\d{4})(\d\d)(\d\d)\s+(\d\d)(\d\d)(\d\d)?$/)                    // NinjaTrader 20240102 093000
  if (m) return zoneToUtc(+m[1], +m[2], +m[3], +m[4], +m[5], +(m[6] || 0), zone)
  if (/[zZ]$|[+-]\d\d:?\d\d$/.test(s) && /\d{4}-\d\d-\d\d[T ]\d/.test(s)) return Date.parse(s.replace(' ', 'T'))
  m = s.match(/^(\d{4})[.\-/](\d\d)[.\-/](\d\d)[T ](\d{1,2}):(\d\d)(?::(\d\d))?/)
  if (m) return zoneToUtc(+m[1], +m[2], +m[3], +m[4], +m[5], +(m[6] || 0), zone)
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d\d)(?::(\d\d))?\s*(AM|PM)?/i)     // 01/02/2024 9:30 PM (US)
  if (m) { let h = +m[4]; if (m[7]) h = (h % 12) + (/pm/i.test(m[7]) ? 12 : 0); return zoneToUtc(+m[3], +m[1], +m[2], h, +m[5], +(m[6] || 0), zone) }
  return NaN
}

// ——— storage: one row per trading day, prices in ticks, deltas → short text ———
export function packDays(bars, sym) {
  const tk = specOf(sym).tick, days = new Map()
  for (const b of bars) { const d = tradingDay(b[0]); (days.get(d) || days.set(d, []).get(d)).push(b) }
  return [...days].map(([d, rows]) => {
    const t0 = Math.round(rows[0][0] / 60000), parts = [t0, Math.round(rows[0][1] / tk)]
    let pt = t0, pc = Math.round(rows[0][1] / tk)
    const body = rows.map(r => { const t = Math.round(r[0] / 60000), o = Math.round(r[1] / tk), h = Math.round(r[2] / tk), l = Math.round(r[3] / tk), c = Math.round(r[4] / tk)
      const s = [t - pt, o - pc, h - o, o - l, c - o, Math.round(r[5])].map(x => x.toString(36)).join(','); pt = t; pc = c; return s })
    return { d, n: rows.length, data: parts.join(',') + '|' + body.join(' ') }
  })
}
export function unpackDays(rows, sym) {           // rows: [{d,data}] or [[d,data]] sorted by day → flat bar array
  const tk = specOf(sym).tick, out = []
  for (const r of rows) {
    const data = Array.isArray(r) ? r[1] : r.data, [head, body] = data.split('|'), [t0, p0] = head.split(',').map(Number)
    let t = t0, pc = p0, first = true
    for (const s of body.split(' ')) { const [dt, dO, dH, dL, dC, v] = s.split(',').map(x => parseInt(x, 36)); t = first ? t0 : t + dt; first = false
      const o = pc + dO, c = o + dC; out.push([t * 60000, o * tk, (o + dH) * tk, (o - dL) * tk, c * tk, v]); pc = c }
  }
  return out
}

// ——— columnar series + helpers given to strategy code ———
export function series(bars) {
  const n = bars.length, S = { n, t: new Float64Array(n), o: new Float64Array(n), h: new Float64Array(n), l: new Float64Array(n), c: new Float64Array(n), v: new Float64Array(n),
    min: new Int16Array(n), dow: new Int8Array(n), day: new Int32Array(n), days: [], first: new Uint8Array(n), last: new Uint8Array(n) }
  let pd = null
  for (let i = 0; i < n; i++) { const b = bars[i], ny = b[0] + nyOffset(b[0]) * 60000, dt = new Date(ny)
    S.t[i] = b[0]; S.o[i] = b[1]; S.h[i] = b[2]; S.l[i] = b[3]; S.c[i] = b[4]; S.v[i] = b[5]
    S.min[i] = dt.getUTCHours() * 60 + dt.getUTCMinutes(); S.dow[i] = new Date(ny + 6 * 3600000).getUTCDay()
    const d = ymd(ny + 6 * 3600000); if (d !== pd) { S.days.push(d); S.first[i] = 1; if (i) S.last[i - 1] = 1; pd = d } S.day[i] = S.days.length - 1 }
  if (n) S.last[n - 1] = 1
  S.hasVolume = volShare(S)
  return S
}
const volShare = S => { let k = 0; for (let i = 0; i < S.n; i++) if (S.v[i] > 0) k++; return S.n > 0 && k / S.n > 0.5 }
const F = n => new Float64Array(n).fill(NaN)
export const H = {
  sma(x, len) { const o = F(x.length); let s = 0; for (let i = 0; i < x.length; i++) { s += x[i]; if (i >= len) s -= x[i - len]; if (i >= len - 1) o[i] = s / len } return o },
  ema(x, len) { const o = F(x.length), k = 2 / (len + 1); let e = NaN; for (let i = 0; i < x.length; i++) { e = isNaN(e) ? x[i] : e + k * (x[i] - e); if (i >= len - 1) o[i] = e } return o },
  atr(b, len = 14) { const tr = new Float64Array(b.n); for (let i = 0; i < b.n; i++) tr[i] = i ? Math.max(b.h[i] - b.l[i], Math.abs(b.h[i] - b.c[i - 1]), Math.abs(b.l[i] - b.c[i - 1])) : b.h[i] - b.l[i]; return H.ema(tr, len) },
  rsi(x, len = 14) { const o = F(x.length); let g = 0, l = 0; for (let i = 1; i < x.length; i++) { const d = x[i] - x[i - 1], up = Math.max(d, 0), dn = Math.max(-d, 0)
    if (i <= len) { g += up / len; l += dn / len } else { g = (g * (len - 1) + up) / len; l = (l * (len - 1) + dn) / len } if (i >= len) o[i] = l === 0 ? 100 : 100 - 100 / (1 + g / l) } return o },
  highest(x, len) { const o = F(x.length); for (let i = len - 1; i < x.length; i++) { let m = -Infinity; for (let j = i - len + 1; j <= i; j++) if (x[j] > m) m = x[j]; o[i] = m } return o },
  lowest(x, len) { const o = F(x.length); for (let i = len - 1; i < x.length; i++) { let m = Infinity; for (let j = i - len + 1; j <= i; j++) if (x[j] < m) m = x[j]; o[i] = m } return o },
  // VWAP with an anchor: 'session' (18:00 NY, default) | 'rth' or '09:30' or any 'HH:MM' (NY, value is NaN before the anchor each day) | 'week'.
  // Returns the VWAP series with bands attached: .up1 .dn1 .up2 .dn2 .up3 .dn3 (volume-weighted σ). Without volume in the bars it is a TWAP (b.hasVolume false).
  vwap(b, opt = {}) { const a = typeof opt === 'string' ? opt : opt.anchor || 'session', o = F(b.n), sd = F(b.n), am = a === 'rth' ? 570 : /^\d\d?:\d\d$/.test(a) ? toMin(a) : -1
    let pv = 0, vv = 0, p2 = 0, on = a === 'session' || a === 'week', lastDow = -1
    for (let i = 0; i < b.n; i++) {
      if (a === 'session' && b.first[i]) { pv = vv = p2 = 0 }
      else if (a === 'week' && b.first[i] && (b.dow[i] === 1 || b.dow[i] < lastDow)) { pv = vv = p2 = 0 }
      else if (am >= 0) { if (b.first[i]) { on = false; pv = vv = p2 = 0 } if (!on && (b.min[i] + 360) % 1440 >= (am + 360) % 1440) on = true }   // minutes since the 18:00 session start
      if (b.first[i]) lastDow = b.dow[i]
      if (!on) continue
      const tp = (b.h[i] + b.l[i] + b.c[i]) / 3, v = b.hasVolume ? b.v[i] : 1; pv += tp * v; vv += v; p2 += tp * tp * v
      if (vv > 0) { o[i] = pv / vv; sd[i] = Math.sqrt(Math.max(0, p2 / vv - o[i] * o[i])) } }
    for (const k of [1, 2, 3]) { const u = F(b.n), d = F(b.n); for (let i = 0; i < b.n; i++) { u[i] = o[i] + k * sd[i]; d[i] = o[i] - k * sd[i] } o['up' + k] = u; o['dn' + k] = d }
    o.sd = sd; return o },
  // high/low of a NY time window inside each trading day (e.g. opening range 09:30–09:45); value known only after the window closes
  range(b, from, to) { const f = toMin(from), t = toMin(to), hi = F(b.n), lo = F(b.n); let h = -Infinity, l = Infinity, done = false, has = false
    for (let i = 0; i < b.n; i++) { if (b.first[i]) { h = -Infinity; l = Infinity; done = false; has = false }
      const m = b.min[i], inW = f <= t ? m >= f && m < t : m >= f || m < t
      if (inW) { h = Math.max(h, b.h[i]); l = Math.min(l, b.l[i]); has = true } else if (has) done = true
      if (done) { hi[i] = h; lo[i] = l } } return { hi, lo } },
  prevDay(b) { const ph = F(b.n), pl = F(b.n), pc = F(b.n); let h = -Infinity, l = Infinity, c = NaN, H0 = NaN, L0 = NaN, C0 = NaN
    for (let i = 0; i < b.n; i++) { if (b.first[i] && i) { H0 = h; L0 = l; C0 = c; h = -Infinity; l = Infinity } h = Math.max(h, b.h[i]); l = Math.min(l, b.l[i]); c = b.c[i]; ph[i] = H0; pl[i] = L0; pc[i] = C0 } return { hi: ph, lo: pl, close: pc } },
  between: (m, from, to) => { const f = toMin(from), t = toMin(to); return f <= t ? m >= f && m < t : m >= f || m < t },
  toMin, hhmm,
}

export function compile(code) {
  // eslint-disable-next-line no-new-func
  const f = new Function('h', `"use strict";\n${code}\n;return { init: typeof init === 'function' ? init : null, onBar: typeof onBar === 'function' ? onBar : null, params: typeof params === 'object' ? params : {} }`)
  const s = f(H); if (!s.onBar) throw new Error('strategy must define function onBar(i, b, p, h, s, pos)'); return s
}

// ——— the backtest ———
export function backtest(S, strat, params = {}, cfg = {}, sym = 'NQ') {
  cfg = { ...DEFAULT_CFG, ...cfg }; const sp = specOf(cfg.contract || sym), pv = sp.pv, tk = specOf(sym).tick, fee = (cfg.fee ?? sp.fee) * (cfg.costMult || 1), slip = (cfg.slip || 0) * Math.max(tk, sp.tick) * (cfg.costMult || 1)
  const p = { ...(strat.params || {}), ...params }, st = strat.init ? strat.init(S, p, H) || {} : {}
  const flat = cfg.flat ? toMin(cfg.flat) : -1, fromI = cfg.from ? S.days.findIndex(d => d >= cfg.from) : 0, toD = cfg.to || '9999'
  const trades = []; let pos = null, order = null, dayN = 0, curDay = -1, skipped = 0
  const lo = Math.max(0, fromI < 0 ? S.n : S.t.findIndex((_, i) => S.day[i] >= fromI))
  const close = (i, px, why) => { const g = (px - pos.entry) * pos.side, pnl = g * pv * pos.qty - fee * pos.qty, risk = Math.abs(pos.entry - pos.stop) * pv * pos.qty
    const rt = x => x == null ? x : +(Math.round(x / tk) * tk).toFixed(6)
    trades.push({ day: S.days[S.day[pos.i]], t: S.t[pos.i], min: S.min[pos.i], dow: S.dow[pos.i], side: pos.side, entry: rt(pos.entry), stop: rt(pos.stop), target: rt(pos.target), exit: rt(px), qty: pos.qty, bars: i - pos.i + 1, why, pnl, r: risk ? pnl / risk : 0, risk, tag: pos.tag || '' }); pos = null }
  for (let i = lo; i < S.n; i++) {
    if (S.days[S.day[i]] > toD) break
    if (S.day[i] !== curDay) { curDay = S.day[i]; dayN = 0 }
    // 1) working order from the previous bar's close
    if (order && !pos) { const o = order; order = null
      let px = null
      if (o.type === 'market') px = S.o[i] + o.side * slip
      else if (o.type === 'limit') { if (o.side > 0 ? S.l[i] <= o.price : S.h[i] >= o.price) px = o.side > 0 ? Math.min(S.o[i], o.price) : Math.max(S.o[i], o.price); else if (--o.left > 0) order = o }
      else if (o.type === 'stop') { if (o.side > 0 ? S.h[i] >= o.price : S.l[i] <= o.price) px = (o.side > 0 ? Math.max(S.o[i], o.price) : Math.min(S.o[i], o.price)) + o.side * slip; else if (--o.left > 0) order = o }
      if (px != null) { const dist = Math.abs(px - o.stop)
        const st = sp.step || 1, qty = cfg.sizing === 'risk' ? +(Math.floor(cfg.risk / (dist * pv) / st + 1e-9) * st).toFixed(2) : cfg.qty
        if (dist > 0 && qty <= 0) skipped++
        if (dist > 0 && qty > 0 && (o.side > 0 ? o.stop < px : o.stop > px)) { pos = { side: o.side, entry: px, stop: o.stop, target: o.target, qty, i, tag: o.tag, max: o.maxBars }; dayN++ } } }
    // 2) exits inside this bar: stop first (conservative), then target
    if (pos) { const s = pos.side
      if (s > 0 ? S.o[i] <= pos.stop : S.o[i] >= pos.stop) close(i, S.o[i] - s * slip, 'gap stop')
      else if (s > 0 ? S.l[i] <= pos.stop : S.h[i] >= pos.stop) close(i, pos.stop - s * slip, 'stop')
      else if (pos.target != null && (s > 0 ? S.h[i] >= pos.target : S.l[i] <= pos.target)) close(i, pos.target, 'target')
      else if ((flat >= 0 && S.min[i] >= flat && S.min[i] < flat + 60) || S.last[i]) close(i, S.c[i] - s * slip, 'time')
      else if (pos.max && i - pos.i + 1 >= pos.max) close(i, S.c[i] - s * slip, 'max bars') }
    // 3) strategy sees the closed bar and may act
    if (i === S.n - 1) break
    const sig = strat.onBar(i, S, p, H, st, pos ? { side: pos.side, entry: pos.entry, stop: pos.stop, target: pos.target, bars: i - pos.i + 1 } : null)
    if (!sig) continue
    if (pos) { if (sig.exit) close(i, S.c[i] - pos.side * slip, 'signal'); else { if (sig.stop != null) pos.stop = sig.stop; if (sig.target !== undefined) pos.target = sig.target } continue }
    if (sig.side && dayN < (cfg.maxPerDay || 99) && !S.last[i]) order = { side: sig.side > 0 ? 1 : -1, stop: sig.stop, target: sig.target ?? null, type: sig.limit != null ? 'limit' : sig.stopEntry != null ? 'stop' : 'market', price: sig.limit ?? sig.stopEntry, left: sig.expire || 1, tag: sig.tag, maxBars: sig.maxBars }
  }
  if (pos) close(S.n - 1, S.c[S.n - 1], 'end')
  trades.skipped = skipped
  return trades
}

// ——— statistics ———
const Phi = x => { const t = 1 / (1 + 0.2316419 * Math.abs(x)), d = 0.3989423 * Math.exp(-x * x / 2), p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return x > 0 ? 1 - p : p }
const PhiInv = p => { const a = [-39.6968, 220.946, -275.929, 138.358, -30.6648, 2.50663], b = [-54.4761, 161.586, -155.699, 66.8013, -13.2806], c = [-0.00778489, -0.322396, -2.40076, -2.54973, 4.37466, 2.93816], d = [0.00778470, 0.322467, 2.44513, 3.75440]
  if (p < 0.02425) { const q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1) }
  if (p > 0.97575) return -PhiInv(1 - p)
  const q = p - 0.5, r = q * q; return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1) }
const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0
const sd = a => { if (a.length < 2) return 0; const m = mean(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1)) }

// expected best Sharpe of N worthless variations over T days (yearly units) — Bailey & López de Prado
export const expMaxSR = (N, T) => N <= 1 ? 0 : Math.sqrt(252 / T) * ((1 - 0.5772) * PhiInv(1 - 1 / N) + 0.5772 * PhiInv(1 - 1 / (N * Math.E)))
function psr(r, bench = 0) { const n = r.length; if (n < 3) return null; const m = mean(r), s = sd(r); if (!s) return null
  const SR = m / s, g3 = r.reduce((a, x) => a + ((x - m) / s) ** 3, 0) / n, g4 = r.reduce((a, x) => a + ((x - m) / s) ** 4, 0) / n
  return Phi((SR - bench / Math.sqrt(252)) * Math.sqrt(n - 1) / Math.sqrt(Math.max(1e-12, 1 - g3 * SR + (g4 - 1) / 4 * SR * SR))) }

export function stats(trades, allDays = null, attempts = 1) {
  const n = trades.length, R = trades.map(t => t.r), P = trades.map(t => t.pnl)
  const wins = trades.filter(t => t.pnl > 0), loss = trades.filter(t => t.pnl <= 0)
  let eq = 0, peak = 0, dd = 0, eqR = 0, pkR = 0, ddR = 0, streak = 0, maxStreak = 0
  const curve = trades.map(t => { eq += t.pnl; peak = Math.max(peak, eq); dd = Math.min(dd, eq - peak); eqR += t.r; pkR = Math.max(pkR, eqR); ddR = Math.min(ddR, eqR - pkR)
    streak = t.pnl <= 0 ? streak + 1 : 0; maxStreak = Math.max(maxStreak, streak); return [t.day, +eq.toFixed(2)] })
  const byDay = {}; trades.forEach(t => { byDay[t.day] = (byDay[t.day] || 0) + t.pnl })
  const days = allDays ? allDays.map(d => byDay[d] || 0) : Object.values(byDay)
  const m = mean(days), s = sd(days), down = Math.sqrt(days.reduce((a, x) => a + Math.min(0, x) ** 2, 0) / Math.max(1, days.length))
  const sharpe = s ? m / s * Math.sqrt(252) : 0, bar = expMaxSR(attempts, Math.max(days.length, 2))
  const evR = mean(R), sR = sd(R), gw = wins.reduce((a, t) => a + t.pnl, 0), gl = -loss.reduce((a, t) => a + t.pnl, 0)
  const grp = key => { const g = {}; trades.forEach(t => { const k = key(t); (g[k] ||= []).push(t.r) }); return Object.entries(g).map(([k, a]) => ({ k, n: a.length, ev: +mean(a).toFixed(3), wr: +(a.filter(x => x > 0).length / a.length * 100).toFixed(1), sum: +a.reduce((x, y) => x + y, 0).toFixed(2) })).sort((a, b) => a.k < b.k ? -1 : 1) }
  const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  return {
    n, skipped: trades.skipped || 0, wr: n ? wins.length / n * 100 : 0, evR, sumR: R.reduce((a, b) => a + b, 0), net: P.reduce((a, b) => a + b, 0), avgWinR: mean(wins.map(t => t.r)), avgLossR: mean(loss.map(t => t.r)),
    pf: gl ? gw / gl : gw ? Infinity : 0, maxDD: dd, maxDDR: ddR, maxLoseStreak: maxStreak, days: days.length, tradeDays: Object.keys(byDay).length, perDay: n / Math.max(1, Object.keys(byDay).length),
    sharpe, sortino: down ? m / down * Math.sqrt(252) : 0, psr: psr(days, 0), dsr: psr(days, bar), srBar: bar, attempts,
    pEdge: n > 1 && sR ? Phi(evR / sR * Math.sqrt(n)) : null,          // chance the true EV per trade is above zero
    tStat: n > 1 && sR ? evR / sR * Math.sqrt(n) : 0, bestDay: days.length ? Math.max(...days) : 0, worstDay: days.length ? Math.min(...days) : 0,
    curve, byHour: grp(t => hhmm(Math.floor(t.min / 60) * 60)), byDow: grp(t => WD[t.dow]), bySide: grp(t => t.side > 0 ? 'long' : 'short'), byExit: grp(t => t.why),
    byMonth: grp(t => t.day.slice(0, 7)),
  }
}

// shuffled-data test: bars at the same NY minute are swapped between days — volatility profile stays, any real pattern dies
export function shuffled(S, seed = 7) {
  let a = seed >>> 0; const rnd = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
  const slots = new Map(); for (let i = 1; i < S.n; i++) { const k = S.min[i]; (slots.get(k) || slots.set(k, []).get(k)).push([S.o[i] - S.c[i - 1], S.h[i] - S.o[i], S.l[i] - S.o[i], S.c[i] - S.o[i]]) }
  for (const arr of slots.values()) for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]] }
  const used = new Map(), bars = [[S.t[0], S.o[0], S.h[0], S.l[0], S.c[0], S.v[0]]]; let pc = S.c[0]
  for (let i = 1; i < S.n; i++) { const k = S.min[i], u = used.get(k) || 0; used.set(k, u + 1); const [g, dh, dl, dc] = slots.get(k)[u], o = pc + g
    bars.push([S.t[i], o, o + dh, o + dl, o + dc, S.v[i]]); pc = o + dc }
  return series(bars)
}

// full report: in-sample / out-of-sample split, double costs, shuffled data
export function report(S, strat, params, cfg, sym, attempts = 1) {
  const tr = backtest(S, strat, params, cfg, sym)
  const ds = S.days.filter(d => (!cfg.from || d >= cfg.from) && (!cfg.to || d <= cfg.to)), cut = ds[Math.floor(ds.length * (cfg.isSplit ?? 0.7))] || '9999'
  const all = stats(tr, ds, attempts), is = stats(tr.filter(t => t.day < cut), ds.filter(d => d < cut), attempts), oos = stats(tr.filter(t => t.day >= cut), ds.filter(d => d >= cut), attempts)
  const x2 = stats(backtest(S, strat, params, { ...cfg, costMult: 2 }, sym), ds, attempts)
  let rnd = null; try { const R = shuffled(S); rnd = stats(backtest(R, strat, params, cfg, sym), ds, attempts) } catch { /* strategy may depend on real timestamps only */ }
  const strip = s => s && { ...s, curve: undefined, byHour: undefined, byDow: undefined, byMonth: undefined, byExit: undefined, bySide: undefined }
  return { all, is: strip(is), oos: strip(oos), x2: strip(x2), rnd: strip(rnd), cut, range: [ds[0], ds[ds.length - 1]], trades: tr, verdict: verdict(all, oos, x2, rnd), hasVolume: !!S.hasVolume }
}
export function verdict(all, oos, x2, rnd) {
  const c = [
    ['trades', all.n >= 100, `${all.n} trades (want 100+)`],
    ['edge', all.pEdge != null && all.pEdge >= 0.95, `P(EV>0) ${all.pEdge == null ? '—' : (all.pEdge * 100).toFixed(1) + '%'} (want 95%+)`],
    ['oos', oos.n >= 20 && oos.evR > 0, `out-of-sample EV ${oos.evR.toFixed(2)}R on ${oos.n} trades`],
    ['costs', x2.evR > 0, `at 2× costs EV ${x2.evR.toFixed(2)}R`],
    ['random', !rnd || (all.evR - rnd.evR >= 0.05 && rnd.evR <= all.evR / 2), rnd ? `real EV ${all.evR.toFixed(2)}R vs shuffled ${rnd.evR.toFixed(2)}R (real must beat shuffled by 0.05R+)` : 'shuffle test skipped'],
    ['dsr', all.dsr != null && all.dsr >= 0.95, `Sharpe ${all.sharpe.toFixed(2)} vs luck bar ${all.srBar.toFixed(2)} after ${all.attempts} variations; confidence it beats the bar ${all.dsr == null ? '—' : (all.dsr * 100).toFixed(1) + '%'} (want 95%+)`],
  ]
  const passed = c.filter(x => x[1]).length
  return { checks: c, passed, label: passed === c.length ? 'trust' : passed >= 4 ? 'promising — needs more proof' : 'do not trust yet' }
}

// parameter sweep: every combination of array-valued params; shows whether the best in-sample setting holds out-of-sample
export function sweep(S, strat, grid, cfg, sym, cap = 300) {
  const keys = Object.keys(grid).filter(k => Array.isArray(grid[k])); let combos = [{}]
  for (const k of keys) combos = combos.flatMap(c => grid[k].map(v => ({ ...c, [k]: v })))
  combos = combos.slice(0, cap)
  const ds = S.days.filter(d => (!cfg.from || d >= cfg.from) && (!cfg.to || d <= cfg.to)), cut = ds[Math.floor(ds.length * (cfg.isSplit ?? 0.7))] || '9999'
  const base = Object.fromEntries(Object.entries(grid).filter(([, v]) => !Array.isArray(v)))
  const rows = combos.map(c => { const tr = backtest(S, strat, { ...base, ...c }, cfg, sym), a = stats(tr.filter(t => t.day < cut), ds.filter(d => d < cut)), b = stats(tr.filter(t => t.day >= cut), ds.filter(d => d >= cut))
    return { p: c, isEV: a.evR, isSharpe: a.sharpe, isN: a.n, oosEV: b.evR, oosSharpe: b.sharpe, oosN: b.n } })
  const xs = rows.map(r => r.isSharpe), ys = rows.map(r => r.oosSharpe), mx = mean(xs), my = mean(ys)
  const corr = rows.length > 2 ? xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0) / Math.sqrt(xs.reduce((a, x) => a + (x - mx) ** 2, 0) * ys.reduce((a, y) => a + (y - my) ** 2, 0) || 1) : null
  rows.sort((a, b) => b.isSharpe - a.isSharpe)
  return { rows, corr, tried: rows.length, cut, best: rows[0] }
}

// daily P&L blocks for the prop Monte Carlo (simEngine.simulate with source 'journal')
export const dayBlocks = trades => { const d = {}; trades.forEach(t => (d[t.day] ||= []).push(t.pnl)); return Object.values(d) }
export const dailyPnl = trades => { const d = {}; trades.forEach(t => { d[t.day] = +((d[t.day] || 0) + t.pnl).toFixed(2) }); return d }

export const TEMPLATE = `// Opening-range breakout on NQ — a teaching template, not a recommendation.
// onBar runs at the CLOSE of bar i. Return an order and it is filled from the NEXT bar:
//   { side: 1 | -1, stop, target?, limit?, stopEntry?, expire?, maxBars?, tag? }
// While in a position you may return { exit: true } or move { stop, target }.
// b = bars (b.o b.h b.l b.c b.v, b.min = NY minute of day, b.dow, b.first/b.last = session edges)
// h = helpers: sma ema atr rsi highest lowest range(b,'09:30','09:45') prevDay between toMin
//     vwap(b, { anchor: 'session' | 'rth' | '09:30' | 'week' }) → series with bands .up1 .dn1 .up2 .dn2 .up3 .dn3 (real VWAP needs volume in the bars)
const params = { orStart: '09:30', orEnd: '09:45', rr: 2, lastEntry: '11:00', minRange: 10 }

function init(b, p, h) {
  return { or: h.range(b, p.orStart, p.orEnd), done: -1 }
}

function onBar(i, b, p, h, s, pos) {
  if (pos) return null
  const hi = s.or.hi[i], lo = s.or.lo[i]
  if (isNaN(hi) || s.done === b.day[i]) return null
  if (b.min[i] >= h.toMin(p.lastEntry) || hi - lo < p.minRange) return null
  if (b.c[i] > hi) { s.done = b.day[i]; return { side: 1, stop: lo, target: b.c[i] + (b.c[i] - lo) * p.rr, tag: 'ORB long' } }
  if (b.c[i] < lo) { s.done = b.day[i]; return { side: -1, stop: hi, target: b.c[i] - (hi - b.c[i]) * p.rr, tag: 'ORB short' } }
  return null
}`

// ——— market statistics: when the day's / week's extremes form, seasonality, ATR, and what happens to the 8/9/10 NY hour extremes ———
// session 'full' = the futures day 18:00→17:00 NY; 'rth' = 09:30→16:00 NY. Groups: season | month | year | dow.
export const SEASONS = ['Winter', 'Spring', 'Summer', 'Autumn']
const seasonOf = m => [0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 0][m - 1]
export function marketStats(S, { session = 'full', from = '', to = '', hours = [8, 9, 10], group = 'season' } = {}) {
  const inSess = m => session === 'rth' ? m >= 570 && m < 960 : true
  const days = []; let cur = null
  for (let i = 0; i < S.n; i++) {
    const d = S.days[S.day[i]]; if ((from && d < from) || (to && d > to)) continue
    const m = S.min[i]; if (!inSess(m)) continue
    if (!cur || cur.d !== d) { cur = { d, dow: S.dow[i], o: S.o[i], h: -Infinity, l: Infinity, hm: 0, lm: 0, c: 0, i0: i, i1: i }; days.push(cur) }
    if (S.h[i] > cur.h) { cur.h = S.h[i]; cur.hm = m }
    if (S.l[i] < cur.l) { cur.l = S.l[i]; cur.lm = m }
    cur.c = S.c[i]; cur.i1 = i
  }
  const full = days.filter(x => x.i1 - x.i0 > (session === 'rth' ? 300 : 600))          // skip holidays / half days
  const keyOf = d => { const mo = +d.d.slice(5, 7); return group === 'month' ? mo : group === 'year' ? +d.d.slice(0, 4) : group === 'dow' ? d.dow : seasonOf(mo) }
  const hourIdx = m => (Math.floor(m / 60) + 24 - (session === 'rth' ? 0 : 18)) % 24     // full session starts at 18:00
  const H = session === 'rth' ? [9, 10, 11, 12, 13, 14, 15] : [18, 19, 20, 21, 22, 23, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]
  const hourRow = list => { const hi = {}, lo = {}; H.forEach(h => { hi[h] = 0; lo[h] = 0 }); list.forEach(d => { hi[Math.floor(d.hm / 60)]++; lo[Math.floor(d.lm / 60)]++ }); const n = list.length || 1
    return { n: list.length, hi: H.map(h => hi[h] / n), lo: H.map(h => lo[h] / n) } }
  const groups = [...new Set(full.map(keyOf))].sort((a, b) => a - b)
  // daily ATR (Wilder, 14) over the chosen session's daily bars
  let atr = null; full.forEach((d, k) => { const tr = k ? Math.max(d.h - d.l, Math.abs(d.h - full[k - 1].c), Math.abs(d.l - full[k - 1].c)) : d.h - d.l; atr = atr == null ? tr : (atr * 13 + tr) / 14; d.atr = atr; d.range = d.h - d.l; d.ret = k ? (d.c - full[k - 1].c) / full[k - 1].c : 0 })
  const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0
  const season = list => ({ n: list.length, range: avg(list.map(d => d.range)), rangePct: avg(list.map(d => d.range / d.o * 100)), atr: avg(list.map(d => d.atr)), ret: avg(list.map(d => d.ret * 100)), up: list.filter(d => d.c > d.o).length / (list.length || 1) })
  // weeks: Monday-based by trading date
  const wk = d => { const t = Date.parse(d.d + 'T12:00:00Z'), dow = new Date(t).getUTCDay() || 7; return new Date(t - (dow - 1) * 86400000).toISOString().slice(0, 10) }
  const weeks = []; let w = null
  full.forEach(d => { const k = wk(d); if (!w || w.k !== k) { w = { k, days: [], d: d.d }; weeks.push(w) } w.days.push(d) })
  const wdone = weeks.filter(x => x.days.length >= 4).map(x => { let hi = x.days[0], lo = x.days[0]; x.days.forEach(d => { if (d.h > hi.h) hi = d; if (d.l < lo.l) lo = d }); return { d: x.d, hiDow: hi.dow, loDow: lo.dow, range: hi.h - lo.l } })
  const DOWS = [1, 2, 3, 4, 5], weekRow = list => { const n = list.length || 1; return { n: list.length, hi: DOWS.map(k => list.filter(x => x.hiDow === k).length / n), lo: DOWS.map(k => list.filter(x => x.loDow === k).length / n) } }
  const wkKey = x => { const mo = +x.d.slice(5, 7); return group === 'month' ? mo : group === 'year' ? +x.d.slice(0, 4) : seasonOf(mo) }
  // hour extremes: for NY hour Hh, its high/low vs the day, and whether price takes them out after the hour closes
  const hourExt = (Hh, list) => { let n = 0, isHi = 0, isLo = 0, brH = 0, brL = 0, both = 0, none = 0, hiFirst = 0, revH = 0, revL = 0, onlyH = 0, onlyL = 0, closeAbove = 0
    for (const d of list) { let hh = -Infinity, hl = Infinity, end = -1
      for (let i = d.i0; i <= d.i1; i++) { const m = S.min[i]; if (m >= Hh * 60 && m < Hh * 60 + 60) { hh = Math.max(hh, S.h[i]); hl = Math.min(hl, S.l[i]); end = i } }
      if (end < 0) continue; n++
      if (hh >= d.h) isHi++; if (hl <= d.l) isLo++
      let bh = -1, bl = -1
      for (let i = end + 1; i <= d.i1; i++) { if (bh < 0 && S.h[i] > hh) bh = i; if (bl < 0 && S.l[i] < hl) bl = i; if (bh >= 0 && bl >= 0) break }
      if (bh >= 0) brH++; if (bl >= 0) brL++; if (bh >= 0 && bl >= 0) both++; if (bh < 0 && bl < 0) none++
      if (bh >= 0 && (bl < 0 || bh < bl)) hiFirst++
      if (bh >= 0 && bl < 0) { onlyH++; if (d.c < hh) revH++ }                     // took the high, never the low, closed back below it
      if (bl >= 0 && bh < 0) { onlyL++; if (d.c > hl) revL++ }
      if (d.c > hh) closeAbove++ }
    const p = x => n ? x / n : 0
    return { h: Hh, n, dayHigh: p(isHi), dayLow: p(isLo), takeHigh: p(brH), takeLow: p(brL), both: p(both), none: p(none), highFirst: brH + brL - both ? hiFirst / (n - none || 1) : 0,
      onlyHighCloseBack: onlyH ? revH / onlyH : null, onlyLowCloseBack: onlyL ? revL / onlyL : null, closeAboveHigh: p(closeAbove) } }
  // sessions (NY time, full trading day): Asia 18:00–02:00, London 02:00–08:00, NY AM 08:00–12:00, NY PM 12:00–17:00
  const SESS = [['Asia', 1080, 120], ['London', 120, 480], ['NY AM', 480, 720], ['NY PM', 720, 1020]]
  const inWin = (m, a, b) => a <= b ? m >= a && m < b : m >= a || m < b
  const sessOf = list => list.map(d => { const out = SESS.map(() => ({ h: -Infinity, l: Infinity, first: -1, last: -1 }))
    for (let i = d.i0; i <= d.i1; i++) { const m = S.min[i]; SESS.forEach(([, a, b], k) => { if (inWin(m, a, b)) { const x = out[k]; if (S.h[i] > x.h) x.h = S.h[i]; if (S.l[i] < x.l) x.l = S.l[i]; if (x.first < 0) x.first = i; x.last = i } }) }
    return { d, s: out } })
  const sessStats = list => { const rows = sessOf(list).filter(x => x.s.every(y => y.first >= 0)), n = rows.length || 1
    const dayHi = SESS.map((_, k) => rows.filter(x => x.s[k].h >= x.d.h).length / n), dayLo = SESS.map((_, k) => rows.filter(x => x.s[k].l <= x.d.l).length / n)
    const pairs = []
    for (let a = 0; a < SESS.length; a++) for (let b = a + 1; b < SESS.length; b++) { let hi = 0, lo = 0, both = 0, none = 0, hiFirst = 0, any = 0
      for (const x of rows) { const A = x.s[a], B = x.s[b]; let th = -1, tl = -1
        for (let i = B.first; i <= B.last; i++) { if (th < 0 && S.h[i] > A.h) th = i; if (tl < 0 && S.l[i] < A.l) tl = i }
        if (th >= 0) hi++; if (tl >= 0) lo++; if (th >= 0 && tl >= 0) both++; if (th < 0 && tl < 0) none++; if (th >= 0 || tl >= 0) { any++; if (th >= 0 && (tl < 0 || th < tl)) hiFirst++ } }
      pairs.push({ a: SESS[a][0], b: SESS[b][0], takeHigh: hi / n, takeLow: lo / n, both: both / n, none: none / n, highFirst: any ? hiFirst / any : null }) }
    return { n: rows.length, names: SESS.map(x => x[0]), dayHigh: dayHi, dayLow: dayLo, pairs } }
  // opening levels: price at 18:00 (session), 00:00 (midnight), 08:30, 09:30 (RTH)
  const OPENS = [['18:00', 1080], ['00:00', 0], ['08:30', 510], ['09:30', 570]]
  const openStats = list => OPENS.map(([name, m0]) => { let n = 0, closeAbove = 0, touchAfter10 = 0, ab = 0, abBack = 0, abClose = 0, be = 0, beBack = 0, beClose = 0, hiAbove = 0
    for (const d of list) { let lvl = null, px930 = null, i930 = -1
      for (let i = d.i0; i <= d.i1; i++) { if (lvl == null && S.min[i] === m0) lvl = S.o[i]; if (i930 < 0 && S.min[i] >= 570 && S.min[i] < 960) { i930 = i; px930 = S.o[i] } }
      if (lvl == null || i930 < 0) continue; n++
      if (d.c > lvl) closeAbove++
      let touched = false; for (let i = d.i0; i <= d.i1; i++) if (S.min[i] >= 600 && S.min[i] < 1020 && S.l[i] <= lvl && S.h[i] >= lvl) { touched = true; break }
      if (touched) touchAfter10++
      let back = false; for (let i = i930; i <= d.i1; i++) if (S.l[i] <= lvl && S.h[i] >= lvl) { back = true; break }
      if (m0 < 570 || m0 >= 1080) { if (px930 > lvl) { ab++; if (back) abBack++; if (d.c > lvl) abClose++ } else if (px930 < lvl) { be++; if (back) beBack++; if (d.c < lvl) beClose++ } }
      if (d.h > lvl && d.l < lvl) hiAbove++ }
    const p = (x, y) => y ? x / y : null
    return { level: name, n, closeAbove: p(closeAbove, n), touchAfter10: p(touchAfter10, n), crossed: p(hiAbove, n), above930: p(ab, n), above930Revisit: p(abBack, ab), above930CloseAbove: p(abClose, ab), below930Revisit: p(beBack, be), below930CloseBelow: p(beClose, be) } })
  const sym = group === 'season' ? SEASONS : null
  return {
    session, days: full.length, weeks: wdone.length, from: full[0]?.d, to: full[full.length - 1]?.d, hoursAxis: H,
    hour: hourRow(full), hourBy: groups.map(g => ({ g: sym ? sym[g] : g, ...hourRow(full.filter(d => keyOf(d) === g)) })),
    week: weekRow(wdone), weekBy: [...new Set(wdone.map(wkKey))].sort((a, b) => a - b).map(g => ({ g: sym ? sym[g] : g, ...weekRow(wdone.filter(x => wkKey(x) === g)) })),
    season: season(full), seasonBy: groups.map(g => ({ g: sym ? sym[g] : g, ...season(full.filter(d => keyOf(d) === g)) })),
    months: Array.from({ length: 12 }, (_, k) => ({ g: k + 1, ...season(full.filter(d => +d.d.slice(5, 7) === k + 1)) })),
    years: [...new Set(full.map(d => +d.d.slice(0, 4)))].map(y => ({ g: y, ...season(full.filter(d => +d.d.slice(0, 4) === y)) })),
    extremes: hours.map(h => ({ ...hourExt(h, full), by: groups.map(g => ({ g: sym ? sym[g] : g, ...hourExt(h, full.filter(d => keyOf(d) === g)) })) })),
    sessions: session === 'full' ? { ...sessStats(full), by: groups.map(g => ({ g: sym ? sym[g] : g, ...sessStats(full.filter(d => keyOf(d) === g)) })) } : null,
    opens: session === 'full' ? openStats(full) : null, opensBy: session === 'full' ? groups.map(g => ({ g: sym ? sym[g] : g, rows: openStats(full.filter(d => keyOf(d) === g)) })) : null,
  }
}

// ——— stored snapshots: every year, all history, last 3 months, last month × full / RTH session ———
const argmax = a => a.reduce((b, v, i) => v > a[b] ? i : b, 0)
export function statsSummary(r) {
  const hHi = argmax(r.hour.hi), hLo = argmax(r.hour.lo), wHi = argmax(r.week.hi), wLo = argmax(r.week.lo)
  const ext = Object.fromEntries((r.extremes || []).map(e => [e.h, { both: e.both, none: e.none, takeHigh: e.takeHigh, takeLow: e.takeLow, dayHigh: e.dayHigh, dayLow: e.dayLow, sweepBackH: e.onlyHighCloseBack, sweepBackL: e.onlyLowCloseBack }]))
  const o830 = (r.opens || []).find(x => x.level === '08:30')
  return { days: r.days, from: r.from, to: r.to, range: r.season.range, rangePct: r.season.rangePct, atr: r.season.atr, up: r.season.up, ret: r.season.ret,
    dayHighHour: r.hoursAxis[hHi], dayHighP: r.hour.hi[hHi], dayLowHour: r.hoursAxis[hLo], dayLowP: r.hour.lo[hLo], weekHighDow: wHi + 1, weekHighP: r.week.hi[wHi], weekLowDow: wLo + 1, weekLowP: r.week.lo[wLo],
    ext, sessHigh: r.sessions?.dayHigh, sessLow: r.sessions?.dayLow, sessNames: r.sessions?.names, open830: o830 && { aboveBack: o830.above930Revisit, belowBack: o830.below930Revisit, closeAbove: o830.closeAbove } }
}
const round4 = o => JSON.parse(JSON.stringify(o, (k, v) => typeof v === 'number' ? (Number.isFinite(v) ? +v.toFixed(4) : null) : v))
export function buildSnapshots(S) {
  const first = S.days[0], last = S.days[S.days.length - 1], out = []
  const minus = (d, days) => new Date(Date.parse(d + 'T12:00:00Z') - days * 86400000).toISOString().slice(0, 10)
  const periods = [['all', 'all', first, last, ['season', 'month', 'year', 'dow']], ['3m', '3m', minus(last, 91), last, ['dow', 'month']], ['1m', '1m', minus(last, 30), last, ['dow']]]
  for (let y = +first.slice(0, 4); y <= +last.slice(0, 4); y++) periods.push([String(y), String(y), `${y}-01-01`, `${y}-12-31`, ['season', 'month', 'dow']])
  for (const session of ['full', 'rth']) for (const [period, label, from, to, groups] of periods) {
    const data = {}
    for (const g of groups) data[g] = marketStats(S, { session, group: g, from, to, hours: [8, 9, 10] })
    if (!data[groups[0]].days) continue
    out.push(round4({ session, period, label, from: data[groups[0]].from, to: data[groups[0]].to, summary: statsSummary(data[groups[0]]), data }))
  }
  return out
}

// packed day rows → series directly into typed arrays (no per-bar JS arrays; ~10× less memory for millions of bars)
export function seriesFromRows(rows, sym) {
  const tk = specOf(sym).tick; let n = 0
  for (const r of rows) { const data = Array.isArray(r) ? r[1] : r.data, body = data.slice(data.indexOf('|') + 1); let c = 1; for (let i = 0; i < body.length; i++) if (body.charCodeAt(i) === 32) c++; n += c }
  const S = { n, t: new Float64Array(n), o: new Float64Array(n), h: new Float64Array(n), l: new Float64Array(n), c: new Float64Array(n), v: new Float64Array(n), min: new Int16Array(n), dow: new Int8Array(n), day: new Int32Array(n), days: [], first: new Uint8Array(n), last: new Uint8Array(n) }
  let k = 0, pd = null
  for (const r of rows) {
    const data = Array.isArray(r) ? r[1] : r.data, bar = data.indexOf('|'), [t0, p0] = data.slice(0, bar).split(',').map(Number)
    let t = t0, pc = p0, firstBar = true
    for (const s of data.slice(bar + 1).split(' ')) {
      const [dt, dO, dH, dL, dC, v] = s.split(',').map(x => parseInt(x, 36)); t = firstBar ? t0 : t + dt; firstBar = false
      const o = pc + dO, c = o + dC, ms = t * 60000, ny = ms + nyOffset(ms) * 60000, dtm = new Date(ny)
      S.t[k] = ms; S.o[k] = o * tk; S.h[k] = (o + dH) * tk; S.l[k] = (o - dL) * tk; S.c[k] = c * tk; S.v[k] = v; pc = c
      S.min[k] = dtm.getUTCHours() * 60 + dtm.getUTCMinutes(); const tdms = ny + 6 * 3600000; S.dow[k] = new Date(tdms).getUTCDay()
      const d = ymd(tdms); if (d !== pd) { S.days.push(d); S.first[k] = 1; if (k) S.last[k - 1] = 1; pd = d } S.day[k] = S.days.length - 1; k++
    }
  }
  if (n) S.last[n - 1] = 1
  S.hasVolume = volShare(S)
  return S
}

// quarters between two dates, fetched 3 at a time (keeps each DB call well under the statement timeout)
export const halfYears = (from, to) => { const out = []; for (let y = +from.slice(0, 4); y <= +to.slice(0, 4); y++) for (const [a, b] of [['01-01', '03-31'], ['04-01', '06-30'], ['07-01', '09-30'], ['10-01', '12-31']]) { const f = `${y}-${a}`, t = `${y}-${b}`; if (t >= from && f <= to) out.push([f < from ? from : f, t > to ? to : t]) } return out }
export async function pool(items, fn, n = 3) { const out = new Array(items.length); let k = 0; await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (k < items.length) { const i = k++; out[i] = await fn(items[i]) } })); return out }
