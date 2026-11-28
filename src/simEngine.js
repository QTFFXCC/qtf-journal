// Monte Carlo engine for prop challenges: evaluation → funded → first payout.
export const DEFAULTS = {
  target: 9000, maxDD: 4500, ddType: 'eod', dailyLimit: 0, hardDaily: false, minDays: 0, consistency: 0, maxDays: 60, fee: 165,
  fDD: 4500, fDdType: 'eod', fDailyLimit: 0, fHardDaily: false, payoutAt: 3000, fMinDays: 5, fConsistency: 0, split: 90, payoutCap: 0, payoutMode: 'target', activation: 0, fMaxDays: 90,
  source: 'params', winrate: 45, rr: 2,
  eRisk: 450, ePerDay: 2, eScale: 1,      // challenge sizing
  fRisk: 300, fPerDay: 2, fScale: 1,      // funded sizing
  budget: 1000, sims: 3000,
  bankroll: 1000, horizon: 50,          // risk of ruin
}
export function migrate(s = {}) {
  const c = { ...DEFAULTS, ...s }
  if (s.risk != null && s.eRisk == null) { c.eRisk = s.risk; c.fRisk = s.risk }
  if (s.perDay != null && s.ePerDay == null) { c.ePerDay = s.perDay; c.fPerDay = s.perDay }
  if (s.scale != null && s.eScale == null) { c.eScale = s.scale; c.fScale = s.scale }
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
  const n = Math.max(1, Math.round(perDay)), w = c.winrate / 100
  return () => { const out = new Array(n); for (let i = 0; i < n; i++) out[i] = rnd() < w ? risk * c.rr : -risk; return out }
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

export function simulate(c, blocks, { sims = c.sims, seed = (Math.random() * 2 ** 31) | 0, keep = 0 } = {}) {
  const rnd = rng(seed)
  const ge = makeGen(c, blocks, 'e', rnd), gf = makeGen(c, blocks, 'f', rnd)
  const ev = { dd: c.maxDD, type: c.ddType, daily: c.dailyLimit, hardDaily: c.hardDaily, goal: c.target, minDays: c.minDays, cons: c.consistency, maxDays: c.maxDays }
  const fu = { dd: c.fDD, type: c.fDdType, daily: c.fDailyLimit, hardDaily: c.fHardDaily, goal: c.payoutAt, minDays: c.fMinDays, cons: c.fConsistency, maxDays: c.fMaxDays }
  let pass = 0, blow = 0, payouts = 0, payoutSum = 0, fBlow = 0; const passDays = [], paths = [], nets = new Float64Array(sims)
  for (let s = 0; s < sims; s++) {
    const e = phase(ev, ge, s < keep)
    if (s < keep) paths.push({ path: e.path, res: e.res })
    let net = -c.fee
    if (e.res === 'pass') {
      pass++; passDays.push(e.days); net -= c.activation
      const f = phase(fu, gf, false)
      if (f.res === 'pass') { payouts++; let amt = (c.payoutMode === 'all' ? f.profit : c.payoutAt) * c.split / 100; if (c.payoutCap) amt = Math.min(c.payoutCap, amt); payoutSum += amt; net += amt }
      else if (f.res === 'blow') fBlow++
    } else if (e.res === 'blow') blow++
    nets[s] = net
  }
  const pPass = pass / sims, pPayout = payouts / sims, avgPayout = payouts ? payoutSum / payouts : 0
  const evAttempt = pPayout * avgPayout - c.fee - pPass * c.activation
  const attempts = c.fee > 0 ? Math.floor(c.budget / c.fee) : 0
  return {
    pPass, pBlow: blow / sims, pTimeout: Math.max(0, 1 - pPass - blow / sims), avgDays: passDays.length ? passDays.reduce((a, b) => a + b, 0) / passDays.length : 0,
    pPayGivenPass: pass ? payouts / pass : 0, pFundedBlow: pass ? fBlow / pass : 0, pPayout, avgPayout, evAttempt, attempts, evBudget: attempts * evAttempt,
    pAnyPayout: 1 - Math.pow(1 - pPayout, attempts), costPerPayout: pPayout ? (c.fee + pPass * c.activation) / pPayout : Infinity, passDays, paths, nets,
    roi: c.fee ? evAttempt / c.fee : 0,
  }
}

const MULTS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3]
const roundRisk = v => v >= 100 ? Math.round(v / 25) * 25 : Math.round(v / 5) * 5

// "Alpha": search for better sizing and show which lever matters most. Same seed everywhere = fair comparison.
export function findAlpha(c, blocks, N = 1200) {
  const seed = 424242, journal = c.source === 'journal' && blocks.length
  const run = cc => simulate(cc, blocks, { sims: N, seed })
  const base = run(c)
  const variant = (phaseKey, m) => journal ? { [phaseKey + 'Scale']: +(c[phaseKey + 'Scale'] * m).toFixed(2) } : { [phaseKey + 'Risk']: Math.max(5, roundRisk(c[phaseKey + 'Risk'] * m)) }
  // sanity limits so the search never recommends all-or-nothing bets
  const worstDay = blocks.length ? Math.max(1, ...blocks.map(b => Math.abs(Math.min(0, b.reduce((x, y) => x + y, 0))))) : 1
  const allowed = (phaseKey, v) => {
    const dd = phaseKey === 'e' ? c.maxDD : c.fDD
    return journal ? v[phaseKey + 'Scale'] * worstDay <= dd / 2 + 1e-9 : v[phaseKey + 'Risk'] <= dd / 3 + 1e-9
  }
  const sweep = phaseKey => MULTS.map(m => { const v = variant(phaseKey, m), ok = allowed(phaseKey, v); if (!ok && m !== 1) return null
    const r = run({ ...c, ...v }); return { m, v, ok, label: journal ? `×${v[phaseKey + 'Scale']}` : `$${v[phaseKey + 'Risk']}`, ev: r.evAttempt, pPass: r.pPass, pPay: r.pPayGivenPass } }).filter(Boolean)
  const eS = sweep('e'), fS = sweep('f')
  const pick = arr => { const pool = arr.filter(x => x.ok); return (pool.length ? pool : arr).reduce((a, b) => b.ev > a.ev ? b : a) }
  const eBest = pick(eS), fBest = pick(fS)
  const best = { ...c, ...eBest.v, ...fBest.v }
  const bestRun = simulate(best, blocks, { sims: Math.max(3000, N * 2), seed })
  const out = { base, eS, fS, eBest, fBest, best, bestRun, journal, eOver: !eS.find(x => x.m === 1).ok, fOver: !fS.find(x => x.m === 1).ok, limitNote: journal ? 'scaled worst real day ≤ ½ of max drawdown' : 'risk per trade ≤ ⅓ of max drawdown' }
  if (!journal) {
    out.perDay = [1, 2, 3, 4].map(n => ({ n, ev: run({ ...c, ePerDay: n, fPerDay: n }).evAttempt }))
    out.levers = [
      { l: 'Win rate +5 pp', ev: run({ ...c, winrate: Math.min(99, c.winrate + 5) }).evAttempt },
      { l: 'Avg win/loss +0.25', ev: run({ ...c, rr: c.rr + 0.25 }).evAttempt },
      { l: 'Win rate −5 pp', ev: run({ ...c, winrate: Math.max(1, c.winrate - 5) }).evAttempt },
    ].map(x => ({ ...x, d: x.ev - base.evAttempt }))
    let lo = 1, hi = 99
    if (run({ ...c, winrate: hi }).evAttempt < 0) out.breakeven = null
    else { for (let i = 0; i < 9; i++) { const mid = (lo + hi) / 2; if (run({ ...c, winrate: mid }).evAttempt >= 0) hi = mid; else lo = mid } out.breakeven = hi }
  }
  return out
}

// Risk of ruin: start with `bankroll`, keep buying attempts (fee, + activation when passed), add first payouts.
// Ruin = can't afford the next evaluation within `horizon` attempts. Attempt outcomes are resampled from the simulation.
export function riskOfRuin(nets, { bankroll, fee, horizon = 50, runs = 5000, seed = 99 }) {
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
    affordable: Math.floor(bankroll / fee), pNoPayoutAffordable: Math.pow(1 - nets.filter(x => x > 0).length / n, Math.floor(bankroll / fee)) }
}
