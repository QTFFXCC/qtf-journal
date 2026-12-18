import { Look } from './Backdrop'
import { useRef, useState } from 'react'
import { INSTRUMENTS } from './config'
import { demoData } from './demo'
import { DEFAULT_DIMS, DIM_LABEL } from './setup'
import { DEFAULT_RISK, DEFAULT_RULES } from './risk'
import { NumInput } from './ui'
import ShareAI from './ShareAI'
import { accName, downloadFile, parseCSV, todayStr, uid } from './utils'

const COLS = ['date', 'time', 'instr', 'side', 'account', 'onPlan', 'sT', 'sM', 'sI', 'sTarget', 'sRR', 'entry', 'exit', 'stop', 'qty', 'fees', 'pnl', 'r', 'maeR', 'mfeR', 'mae', 'mfe', 'holdMin', 'tags', 'rating', 'emotion', 'mistake', 'note']
const NUM = ['entry', 'exit', 'stop', 'qty', 'fees', 'pnl', 'r', 'maeR', 'mfeR', 'mae', 'mfe', 'holdMin', 'rating']
const TZS = ['America/New_York', 'Asia/Tashkent', 'Asia/Kuala_Lumpur', 'Europe/Moscow', 'Europe/London', 'America/New_York', 'America/Chicago', 'UTC']

function validTrade(t) { return t && typeof t === 'object' && /^\d{4}-\d{2}-\d{2}$/.test(t.date || '') && isFinite(+t.pnl) }

function CloudCard({ cloud }) {
  const st = cloud.status
  return <div className="card" style={{ gridColumn: '1 / -1' }}><h3>Account</h3>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
      <div><b>{cloud.user.email}</b><div className="note">{({ synced: `All changes saved${st.at ? ' · ' + new Date(st.at).toLocaleTimeString() : ''}`, saving: 'Saving…', error: 'Not saved: ' + st.msg, offline: 'Offline — changes are kept in this tab and saved when you are back online. Don’t close it.' })[st.state] || ''}</div>
        <div className="note">The journal is stored only in your account, nothing is kept in this browser. Signing out clears it from the screen.</div></div>
      <div style={{ display: 'flex', gap: 8 }}><button className="btn" onClick={cloud.syncNow}>Save now</button><button className="btn" onClick={() => cloud.auth.signOut()}>Sign out</button></div></div></div>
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
  const S = (k, v) => setSettings(s => ({ ...s, [k]: v }))
  return (
    <div className="grid g2">
      {cloud && <CloudCard cloud={cloud} />}
      {cloud?.user && <ShareAI trades={trades} accounts={accounts} days={days} settings={settings} />}
      <div className="card"><h3>Backup & export</h3><p className="note">Download a copy of everything — trades, accounts, journal days and certificates — to keep on your computer.</p>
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

      <Look settings={settings} setSettings={setSettings} uid={cloud?.user?.id} />

      <div className="card"><h3>Preferences</h3>
        <div className="form">
          <div className="full"><label>Time zone your entry times are in</label>
            <select className="sel" value={settings.tz} onChange={e => S('tz', e.target.value)}>{[...new Set([settings.tz, ...TZS])].map(z => <option key={z}>{z}</option>)}</select>
            <div className="note" style={{ marginTop: 6 }}>Default is New York — log times like “NQ 9:50” as exchange time. If you enter local times, pick your zone and analytics will convert to New York.</div></div>
          <div className="full"><label>Email notifications</label>
            {(() => { const N = settings.notify || {}, on = N.email !== false, setN = (k, v) => setSettings(s => ({ ...s, notify: { ...(s.notify || {}), [k]: v } }))
              return <div className="ntf">
                <div className="seg" style={{ maxWidth: 240 }}>{[[true, 'On'], [false, 'Off']].map(([v, l]) => <button key={l} className={on === v ? 'on' : ''} onClick={() => setN('email', v)}>{l}</button>)}</div>
                {on && <div className="ntf-l">{[['comment', 'New comments'], ['assignment', 'New homework'], ['review', 'Homework reviewed'], ['recording', 'New lesson recordings'], ['submission', 'A student submitted homework (mentors)']].map(([k, l]) =>
                  <label key={k} className="bt-check"><input type="checkbox" checked={N[k] !== false} onChange={e => setN(k, e.target.checked)} /> {l}</label>)}</div>}
                <div className="note" style={{ marginTop: 6 }}>Sent from notify@mail.qprime.studio to the email you sign in with.</div>
                {on && <TestMail />}
                <LifeMail settings={settings} setSettings={setSettings} /></div> })()}</div>
          <div><label>Sound effects</label>
            <div className="seg">{[[true, 'On'], [false, 'Off']].map(([v, l]) => <button key={l} className={(settings.sfx !== false) === v ? 'on' : ''} onClick={() => S('sfx', v)}>{l}</button>)}</div></div>
          <div><label>Language</label>
            <div className="seg">{[['en', 'English'], ['ru', 'Русский']].map(([v, l]) => <button key={v} className={(settings.lang || 'en') === v ? 'on' : ''} onClick={() => S('lang', v)}>{l}</button>)}</div></div>
          <div><label>Font</label>
            <div className="seg">{[['manrope', 'Manrope'], ['geist', 'Geist'], ['instrument', 'Instrument'], ['onest', 'Onest']].map(([v, l]) => <button key={v} data-f={v} style={{ background: (settings.font || 'geist') === v ? 'rgba(255,255,255,.14)' : undefined, color: (settings.font || 'geist') === v ? '#fff' : undefined }} onClick={() => S('font', v)}>{l}</button>)}</div></div>
        </div></div>

      <div className="card"><h3>Moved</h3><p className="note">Commissions are now in Trades (⚙ Commissions), risk limits and the daily checklist in Journal → Rules, setup building blocks in Playbook.</p></div>

      <div className="card"><h3>Demo data</h3><p className="note">Load sample trades and accounts to explore.</p>
        <button className="btn" onClick={() => { if (!trades.length || confirm('Replace current data with demo? A backup downloads first.')) { if (trades.length) backup(); const d = demoData(); setTrades(d.trades); setAccounts(d.accounts); setDays(d.days) } }}>Load demo</button></div>
      <div className="card"><h3>Danger zone</h3><p className="note">Delete all trades, accounts and journal days.</p>
        <button className="btn danger" onClick={() => confirm('Delete EVERYTHING? A backup downloads first.') && (backup(), setTrades([]), setAccounts([]), setDays([]))}>Wipe journal</button></div>
    </div>)
}

// Life — morning digest by email: tasks, countdowns, habits and unpaid bills, every day ≈ 07:00 Tashkent (02:00 UTC)
function LifeMail({ settings, setSettings }) {
  const M = settings.lifeMail || {}, [st, setSt] = useState('')
  const set = on => setSettings(s => ({ ...s, lifeMail: { ...(s.lifeMail || {}), on, tz: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Tashkent' } }))
  const test = async () => { setSt('…'); try { const { sb } = await import('./cloud'); const { data } = await sb.auth.getSession()
    const r = await fetch('/api/life', { method: 'POST', headers: { authorization: 'Bearer ' + (data.session?.access_token || '') } }); const j = await r.json().catch(() => ({}))
    setSt(j.sent ? 'Sent — check your inbox.' : j.empty ? 'Nothing for today yet — add tasks, habits or bills first.' : 'Failed: ' + (j.error || r.status)) } catch (e) { setSt('Failed: ' + e.message) } }
  return <div className="lifemail"><label className="bt-check"><input type="checkbox" checked={!!M.on} onChange={e => set(e.target.checked)} /> Life — morning digest: tasks, countdowns, habits and unpaid bills</label>
    <div className="note">Every morning around 07:00 Tashkent (02:00 UTC). Nothing to show — no email.</div>
    <div style={{ marginTop: 6, display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}><button type="button" className="btn sm" onClick={test}>Send me today’s digest</button>{st && <span className="note">{st}</span>}</div></div>
}

function TestMail() {
  const [st, setSt] = useState('')
  const run = async () => { setSt('…'); const { testEmail } = await import('./mentor'); const r = await testEmail()
    setSt(r.sent ? 'Sent — check your inbox (and Spam, the first time).' : r.errors ? 'Failed: ' + r.errors[0] : r.error ? 'Failed: ' + r.error : 'Wait a minute before the next test.') }
  return <div style={{ marginTop: 8, display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}><button type="button" className="btn sm" onClick={run}>Send a test email</button>{st && <span className="note">{st}</span>}</div>
}
