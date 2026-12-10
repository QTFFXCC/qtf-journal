// Monte Carlo engine for prop challenges: evaluation → funded → first payout.
export const DEFAULTS = {
  target: 9000, maxDD: 4500, ddType: 'eod', dailyLimit: 0, hardDaily: false, minDays: 0, consistency: 0, maxDays: 60, fee: 165,
  market: 'futures', steps: 1, size: 150000,
  target2: 5000, maxDD2: 4500, ddType2: 'eod', dailyLimit2: 0, minDays2: 0, consistency2: 0, maxDays2: 60,   // phase 2 (2-step)
  fDD: 4500, fDdType: 'eod', fDailyLimit: 0, fHardDaily: false, fConsistency: 0, fMaxDays: 120,
  // payouts: request when profit ≥ payoutAt; withdraw a fixed amount / everything above a buffer / all profit
  payoutAt: 3000, payoutMode: 'fixed', payoutAmount: 2000, payoutBuffer: 1000, afterPayout: 'continue', maxPayouts: 3, fMinDays: 5,
  split: 90, payoutCap: 0, activation: 0,
  payoutPct: 50, payoutMin: 0,            // 'pct' mode: withdraw this % of profit; skip requests smaller than payoutMin (gross)
  fWinDays: 0, fWinDayMin: 0,             // per payout: N winning days of at least $X since the last payout
  fCycleMin: 0,                           // profit needed since the last payout
  fLockAfterPay: false,                   // after a payout the drawdown floor moves to the starting balance
  source: 'params',
  eWinrate: 45, eRr: 2, fWinrate: 45, fRr: 2,     // trading stats per phase (e.g. 1.5R on the challenge, 1:1 on funded)
  eRisk: 450, ePerDay: 2, eScale: 1,      // challenge sizing
  fRisk: 300, fPerDay: 2, fScale: 1,      // funded sizing
  budget: 1000, sims: 3000,
  bankroll: 1000, horizon: 50,          // risk of ruin
}
export function migrate(s = {}) {
  const c = { ...DEFAULTS, ...s }
  if (s.winrate != null && s.eWinrate == null) { c.eWinrate = s.winrate; c.fWinrate = s.winrate }
  if (s.rr != null && s.eRr == null) { c.eRr = s.rr; c.fRr = s.rr }
  delete c.winrate; delete c.rr
  if (s.risk != null && s.eRisk == null) { c.eRisk = s.risk; c.fRisk = s.risk }
  if (s.perDay != null && s.ePerDay == null) { c.ePerDay = s.perDay; c.fPerDay = s.perDay }
  if (s.scale != null && s.eScale == null) { c.eScale = s.scale; c.fScale = s.scale }
  if (s.payoutMode === 'target') { c.payoutMode = 'fixed'; c.payoutAmount = s.payoutAt ?? c.payoutAt }
  if (s.payoutMode && s.maxPayouts == null && s.afterPayout == null) c.maxPayouts = 1      // older runs counted the first payout only
  delete c.risk; delete c.perDay; delete c.scale
  return c
}

export function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }

export function dayBlocksOf(trades) {
  const days = {}; trades.forEach(t => { (days[t.date] ||= []).push(t) })
  return Object.values(days).map(ts => ts.sort((a, b) => (a.time || '').localeCompare(b.time || '')).map(t => +t.pnl || 0))
}

function makeGen(c, blocks, phaseKey, rnd) {
  const risk = phaseKey === 'e' ? c.eRisk : c.fRisk, perDay = phaseKey === 'e' ? c.ePerDay : c.fPerDay, scale = phaseKey === 'e' ? c.eScale : c.fScale
  if (c.source === 'journal' && blocks.length) return () => blocks[Math.floor(rnd() * blocks.length)].map(p => p * scale)   // replay whole real days
  const n = Math.max(1, Math.round(perDay)), w = c[phaseKey + 'Winrate'] / 100, rr = c[phaseKey + 'Rr']
  return () => { const out = new Array(n); for (let i = 0; i < n; i++) out[i] = rnd() < w ? risk * rr : -risk; return out }
}

// one phase; returns outcome, trading days used, final profit, equity path
export function phase(r, nextDay, keepPath) {
  let eq = 0, peak = 0, thr = -r.dd, d = 0, best = 0, res = null
  const path = keepPath ? [0] : null
  while (!res && d < r.maxDays) {
    d++; let day = 0
    for (const p of nextDay()) {
      eq += p; day += p
      if (r.type === 'intraday') { peak = Math.max(peak, eq); thr = Math.min(0, Math.max(thr, peak - r.dd)) }
      if (eq <= thr) { res = 'blow'; break }
      if (r.daily && day <= -r.daily) { if (r.hardDaily) res = 'blow'; break }
    }
    best = Math.max(best, day)
    if (!res && r.type === 'eod') { peak = Math.max(peak, eq); thr = Math.min(0, Math.max(thr, peak - r.dd)) }
    if (!res && eq >= r.goal && d >= r.minDays && (!r.cons || best <= eq * r.cons / 100)) res = 'pass'
    if (path) path.push(Math.round(eq))
  }
  return { res: res || 'timeout', days: d, profit: eq, path }
}

// funded account: repeated payout cycles until it blows, closes, hits maxPayouts or runs out of days
export function fundedPhase(c, nextDay) {
  const dd = c.fDD, type = c.fDdType
  let eq = 0, peak = 0, thr = -dd, d = 0, cycleDays = 0, best = 0, cycleProfit0 = 0, res = null, winDays = 0
  const pays = [], payDays = []
  while (!res && d < c.fMaxDays && pays.length < c.maxPayouts) {
    d++; cycleDays++; let day = 0
    for (const p of nextDay()) {
      eq += p; day += p
      if (type === 'intraday') { peak = Math.max(peak, eq); thr = Math.min(0, Math.max(thr, peak - dd)) }
      if (eq <= thr) { res = 'blow'; break }
      if (c.fDailyLimit && day <= -c.fDailyLimit) { if (c.fHardDaily) res = 'blow'; break }
    }
    if (res) break
    best = Math.max(best, day); if (c.fWinDays && day >= (c.fWinDayMin || 0.01)) winDays++
    if (type === 'eod') { peak = Math.max(peak, eq); thr = Math.min(0, Math.max(thr, peak - dd)) }
    const cycleProfit = eq - cycleProfit0
    if (eq >= c.payoutAt && cycleDays >= c.fMinDays && (!c.fWinDays || winDays >= c.fWinDays) && (!c.fCycleMin || cycleProfit >= c.fCycleMin)
      && (!c.fConsistency || best <= cycleProfit * c.fConsistency / 100)) {
      let gross = c.payoutMode === 'all' ? eq : c.payoutMode === 'buffer' ? eq - c.payoutBuffer : c.payoutMode === 'pct' ? eq * (c.payoutPct || 50) / 100 : Math.min(c.payoutAmount, eq)
      if (gross <= 0 || (c.payoutMin && gross < c.payoutMin)) continue
      let net = gross * c.split / 100; if (c.payoutCap) net = Math.min(c.payoutCap, net)
      pays.push(net); payDays.push(d); eq -= gross; cycleProfit0 = eq; cycleDays = 0; best = 0; winDays = 0
      if (c.fLockAfterPay) thr = Math.max(thr, 0)
      if (c.afterPayout === 'close') { res = 'closed'; break }
      if (eq <= thr) { res = 'breached-after-payout'; break }   // withdrawal took the balance to the liquidation level
    }
  }
  return { res: res || (pays.length >= c.maxPayouts ? 'done' : 'timeout'), pays, payDays, days: d }
}

export function simulate(c, blocks, { sims = c.sims, seed = (Math.random() * 2 ** 31) | 0, keep = 0 } = {}) {
  const rnd = rng(seed)
  const ge = makeGen(c, blocks, 'e', rnd), gf = makeGen(c, blocks, 'f', rnd)
  const steps = c.steps ?? 1
  const ev = { dd: c.maxDD, type: c.ddType, daily: c.dailyLimit, hardDaily: c.hardDaily, goal: c.target, minDays: c.minDays, cons: c.consistency, maxDays: c.maxDays }
  const ev2 = { dd: c.maxDD2, type: c.ddType2, daily: c.dailyLimit2, hardDaily: c.hardDaily, goal: c.target2, minDays: c.minDays2, cons: c.consistency2, maxDays: c.maxDays2 }
  let pass = 0, blow = 0, payouts = 0, payoutSum = 0, payoutCount = 0, fBlow = 0, p1pass = 0, attemptDays = 0, gapSum = 0, gapN = 0
  const passDays = [], paths = [], nets = new Float64Array(sims), firstPayDays = [], cycleDays = []
  for (let s = 0; s < sims; s++) {
    let net = -c.fee, passed = true, days = 0
    if (steps >= 1) {
      const e = phase(ev, ge, s < keep)
      if (s < keep) paths.push({ path: e.path, res: e.res })
      days = e.days; passed = e.res === 'pass'
      if (!passed && e.res === 'blow') blow++
      if (passed && steps === 2) { p1pass++; const e2 = phase(ev2, ge, false); days += e2.days; passed = e2.res === 'pass'; if (!passed && e2.res === 'blow') blow++ }
    }
    if (passed) {
      pass++; passDays.push(days); net -= c.activation
      const f = fundedPhase(c, gf)
      if (f.pays.length) { payouts++; const sum = f.pays.reduce((a, b) => a + b, 0); payoutSum += sum; payoutCount += f.pays.length; net += sum
        firstPayDays.push(f.payDays[0]); cycleDays.push(days + f.payDays[0])
        for (let k = 1; k < f.payDays.length; k++) { gapSum += f.payDays[k] - f.payDays[k - 1]; gapN++ } }
      days += f.days
      if (f.res === 'blow' || f.res === 'breached-after-payout') fBlow++
    }
    nets[s] = net; attemptDays += days
  }
  const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null
  const med = a => { if (!a.length) return null; const b = [...a].sort((x, y) => x - y); return b[b.length >> 1] }
  const pPass = pass / sims, pPayout = payouts / sims, avgPayout = payouts ? payoutSum / payouts : 0
  const evAttempt = (payoutSum / sims) - c.fee - pPass * c.activation
  const attempts = c.fee > 0 ? Math.floor(c.budget / c.fee) : 0
  return {
    pPass, pBlow: blow / sims, pTimeout: Math.max(0, 1 - pPass - blow / sims), avgDays: passDays.length ? passDays.reduce((a, b) => a + b, 0) / passDays.length : 0,
    pPayGivenPass: pass ? payouts / pass : 0, pFundedBlow: pass ? fBlow / pass : 0, pPayout, avgPayout, evAttempt, attempts, evBudget: attempts * evAttempt,
    avgPayoutCount: payouts ? payoutCount / payouts : 0, pPhase1: steps === 2 ? p1pass / sims : null,
    pAnyPayout: 1 - Math.pow(1 - pPayout, attempts), costPerPayout: pPayout ? (c.fee + pPass * c.activation) / pPayout : Infinity, passDays, paths, nets,
    roi: c.fee ? evAttempt / c.fee : 0,
    // time: how long until money arrives, and how fast the whole cycle turns over
    daysToPayout: avg(firstPayDays), cycleDays: avg(cycleDays), cycleMedian: med(cycleDays), daysBetweenPayouts: gapN ? gapSum / gapN : null, cycles: cycleDays,
    evSE: (() => { let m = 0; for (const x of nets) m += x; m /= sims; let v = 0; for (const x of nets) v += (x - m) ** 2; return Math.sqrt(v / Math.max(1, sims - 1) / sims) })(),
    attemptDays: attemptDays / sims, evPerDay: attemptDays ? evAttempt / (attemptDays / sims) : 0,
  }
}

const MULTS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3]
const roundRisk = v => v >= 100 ? Math.round(v / 25) * 25 : Math.round(v / 5) * 5

// "Alpha": search for better sizing and show which lever matters most.
// Coordinate search on common random paths, then an independent large check: a change is recommended only if it
// is clearly better than the current sizing AND has positive EV. Otherwise we say so instead of suggesting a loser.
export function findAlpha(c, blocks = [], N = 2000) {
  const seed = 424242, journal = c.source === 'journal' && blocks.length
  const run = (cc, n = N, sd = seed) => simulate(cc, blocks, { sims: n, seed: sd })
  const base = run(c)
  const variant = (phaseKey, m, from) => journal ? { [phaseKey + 'Scale']: +(from[phaseKey + 'Scale'] * m).toFixed(2) } : { [phaseKey + 'Risk']: Math.max(5, roundRisk(from[phaseKey + 'Risk'] * m)) }
  const worstDay = blocks.length ? Math.max(1, ...blocks.map(b => Math.abs(Math.min(0, b.reduce((x, y) => x + y, 0))))) : 1
  const ddOf = k => k === 'e' ? Math.min(c.maxDD, c.steps === 2 ? (c.maxDD2 || c.maxDD) : c.maxDD) : c.fDD
  // daily loss limit: one losing trade must never be bigger than the DLL (0 = no DLL)
  const dllOf = k => { const v = k === 'e' ? [c.dailyLimit, c.steps === 2 ? c.dailyLimit2 : 0].filter(x => x > 0) : [c.fDailyLimit].filter(x => x > 0)
    const hard = k === 'e' ? c.hardDaily : c.fHardDaily; return v.length ? Math.min(...v) * (hard ? 0.9 : 1) : Infinity }
  const worstTrade = blocks.length ? Math.max(1, ...blocks.flat().map(x => Math.abs(Math.min(0, x)))) : 1
  const underDll = (k, v) => journal ? v[k + 'Scale'] * worstTrade <= dllOf(k) + 1e-9 : v[k + 'Risk'] <= dllOf(k) + 1e-9
  const capRisk = (k, x) => Math.min(x, isFinite(dllOf(k)) ? Math.floor(dllOf(k)) : x)
  // funded: never risk more than ⅓ of the drawdown per trade (the account itself is at stake).
  // challenge: losing it only costs the fee, so any size up to the full drawdown is a legitimate strategy.
  const allowed = (k, v) => underDll(k, v) && (k === 'e'
    ? (journal ? v.eScale * worstDay <= ddOf('e') + 1e-9 : v.eRisk <= ddOf('e') + 1e-9)
    : (journal ? v.fScale * worstDay <= ddOf('f') / 2 + 1e-9 : v.fRisk <= ddOf('f') / 3 + 1e-9))
  const sweep = (k, from) => MULTS.map(m => { const v = variant(k, m, c), ok = allowed(k, v); if (!ok && m !== 1) return null
    if (c.steps === 0 && k === 'e') return null                 // instant funding has no evaluation
    const r = run({ ...from, ...v }); return { m, v, ok, label: journal ? `×${v[k + 'Scale']}` : `$${v[k + 'Risk']}`, ev: r.evAttempt, pPass: r.pPass, pPay: r.pPayGivenPass,
      pPayout: r.pPayout, evPerDay: r.evPerDay, cycleDays: r.cycleDays, daysToPayout: r.daysToPayout, avgDays: r.avgDays } }).filter(Boolean)
  const pick = arr => { const pool = arr.filter(x => x.ok); return (pool.length ? pool : arr).reduce((a, b) => b.ev > a.ev ? b : a) }
  const eS = sweep('e', c), eBest0 = eS.length ? pick(eS) : { m: 1, v: {}, ok: true }
  const fS = sweep('f', { ...c, ...eBest0.v }), fBest0 = pick(fS)
  const cand = { ...c, ...eBest0.v, ...fBest0.v }
  // independent confirmation with fresh random paths and more simulations
  const C2 = Math.max(4000, N * 2), seed2 = 1337
  const baseCheck = run(c, C2, seed2), candCheck = run(cand, C2, seed2)
  const gain = candCheck.evAttempt - baseCheck.evAttempt
  const margin = Math.max(15, 0.03 * Math.abs(baseCheck.evAttempt))
  const recommend = (eBest0.m !== 1 || fBest0.m !== 1) && gain > margin && candCheck.evAttempt > 0
  const eBest = recommend ? eBest0 : (eS.find(x => x.m === 1) || eBest0), fBest = recommend ? fBest0 : fS.find(x => x.m === 1)
  const best = recommend ? cand : c, bestRun = recommend ? candCheck : baseCheck
  const maxEv = Math.max(...eS.map(x => x.ev), ...fS.map(x => x.ev))
  const cur = k => (k === 'e' ? eS : fS).find(x => x.m === 1)
  const out = { base: baseCheck, eS, fS, eBest, fBest, best, bestRun, journal, recommend, gain, profitableAny: maxEv > 0, currentProfitable: baseCheck.evAttempt > 0,
    eOver: c.steps !== 0 && cur('e') ? !cur('e').ok : false, fOver: !cur('f')?.ok,
    eDllOver: c.steps !== 0 && !underDll('e', c), fDllOver: !underDll('f', c), eDll: dllOf('e'), fDll: dllOf('f'),
    limitNote: (journal ? 'funded: scaled worst real day ≤ ½ of drawdown' : 'funded risk per trade ≤ ⅓ of drawdown; challenge up to the full drawdown') + (isFinite(dllOf('e')) || isFinite(dllOf('f')) ? '; one losing trade ≤ daily loss limit' : '') }
  if (!journal) {
    const clampW = v => Math.max(1, Math.min(99, v)), shiftWr = d => ({ ...c, eWinrate: clampW(c.eWinrate + d), fWinrate: clampW(c.fWinrate + d) })
    const sig = ev => ev - baseCheck.evAttempt
    const pack = (l, cc) => { const r = run(cc, C2, seed2); return { l, ev: r.evAttempt, evPerDay: r.evPerDay, cycleDays: r.cycleDays, pPass: r.pPass, pPayout: r.pPayout } }
    out.perDay = [1, 2, 3, 4].map(n => ({ n, ...pack(`${n} trade${n > 1 ? 's' : ''}/day`, { ...c, ePerDay: n, fPerDay: n }) }))
    out.levers = [
      pack('Win rate +5 pp', shiftWr(5)),
      pack('Avg win/loss +0.25', { ...c, eRr: c.eRr + 0.25, fRr: c.fRr + 0.25 }),
      pack('Win rate −5 pp', shiftWr(-5)),
      ...(c.steps !== 0 ? [pack('Challenge win rate +5', { ...c, eWinrate: Math.min(99, c.eWinrate + 5) })] : []),
      pack('Funded win rate +5', { ...c, fWinrate: Math.min(99, c.fWinrate + 5) }),
      ...(roundRisk(c.eRisk * 1.5) <= dllOf('e') || roundRisk(c.fRisk * 1.5) <= dllOf('f') ? [pack('Risk ×1.5 (both)', { ...c, eRisk: capRisk('e', roundRisk(c.eRisk * 1.5)), fRisk: capRisk('f', roundRisk(c.fRisk * 1.5)) })] : []),
      pack('Risk ×0.5 (both)', { ...c, eRisk: Math.max(5, roundRisk(c.eRisk * .5)), fRisk: Math.max(5, roundRisk(c.fRisk * .5)) }),
    ].map(x => ({ ...x, d: sig(x.ev) }))
    out.baseSpeed = { evPerDay: baseCheck.evPerDay, cycleDays: baseCheck.cycleDays, pPass: baseCheck.pPass, pPayout: baseCheck.pPayout }
    // how many pp both win rates can fall (or must rise) before EV per attempt hits zero
    let lo = -98, hi = 98
    if (run(shiftWr(hi)).evAttempt < 0) out.breakeven = null
    else if (run(shiftWr(lo)).evAttempt >= 0) out.breakeven = lo
    else { for (let i = 0; i < 10; i++) { const mid = (lo + hi) / 2; if (run(shiftWr(mid)).evAttempt >= 0) hi = mid; else lo = mid } out.breakeven = hi }
  }
  return out
}

// Risk of ruin: start with `bankroll`, keep buying attempts (fee, + activation when passed), add payouts back.
// Ruin = can't afford the next evaluation within `horizon` attempts. Attempt outcomes are resampled from the simulation.
export function riskOfRuin(nets, { bankroll, fee, horizon = 50, runs = 5000, seed = 99, pPayout = null }) {
  if (!nets?.length || !(fee > 0)) return null
  const rnd = rng(seed), ends = new Float64Array(runs), n = nets.length
  let ruined = 0, doubled = 0, profit = 0, attemptsSum = 0
  for (let r = 0; r < runs; r++) {
    let B = bankroll, k = 0
    for (; k < horizon; k++) { if (B < fee) break; B += nets[Math.floor(rnd() * n)] }
    if (B < fee) ruined++                       // can't buy the next evaluation
    if (B >= bankroll * 2) doubled++
    if (B > bankroll) profit++
    ends[r] = B; attemptsSum += k
  }
  const sorted = Array.from(ends).sort((a, b) => a - b), q = p => sorted[Math.min(runs - 1, Math.floor(p * runs))]
  return { pRuin: ruined / runs, pDouble: doubled / runs, pProfit: profit / runs, median: q(.5), p10: q(.1), p90: q(.9), avgAttempts: attemptsSum / runs,
    affordable: Math.floor(bankroll / fee), pNoPayoutAffordable: Math.pow(1 - (pPayout ?? nets.filter(x => x > 0).length / n), Math.floor(bankroll / fee)) }
}

// Same edge at any R:R. 50/55/60% at 1:1 = 0 / +0.1R / +0.2R per trade; at R:R r that is win rate (1+e)/(1+r).
export const EDGE_SCENARIOS = [50, 55, 60]
export const wrFor = (wr11, rr) => { const e = 2 * wr11 / 100 - 1; return Math.max(1, Math.min(99, +((1 + e) / (1 + (rr || 1)) * 100).toFixed(1))) }
export function edgeScenarios(c, sims = 2500) {
  return EDGE_SCENARIOS.map(w => { const cc = { ...c, eWinrate: wrFor(w, c.eRr), fWinrate: wrFor(w, c.fRr) }, r = simulate(cc, [], { sims: Math.min(c.sims || sims, sims), seed: 777 })
    return { w, e: +(2 * w / 100 - 1).toFixed(2), cfg: cc, r } })
}
