import { useRef, useState } from 'react'
import { INSTRUMENTS } from './config'
import { demoData } from './demo'
import { DEFAULT_DIMS, DIM_LABEL } from './setup'
import { DEFAULT_RISK, DEFAULT_RULES } from './risk'
import { NumInput } from './ui'
import { accName, downloadFile, parseCSV, todayStr, uid } from './utils'

const COLS = ['date', 'time', 'instr', 'side', 'account', 'onPlan', 'sT', 'sM', 'sI', 'sTarget', 'sRR', 'entry', 'exit', 'stop', 'qty', 'fees', 'pnl', 'r', 'mae', 'mfe', 'holdMin', 'tags', 'rating', 'emotion', 'mistake', 'note']
const NUM = ['entry', 'exit', 'stop', 'qty', 'fees', 'pnl', 'r', 'mae', 'mfe', 'holdMin', 'rating']
const TZS = ['America/New_York', 'Asia/Tashkent', 'Asia/Kuala_Lumpur', 'Europe/Moscow', 'Europe/London', 'America/New_York', 'America/Chicago', 'UTC']

function validTrade(t) { return t && typeof t === 'object' && /^\d{4}-\d{2}-\d{2}$/.test(t.date || '') && isFinite(+t.pnl) }

function CloudCard({ cloud }) {
  const [email, setEmail] = useState(''), [pw, setPw] = useState(''), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false)
  const act = async (fn, ok) => { setBusy(true); setMsg(''); const { error } = await fn(); setBusy(false); setMsg(error ? (/fetch|network/i.test(error.message) ? "Can't reach the server — check your internet connection and try again." : error.message) : ok) }
  if (cloud.user) return <div className="card" style={{ gridColumn: '1 / -1' }}><h3>Cloud sync</h3>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
      <div><b>{cloud.user.email}</b><div className="note">{({ synced: `Synced${cloud.status.at ? ' at ' + new Date(cloud.status.at).toLocaleTimeString() : ''}`, syncing: 'Syncing…', error: 'Error: ' + cloud.status.msg, offline: 'Offline — changes will sync when you are back online' })[cloud.status.state] || ''}</div>
        <div className="note">Every change is saved in this browser and pushed to your Supabase within ~2 s. Open the site on any device and sign in to get the same journal.</div></div>
      <div style={{ display: 'flex', gap: 8 }}><button className="btn" onClick={cloud.syncNow}>Sync now</button><button className="btn" onClick={() => cloud.auth.signOut()}>Sign out</button></div></div></div>
  return <div className="card" style={{ gridColumn: '1 / -1' }}><h3>Cloud sync</h3>
    <p className="note">Sign in to back up the journal to the cloud and use it on any device. Without signing in, data stays only in this browser.</p>
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
      <input className="inp" style={{ maxWidth: 260 }} type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} />
      <input className="inp" style={{ maxWidth: 220 }} type="password" placeholder="Password (min 6)" value={pw} onChange={e => setPw(e.target.value)} onKeyDown={e => e.key === 'Enter' && act(() => cloud.auth.signIn(email, pw), '')} />
      <button className="btn primary" disabled={busy} onClick={() => act(() => cloud.auth.signIn(email, pw), '')}>Sign in</button>
      <button className="btn" disabled={busy} onClick={() => act(() => cloud.auth.signUp(email, pw), 'Account created. If a confirmation email arrives, click the link, then sign in here.')}>Create account</button>
      <button className="btn sm" disabled={busy || !email} onClick={() => act(() => cloud.auth.reset(email), 'Password reset email sent.')}>Forgot password</button></div>
    {msg && <div className="warnbox" style={{ marginTop: 10 }}>{msg}</div>}
    <div className="note" style={{ marginTop: 8 }}>On first sign-in, trades already in this browser are uploaded and merged with the cloud.</div></div>
}

export default function Data({ trades, setTrades, accounts, setAccounts, days, setDays, certs = [], setCerts = () => {}, settings, setSettings, cloud }) {
  const ref = useRef(), [pending, setPending] = useState(null), [err, setErr] = useState('')
  const backup = () => downloadFile(`journal-backup-${todayStr()}.json`, JSON.stringify({ version: 4, trades, accounts, days, certs }), 'application/json')
  const exportCSV = () => { const q = v => `"${String(v ?? '').replace(/"/g, '""')}"`
    downloadFile(`journal-${todayStr()}.csv`, COLS.join(',') + '\n' + trades.map(t => COLS.map(c => q(c === 'tags' || c === 'sI' ? (t[c] || []).join(';') : c === 'account' ? accName(accounts, t) : t[c])).join(',')).join('\n'), 'text/csv') }

  const onFile = async e => {
    const f = e.target.files[0]; e.target.value = ''; setErr(''); if (!f) return
    try {
      const txt = await f.text()
      if (f.name.toLowerCase().endsWith('.json')) {
        const d = JSON.parse(txt)
        const ts = Array.isArray(d) ? d : d.trades, as = Array.isArray(d.accounts) ? d.accounts : []
        if (!Array.isArray(ts)) throw new Error('No "trades" array found in this file')
        const good = ts.filter(validTrade)
        setPending({ kind: 'json', name: f.name, trades: good.map(t => ({ ...t, id: t.id || uid() })), accounts: as, days: Array.isArray(d.days) ? d.days : [], certs: Array.isArray(d.certs) ? d.certs : [], bad: ts.length - good.length })
      } else {
        const rows = parseCSV(txt), head = (rows.shift() || []).map(h => h.trim())
        if (!head.includes('date') || !head.includes('pnl')) throw new Error('CSV needs at least "date" and "pnl" columns (export one from here to see the format)')
        const list = rows.filter(r => r.length > 1).map(r => { const o = { id: uid(), img: '', tags: [] }
          head.forEach((h, i) => { const v = r[i] ?? ''; o[h] = NUM.includes(h) ? (v === '' ? '' : +v) : h === 'tags' || h === 'sI' ? (v ? v.split(';').map(x => x.trim()).filter(Boolean) : []) : v })
          const a = accounts.find(x => x.name === o.account); if (a) o.accountId = a.id
          return o })
        const good = list.filter(validTrade)
        setPending({ kind: 'csv', name: f.name, trades: good, accounts: [], bad: list.length - good.length })
      }
    } catch (x) { setErr(x.message) }
  }
  const apply = mode => {
    const p = pending
    if (mode === 'replace') { if (!confirm(`Replace ALL ${trades.length} current trades with ${p.trades.length} from the file? A backup of the current data will download first.`)) return; backup(); setTrades(p.trades); if (p.accounts.length) setAccounts(p.accounts); if (p.days?.length) setDays(p.days) }
    else { const ids = new Set(trades.map(t => t.id)); setTrades([...trades, ...p.trades.filter(t => !ids.has(t.id))])
      const aids = new Set(accounts.map(a => a.id)); if (p.accounts.length) setAccounts([...accounts, ...p.accounts.filter(a => !aids.has(a.id))])
      const dids = new Set(days.map(d => d.id)); if (p.days?.length) setDays([...days, ...p.days.filter(d => !dids.has(d.id))]) }
    if (p.certs?.length) { const cids = new Set(certs.map(c => c.id)); setCerts([...certs, ...p.certs.filter(c => !cids.has(c.id)).map(c => ({ ...c, imgPath: '' }))]) }
    setPending(null)
  }
  const S = (k, v) => setSettings({ ...settings, [k]: v })
  return (
    <div className="grid g2">
      {cloud && <CloudCard cloud={cloud} />}
      <div className="card"><h3>Backup & export</h3><p className="note">Data is stored in this browser (IndexedDB). Download a backup regularly — clearing site data deletes the journal.</p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}><button className="btn primary" onClick={backup}>Backup JSON (with images)</button><button className="btn" onClick={exportCSV}>Export CSV</button></div></div>

      <div className="card"><h3>Import</h3><p className="note">JSON backup or CSV in this journal's format. You'll see a preview and choose merge or replace.</p>
        <button className="btn" onClick={() => ref.current.click()}>Choose file</button><input ref={ref} type="file" accept=".json,.csv" hidden onChange={onFile} />
        {err && <div className="warnbox" style={{ marginTop: 12 }}>{err}</div>}
        {pending && <div style={{ marginTop: 12, padding: 12, border: '1px solid var(--line)', borderRadius: 12 }}>
          <div><b>{pending.name}</b></div>
          <div className="note">{pending.trades.length} valid trades{pending.accounts.length ? `, ${pending.accounts.length} accounts` : ''}{pending.bad ? ` · ${pending.bad} rows skipped (missing date/pnl)` : ''}</div>
          <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
            <button className="btn primary" onClick={() => apply('merge')}>Merge (add new)</button>
            <button className="btn danger" onClick={() => apply('replace')}>Replace all</button>
            <button className="btn" onClick={() => setPending(null)}>Cancel</button></div></div>}</div>

      <div className="card"><h3>Commissions (round turn, per contract)</h3><p className="note">Used by “Auto-calc” to turn gross into net P&L. Enter your broker / firm rates.</p>
        <div className="form" style={{ gridTemplateColumns: 'repeat(3,1fr)' }}>{Object.entries(INSTRUMENTS).map(([k, o]) =>
          <div key={k}><label>{o.label}</label><NumInput min={0} value={settings.comm[k] ?? 0} onChange={v => S('comm', { ...settings.comm, [k]: v })} /></div>)}</div></div>

      <div className="card"><h3>Preferences</h3>
        <div className="form">
          <div className="full"><label>Time zone your entry times are in</label>
            <select className="sel" value={settings.tz} onChange={e => S('tz', e.target.value)}>{[...new Set([settings.tz, ...TZS])].map(z => <option key={z}>{z}</option>)}</select>
            <div className="note" style={{ marginTop: 6 }}>Default is New York — log times like “NQ 9:50” as exchange time. If you enter local times, pick your zone and analytics will convert to New York.</div></div>
          <div className="full"><label>Appearance</label>
            <div className="seg">{[[false, 'Glass'], [true, 'Solid (faster)']].map(([v, l]) => <button key={l} style={{ background: settings.noBlur === v ? 'rgba(255,255,255,.14)' : undefined, color: settings.noBlur === v ? '#fff' : undefined }} onClick={() => S('noBlur', v)}>{l}</button>)}</div></div>
          <div><label>Font</label>
            <div className="seg">{[['manrope', 'Manrope'], ['geist', 'Geist'], ['instrument', 'Instrument'], ['onest', 'Onest']].map(([v, l]) => <button key={v} data-f={v} style={{ background: (settings.font || 'manrope') === v ? 'rgba(255,255,255,.14)' : undefined, color: (settings.font || 'manrope') === v ? '#fff' : undefined }} onClick={() => S('font', v)}>{l}</button>)}</div></div>
        </div></div>

      <div className="card"><h3>Risk rules — live alerts</h3>
        <p className="note">Shown as a bar on Dashboard, Trades and Journal, and as warnings when you log a trade. 0 = off.</p>
        <div className="form">
          {[['maxRisk', 'Max risk per trade $'], ['dailyLoss', 'Daily loss limit $'], ['maxTrades', 'Max trades per day'], ['maxLossStreak', 'Stop after N losses in a row'], ['liqWarn', 'Warn when room to liquidation ≤ %']].map(([k, l]) =>
            <div key={k}><label>{l}</label><NumInput min={0} value={(settings.risk || DEFAULT_RISK)[k]} onChange={v => S('risk', { ...DEFAULT_RISK, ...settings.risk, [k]: v })} /></div>)}
        </div></div>

      <div className="card"><h3>My rules — daily checklist</h3>
        <p className="note">Ticked in the Journal each day; analytics shows how P&L differs on days you kept every rule.</p>
        {(settings.rules?.length ? settings.rules : DEFAULT_RULES).map((r, i, list) => <div key={r.id} style={{ display: 'flex', gap: 6, marginBottom: 6 }}>
          <input className="inp" value={r.text} onChange={e => S('rules', list.map(x => x.id === r.id ? { ...x, text: e.target.value } : x))} />
          <button className="btn sm" title="Remove" onClick={() => S('rules', list.filter(x => x.id !== r.id))}>×</button></div>)}
        <button className="btn sm" onClick={() => { const list = settings.rules?.length ? settings.rules : DEFAULT_RULES; S('rules', [...list, { id: 'r' + Date.now().toString(36), text: '' }]) }}>+ Add rule</button></div>

      <div className="card" style={{ gridColumn: '1 / -1' }}><h3>Setup building blocks</h3>
        <p className="note">Codes used in the Setup builder and Setups analytics. Add a short name so you remember what T2 or I3 means.</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(230px,1fr))', gap: 18 }}>
          {Object.keys(DEFAULT_DIMS).map(d => { const list = settings.dims[d] || []
            const upd = l => S('dims', { ...settings.dims, [d]: l })
            return <div key={d}><div style={{ fontWeight: 600, fontSize: 13, marginBottom: 8 }}>{DIM_LABEL[d]}</div>
              {list.map((it, i) => <div key={i} style={{ display: 'flex', gap: 6, marginBottom: 6 }}>
                <input className="inp" style={{ width: 72 }} value={it.code} onChange={e => upd(list.map((x, j) => j === i ? { ...x, code: e.target.value.trim() } : x))} />
                <input className="inp" placeholder="name (optional)" value={it.name} onChange={e => upd(list.map((x, j) => j === i ? { ...x, name: e.target.value } : x))} />
                <button className="btn sm" title="Remove" onClick={() => upd(list.filter((_, j) => j !== i))}>×</button></div>)}
              <button className="btn sm" onClick={() => { const pre = { T: 'T', M: 'M', I: 'I' }[d]; upd([...list, { code: pre ? pre + (list.length + 1) : '', name: '' }]) }}>+ Add</button></div> })}
        </div>
        <div className="note" style={{ marginTop: 10 }}>Renaming a code here doesn't change trades already logged with the old code.</div></div>

      <div className="card"><h3>Demo data</h3><p className="note">Load sample trades and accounts to explore.</p>
        <button className="btn" onClick={() => { if (!trades.length || confirm('Replace current data with demo? A backup downloads first.')) { if (trades.length) backup(); const d = demoData(); setTrades(d.trades); setAccounts(d.accounts); setDays(d.days) } }}>Load demo</button></div>
      <div className="card"><h3>Danger zone</h3><p className="note">Delete all trades, accounts and journal days.</p>
        <button className="btn danger" onClick={() => confirm('Delete EVERYTHING? A backup downloads first.') && (backup(), setTrades([]), setAccounts([]), setDays([]))}>Wipe journal</button></div>
    </div>)
}
