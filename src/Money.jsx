import { useMemo, useRef, useState } from 'react'
import { MONTHS, todayStr, uid, ymd } from './utils'
import { Info, StippleBars, VHead } from './Viz'

// Money: everyday income and spending, monthly budgets and recurring bills. Private — mentors never see it.
export const EXP_CATS = ['Food', 'Transport', 'Home', 'Bills', 'Health', 'Shopping', 'Fun', 'Education', 'Family', 'Trading', 'Other']
export const INC_CATS = ['Payouts', 'Trading', 'Salary', 'Coaching', 'Gift', 'Other']
const CURRENCIES = [['$', 'USD $'], ['so\'m', 'UZS so\'m'], ['€', 'EUR €'], ['₽', 'RUB ₽'], ['RM', 'MYR RM'], ['£', 'GBP £']]

export const fmtCur = (n, cur = '$', sign = false) => {
  const a = Math.abs(n).toLocaleString('en-US', { maximumFractionDigits: cur === "so'm" ? 0 : 2 })
  const s = sign ? (n < 0 ? '−' : n > 0 ? '+' : '') : n < 0 ? '−' : ''
  return cur.length > 1 && cur !== 'RM' ? `${s}${a} ${cur}` : `${s}${cur}${a}`
}

export default function Money({ expenses = [], setExpenses, settings, setSettings }) {
  const M = settings.money || {}, cur = M.currency || '$'
  const setM = patch => setSettings(s => ({ ...s, money: { ...(s.money || {}), ...patch } }))
  const now = new Date(), [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() })
  const key = `${ym.y}-${String(ym.m + 1).padStart(2, '0')}`
  const go = d => setYm(({ y, m }) => { const n = new Date(y, m + d, 1); return { y: n.getFullYear(), m: n.getMonth() } })
  const [f, setF] = useState({ type: 'expense', amount: '', cat: 'Food', note: '', date: todayStr() })
  const amt = useRef()
  const cats = f.type === 'expense' ? EXP_CATS : INC_CATS
  const add = e => {
    e?.preventDefault(); const a = Math.abs(parseFloat(String(f.amount).replace(',', '.'))); if (!a) { amt.current?.focus(); return }
    setExpenses(l => [{ id: uid(), date: f.date, type: f.type, amount: a, cat: f.cat, note: f.note.trim() }, ...l])
    setF(x => ({ ...x, amount: '', note: '' })); amt.current?.focus()
  }
  const del = id => setExpenses(l => l.filter(x => x.id !== id))

  const month = useMemo(() => expenses.filter(x => x.date?.startsWith(key)).sort((a, b) => b.date.localeCompare(a.date)), [expenses, key])
  const inc = month.filter(x => x.type === 'income').reduce((a, x) => a + x.amount, 0)
  const exp = month.filter(x => x.type === 'expense').reduce((a, x) => a + x.amount, 0)
  const byCat = EXP_CATS.map(c => ({ name: c, v: month.filter(x => x.type === 'expense' && x.cat === c).reduce((a, x) => a + x.amount, 0) })).filter(c => c.v || (M.budgets || {})[c.name])
  const dim = new Date(ym.y, ym.m + 1, 0).getDate()
  const daily = Array.from({ length: dim }, (_, i) => { const d = `${key}-${String(i + 1).padStart(2, '0')}`; const v = month.filter(x => x.date === d && x.type === 'expense').reduce((a, x) => a + x.amount, 0); return { name: String(i + 1), pnl: v, n: v } })
  const budgets = M.budgets || {}, totalBudget = Object.values(budgets).reduce((a, v) => a + (+v || 0), 0)
  const isNow = ym.y === now.getFullYear() && ym.m === now.getMonth(), dayN = isNow ? now.getDate() : dim
  const pace = exp / Math.max(1, dayN) * dim
  const groups = useMemo(() => { const g = {}; month.forEach(x => (g[x.date] ||= []).push(x)); return Object.entries(g) }, [month])

  // recurring bills: tick them off for this month
  const rec = M.recurring || [], [nr, setNr] = useState({ name: '', amount: '', cat: 'Bills' })
  const paidThisMonth = r => month.some(x => x.recId === r.id)
  const payRec = r => setExpenses(l => [{ id: uid(), date: isNow ? todayStr() : `${key}-${String(Math.min(r.day || 1, dim)).padStart(2, '0')}`, type: 'expense', amount: +r.amount, cat: r.cat, note: r.name, recId: r.id }, ...l])

  return <div className="money">
    <form className="card qadd" onSubmit={add}>
      <div className="seg">{[['expense', 'Expense'], ['income', 'Income']].map(([v, l]) => <button type="button" key={v} className={f.type === v ? 'on' : ''} onClick={() => setF(x => ({ ...x, type: v, cat: v === 'expense' ? 'Food' : 'Payouts' }))}>{l}</button>)}</div>
      <input ref={amt} className="inp qamt" inputMode="decimal" placeholder={`Amount, ${cur}`} value={f.amount} onChange={e => setF(x => ({ ...x, amount: e.target.value }))} aria-label="Amount" autoFocus />
      <div className="qcats">{cats.map(c => <button type="button" key={c} className={'chipbtn' + (f.cat === c ? ' on' : '')} onClick={() => setF(x => ({ ...x, cat: c }))}>{c}</button>)}</div>
      <input className="inp" placeholder="Note (optional)" value={f.note} onChange={e => setF(x => ({ ...x, note: e.target.value }))} aria-label="Note" />
      <input className="inp qdate" type="date" value={f.date} onChange={e => setF(x => ({ ...x, date: e.target.value }))} aria-label="Date" />
      <button className="btn primary" type="submit">Add</button>
    </form>

    <div className="mhead"><button className="btn sm" aria-label="Previous month" onClick={() => go(-1)}>←</button><b>{MONTHS[ym.m]} {ym.y}</b><button className="btn sm" aria-label="Next month" onClick={() => go(1)}>→</button>
      <select className="sel vsel" value={cur} onChange={e => setM({ currency: e.target.value })} aria-label="Currency">{CURRENCIES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>

    <div className="card kstrip">
      <div className="kc kbig"><small>Left this month<Info text="Income minus expenses for the month." /></small><b>{fmtCur(inc - exp, cur, true)}</b><span>{month.length} entries</span></div>
      <div className="kc"><small>Income</small><b>{fmtCur(inc, cur)}</b><span>{month.filter(x => x.type === 'income').length} entries</span></div>
      <div className="kc"><small>Spent</small><b>{fmtCur(exp, cur)}</b><span>{fmtCur(exp / Math.max(1, dayN), cur)} a day</span></div>
      <div className="kc"><small>Savings rate<Info text="Share of this month's income you kept. 20%+ is a healthy habit." /></small><b>{inc ? Math.round((inc - exp) / inc * 100) + '%' : '—'}</b><span>of income kept</span></div>
      <div className="kc"><small>Month pace<Info text="What you'll have spent by month end if you keep spending at today's daily average." /></small><b className={totalBudget && pace > totalBudget ? 'danger' : ''}>{fmtCur(pace, cur)}</b>
        <span>{totalBudget ? `budget ${fmtCur(totalBudget, cur)}` : 'set budgets below'}</span>{totalBudget > 0 && <i className="kbar"><i style={{ width: Math.min(100, exp / totalBudget * 100) + '%' }} /></i>}</div>
    </div>

    <div className="grid g21 mt">
      <div className="card vcard"><VHead title="Daily spending" info="How much you spent each day this month." right={fmtCur(exp, cur)} />
        <StippleBars data={daily} height={220} best={false} fmt={v => fmtCur(v, cur)} /></div>
      <div className="card vcard"><VHead title="Budgets" info="Set a monthly limit per category. The bar fills as you spend; it turns red past the limit." />
        <div className="budgets">{EXP_CATS.map(c => {
          const v = byCat.find(x => x.name === c)?.v || 0, b = +budgets[c] || 0
          return <div key={c} className="bud"><span>{c}</span>
            <input className="inp sm" inputMode="decimal" placeholder="limit" value={budgets[c] ?? ''} onChange={e => setM({ budgets: { ...budgets, [c]: e.target.value } })} aria-label={c + ' budget'} />
            <b className={b && v > b ? 'danger' : ''}>{fmtCur(v, cur)}</b>
            <i className="kbar"><i style={{ width: (b ? Math.min(100, v / b * 100) : v ? 100 : 0) + '%', background: b && v > b ? '#ff453a' : undefined, opacity: b ? 1 : .35 }} /></i></div>
        })}</div></div>
    </div>

    <div className="grid g21 mt">
      <div className="card vcard"><VHead title="Entries" right={`${month.length}`} />
        {groups.length ? <div className="elist">{groups.map(([d, xs]) => <div key={d}>
          <div className="eday"><span>{new Date(d + 'T12:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</span>
            <b>{fmtCur(xs.reduce((a, x) => a + (x.type === 'income' ? x.amount : -x.amount), 0), cur, true)}</b></div>
          {xs.map(x => <div key={x.id} className="erow"><span className="ecat">{x.cat}</span><span className="enote">{x.note}</span>
            <b className={x.type === 'income' ? 'pos' : ''}>{fmtCur(x.type === 'income' ? x.amount : -x.amount, cur, true)}</b>
            <button className="lk-x" aria-label="Delete entry" onClick={() => del(x.id)}>×</button></div>)}</div>)}</div>
          : <div className="note" style={{ padding: '14px 18px 18px' }}>Nothing logged this month. Add your first expense above — type an amount, tap a category, press Enter.</div>}
      </div>
      <div className="card vcard"><VHead title="Recurring bills" info="Rent, subscriptions, phone — add them once, then tick each month when paid." />
        <div className="recs">{rec.map(r => <div key={r.id} className={'rec' + (paidThisMonth(r) ? ' paid' : '')}>
          <button className="chk" aria-label={(paidThisMonth(r) ? 'Paid: ' : 'Mark paid: ') + r.name} disabled={paidThisMonth(r)} onClick={() => payRec(r)}>{paidThisMonth(r) ? '✓' : ''}</button>
          <span>{r.name}<small>{r.cat}</small></span><b>{fmtCur(+r.amount, cur)}</b>
          <button className="lk-x" aria-label={'Remove ' + r.name} onClick={() => setM({ recurring: rec.filter(x => x.id !== r.id) })}>×</button></div>)}
          <form className="recadd" onSubmit={e => { e.preventDefault(); if (!nr.name || !+nr.amount) return; setM({ recurring: [...rec, { ...nr, id: uid(), amount: +nr.amount }] }); setNr({ name: '', amount: '', cat: 'Bills' }) }}>
            <input className="inp" placeholder="e.g. Rent" value={nr.name} onChange={e => setNr({ ...nr, name: e.target.value })} aria-label="Bill name" />
            <input className="inp" inputMode="decimal" placeholder="amount" value={nr.amount} onChange={e => setNr({ ...nr, amount: e.target.value })} aria-label="Bill amount" />
            <select className="sel" value={nr.cat} onChange={e => setNr({ ...nr, cat: e.target.value })} aria-label="Bill category">{EXP_CATS.map(c => <option key={c}>{c}</option>)}</select>
            <button className="btn sm" type="submit">Add</button></form>
          {rec.length > 0 && <div className="note">Unpaid this month: {fmtCur(rec.filter(r => !paidThisMonth(r)).reduce((a, r) => a + +r.amount, 0), cur)}</div>}
        </div></div>
    </div>
  </div>
}
