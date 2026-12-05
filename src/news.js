import { useEffect, useState } from 'react'
// Economic calendar from /api/calendar (ForexFactory feed via our proxy). Fails quietly.
let cache = null, inflight = null
export function useNews() {
  const [ev, setEv] = useState(cache?.events || null), [, f] = useState(0)
  useEffect(() => {
    if (cache && Date.now() - cache.t < 15 * 6e4) return
    inflight ||= fetch('/api/calendar').then(r => r.ok ? r.json() : { events: [] }).catch(() => ({ events: [] })).then(d => { cache = { t: Date.now(), events: d.events || [] }; inflight = null; return cache.events })
    inflight.then(setEv)
  }, [])
  useEffect(() => { const i = setInterval(() => f(x => x + 1), 30000); return () => clearInterval(i) }, [])
  return ev
}
export const nyTime = iso => new Date(iso).toLocaleTimeString('en-US', { timeZone: 'America/New_York', hour: '2-digit', minute: '2-digit', hour12: false })
export const nyDate = iso => new Date(iso).toLocaleDateString('en-CA', { timeZone: 'America/New_York' })
export const untilText = ms => { const m = Math.round(ms / 6e4); if (m < 60) return `in ${m} min`; const h = Math.floor(m / 60); return h < 24 ? `in ${h}h ${m % 60}m` : `in ${Math.floor(h / 24)}d` }
