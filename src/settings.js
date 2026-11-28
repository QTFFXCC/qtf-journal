import { INSTRUMENTS } from './config'
import { DEFAULT_DIMS } from './setup'
const KEY = 'qtf-settings'
// entry times are assumed to be New York time by default (sessions, setup codes like "NQ 9:50")
export const defaults = () => ({ tz: 'America/New_York', noBlur: false, comm: Object.fromEntries(Object.keys(INSTRUMENTS).map(k => [k, 0])), dims: DEFAULT_DIMS })
export const loadSettings = () => { try { const s = JSON.parse(localStorage.getItem(KEY)) || {}; const d = defaults(); return { ...d, ...s, comm: { ...d.comm, ...(s.comm || {}) }, dims: { ...d.dims, ...(s.dims || {}) } } } catch { return defaults() } }
export const saveSettings = s => { try { localStorage.setItem(KEY, JSON.stringify(s)) } catch {} }
