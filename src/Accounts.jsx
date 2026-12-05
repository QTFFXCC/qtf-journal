import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { FIRMS } from './config'
import { C } from './theme'
import { NumInput } from './ui'
import { accOf, challengeOf, currentState, money, plain, stampNow, todayStr, tradePhase, uid } from './utils'

const tip = { contentStyle: { background: 'rgba(24,24,27,.92)', border: '1px solid rgba(255,255,255,.16)', borderRadius: 10, fontSize: 12 } }
const DD_TYPES = [['eod', 'Trailing (end of day)'], ['intraday', 'Trailing (intraday)'], ['static', 'Static']]
const STATUSES = ['Eval', 'Funded', 'Passed', 'Blown']
const EV = { payout: 'Payout', fee: 'Fee / reset', passed: 'Passed', blown: 'Blown', funded: 'Funded', note: 'Note' }

// ——— account money & lifecycle ———
export const statusOf = a => a.status === 'Failed' ? 'Blown' : (a.status || 'Eval')
const evs = a => a.events || []
export function ledgerOf(a) {
  const rows = []
  if (+a.cost) rows.push({ id: a.id + ':buy', date: a.bought || '', type: 'purchase', amount: -Math.abs(+a.cost), acc: a })
  for (const e of evs(a)) {
    if (e.type === 'payout' && +e.amount) rows.push({ ...e, amount: Math.abs(+e.amount), acc: a })
    else if (e.type === 'fee' && +e.amount) rows.push({ ...e, amount: -Math.abs(+e.amount), acc: a })
  }
  return rows
}
function life(a) {
  const st = statusOf(a), E = evs(a)
  const paid = E.filter(e => e.type === 'payout').reduce((s, e) => s + Math.abs(+e.amount || 0), 0)
  const spent = Math.abs(+a.cost || 0) + E.filter(e => e.type === 'fee').reduce((s, e) => s + Math.abs(+e.amount || 0), 0)
  const blown = st === 'Blown' || E.some(e => e.type === 'blown')
  const blownEv = E.find(e => e.type === 'blown')
  const funded = st === 'Funded' || paid > 0 || E.some(e => e.type === 'funded') || blownEv?.phase === 'Funded'
  const passed = !a.instant && (st === 'Passed' || funded || E.some(e => e.type === 'passed'))
  const evalBlown = blown && !passed && !a.instant  // instant-funded accounts never had an evaluation
  const payouts = E.filter(e => e.type === 'payout').length
  const closed = blownEv?.date || (st === 'Passed' ? E.find(e => e.type === 'passed')?.date : '') || ''
  return { st, paid, spent, net: paid - spent, blown, funded, passed, evalBlown, payouts, closed, active: st === 'Eval' || st === 'Funded' }
}
function summarize(list) {
  const L = list.map(life)
  const sum = k => L.reduce((s, x) => s + x[k], 0)
  const spent = sum('spent'), paid = sum('paid'), payouts = sum('payouts')
  const passed = L.filter(x => x.passed).length, evalBlown = L.filter(x => x.evalBlown).length
  const funded = L.filter(x => x.funded).length, fundedPaid = L.filter(x => x.funded && x.paid > 0).length
  return { n: list.length, spent, paid, net: paid - spent, roi: spent ? (paid - spent) / spent : null, payouts,
    passRate: passed + evalBlown ? passed / (passed + evalBlown) : null, passed, evalBlown,
    blown: L.filter(x => x.blown).length, active: L.filter(x => x.active).length,
    funded, payoutRate: funded ? fundedPaid / funded : null, fundedPaid,
    avgPayout: payouts ? paid / payouts : 0, costPerFunded: funded ? spent / funded : null }
}
const pct = v => v == null ? '—' : Math.round(v * 100) + '%'

function Ring({ pct, color }) {
  const r = 40, c = 2 * Math.PI * r, p = Math.max(0, Math.min(1, pct))
  return <div className="ring"><svg width="96" height="96"><circle cx="48" cy="48" r={r} stroke="rgba(255,255,255,.08)" strokeWidth="7" fill="none" />
    <circle cx="48" cy="48" r={r} stroke={color} strokeWidth="7" fill="none" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - p)} /></svg>
    <div>{Math.round(Math.max(0, pct) * 100)}%</div></div>
}
const Badge = ({ st }) => <span className={'badge st-' + st.toLowerCase()}>{st}</span>

export default function Accounts({ accounts, setAccounts, trades, readOnly, settings, setSettings }) {
  const [buy, setBuy] = useState(false)
  const [edit, setEditS] = useState(null)
  const setEdit = v => !readOnly && setEditS(v)
  const [firm, setFirm] = useState('All')
  const [view, setView] = useState('active')
  useEffect(() => { const h = e => e.key === 'Escape' && setEdit(null); window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h) }, [])
  const upd = a => setAccounts(cur => cur.map(x => x.id === a.id ? a : x))
  const save = a => { setAccounts(accounts.some(x => x.id === a.id) ? accounts.map(x => x.id === a.id ? a : x) : [...accounts, a]); setEdit(null) }

  const firms = useMemo(() => [...new Set(accounts.map(a => a.firm))], [accounts])
  const list = firm === 'All' ? accounts : accounts.filter(a => a.firm === firm)
  const S = summarize(list)
  const active = list.filter(a => life(a).active), history = list.filter(a => !life(a).active)
  const pastChallenges = list.map(a => ({ a, ch: challengeOf(a, trades.filter(t => accOf(accounts, t)?.id === a.id)) })).filter(x => x.ch).sort((x, y) => y.ch.passed.localeCompare(x.ch.passed))
  const ledger = list.flatMap(ledgerOf).sort((a, b) => (b.date || '').localeCompare(a.date || ''))
  const flow = useMemo(() => {
    let p = 0, s = 0
    return [...ledger].filter(r => r.date).sort((a, b) => a.date.localeCompare(b.date)).map(r => {
      if (r.amount > 0) p += r.amount; else s -= r.amount
      return { date: r.date, Payouts: p, Spent: s, Net: p - s }
    })
  }, [ledger])
  const byFirm = firms.map(f => ({ f, ...summarize(accounts.filter(a => a.firm === f)) })).sort((a, b) => b.net - a.net)

  const kpis = [
    ['Net', money(S.net), S.net >= 0 ? 'pos' : 'neg', S.roi == null ? 'no costs logged' : `ROI ${pct(S.roi)}`],
    ['Payouts', plain(S.paid), 'pos', `${S.payouts} payouts · avg ${plain(S.avgPayout)}`],
    ['Spent', plain(S.spent), 'neg', `${S.n} accounts bought`],
    ['Pass rate', pct(S.passRate), '', `${S.passed} passed · ${S.evalBlown} blown in eval`],
    ['Funded → paid', pct(S.payoutRate), '', `${S.fundedPaid} of ${S.funded} funded got paid`],
    ['Cost per funded', S.costPerFunded == null ? '—' : plain(S.costPerFunded), '', `${S.active} active · ${S.blown} blown`],
  ]

  return (
    <div>
      <div className="toolbar">
        {!readOnly && <button className="btn primary" onClick={() => setBuy(true)}>+ Buy accounts</button>}
        <div className="seg">{['All', ...firms].map(f => <button key={f} className={firm === f ? 'on' : ''} onClick={() => setFirm(f)}>{f}</button>)}</div>
      </div>

      <div className="grid g6 kpis">{kpis.map(([l, v, c, sub]) => <div key={l} className="card tile"><small>{l}</small><b className={c}>{v}</b><div><span>{sub}</span></div></div>)}</div>

      {(flow.length > 1 || byFirm.length > 0) && <div className="grid g2" style={{ marginTop: 14 }}>
        <div className="card"><h3>Cash flow</h3>
          {flow.length > 1 ? <ResponsiveContainer width="100%" height={220}><LineChart data={flow} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid stroke={C.grid} vertical={false} /><XAxis dataKey="date" stroke={C.axis} fontSize={11} tickLine={false} minTickGap={40} />
            <YAxis stroke={C.axis} fontSize={11} tickLine={false} width={56} tickFormatter={v => '$' + (Math.abs(v) >= 1000 ? (v / 1000).toFixed(1) + 'k' : v)} />
            <Tooltip {...tip} formatter={v => money(v)} />
            <Line dataKey="Payouts" stroke={C.win} dot={false} strokeWidth={1.6} isAnimationActive={false} />
            <Line dataKey="Spent" stroke={C.loss} dot={false} strokeWidth={1.6} isAnimationActive={false} />
            <Line dataKey="Net" stroke="#fff" dot={false} strokeWidth={2.2} isAnimationActive={false} />
          </LineChart></ResponsiveContainer> : <div className="note">Log purchase costs and payouts with dates to see the curve.</div>}
        </div>
        <div className="card"><h3>By firm</h3>
          <div style={{ overflowX: 'auto' }}><table><thead><tr><th>Firm</th><th>Accts</th><th>Pass</th><th>Spent</th><th>Paid</th><th>Net</th><th>ROI</th></tr></thead>
            <tbody>{byFirm.map(r => <tr key={r.f} onClick={() => setFirm(r.f)} style={{ cursor: 'pointer' }}><td><b>{r.f}</b></td><td>{r.n}</td><td>{pct(r.passRate)}</td>
              <td className="neg">{plain(r.spent)}</td><td className="pos">{plain(r.paid)}</td><td className={r.net >= 0 ? 'pos' : 'neg'}>{money(r.net)}</td><td>{pct(r.roi)}</td></tr>)}</tbody></table></div>
        </div>
      </div>}

      <div className="seg" style={{ margin: '18px 0 12px' }}>
        {[['active', `Active · ${active.length}`], ['history', `History · ${history.length + pastChallenges.length}`], ['ledger', `Payouts & purchases · ${ledger.length}`]].map(([k, l]) =>
          <button key={k} className={view === k ? 'on' : ''} onClick={() => setView(k)}>{l}</button>)}
      </div>

      {view === 'active' && <>
        {!active.length && <div className="card empty">No active accounts. Add a prop account to track target progress and drawdown.</div>}
        <div className="grid g3">
          {active.map(a => { const mine = trades.filter(t => accOf(accounts, t)?.id === a.id), st = currentState(a, mine), L = life(a), ch = challengeOf(a, mine)
            const col = st.breached ? C.loss : st.used > .8 ? C.loss : st.used > .5 ? C.warn : C.win
            return (
              <div key={a.id} className="card hover" onClick={() => setEdit(a)} style={{ cursor: 'pointer' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><b>{a.name}</b>{st.breached ? <span className="badge st-blown">Breached</span> : <Badge st={L.st} />}</div>
                <div style={{ color: C.mut, fontSize: 12 }}>{a.firm} · {plain(a.size)} · {DD_TYPES.find(x => x[0] === (a.ddType || 'eod'))[1]}</div>
                <div style={{ display: 'flex', gap: 16, alignItems: 'center', margin: '14px 0' }}>
                  {st.phase === 'Eval' ? <Ring pct={st.targetPct} color={C.acc} /> : <div className="phase-f"><small>Funded</small><b>{st.n}</b><span>trades</span></div>}
                  <div><div style={{ color: C.mut, fontSize: 12 }}>{st.phase === 'Funded' ? 'Funded balance' : 'Challenge balance'}</div><b style={{ fontSize: 22 }}>{plain(st.balance)}</b>
                    {st.phase === 'Eval' ? <div className={st.profit >= 0 ? 'pos' : 'neg'} style={{ fontSize: 13 }}>{money(st.profit)} <span style={{ color: C.mut }}>/ target {plain(a.target)}</span></div>
                      : <div style={{ fontSize: 13 }}><span className={st.traded >= 0 ? 'pos' : 'neg'}>{money(st.traded)}</span> <span style={{ color: C.mut }}>traded{st.withdrawn ? ` · ${plain(st.withdrawn)} paid out` : ''}</span></div>}
                    <div style={{ color: C.mut, fontSize: 12 }}>{st.phase === 'Eval' ? `${st.n} trades` : 'since funded'}</div></div></div>
                {ch && <div className="chline">✓ Challenge passed {ch.passed} · <b className={ch.pnl >= 0 ? 'pos' : 'neg'}>{money(ch.pnl)}</b> · {ch.n} trades · {ch.tradingDays} trading days</div>}
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: C.mut, marginBottom: 6 }}><span>Room to liquidation</span><span style={{ color: col }}>{plain(Math.max(0, st.buffer))} left</span></div>
                <div className="bar"><div style={{ width: Math.min(100, st.used * 100) + '%', background: col }} /></div>
                <div className="accmoney"><span>Spent <b className="neg">{plain(L.spent)}</b></span><span>Paid <b className="pos">{plain(L.paid)}</b></span><span>Net <b className={L.net >= 0 ? 'pos' : 'neg'}>{money(L.net)}</b></span></div>
                {!readOnly && <QuickActions a={a} onUpdate={upd} memory={settings?.accMemory || {}} remember={(k, v) => setSettings?.(s => ({ ...s, accMemory: { ...(s.accMemory || {}), [k]: { ...(s.accMemory?.[k] || {}), ...v } } }))} />}
              </div>) })}
        </div></>}

      {view === 'history' && (history.length + pastChallenges.length ? <div className="card" style={{ padding: 0, overflowX: 'auto' }}><table>
        <thead><tr><th>Account</th><th>Phase</th><th>Firm</th><th>Size</th><th>Status</th><th>Bought</th><th>Closed</th><th>Trades</th><th>Trading P&L</th><th>Spent</th><th>Paid</th><th>Net</th></tr></thead>
        <tbody>{pastChallenges.map(({ a, ch }) => <tr key={a.id + ':ch'} onClick={() => setEdit(a)} style={{ cursor: 'pointer' }}>
          <td><b>{a.name}</b></td><td><span className="badge">Challenge</span></td><td>{a.firm}</td><td>{plain(a.size)}</td><td><Badge st="Passed" /></td><td>{a.bought || '—'}</td><td>{ch.passed}</td>
          <td>{ch.n}</td><td className={ch.pnl >= 0 ? 'pos' : 'neg'}>{money(ch.pnl)}</td><td colSpan={3} className="note">{ch.days ? `passed in ${ch.days} days · ${ch.tradingDays} trading days` : ''}{life(a).active ? ' · now funded' : ''}</td></tr>)}
          {history.map(a => { const L = life(a), mine = trades.filter(t => accOf(accounts, t)?.id === a.id)
            const ph = a.instant || challengeOf(a, mine) ? 'Funded' : 'Eval'          // the phase this account ended in
            const tp = mine.filter(t => tradePhase(a, t) === ph), pl = tp.reduce((s, t) => s + (+t.pnl || 0), 0)
            return <tr key={a.id} onClick={() => setEdit(a)} style={{ cursor: 'pointer' }}>
          <td><b>{a.name}</b></td><td><span className="badge">{ph === 'Eval' ? 'Challenge' : 'Funded'}</span></td><td>{a.firm}</td><td>{plain(a.size)}</td><td><Badge st={L.st} /></td><td>{a.bought || '—'}</td><td>{L.closed || '—'}</td><td>{tp.length}</td><td className={pl >= 0 ? 'pos' : 'neg'}>{money(pl)}</td>
          <td className="neg">{plain(L.spent)}</td><td className="pos">{plain(L.paid)}</td><td className={L.net >= 0 ? 'pos' : 'neg'}>{money(L.net)}</td></tr> })}</tbody></table></div>
        : <div className="card empty">Passed and blown accounts land here. Mark an account as Passed or Blown in its history.</div>)}

      {view === 'ledger' && (ledger.length ? <div className="card" style={{ padding: 0, overflowX: 'auto' }}><table>
        <thead><tr><th>Date</th><th>Type</th><th>Account</th><th>Firm</th><th>Note</th><th style={{ textAlign: 'right' }}>Amount</th></tr></thead>
        <tbody>{ledger.map(r => <tr key={r.id} onClick={() => setEdit(r.acc)} style={{ cursor: 'pointer' }}>
          <td>{r.date || '—'}</td><td><span className={'badge ev-' + r.type}>{r.type === 'purchase' ? 'Purchase' : EV[r.type]}</span></td><td>{r.acc.name}</td><td>{r.acc.firm}</td>
          <td className="note">{r.note || ''}</td><td style={{ textAlign: 'right' }} className={r.amount >= 0 ? 'pos' : 'neg'}><b>{money(r.amount)}</b></td></tr>)}</tbody></table></div>
        : <div className="card empty">No purchases or payouts yet. Set a purchase cost on an account and log payouts in its history.</div>)}

      <AnimatePresence>{buy && <>
        <motion.div className="drawer-bg" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { duration: .3 } }} exit={{ opacity: 0, transition: { duration: .2 } }} onClick={() => setBuy(false)} />
        <motion.div className="drawer" initial={{ transform: 'translateX(105%)' }} animate={{ transform: 'translateX(0%)', transition: { duration: .4, ease: [.32, .72, 0, 1] } }} exit={{ transform: 'translateX(105%)', transition: { duration: .25, ease: [.23, 1, .32, 1] } }}>
          <QuickBuy accounts={accounts} memory={settings?.accMemory || {}} onClose={() => setBuy(false)}
            onAdvanced={() => { setBuy(false); setEdit({ id: uid(), name: '', firm: FIRMS[0], size: 50000, target: 3000, maxDD: 2000, ddType: 'eod', status: 'Eval', cost: '', bought: todayStr(), events: [] }) }}
            onAdd={(list, mem) => { setAccounts(cur => [...cur, ...list]); setSettings?.(s => ({ ...s, accMemory: { ...(s.accMemory || {}), ...mem } })); setBuy(false); setView('active') }} />
        </motion.div></>}</AnimatePresence>
      <AnimatePresence>{edit && <>
        <motion.div className="drawer-bg" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { duration: .3 } }} exit={{ opacity: 0, transition: { duration: .2 } }} onClick={() => setEditS(null)} />
        <motion.div className="drawer" initial={{ transform: 'translateX(105%)' }} animate={{ transform: 'translateX(0%)', transition: { duration: .4, ease: [.32, .72, 0, 1] } }} exit={{ transform: 'translateX(105%)', transition: { duration: .25, ease: [.23, 1, .32, 1] } }}>
          <AccountForm edit={edit} setEdit={setEditS} isOld={accounts.some(x => x.id === edit.id)} onSave={save}
            onDelete={() => confirm('Delete this account? Its trades stay in the journal.') && (setAccounts(accounts.filter(x => x.id !== edit.id)), setEdit(null))} />
        </motion.div></>}</AnimatePresence>
    </div>)
}

function AccountForm({ edit, setEdit, isOld, onSave, onDelete }) {
  const set = (k, v) => setEdit(e => ({ ...e, [k]: v }))
  const [ev, setEv] = useState({ type: 'payout', date: todayStr(), amount: '', note: '' })
  const E = [...evs(edit)].sort((a, b) => (b.date || '').localeCompare(a.date || ''))
  const L = life(edit)
  const add = (e = ev) => {
    if ((e.type === 'payout' || e.type === 'fee') && !(+e.amount)) return
    const row = { ...e, id: uid(), amount: e.amount === '' ? '' : Math.abs(+e.amount), ...(e.date === todayStr() ? { at: stampNow() } : {}) }
    if (e.type === 'blown') row.phase = statusOf(edit)
    const status = { passed: 'Passed', blown: 'Blown', funded: 'Funded' }[e.type]
    setEdit(x => ({ ...x, events: [...evs(x), row], ...(status ? { status } : {}) }))
    setEv(v => ({ ...v, amount: '', note: '' }))
  }
  const quick = type => add({ type, date: todayStr(), amount: '', note: '' })
  return <>
    <h2>Account</h2>
    <div className="form">
      <div className="full"><label>Name</label><input className="inp" value={edit.name} onChange={e => set('name', e.target.value)} /></div>
      <div><label>Firm</label><input className="inp" list="firms" value={edit.firm} onChange={e => set('firm', e.target.value)} /><datalist id="firms">{FIRMS.map(f => <option key={f} value={f} />)}</datalist></div>
      <div><label>Status</label><select className="sel" value={statusOf(edit)} onChange={e => set('status', e.target.value)}>{STATUSES.map(f => <option key={f}>{f}</option>)}</select></div>
      <div><label>Purchase cost $</label><NumInput className="inp" value={edit.cost} onChange={v => set('cost', v)} /></div>
      <div><label>Bought on</label><input className="inp" type="date" value={edit.bought || ''} onChange={e => set('bought', e.target.value)} /></div>
      {[['size', 'Starting balance $'], ['target', 'Profit target $'], ['maxDD', 'Max drawdown $']].map(([k, l]) => <div key={k}><label>{l}</label><NumInput className="inp" value={edit[k]} onChange={v => set(k, v)} /></div>)}
      <div><label>Drawdown type</label><select className="sel" value={edit.ddType || 'eod'} onChange={e => set('ddType', e.target.value)}>{DD_TYPES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
    </div>

    <div className="acc-sum"><div><small>Spent</small><b className="neg">{plain(L.spent)}</b></div><div><small>Paid out</small><b className="pos">{plain(L.paid)}</b></div><div><small>Net</small><b className={L.net >= 0 ? 'pos' : 'neg'}>{money(L.net)}</b></div><div><small>Payouts</small><b>{L.payouts}</b></div></div>

    <h3 style={{ margin: '18px 0 8px' }}>History</h3>
    <div className="quick">
      {statusOf(edit) === 'Eval' && <button className="btn sm" onClick={() => quick('passed')}>✓ Mark passed</button>}
      {statusOf(edit) !== 'Funded' && statusOf(edit) !== 'Blown' && <button className="btn sm" onClick={() => quick('funded')}>Mark funded</button>}
      {statusOf(edit) !== 'Blown' && <button className="btn sm danger" onClick={() => quick('blown')}>✕ Mark blown</button>}
    </div>
    <div className="evadd">
      <select className="sel" value={ev.type} onChange={e => setEv({ ...ev, type: e.target.value })}>{['payout', 'fee', 'note'].map(k => <option key={k} value={k}>{EV[k]}</option>)}</select>
      <input className="inp" type="date" value={ev.date} onChange={e => setEv({ ...ev, date: e.target.value })} />
      {ev.type !== 'note' && <NumInput className="inp" placeholder="Amount $" value={ev.amount} onChange={v => setEv({ ...ev, amount: v })} />}
      <input className="inp" placeholder="Note" value={ev.note} onChange={e => setEv({ ...ev, note: e.target.value })} onKeyDown={e => e.key === 'Enter' && add()} />
      <button className="btn primary sm" onClick={() => add()}>Add</button>
    </div>
    <div className="evlist">
      {+edit.cost > 0 && <div className="evrow"><span className="badge ev-purchase">Purchase</span><span>{edit.bought || '—'}</span><span className="note" /><b className="neg">{money(-Math.abs(+edit.cost))}</b><i /></div>}
      {E.map(e => <div key={e.id} className="evrow"><span className={'badge ev-' + e.type}>{EV[e.type]}{e.phase ? ` (${e.phase})` : ''}</span>
        {e.type === 'passed' ? <input className="inp evtime" type="datetime-local" title="When the challenge was passed — trades before this count as challenge" value={e.at || e.date + 'T23:59'}
          onChange={ev => ev.target.value && setEdit(x => ({ ...x, events: evs(x).map(y => y.id === e.id ? { ...y, at: ev.target.value, date: ev.target.value.slice(0, 10) } : y) }))} /> : <span>{e.date}</span>}<span className="note">{e.note}</span>
        <b className={e.type === 'payout' ? 'pos' : e.type === 'fee' ? 'neg' : ''}>{e.type === 'payout' ? money(+e.amount) : e.type === 'fee' ? money(-e.amount) : ''}</b>
        <button className="x" title="Remove" onClick={() => setEdit(x => ({ ...x, events: evs(x).filter(y => y.id !== e.id) }))}>×</button></div>)}
      {!E.length && !(+edit.cost) && <div className="note">Nothing logged yet — add the purchase cost above, then payouts, resets and the pass/blow date here.</div>}
    </div>

    <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 20 }}>
      {isOld && <button className="btn danger" onClick={onDelete}>Delete</button>}
      <button className="btn" onClick={() => setEdit(null)}>Cancel</button><button className="btn primary" onClick={() => edit.name && onSave(edit)}>Save</button></div>
  </>
}

// ——— fast purchase: firm → size → how many → price. Rules come from what you used last time. ———
const SIZES = [25000, 50000, 100000, 150000, 300000]
const k$ = v => v >= 1000 ? v / 1000 + 'K' : String(v)
function rulesFor(firm, size, accounts, memory) {
  const m = memory[firm + '|' + size]; if (m) return m
  const last = [...accounts].reverse().find(a => a.firm === firm && +a.size === size)
  if (last) return { target: last.target, maxDD: last.maxDD, ddType: last.ddType || 'eod', cost: last.cost || '' }
  return { target: Math.round(size * 0.06), maxDD: Math.round(size * 0.04), ddType: 'eod', cost: '', guessed: true }
}
function QuickBuy({ accounts, memory, onAdd, onClose, onAdvanced }) {
  const recentFirms = [...new Set([...accounts].reverse().map(a => a.firm).filter(Boolean))]
  const firms = [...new Set([...recentFirms, ...FIRMS.filter(f => f !== 'Personal')])]
  const [firm, setFirm] = useState(recentFirms[0] || firms[0])
  const lastSize = +([...accounts].reverse().find(a => a.firm === firm)?.size || 50000)
  const [size, setSize] = useState(lastSize)
  const [phase, setPhase] = useState('Eval')
  const [qty, setQty] = useState(1)
  const base = rulesFor(firm, size, accounts, memory)
  const [r, setR] = useState(base), [price, setPrice] = useState(base.cost)
  const [date, setDate] = useState(todayStr()), [more, setMore] = useState(false), [other, setOther] = useState('')
  useEffect(() => { const b = rulesFor(firm, size, accounts, memory); setR(b); setPrice(b.cost) }, [firm, size])
  useEffect(() => { setSize(+([...accounts].reverse().find(a => a.firm === firm)?.size || size)) }, [firm])
  const n = accounts.filter(a => a.firm === firm && +a.size === size).length
  const total = (+price || 0) * qty
  const go = () => {
    const list = Array.from({ length: qty }, (_, i) => ({ id: uid(), name: `${firm} ${k$(size)} #${n + i + 1}`, firm, size, target: +r.target, maxDD: +r.maxDD, ddType: r.ddType,
      status: phase, instant: phase === 'Funded' || undefined, cost: +price || '', bought: date, events: [] }))
    onAdd(list, { [firm + '|' + size]: { target: +r.target, maxDD: +r.maxDD, ddType: r.ddType, cost: +price || '' } })
  }
  return <div className="qbuy" onKeyDown={e => e.key === 'Enter' && e.target.tagName !== 'BUTTON' && go()}>
    <h2>Buy accounts</h2>
    <label>Firm</label>
    <div className="chips-row">{firms.map(f => <button key={f} className={'pick' + (firm === f ? ' on' : '')} onClick={() => setFirm(f)}>{f}</button>)}
      <input className="inp pick-in" placeholder="Other firm…" value={other} onChange={e => setOther(e.target.value)} onBlur={() => other.trim() && setFirm(other.trim())} /></div>
    <label>Size</label>
    <div className="chips-row">{SIZES.map(v => <button key={v} className={'pick' + (size === v ? ' on' : '')} onClick={() => setSize(v)}>{k$(v)}</button>)}</div>
    <div className="qb-row">
      <div><label>Type</label><div className="chips-row">{[['Eval', 'Evaluation'], ['Funded', 'Instant funded']].map(([v, l]) => <button key={v} className={'pick' + (phase === v ? ' on' : '')} onClick={() => setPhase(v)}>{l}</button>)}</div></div>
      <div><label>How many</label><div className="stepper"><button onClick={() => setQty(q => Math.max(1, q - 1))}>−</button><b>{qty}</b><button onClick={() => setQty(q => Math.min(20, q + 1))}>+</button></div></div>
    </div>
    <div className="qb-row">
      <div><label>Price per account $</label><NumInput className="inp big-in" autoFocus placeholder="e.g. 49" value={price} onChange={setPrice} /></div>
      <div><label>Bought</label><div className="chips-row">
        <button className={'pick' + (date === todayStr() ? ' on' : '')} onClick={() => setDate(todayStr())}>Today</button>
        <input className="inp" type="date" style={{ width: 150 }} value={date} onChange={e => setDate(e.target.value)} /></div></div>
    </div>
    <button className="qb-rules" onClick={() => setMore(m => !m)}>
      <span>Target <b>{plain(+r.target)}</b> · Max DD <b>{plain(+r.maxDD)}</b> · {DD_TYPES.find(x => x[0] === r.ddType)?.[1]}</span>
      <em>{r.guessed ? 'estimated — check' : 'from your last ' + firm + ' ' + k$(size)} {more ? '▴' : '▾'}</em></button>
    {more && <div className="form" style={{ marginTop: 8 }}>
      <div><label>Profit target $</label><NumInput className="inp" value={r.target} onChange={v => setR({ ...r, target: v, guessed: false })} /></div>
      <div><label>Max drawdown $</label><NumInput className="inp" value={r.maxDD} onChange={v => setR({ ...r, maxDD: v, guessed: false })} /></div>
      <div className="full"><label>Drawdown type</label><div className="chips-row">{DD_TYPES.map(([k, l]) => <button key={k} className={'pick' + (r.ddType === k ? ' on' : '')} onClick={() => setR({ ...r, ddType: k, guessed: false })}>{l}</button>)}</div></div>
    </div>}
    <div className="qb-names note">Will be named {Array.from({ length: Math.min(qty, 3) }, (_, i) => `${firm} ${k$(size)} #${n + i + 1}`).join(', ')}{qty > 3 ? ` … #${n + qty}` : ''}</div>
    <button className="btn primary qb-go" onClick={go}>Add {qty} account{qty > 1 ? 's' : ''}{total ? ` · ${plain(total)}` : ''}</button>
    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 10 }}>
      <button className="linkbtn" onClick={onAdvanced}>Full form</button><button className="linkbtn" onClick={onClose}>Cancel</button></div>
  </div>
}

// one-tap lifecycle on the account card: payout, reset fee, passed, blown
function QuickActions({ a, onUpdate, memory = {}, remember }) {
  const key = a.firm + '|' + a.size
  const [mode, setMode] = useState(null), [amt, setAmt] = useState('')
  const st = statusOf(a)
  const ev = (type, amount = '', note = '') => ({ id: uid(), type, date: todayStr(), at: stampNow(), amount, note, ...(type === 'blown' ? { phase: st } : {}) })
  const add = (events, status) => onUpdate({ ...a, events: [...(a.events || []), ...events], ...(status ? { status } : {}) })
  const commit = () => {
    if (mode === 'pass') {            // passed → funded, with or without an activation fee
      const fee = Math.abs(+amt || 0)
      add([ev('passed'), ...(fee ? [ev('fee', fee, 'Activation fee')] : [])], 'Funded')
      remember?.(key, { activation: fee }); setMode(null); setAmt(''); return
    }
    if (+amt > 0) { add([ev(mode, Math.abs(+amt))]); setMode(null); setAmt('') }
  }
  const stop = e => e.stopPropagation()
  if (mode === 'pass') return <div className="qa qa-pass" onClick={stop}>
    <div className="qa-q">Activation fee to get funded?</div>
    <button className="btn sm" onClick={() => { add([ev('passed')], 'Funded'); remember?.(key, { activation: 0 }); setMode(null) }}>No fee</button>
    <NumInput className="inp" autoFocus placeholder="Fee $" value={amt} onChange={setAmt} onKeyDown={e => { if (e.key === 'Enter') commit(); if (e.key === 'Escape') setMode(null) }} />
    <button className="btn primary sm" disabled={!(+amt > 0)} onClick={commit}>Save</button><button className="btn sm" onClick={() => setMode(null)}>✕</button></div>
  if (mode) return <div className="qa" onClick={stop}>
    <NumInput className="inp" autoFocus placeholder={mode === 'payout' ? 'Payout $' : 'Fee $'} value={amt} onChange={setAmt} onKeyDown={e => { if (e.key === 'Enter') commit(); if (e.key === 'Escape') setMode(null) }} />
    <button className="btn primary sm" onClick={commit}>Save</button><button className="btn sm" onClick={() => setMode(null)}>✕</button></div>
  return <div className="qa" onClick={stop}>
    {st === 'Funded' && <button className="btn sm" onClick={() => setMode('payout')}>+ Payout</button>}
    {st === 'Eval' && <button className="btn sm" onClick={() => { setAmt(+memory[key]?.activation ? memory[key].activation : ''); setMode('pass') }}>✓ Passed → funded</button>}
    <button className="btn sm" onClick={() => setMode('fee')}>+ Reset / fee</button>
    <button className="btn sm danger" onClick={() => confirm(`Mark ${a.name} as blown?`) && add([ev('blown')], 'Blown')}>Blown</button></div>
}
