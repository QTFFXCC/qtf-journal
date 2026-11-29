import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { MotionConfig } from 'framer-motion'
import { Field } from './Figures'
import { Logo } from './ui'
import Dashboard from './Dashboard'
import RiskBar from './RiskBar'
import { idbSet, loadKey } from './db'
import { useCloud } from './useCloud'
import { loadSettings, saveSettings } from './settings'
import { money, parseDay, stats, todayStr, ymd } from './utils'

const Trades = lazy(() => import('./Trades'))
const Analytics = lazy(() => import('./Analytics'))
const Setups = lazy(() => import('./Setups'))
const Simulator = lazy(() => import('./Simulator'))
const Accounts = lazy(() => import('./Accounts'))
const Data = lazy(() => import('./Data'))
const Achievements = lazy(() => import('./Achievements'))
const Journal = lazy(() => import('./Journal'))

const I = {
  dash: 'M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z',
  trades: 'M4 6h16M4 12h16M4 18h10',
  journal: 'M6 3h11a2 2 0 0 1 2 2v16l-4-3-4 3-4-3V5a2 2 0 0 1 2-2zM9 8h6M9 12h4',
  an: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  setups: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 17h6M17 14v6',
  sim: 'M12 3v3m0 12v3M3 12h3m12 0h3M6 6l2 2m8 8 2 2M6 18l2-2m8-8 2-2',
  acc: 'M3 7h18v12H3zM3 11h18M7 15h4',
  ach: 'M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4',
  data: 'M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zm0 0v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3',
}
const TABS = [['dash', 'Dashboard', 'Overview of your performance', true], ['trades', 'Trades', 'Log, review and browse every trade', true], ['journal', 'Journal', 'Daily plan, rules checklist and review', true], ['setups', 'Setups', 'Which combinations of theory, model, tools, target, RR and time work best', true], ['an', 'Analytics', 'Risk-adjusted metrics, MAE/MFE and arguments', true],
  ['sim', 'Simulator', 'Monte Carlo for prop challenges and budget', true], ['acc', 'Accounts', 'Prop accounts, purchases, payouts, passed and blown history', false], ['ach', 'Achievements', 'All-time payouts and certificate gallery', false], ['data', 'Data & settings', 'Backup, import, commissions, time zone', false]]
const SHORT = { dash: 'Home', trades: 'Trades', journal: 'Journal', setups: 'Setups', an: 'Stats', sim: 'Sim', acc: 'Accounts', ach: 'Wins', data: 'Settings' }
const RANGES = [['all', 'All time'], ['7', 'Last 7 days'], ['30', 'Last 30 days'], ['90', 'Last 90 days'], ['month', 'This month'], ['ytd', 'Year to date'], ['custom', 'Custom…']]

function usePersisted(key, init) {
  const [v, setV] = useState(init), [ready, setReady] = useState(false), first = useRef(true)
  useEffect(() => { loadKey(key, init).then(x => { setV(x); setReady(true) }) }, [])
  useEffect(() => { if (!ready) return; if (first.current) { first.current = false; return } idbSet(key, v).catch(() => alert('Could not save — export a backup now')) }, [v, ready])
  return [v, setV, ready]
}
const Icon = ({ d }) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>

function useSpotlight() {
  useEffect(() => {
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return
    let last = null
    const on = e => {
      const c = e.target.closest?.('.card')
      if (last && last !== c) last.style.removeProperty('--mx')
      last = c; if (!c) return
      const r = c.getBoundingClientRect()
      c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px')
    }
    addEventListener('pointermove', on, { passive: true }); return () => removeEventListener('pointermove', on)
  }, [])
}

export default function App() {
  useSpotlight()
  const [tab, setTab] = useState('dash')
  const [trades, setTrades, r1] = usePersisted('qtf-trades', []), [accounts, setAccounts, r2] = usePersisted('qtf-accounts', []), [days, setDays, r3] = usePersisted('qtf-days', []), [certs, setCerts, r4] = usePersisted('qtf-certs', [])
  const [settings, setSettingsS] = useState(loadSettings)
  const setSettings = s => { setSettingsS(s); saveSettings(s) }
  const cloud = useCloud({ trades, setTrades, accounts, setAccounts, days, setDays, certs, setCerts, settings, setSettings, ready: r1 && r2 && r3 && r4 })
  const [range, setRange] = useState({ k: 'all', from: '', to: todayStr() })
  useEffect(() => { document.body.classList.toggle('noblur', !!settings.noBlur) }, [settings.noBlur])
  useEffect(() => { document.body.dataset.font = settings.font || 'manrope' }, [settings.font])
  // migrate name-linked trades to account ids
  useEffect(() => {
    if (!r1 || !r2 || !accounts.length) return
    if (trades.some(t => !t.accountId && t.account && accounts.some(a => a.name === t.account)))
      setTrades(trades.map(t => t.accountId ? t : { ...t, accountId: accounts.find(a => a.name === t.account)?.id }))
  }, [r1, r2, accounts])
  const view = useMemo(() => {
    if (range.k === 'all') return trades
    const now = new Date(); let from = '', to = todayStr()
    if (['7', '30', '90'].includes(range.k)) { const d = new Date(); d.setDate(d.getDate() - +range.k + 1); from = ymd(d) }
    if (range.k === 'month') from = ymd(new Date(now.getFullYear(), now.getMonth(), 1))
    if (range.k === 'ytd') from = ymd(new Date(now.getFullYear(), 0, 1))
    if (range.k === 'custom') { from = range.from; to = range.to || to }
    return trades.filter(t => (!from || t.date >= from) && (!to || t.date <= to))
  }, [trades, range])
  const s = stats(view), cur = TABS.find(t => t[0] === tab)
  const props = { trades: view, allTrades: trades, setTrades, accounts, setAccounts, days, setDays, settings, setSettings, cloud }
  return (
    <MotionConfig reducedMotion="user"><div className="layout">
      <div className="bgfx"><i /><i /><Field /></div><div className="grain" />
      <aside className="side">
        <div className="brand"><Logo /><span className="wordmark">QTF<em>Journal</em></span></div>
        {TABS.map(([k, l]) => <button key={k} className={'nav' + (tab === k ? ' on' : '')} onClick={() => setTab(k)}>
          {tab === k && <div className="pill" />}
          <span><Icon d={I[k]} /><em className="full">{l}</em><em className="short">{SHORT[k]}</em></span></button>)}
        <button className="nav syncbtn" style={{ marginTop: 'auto', fontSize: 12 }} onClick={() => setTab('data')} title={cloud.status.msg || ''}>
          <span><i style={{ width: 8, height: 8, borderRadius: 9, background: { synced: '#4ade80', syncing: '#a1a1aa', error: '#f87171', offline: '#a1a1aa', local: '#52525b' }[cloud.status.state] }} />
            {cloud.user ? ({ synced: 'Synced', syncing: 'Syncing…', error: 'Sync error', offline: 'Offline — will sync' })[cloud.status.state] || 'Cloud' : 'Local only · sign in'}</span></button>
        <div className="side-foot" style={{ marginTop: 0 }}>Net P&L{range.k !== 'all' ? ' · filtered' : ''}<b className={s.total >= 0 ? 'pos' : 'neg'}>{money(s.total)}</b>{s.n} {s.n === 1 ? 'trade' : 'trades'} · {s.winrate.toFixed(0)}% win</div>
      </aside>
      <main className="main">
        <div className="head"><div><h1>{cur[1]}</h1><p>{cur[2]}</p></div>
          {cur[3] && <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            {range.k === 'custom' && <><input className="inp" type="date" style={{ width: 150 }} value={range.from} onChange={e => setRange({ ...range, from: e.target.value })} />
              <span style={{ color: 'var(--mut)' }}>→</span><input className="inp" type="date" style={{ width: 150 }} value={range.to} onChange={e => setRange({ ...range, to: e.target.value })} /></>}
            <select className="sel" style={{ width: 'auto' }} value={range.k} onChange={e => setRange({ ...range, k: e.target.value })}>{RANGES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>}
        </div>
        {!(r1 && r2 && r3) ? <div className="app"><div className="card empty">Loading…</div></div> :
          <div key={tab}>
            <div className="app">{['dash', 'trades', 'journal'].includes(tab) && <RiskBar trades={trades} accounts={accounts} settings={settings} goSettings={() => setTab('data')} />}<Suspense fallback={<div className="card empty">Loading…</div>}>
              {tab === 'dash' && <Dashboard {...props} />}
              {tab === 'trades' && <Trades {...props} />}
              {tab === 'journal' && <Journal {...props} />}
              {tab === 'setups' && <Setups {...props} />}
              {tab === 'an' && <Analytics {...props} />}
              {tab === 'sim' && <Simulator {...props} />}
              {tab === 'acc' && <Accounts {...props} trades={trades} />}
              {tab === 'ach' && <Achievements certs={certs} setCerts={setCerts} />}
              {tab === 'data' && <Data {...props} trades={trades} certs={certs} setCerts={setCerts} />}
            </Suspense></div>
          </div>}
      </main>
    </div></MotionConfig>)
}
