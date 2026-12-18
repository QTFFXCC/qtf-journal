// Sends uncaught errors to /api/clientlog (at most 5 a page load) so browser-only bugs can be found from the server logs.
let sent = 0
export function report(err, where = '') {
  if (sent++ >= 5 || location.hostname === 'localhost') return
  const e = err?.reason || err?.error || err
  try { fetch('/api/clientlog', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ where, msg: String(e?.message || e || ''), stack: String(e?.stack || '') }), keepalive: true }) } catch {}
}
export function startClientLog() {
  addEventListener('error', e => report(e, 'window'))
  addEventListener('unhandledrejection', e => report(e, 'promise'))
}
