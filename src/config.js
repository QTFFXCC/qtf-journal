// ===== SETTINGS — edit to taste =====
export const INSTRUMENTS = {
  NQ:  { label: 'NQ',  pv: 20 },     // $ per point
  MNQ: { label: 'MNQ', pv: 2 },
  GC:  { label: 'Gold (GC)', pv: 100 },
  MGC: { label: 'MGC', pv: 10 },
  SI:  { label: 'Silver (SI)', pv: 5000 },
  Other: { label: 'Other', pv: 1 },
}
// built-ins never change; your own tickers (settings.instruments) are merged in at runtime
const BASE_INSTR = Object.fromEntries(Object.entries(INSTRUMENTS).map(([k, v]) => [k, { ...v }]))
let instrSig = ''
export function applyInstruments(custom = {}) {
  const sig = JSON.stringify(custom || {}); if (sig === instrSig) return; instrSig = sig
  for (const k of Object.keys(INSTRUMENTS)) if (!BASE_INSTR[k]) delete INSTRUMENTS[k]
  const other = INSTRUMENTS.Other; delete INSTRUMENTS.Other
  for (const [k, v] of Object.entries(custom || {})) if (k && !BASE_INSTR[k] && +v?.pv > 0) INSTRUMENTS[k] = { label: v.label || k, pv: +v.pv, custom: true }
  INSTRUMENTS.Other = other                                     // keep "Other" last
}
// common tickers with their $ value per 1.0 price move — one tap to add
export const TICKER_PRESETS = [['ES', 50], ['MES', 5], ['YM', 5], ['MYM', 0.5], ['RTY', 50], ['M2K', 5], ['CL', 1000], ['MCL', 100], ['NG', 10000], ['6E', 125000], ['6B', 62500], ['ZB', 1000], ['HG', 25000], ['PL', 50], ['BTC', 5], ['MBT', 0.1], ['ETH', 50], ['EURUSD', 1], ['XAUUSD', 1], ['BTCUSD', 1]]
export const SETUPS = ['Range fade', 'Breakout', 'Trend pullback', 'Reversal', 'News', 'Other']
export const EMOTIONS = ['Calm', 'Confident', 'FOMO', 'Fear', 'Greed', 'Tilt', 'Bored']
export const MISTAKES = ['None', 'Early entry', 'Late entry', 'Moved stop', 'Oversized', 'Overtrading', 'Off-plan', 'Missed setup']
export const FIRMS = ['TopStep', 'Earn2Trade', 'FundedNext', 'Vest', 'Personal']
// Entry arguments (tags) — starter set; add your own right in the trade form
export const ARGUMENTS = ['HTF bias', 'Liquidity sweep', 'Range edge', 'VWAP', 'Volume', 'Session open', 'News', 'Divergence', 'Level retest']
