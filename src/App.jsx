import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { applyInstruments } from './config'
import { setSfx } from './sfx'
import './focusTimer'
import { syncReminders } from './taskReminders'
import Music from './Music'
import { MotionConfig } from 'framer-motion'
import { Logo } from './ui'
import Backdrop from './Backdrop'
import { setLang } from './i18n'
import Dashboard from './Dashboard'
import RiskBar from './RiskBar'
import { useJournal } from './useCloud'
import Protected from './Protected'
import Catch from './Catch'
import { startGuard } from './guard'
import { loadCourse } from './course'
import { splitPassedAccounts } from './utils'
import { useComments, useLearning } from './mentor'
import { AuthScreen, LegacyBanner, Splash } from './Auth'
import { looksBacktest, money, parseDay, splitBacktest, stats, todayStr, ymd } from './utils'

// A tab's code that fails to load (usually an old page open across a deploy) reloads the page once instead of breaking.
const lazyR = f => lazy(() => f().then(m => { try { sessionStorage.removeItem('qtf-reload') } catch {} return m }, e => {
  let again = false; try { again = !sessionStorage.getItem('qtf-reload'); if (again) sessionStorage.setItem('qtf-reload', '1') } catch {}
  if (again) { location.reload(); return new Promise(() => {}) }
  throw e
}))
const Trades = lazyR(() => import('./Trades'))
const Analytics = lazyR(() => import('./Analytics'))
const Playbook = lazyR(() => import('./Playbook'))
const Methods = lazyR(() => loadCourse().catch(e => ({ default: () => <div className="card" style={{ padding: 20 }}><p className="note">{e.message}</p><button className="btn" onClick={() => location.reload()}>Reload</button></div> })))
const Services = lazyR(() => import('./Services'))
const Accounts = lazyR(() => import('./Accounts'))
const Data = lazyR(() => import('./Data'))
const Achievements = lazyR(() => import('./Achievements'))
const Journal = lazyR(() => import('./Journal'))
const Mentor = lazyR(() => import('./Mentor'))
const Share = lazyR(() => import('./Share'))
const Money = lazyR(() => import('./Money'))
const Habits = lazyR(() => import('./Habits'))
const Guide = lazyR(() => import('./Guide'))
const Planner = lazyR(() => import('./Planner'))
const Strategies = lazyR(() => import('./Strategies'))
const LAB_OWNER = 'qtf52219@gmail.com'
const LIFE_TABS = ['plan', 'money', 'habits'], BOTH = ['data', 'guide']
const StudentLearn = lazyR(() => import('./Learn').then(m => ({ default: m.StudentLearn })))

const I = {
  services: 'M12 2v4M12 18v4M4.9 4.9l2.8 2.8M16.3 16.3l2.8 2.8M2 12h4M18 12h4M4.9 19.1l2.8-2.8M16.3 7.7l2.8-2.8M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
  recap: 'M4 19V9M10 19V5M16 19v-7M22 19H2',
  play: 'M4 4h11l5 5v11H4zM15 4v5h5M8 13h8M8 17h5',
  methods: 'M3 18l5-7 4 4 4-8 5 6M3 21h18',
  plan: 'M8 2v4M16 2v4M3 9h18M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM8 14l2 2 4-4',
  share: 'M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M16 6l-4-4-4 4M12 2v13',
  money: 'M3 7h18v12H3zM3 11h18M7 15h3',
  habits: 'M4 12l5 5L20 6M4 5h6',
  guide: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.7M12 17h.01',
  dash: 'M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z',
  trades: 'M4 6h16M4 12h16M4 18h10',
  journal: 'M6 3h11a2 2 0 0 1 2 2v16l-4-3-4 3-4-3V5a2 2 0 0 1 2-2zM9 8h6M9 12h4',
  an: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  strat: 'M3 17l5-5 4 4 8-9M14 7h6v6M3 21h18',
  setups: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 17h6M17 14v6',
  sim: 'M12 3v3m0 12v3M3 12h3m12 0h3M6 6l2 2m8 8 2 2M6 18l2-2m8-8 2-2',
  acc: 'M3 7h18v12H3zM3 11h18M7 15h4',
  fb: 'M22 9 12 4 2 9l10 5 10-5zM6 11v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5M22 9v6',
  mentor: 'M16 20v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 18.5V20M10 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM20 20v-1.5a3.5 3.5 0 0 0-2.5-3.3M15.5 4.2a3.5 3.5 0 0 1 0 6.6',
  ach: 'M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4',
  data: 'M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zm0 0v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3',
}
const TABS = [['dash', 'Dashboard', 'Overview of your performance', true], ['trades', 'Trades', 'Log, review and browse every trade', true], ['journal', 'Journal', 'Daily plan, rules checklist and review', true], ['play', 'Playbook', 'Your setups: rules, examples and how each one actually performs', true], ['methods', 'Methods', 'QTF theories and entry models — animated step by step', false], ['an', 'Analytics', 'Risk-adjusted metrics, MAE/MFE, arguments and which setups work', true], ['strat', 'Strategies', 'Backtests on your bars, honesty checks, prop simulation and a portfolio — private', false],
  ['acc', 'Accounts', 'Prop accounts, payouts, history — and the challenge simulator', false], ['services', 'Services', 'Economic calendar and trading tools', false], ['ach', 'Achievements', 'All-time payouts and certificate gallery', false], ['share', 'Share', 'P&L, stats and payout cards for your socials', false], ['fb', 'Mentoring', 'Homework, lessons and chat with your mentor', false], ['mentor', 'Mentor', 'Your students — journals, stats and feedback', false], ['plan', 'Planner', 'Tasks, calendar, priorities, goals, focus timer and countdowns', false], ['money', 'Money', 'Income, spending, budgets and analysis — private to you', false], ['habits', 'Habits', 'Daily habits, streaks and how they line up with your trading', false], ['data', 'Data & settings', 'Backup, import, commissions, time zone', false], ['guide', 'Guide', 'How everything works, step by step', false]]
const SHORT = { strat: 'Lab', dash: 'Dash', trades: 'Trades', journal: 'Journal', play: 'Playbook', methods: 'Methods', services: 'Services', an: 'Stats', sim: 'Sim', acc: 'Accounts', ach: 'Wins', share: 'Share', fb: 'Learn', mentor: 'Mentor', plan: 'Plan', money: 'Money', habits: 'Habits', data: 'Settings', guide: 'Guide' }
const RANGES = [['all', 'All time'], ['7', 'Last 7 days'], ['30', 'Last 30 days'], ['90', 'Last 90 days'], ['month', 'This month'], ['ytd', 'Year to date'], ['custom', 'Custom…']]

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
  const j = useJournal()
  const student = !!j.user && !!j.profile && j.role === 'student'
  useEffect(() => student ? startGuard() : undefined, [student])
  if (j.session === undefined) return <Splash text="" />
  if (!j.session || j.recovery) return <AuthScreen auth={j.auth} recovery={j.recovery} />
  if (!j.loaded) return <Splash err={j.status.state === 'error' ? j.status.msg : ''} onRetry={() => location.reload()} onSignOut={j.auth.signOut} />
  return <Workspace j={j} key={j.user.id} />
}

function Workspace({ j }) {
  const student = !!j.user && !!j.profile && j.role === 'student'
  useSpotlight()
  const [tab, setTabS] = useState('dash'), [space, setSpace] = useState('trade'), last = useRef({ trade: 'dash', life: 'plan' })
  const setTab = k => { setTabS(k); if (LIFE_TABS.includes(k)) setSpace('life'); else if (!BOTH.includes(k)) setSpace('trade'); if (!BOTH.includes(k)) last.current[LIFE_TABS.includes(k) ? 'life' : 'trade'] = k }
  const goSpace = sp => { setSpace(sp); setTabS(last.current[sp]) }
  const { trades, setTrades, accounts, setAccounts, days, setDays, certs, setCerts, settings, setSettings } = j
  applyInstruments(settings?.instruments); setSfx(settings?.sfx)
  const cloud = j
  const comments = useComments(j.user.id, j.user.id)
  const L = useLearning()
  const hwOpen = L.submissions.filter(x => x.student_id === j.user.id && (x.status === 'assigned' || x.status === 'revision')).length
  const toCheck = L.submissions.filter(x => x.status === 'submitted' && x.student_id !== j.user.id).length
  const tabs = TABS.filter(t => (t[0] !== 'mentor' || j.role === 'mentor' || j.role === 'admin') && (t[0] !== 'strat' || (j.role === 'admin' && (j.user.email || '').toLowerCase() === LAB_OWNER)))
  const [range, setRange] = useState({ k: 'all', from: '', to: todayStr() })
  useEffect(() => { document.body.classList.toggle('noblur', !!settings.noBlur || settings.cards === 'solid') }, [settings.noBlur, settings.cards])
  useEffect(() => { document.body.dataset.cards = settings.cards || 'clear' }, [settings.cards])
  useEffect(() => { document.body.dataset.font = settings.font || 'geist' }, [settings.font])
  useEffect(() => { setLang(settings.lang || 'en') }, [settings.lang])
  useEffect(() => { if (Array.isArray(j.plans)) syncReminders(j.plans, settings) }, [j.plans, settings.taskMail])
  // migrate name-linked trades to account ids
  useEffect(() => {   // one-time: passed challenges tracked as one account become challenge + separate funded account
    const r = splitPassedAccounts(accounts, trades)
    if (r.changed) { setAccounts(r.accounts); setTrades(r.trades) }
  }, [])
  useEffect(() => {
    if (!accounts.length) return
    if (trades.some(t => !t.accountId && t.account && accounts.some(a => a.name === t.account)))
      setTrades(trades.map(t => t.accountId ? t : { ...t, accountId: accounts.find(a => a.name === t.account)?.id }))
  }, [accounts])
  // one-time: accounts already named "backtest" become backtest accounts
  useEffect(() => {
    if (settings.btMigrated || !accounts.length) return
    const fix = accounts.filter(a => !a.backtest && looksBacktest(a))
    if (fix.length) setAccounts(cur => cur.map(a => !a.backtest && looksBacktest(a) ? { ...a, backtest: true } : a))
    setSettings(s => ({ ...s, btMigrated: true }))
  }, [accounts.length])
  const { live: liveTrades, bt: btAll } = useMemo(() => splitBacktest(trades, accounts), [trades, accounts])
  const inRange = list => {
    if (range.k === 'all') return list
    const now = new Date(); let from = '', to = todayStr()
    if (['7', '30', '90'].includes(range.k)) { const d = new Date(); d.setDate(d.getDate() - +range.k + 1); from = ymd(d) }
    if (range.k === 'month') from = ymd(new Date(now.getFullYear(), now.getMonth(), 1))
    if (range.k === 'ytd') from = ymd(new Date(now.getFullYear(), 0, 1))
    if (range.k === 'custom') { from = range.from; to = range.to || to }
    return list.filter(t => (!from || t.date >= from) && (!to || t.date <= to))
  }
  const btView = useMemo(() => inRange(btAll), [btAll, range])
  const view = useMemo(() => {
    const trades = liveTrades
    if (range.k === 'all') return trades
    const now = new Date(); let from = '', to = todayStr()
    if (['7', '30', '90'].includes(range.k)) { const d = new Date(); d.setDate(d.getDate() - +range.k + 1); from = ymd(d) }
    if (range.k === 'month') from = ymd(new Date(now.getFullYear(), now.getMonth(), 1))
    if (range.k === 'ytd') from = ymd(new Date(now.getFullYear(), 0, 1))
    if (range.k === 'custom') { from = range.from; to = range.to || to }
    return trades.filter(t => (!from || t.date >= from) && (!to || t.date <= to))
  }, [liveTrades, range])
  const s = stats(view), cur = tabs.find(t => t[0] === tab) || tabs[0]
  const spaces = v => <div className={'spaces ' + v} role="tablist" aria-label="Workspace">{[['trade', 'Trading'], ['life', 'Life']].map(([k, l]) => <button key={k} role="tab" aria-selected={space === k} className={space === k ? 'on' : ''} onClick={() => goSpace(k)}>{l}</button>)}</div>
  const shown = tabs.filter(([k]) => BOTH.includes(k) || (space === 'life') === LIFE_TABS.includes(k))
  // allTrades = every live trade (all dates) for stats; the Trades tab gets the full list incl. backtest to edit
  const props = { trades: view, btTrades: btView, btAll, allTrades: liveTrades, setTrades, accounts, setAccounts, days, setDays, settings, setSettings, cloud, comments }
  return (
    <MotionConfig reducedMotion="user"><div className="layout">
      <Backdrop settings={settings} /><div className="grain" /><Music settings={settings} setSettings={setSettings} />
      <aside className="side">
        <div className="brand"><Logo /><span className="wordmark">QTF<em>Journal</em></span></div>
        {spaces('d')}
        {shown.map(([k, l]) => [BOTH.includes(k) && k === 'data' && <div key="sep" className="navsep" />, <button key={k} className={'nav' + (tab === k ? ' on' : '')} onClick={() => setTab(k)}>
          {tab === k && <div className="pill" />}
          <span><Icon d={I[k]} /><em className="full">{l}</em><em className="short">{SHORT[k]}</em>{k === 'fb' && comments.unread + hwOpen > 0 && <i className="navbadge">{comments.unread + hwOpen}</i>}{k === 'mentor' && toCheck > 0 && <i className="navbadge">{toCheck}</i>}</span></button>])}
        <button className="nav syncbtn" style={{ marginTop: 'auto', fontSize: 12 }} onClick={() => setTab('data')} title={cloud.status.msg || ''}>
          <span><i style={{ width: 8, height: 8, borderRadius: 9, flex: 'none', background: { synced: '#4ade80', saving: '#a1a1aa', error: '#f87171', offline: '#a1a1aa' }[cloud.status.state] || '#52525b' }} />
            <span className="syncmail"><b>{({ synced: 'Saved', saving: 'Saving…', error: 'Not saved — retrying', offline: 'Offline — not saved' })[cloud.status.state] || 'Cloud'}</b><small>{cloud.user.email}</small></span></span></button>
        {space === 'trade' && <div className="side-foot" style={{ marginTop: 0 }}>Net P&L{range.k !== 'all' ? ' · filtered' : ''}<b className={s.total >= 0 ? 'pos' : 'neg'}>{money(s.total)}</b>{s.n} {s.n === 1 ? 'trade' : 'trades'} · {s.winrate.toFixed(0)}% win</div>}
      </aside>
      <main className="main">{spaces('m')}
        <div className="head"><div><h1>{cur[1]}</h1><p>{cur[2]}</p></div>
          {cur[3] && <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            {range.k === 'custom' && <><input className="inp" type="date" style={{ width: 150 }} value={range.from} onChange={e => setRange({ ...range, from: e.target.value })} />
              <span style={{ color: 'var(--mut)' }}>→</span><input className="inp" type="date" style={{ width: 150 }} value={range.to} onChange={e => setRange({ ...range, to: e.target.value })} /></>}
            <select className="sel" style={{ width: 'auto' }} value={range.k} onChange={e => setRange({ ...range, k: e.target.value })}>{RANGES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>}
        </div>
        <LegacyBanner email={cloud.user.email} j={j} />
        {<Catch key={tab}><div>
            <div className="app">{['dash', 'trades', 'journal'].includes(tab) && <RiskBar trades={liveTrades} accounts={accounts} settings={settings} goSettings={() => { setSettings(s => ({ ...s, journalView: 'rules' })); setTab('journal') }} />}<Suspense fallback={<div className="card empty">Loading…</div>}>
              {tab === 'dash' && <Dashboard {...props} go={setTab} />}
              {tab === 'trades' && <Trades {...props} allTrades={trades} />}
              {tab === 'journal' && <Journal {...props} />}
              {tab === 'play' && <Playbook {...props} uid={j.user.id} />}
              {tab === 'methods' && <Protected on={student} email={j.user.email} id={j.user.id}><Methods settings={settings} setSettings={setSettings} /></Protected>}
              {tab === 'an' && <Analytics {...props} go={setTab} />}
              {tab === 'strat' && tabs.some(t => t[0] === 'strat') && <Strategies settings={settings} trades={liveTrades} />}
              {tab === 'services' && <Services settings={settings} setSettings={setSettings} setPlans={j.setPlans} role={j.role} />}
              {tab === 'acc' && <Accounts {...props} trades={trades} />}
              {tab === 'ach' && <Achievements certs={certs} setCerts={setCerts} />}
              {tab === 'fb' && <Protected on={student} email={j.user.email} id={j.user.id}><StudentLearn L={L} me={j.user.id} comments={comments} trades={trades} /></Protected>}
              {tab === 'mentor' && <Mentor me={j.user.id} profile={j.profile} />}
              {tab === 'share' && <Share trades={liveTrades} accounts={accounts} certs={certs} settings={settings} setSettings={setSettings} />}
              {tab === 'plan' && <Planner plans={j.plans} setPlans={j.setPlans} settings={settings} setSettings={setSettings} />}
              {tab === 'money' && <Money expenses={j.expenses} setExpenses={j.setExpenses} accounts={accounts} settings={settings} setSettings={setSettings} go={setTab} />}
              {tab === 'habits' && <Habits habits={j.habits} setHabits={j.setHabits} trades={trades} />}
              {tab === 'guide' && <Guide trades={trades} accounts={accounts} days={days} settings={settings} expenses={j.expenses} habits={j.habits} plans={j.plans} go={setTab} />}
              {tab === 'data' && <Data {...props} trades={trades} certs={certs} setCerts={setCerts} />}
            </Suspense></div>
          </div></Catch>}
      </main>
    </div></MotionConfig>)
}
