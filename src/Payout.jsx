import { useState } from 'react'
import { money, plain } from './utils'
import { Info } from './Viz'

// Payout planner for a funded account: are you eligible, how much can you take, and roughly when.
// Firms change their rules often — templates are starting points; edit them to your firm's current terms.
export const TEMPLATES = {
  winning: { label: 'Winning days', minDays: 5, dayMin: 200, minProfit: 0, buffer: 0, consistency: 0, maxPct: 50, cap: 5000, split: 90 },
  consistency: { label: 'Consistency', minDays: 8, dayMin: 50, minProfit: 0, buffer: 2600, consistency: 30, maxPct: 100, cap: 2000, split: 90 },
  buffer: { label: 'Buffer + profit', minDays: 5, dayMin: 0, minProfit: 1000, buffer: 0, consistency: 40, maxPct: 100, cap: 0, split: 80 },
  custom: { label: 'Custom', minDays: 0, dayMin: 0, minProfit: 0, buffer: 0, consistency: 0, maxPct: 100, cap: 0, split: 90 },
}
const FIELDS = [['minDays', 'Min trading days', 'days that count toward a payout'], ['dayMin', 'A day counts from $', 'profit a day needs to count (0 = any traded day)'], ['minProfit', 'Profit needed $', 'profit since last payout before you can request'],
  ['buffer', 'Buffer to keep $', 'profit above starting balance that must stay in the account'], ['consistency', 'Consistency %', 'best day may be at most this % of profit (0 = off)'], ['maxPct', 'Withdraw up to %', 'share of available profit you can take'], ['cap', 'Max per payout $', '0 = no cap'], ['split', 'Your split %', 'what you keep after the firm’s cut']]

export function payoutState(a, mine, st) {
  const R = { ...TEMPLATES.custom, ...(a.payout || {}) }
  const last = (a.events || []).filter(e => e.type === 'payout').map(e => e.date).sort().pop() || ''
  const since = mine.filter(t => !last || t.date > last)
  const byDay = {}; since.forEach(t => { byDay[t.date] = (byDay[t.date] || 0) + (+t.pnl || 0) })
  const days = Object.values(byDay), counted = days.filter(v => R.dayMin ? v >= R.dayMin : true).length
  const profitSince = days.reduce((a, b) => a + b, 0), best = Math.max(0, ...days)
  const above = st.balance - (+a.size || 0)                                // profit currently above the starting balance
  const avail = Math.max(0, above - R.buffer)
  const amount = Math.max(0, Math.min(R.cap || Infinity, avail * R.maxPct / 100))
  const checks = [
    R.minDays > 0 && { k: 'days', ok: counted >= R.minDays, label: R.dayMin ? `${counted} of ${R.minDays} days of $${plain(R.dayMin).replace('$', '')}+` : `${counted} of ${R.minDays} trading days`, left: Math.max(0, R.minDays - counted) },
    R.minProfit > 0 && { k: 'profit', ok: profitSince >= R.minProfit, label: `${money(profitSince)} of ${plain(R.minProfit)} profit since last payout` },
    R.buffer > 0 && { k: 'buffer', ok: above > R.buffer, label: `${plain(Math.max(0, above))} above start · buffer ${plain(R.buffer)}` },
    R.consistency > 0 && { k: 'cons', ok: profitSince > 0 && best / profitSince * 100 <= R.consistency, label: profitSince > 0 ? `best day ${Math.round(best / profitSince * 100)}% of profit (max ${R.consistency}%)` : `best day ≤ ${R.consistency}% of profit` },
    { k: 'amount', ok: amount > 0, label: amount > 0 ? `${plain(amount)} available to request` : 'nothing above the buffer yet' },
  ].filter(Boolean)
  const ok = checks.every(c => c.ok)
  // rough ETA from your pace of counted days since the last payout
  const tradingDays = days.length, rate = tradingDays ? counted / tradingDays : .5
  const daysLeft = checks.find(c => c.k === 'days' && !c.ok)?.left
  const eta = ok ? 0 : daysLeft ? Math.ceil(daysLeft / Math.max(.15, rate)) : null
  return { R, last, checks, ok, amount, net: amount * R.split / 100, eta, set: !!a.payout }
}

export function PayoutPanel({ a, mine, st, onUpdate, readOnly }) {
  const [open, setOpen] = useState(false), P = payoutState(a, mine, st)
  const stop = e => e.stopPropagation()
  const setR = patch => onUpdate({ ...a, payout: { ...P.R, ...patch } })
  if (!P.set && !open) return readOnly ? null : <button className="pay-setup" onClick={e => { stop(e); setOpen(true) }}>Set payout rules → see when you can withdraw</button>
  return <div className="pay" onClick={stop}>
    <div className="pay-h"><b>{P.ok ? 'Payout ready' : 'Next payout'}</b><Info text="Checks your firm's payout conditions against trades since the last payout. Templates are typical setups — edit them to your firm's current rules." />
      <span className="pay-amt">{P.ok ? `${plain(P.amount)} → you get ${plain(P.net)}` : P.eta != null ? `~${P.eta} trading day${P.eta === 1 ? '' : 's'}` : ''}</span></div>
    <ul className="pay-list">{P.checks.map(c => <li key={c.k} className={c.ok ? 'ok' : ''}><i>{c.ok ? '✓' : ''}</i>{c.label}</li>)}</ul>
    {P.last && <div className="note">Last payout {P.last}</div>}
    {!readOnly && <button className="lk-reset" onClick={() => setOpen(!open)}>{open ? 'Close rules' : 'Edit rules'}</button>}
    {open && <div className="pay-rules">
      <div className="board-chips">{Object.entries(TEMPLATES).map(([k, t]) => <button key={k} className="chipbtn" onClick={() => { const { label, ...r } = t; setR(r) }}>{t.label}</button>)}</div>
      <div className="pay-grid">{FIELDS.map(([k, l, hint]) => <label key={k} title={hint}>{l}<input className="inp" inputMode="decimal" value={P.R[k] ?? 0} onChange={e => setR({ [k]: +String(e.target.value).replace(',', '.') || 0 })} aria-label={l} /></label>)}</div>
      <div className="note">Templates are typical setups, not any firm’s official terms — check your firm’s current payout policy and adjust.</div>
    </div>}
  </div>
}
