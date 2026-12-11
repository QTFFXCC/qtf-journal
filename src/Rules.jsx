import { INSTRUMENTS } from './config'
import { DEFAULT_RISK, DEFAULT_RULES } from './risk'
import { NumInput } from './ui'

// Journal → Rules: hard risk limits (live alerts) and the daily checklist.
export function RulesEditor({ settings, setSettings }) {
  const S = (k, v) => setSettings(s => ({ ...s, [k]: v }))
  const list = settings.rules?.length ? settings.rules : DEFAULT_RULES
  return <div className="grid g2">
    <div className="card"><h3>Risk rules — live alerts</h3>
      <p className="note">Shown as a bar on Dashboard, Trades and Journal, and as warnings when you log a trade. 0 = off.</p>
      <div className="form">
        {[['maxRisk', 'Max risk per trade $'], ['dailyLoss', 'Daily loss limit $'], ['maxTrades', 'Max trades per day'], ['maxLossStreak', 'Stop after N losses in a row'], ['liqWarn', 'Warn when room to liquidation ≤ %']].map(([k, l]) =>
          <div key={k}><label>{l}</label><NumInput min={0} value={(settings.risk || DEFAULT_RISK)[k]} onChange={v => S('risk', { ...DEFAULT_RISK, ...settings.risk, [k]: v })} /></div>)}
      </div></div>
    <div className="card"><h3>My rules — daily checklist</h3>
      <p className="note">Ticked in the Journal each day; analytics shows how P&L differs on days you kept every rule.</p>
      {list.map(r => <div key={r.id} style={{ display: 'flex', gap: 6, marginBottom: 6 }}>
        <input className="inp" value={r.text} onChange={e => S('rules', list.map(x => x.id === r.id ? { ...x, text: e.target.value } : x))} aria-label="Rule" />
        <button className="btn sm" aria-label="Remove rule" onClick={() => S('rules', list.filter(x => x.id !== r.id))}>×</button></div>)}
      <button className="btn sm" onClick={() => S('rules', [...list, { id: 'r' + Date.now().toString(36), text: '' }])}>+ Add rule</button></div>
  </div>
}

// Trades → Commissions: per-contract round-turn fees used to turn gross into net.
export function CommissionsEditor({ settings, setSettings }) {
  return <div className="card comm-card"><h3>Commissions (round turn, per contract)</h3>
    <p className="note">Used to turn gross into net P&L — in the trade form and when importing gross reports. Enter your broker / firm rates.</p>
    <div className="form" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(130px,1fr))' }}>{Object.entries(INSTRUMENTS).map(([k, o]) =>
      <div key={k}><label>{o.label}</label><NumInput min={0} value={settings.comm?.[k] ?? 0} onChange={v => setSettings(s => ({ ...s, comm: { ...(s.comm || {}), [k]: v } }))} /></div>)}</div>
    {Object.keys(settings.instruments || {}).length > 0 && <>
      <h3 style={{ marginTop: 18 }}>Your tickers</h3>
      <p className="note">$ value of a 1.0 price move per contract — used to turn points into P&L. Add more from the trade form (+ next to Instrument).</p>
      <div className="form" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(150px,1fr))' }}>{Object.entries(settings.instruments).map(([k, o]) =>
        <div key={k}><label style={{ display: 'flex', justifyContent: 'space-between' }}>{k} · $ per 1.0<a style={{ cursor: 'pointer', color: 'var(--mut)' }} title="Remove ticker (trades keep their symbol)" onClick={() => setSettings(s => { const n = { ...(s.instruments || {}) }; delete n[k]; return { ...s, instruments: n } })}>×</a></label>
          <NumInput min={0} value={o.pv} onChange={v => setSettings(s => ({ ...s, instruments: { ...(s.instruments || {}), [k]: { ...o, pv: v } } }))} /></div>)}</div></>}
  </div>
}
