import { INSTRUMENTS } from './config'
import { DEFAULT_DIMS } from './setup'
import { DEFAULT_RISK, DEFAULT_RULES } from './risk'
// entry times are assumed to be New York time by default (sessions, setup codes like "NQ 9:50")
export const defaults = () => ({ tz: 'America/New_York', noBlur: false, comm: Object.fromEntries(Object.keys(INSTRUMENTS).map(k => [k, 0])), dims: DEFAULT_DIMS, risk: DEFAULT_RISK, rules: DEFAULT_RULES })
// settings live in the cloud with the rest of the journal; this fills in anything missing
export const mergeSettings = s => { s = s || {}; const d = defaults(); return { ...d, ...s, comm: { ...d.comm, ...(s.comm || {}) }, dims: { ...d.dims, ...(s.dims || {}) }, risk: { ...d.risk, ...(s.risk || {}) }, rules: s.rules?.length ? s.rules : d.rules } }
