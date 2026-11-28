import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { FIRMS } from './config'
import { C } from './theme'
import { fadeUp } from './ui'
import { accOf, accountState, money, plain, uid } from './utils'

function Ring({ pct, color }) {
  const r = 40, c = 2 * Math.PI * r, p = Math.max(0, Math.min(1, pct))
  return <div className="ring"><svg width="96" height="96"><circle cx="48" cy="48" r={r} stroke="rgba(255,255,255,.08)" strokeWidth="7" fill="none" />
    <motion.circle cx="48" cy="48" r={r} stroke={color} strokeWidth="7" fill="none" strokeLinecap="round" strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - p) }} transition={{ duration: 1.3, ease: [.16, 1, .3, 1] }} /></svg>
    <div>{Math.round(Math.max(0, pct) * 100)}%</div></div>
}
const DD_TYPES = [['eod', 'Trailing (end of day)'], ['intraday', 'Trailing (intraday)'], ['static', 'Static']]
export default function Accounts({ accounts, setAccounts, trades }) {
  const [edit, setEdit] = useState(null)
  useEffect(() => { const h = e => e.key === 'Escape' && setEdit(null); window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h) }, [])
  const save = a => { setAccounts(accounts.some(x => x.id === a.id) ? accounts.map(x => x.id === a.id ? a : x) : [...accounts, a]); setEdit(null) }
  return (
    <div>
      <div className="toolbar"><button className="btn primary" onClick={() => setEdit({ id: uid(), name: '', firm: FIRMS[0], size: 100000, target: 6000, maxDD: 3000, ddType: 'eod', status: 'Eval' })}>+ Account</button>
        <span className="note">Balance and liquidation level are computed from closed trades. Trailing levels stop at the starting balance — check your firm's exact rule.</span></div>
      {!accounts.length && <div className="card empty">No accounts yet. Add a prop account to track target progress and drawdown.</div>}
      <div className="grid g3">
        {accounts.map((a, i) => { const st = accountState(a, trades.filter(t => accOf(accounts, t)?.id === a.id))
          const col = st.breached ? C.loss : st.used > .8 ? C.loss : st.used > .5 ? C.warn : C.win
          return (
            <motion.div key={a.id} className="card hover" {...fadeUp(i)} onClick={() => setEdit(a)} style={{ cursor: 'pointer' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><b>{a.name}</b><span className="badge" style={st.breached ? { color: C.loss, borderColor: 'rgba(248,113,113,.4)' } : undefined}>{st.breached ? 'Breached' : a.status}</span></div>
              <div style={{ color: C.mut, fontSize: 12 }}>{a.firm} · {plain(a.size)} · {DD_TYPES.find(x => x[0] === (a.ddType || 'eod'))[1]}</div>
              <div style={{ display: 'flex', gap: 16, alignItems: 'center', margin: '14px 0' }}>
                <Ring pct={st.targetPct} color={C.acc} />
                <div><div style={{ color: C.mut, fontSize: 12 }}>Balance</div><b style={{ fontSize: 22 }}>{plain(st.balance)}</b>
                  <div className={st.profit >= 0 ? 'pos' : 'neg'} style={{ fontSize: 13 }}>{money(st.profit)} <span style={{ color: C.mut }}>/ target {plain(a.target)}</span></div>
                  <div style={{ color: C.mut, fontSize: 12 }}>{st.n} trades</div></div></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: C.mut, marginBottom: 6 }}><span>Room to liquidation</span><span style={{ color: col }}>{plain(Math.max(0, st.buffer))} left</span></div>
              <div className="bar"><motion.div initial={{ width: 0 }} animate={{ width: Math.min(100, st.used * 100) + '%' }} transition={{ duration: 1 }} style={{ background: col }} /></div>
              <div style={{ fontSize: 11, color: C.mut, marginTop: 6 }}>Liquidation at {plain(st.threshold)} · max DD {plain(a.maxDD)}</div>
            </motion.div>) })}
      </div>
      <AnimatePresence>{edit && <>
        <motion.div className="drawer-bg" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setEdit(null)} />
        <motion.div className="drawer" initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', damping: 30, stiffness: 300 }}>
          <h2>Account</h2>
          <div className="form">
            <div className="full"><label>Name</label><input className="inp" value={edit.name} onChange={e => setEdit({ ...edit, name: e.target.value })} /></div>
            <div><label>Firm</label><select className="sel" value={edit.firm} onChange={e => setEdit({ ...edit, firm: e.target.value })}>{FIRMS.map(f => <option key={f}>{f}</option>)}</select></div>
            <div><label>Status</label><select className="sel" value={edit.status} onChange={e => setEdit({ ...edit, status: e.target.value })}>{['Eval', 'Funded', 'Failed', 'Passed'].map(f => <option key={f}>{f}</option>)}</select></div>
            {[['size', 'Starting balance $'], ['target', 'Profit target $'], ['maxDD', 'Max drawdown $']].map(([k, l]) => <div key={k}><label>{l}</label><input className="inp" type="number" value={edit[k]} onChange={e => setEdit({ ...edit, [k]: e.target.value })} /></div>)}
            <div><label>Drawdown type</label><select className="sel" value={edit.ddType || 'eod'} onChange={e => setEdit({ ...edit, ddType: e.target.value })}>{DD_TYPES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
          </div>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 20 }}>
            {accounts.some(x => x.id === edit.id) && <button className="btn danger" onClick={() => confirm('Delete this account? Its trades stay in the journal.') && (setAccounts(accounts.filter(x => x.id !== edit.id)), setEdit(null))}>Delete</button>}
            <button className="btn" onClick={() => setEdit(null)}>Cancel</button><button className="btn primary" onClick={() => edit.name && save(edit)}>Save</button></div>
        </motion.div></>}</AnimatePresence>
    </div>)
}
