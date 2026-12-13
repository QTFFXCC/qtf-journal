import { useEffect, useMemo, useRef, useState } from 'react'
import { MONTHS, todayStr, uid, ymd } from './utils'
import { Info, StippleBars, StippleLines, VHead } from './Viz'
import { ledgerOf } from './Accounts'
import { sfx } from './sfx'

// Money: everyday income and spending, monthly budgets and recurring bills. Private — mentors never see it.
export const EXP_CATS = ['Food', 'Transport', 'Home', 'Bills', 'Health', 'Shopping', 'Fun', 'Education', 'Family', 'Trading', 'Other']
export const INC_CATS = ['Payouts', 'Trading', 'Salary', 'Coaching', 'Gift', 'Other']
const ISO = { "so'm": 'UZS', '€': 'EUR', '₽': 'RUB', RM: 'MYR', '£': 'GBP' }
const CURRENCIES = [['$', 'USD $'], ['so\'m', 'UZS so\'m'], ['€', 'EUR €'], ['₽', 'RUB ₽'], ['RM', 'MYR RM'], ['£', 'GBP £']]

const nice = d => new Date(d + 'T12:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
export const fmtCur = (n, cur = '$', sign = false) => {
  const a = Math.abs(n).toLocaleString('en-US', { maximumFractionDigits: cur === "so'm" ? 0 : 2 })
  const s = sign ? (n < 0 ? '−' : n > 0 ? '+' : '') : n < 0 ? '−' : ''
  return cur.length > 1 && cur !== 'RM' ? `${s}${a} ${cur}` : `${s}${cur}${a}`
}

export default function Money({ expenses: own = [], setExpenses, accounts = [], settings, setSettings, go: goTab }) {
  const M = settings.money || {}, cur = M.currency || '$'
  const setM = patch => setSettings(s => ({ ...s, money: { ...(s.money || {}), ...patch } }))
  // trading money flows in automatically: payouts → income, challenge purchases / resets / activation fees → expenses
  // dollar rate: your own if you typed one, otherwise today's market rate (fetched once, cached)
  // every entry keeps the currency it was logged in; totals are converted into the display currency
  const [fx, setFx] = useState(null)                                   // units per 1 USD, by ISO code
  useEffect(() => { let on = true
    fetch('/api/fx?all=1').then(r => r.ok ? r.json() : null).then(j => on && setFx(j?.rates || {})).catch(() => on && setFx({})); return () => { on = false } }, [])
  const auto = cur === '$' ? 1 : fx ? (fx[ISO[cur]] || 0) : null
  const legacy = M.legacyCur || cur                                    // entries made before per-entry currency existed
  useEffect(() => { if (!M.legacyCur) setM({ legacyCur: cur }) }, [])
  // your own dollar rate per currency overrides the market one (old single rate belonged to the old currency)
  const manualOf = c => +(M.rates || {})[c] || (c === legacy && c !== '$' && !(M.rates || {})[c] ? +M.usdRate || 0 : 0)
  const manual = manualOf(cur)
  const perUsd = c => c === '$' ? 1 : manualOf(c) || fx?.[ISO[c]] || 0
  const conv = (a, from) => { from = from || legacy; if (from === cur) return a; const x = perUsd(from), y = perUsd(cur); return x && y ? a / x * y : null }
  const link = M.linkTrading !== false, rate = perUsd(cur)
  const linked = useMemo(() => !link ? [] : accounts.flatMap(ledgerOf).filter(r => r.date).map(r => ({ id: 'acc:' + r.id, date: r.date.slice(0, 10), type: r.amount > 0 ? 'income' : 'expense',
    amount: +Math.abs(r.amount).toFixed(2), cur: '$', cat: r.amount > 0 ? 'Payouts' : 'Prop fees', note: r.acc.name + (r.type === 'purchase' ? ' · purchase' : r.note ? ' · ' + r.note : r.type === 'payout' ? ' · payout' : ' · fee'), linked: true })), [accounts, link])
  const all = useMemo(() => [...own, ...linked].map(x => { const ocur = x.cur || legacy, v = conv(+x.amount, ocur); return { ...x, ocur, orig: +x.amount, amount: v } }), [own, linked, legacy, cur, fx, M.rates, M.usdRate])
  const expenses = useMemo(() => all.filter(x => x.amount != null), [all])
  const noRate = useMemo(() => [...new Set(all.filter(x => x.amount == null).map(x => x.ocur))], [all])
  const now = new Date(), [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() })
  const key = `${ym.y}-${String(ym.m + 1).padStart(2, '0')}`
  const go = d => setYm(({ y, m }) => { const n = new Date(y, m + d, 1); return { y: n.getFullYear(), m: n.getMonth() } })
  const [f, setF] = useState({ type: 'expense', amount: '', cat: 'Food', note: '', date: todayStr(), cur: M.inCur || cur })
  const amt = useRef()
  const expCats = M.expCats || EXP_CATS, incCats = M.incCats || INC_CATS
  const cats = f.type === 'expense' ? expCats : incCats
  const [editCats, setEditCats] = useState(false), [newCat, setNewCat] = useState('')
  const addCat = () => { const c = newCat.trim(); if (!c || cats.some(x => x.toLowerCase() === c.toLowerCase())) return setNewCat(''); setM(f.type === 'expense' ? { expCats: [...expCats, c] } : { incCats: [...incCats, c] }); setF(x => ({ ...x, cat: c })); setNewCat('') }
  const rmCat = c => { const next = cats.filter(x => x !== c); if (!next.length) return; setM(f.type === 'expense' ? { expCats: next } : { incCats: next }); if (f.cat === c) setF(x => ({ ...x, cat: next[0] })) }
  const add = e => {
    e?.preventDefault(); const a = Math.abs(parseFloat(String(f.amount).replace(',', '.'))); if (!a) { amt.current?.focus(); return }
    setExpenses(l => [{ id: uid(), date: f.date, type: f.type, amount: a, cur: f.cur || cur, cat: f.cat, note: f.note.trim() }, ...l])
    sfx(f.type === 'income' ? 'income' : 'spend'); if ((f.cur || cur) !== (M.inCur || cur)) setM({ inCur: f.cur })
    setF(x => ({ ...x, amount: '', note: '' })); amt.current?.focus()
  }
  const del = id => setExpenses(l => l.filter(x => x.id !== id))

  const month = useMemo(() => expenses.filter(x => x.date?.startsWith(key)).sort((a, b) => b.date.localeCompare(a.date)), [expenses, key])
  const inc = month.filter(x => x.type === 'income').reduce((a, x) => a + x.amount, 0)
  const exp = month.filter(x => x.type === 'expense').reduce((a, x) => a + x.amount, 0)
  const byCat = [...expCats, ...(linked.some(x => x.cat === 'Prop fees') && !expCats.includes('Prop fees') ? ['Prop fees'] : [])].map(c => ({ name: c, v: month.filter(x => x.type === 'expense' && x.cat === c).reduce((a, x) => a + x.amount, 0) })).filter(c => c.v || (M.budgets || {})[c.name])
  const dim = new Date(ym.y, ym.m + 1, 0).getDate()
  const daily = Array.from({ length: dim }, (_, i) => { const d = `${key}-${String(i + 1).padStart(2, '0')}`; const v = month.filter(x => x.date === d && x.type === 'expense').reduce((a, x) => a + x.amount, 0); return { name: String(i + 1), pnl: v, n: v } })
  const budgets = M.budgets || {}, totalBudget = Object.values(budgets).reduce((a, v) => a + (+v || 0), 0)
  const isNow = ym.y === now.getFullYear() && ym.m === now.getMonth(), dayN = isNow ? now.getDate() : dim
  const pace = exp / Math.max(1, dayN) * dim
  const groups = useMemo(() => { const g = {}; month.forEach(x => (g[x.date] ||= []).push(x)); return Object.entries(g) }, [month])

  // analysis: this month vs last, biggest, weekday vs weekend, 6-month trend
  const A = useMemo(() => {
    const prevKey = (() => { const d = new Date(ym.y, ym.m - 1, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` })()
    const sum = (k, type) => expenses.filter(x => x.date?.startsWith(k) && x.type === type).reduce((a, x) => a + x.amount, 0)
    const pExp = sum(prevKey, 'expense'), pInc = sum(prevKey, 'income')
    const ex = month.filter(x => x.type === 'expense'), big = ex.reduce((b, x) => !b || x.amount > b.amount ? x : b, null)
    const cats = {}; ex.forEach(x => { cats[x.cat] = (cats[x.cat] || 0) + x.amount }); const catList = Object.entries(cats).sort((a, b) => b[1] - a[1])
    const prevCats = {}; expenses.filter(x => x.date?.startsWith(prevKey) && x.type === 'expense').forEach(x => { prevCats[x.cat] = (prevCats[x.cat] || 0) + x.amount })
    const jump = catList.map(([c, v]) => [c, v - (prevCats[c] || 0)]).sort((a, b) => b[1] - a[1])[0]
    const we = ex.filter(x => [0, 6].includes(new Date(x.date + 'T12:00').getDay())), wd = ex.filter(x => ![0, 6].includes(new Date(x.date + 'T12:00').getDay()))
    const days = new Set(ex.map(x => x.date)).size
    const months = Array.from({ length: 6 }, (_, i) => { const d = new Date(ym.y, ym.m - 5 + i, 1); const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; return { k, l: MONTHS[d.getMonth()].slice(0, 3), inc: sum(k, 'income'), exp: sum(k, 'expense') } })
    return { pExp, pInc, big, catList, jump, we: we.reduce((a, x) => a + x.amount, 0), wd: wd.reduce((a, x) => a + x.amount, 0), weDays: new Set(we.map(x => x.date)).size, wdDays: new Set(wd.map(x => x.date)).size, days, months }
  }, [expenses, month, ym])
  const pct = (a, b) => b ? Math.round((a - b) / b * 100) : null

  // capital: you tell it what you have on some day (the anchor); every entry before/after moves the total back/forward from there
  const base = M.base || null
  const C = useMemo(() => {
    const sorted = expenses.filter(x => x.date).sort((a, b) => a.date.localeCompare(b.date))
    const flow = x => x.type === 'income' ? x.amount : -x.amount
    const cum = d => sorted.reduce((a, x) => x.date <= d ? a + flow(x) : a, 0)          // net flow of every entry up to and incl. day d
    const bcur = base?.cur || legacy
    const anchor = base ? (conv(+base.amount - (base.flowAt ?? cum(base.date)), bcur) ?? 0) : 0   // total = anchor + cum(day); anchor kept in the currency it was typed in
    const baseNow = base ? (conv(+base.amount, bcur) ?? 0) : 0
    const at = d => anchor + cum(d)
    const endOf = (y, m) => ymd(new Date(y, m + 1, 0)), today = todayStr()
    const sel = endOf(ym.y, ym.m), prev = endOf(ym.y, ym.m - 1)
    const first = sorted[0]?.date || today, fd = new Date(first + 'T12:00')
    const span = Math.min(12, Math.max(2, (ym.y - fd.getFullYear()) * 12 + ym.m - fd.getMonth() + 2))
    const hist = Array.from({ length: span }, (_, i) => { const d = new Date(ym.y, ym.m - span + 1 + i, 1); const e = endOf(d.getFullYear(), d.getMonth()); return { l: MONTHS[d.getMonth()].slice(0, 3), v: at(e < today ? e : today) } })
    return { now: at(sel < today ? sel : today), prev: at(prev), hist, cumToday: cum(today), since: base ? at(today) - baseNow : 0, has: sorted.length > 0 || !!base }
  }, [expenses, base, ym, cur, fx, M.rates, M.usdRate, legacy])
  const [haveNow, setHaveNow] = useState(null)
  const saveHave = e => { e.preventDefault(); const v = +String(haveNow).replace(/[\s,]/g, ''); if (!isFinite(v) || haveNow === '') return setHaveNow(null); setM({ base: { amount: v, cur, date: todayStr(), flowAt: +C.cumToday.toFixed(2) } }); setHaveNow(null) }

  // recurring bills: tick them off for this month
  const rec = M.recurring || [], [nr, setNr] = useState({ name: '', amount: '', cat: 'Bills' })
  const paidThisMonth = r => month.some(x => x.recId === r.id)
  const payRec = r => setExpenses(l => [{ id: uid(), date: isNow ? todayStr() : `${key}-${String(Math.min(r.day || 1, dim)).padStart(2, '0')}`, type: 'expense', amount: +r.amount, cur: r.cur || cur, cat: r.cat, note: r.name, recId: r.id }, ...l]); sfx('spend')

  return <div className="money">
    <form className="card qadd" onSubmit={add}>
      <div className="seg">{[['expense', 'Expense'], ['income', 'Income']].map(([v, l]) => <button type="button" key={v} className={f.type === v ? 'on' : ''} onClick={() => setF(x => ({ ...x, type: v, cat: (v === 'expense' ? expCats : incCats)[0] }))}>{l}</button>)}</div>
      <div className="qamtw"><input ref={amt} className="inp qamt" inputMode="decimal" placeholder={`Amount, ${f.cur || cur}`} value={f.amount} onChange={e => setF(x => ({ ...x, amount: e.target.value }))} aria-label="Amount" autoFocus />
        <select className="sel qcur" value={f.cur || cur} onChange={e => setF(x => ({ ...x, cur: e.target.value }))} aria-label="Currency of this entry">{CURRENCIES.map(([v]) => <option key={v} value={v}>{v}</option>)}</select></div>
      {f.amount && (f.cur || cur) !== cur && (v => v != null && <span className="note qconv">≈ {fmtCur(v, cur)}</span>)(conv(Math.abs(parseFloat(String(f.amount).replace(',', '.'))) || 0, f.cur))}
      <div className="qcats">{cats.map(c => <span key={c} className="qcat"><button type="button" className={'chipbtn' + (f.cat === c ? ' on' : '')} onClick={() => setF(x => ({ ...x, cat: c }))}>{c}</button>
        {editCats && <button type="button" className="qcat-x" aria-label={'Remove category ' + c} onClick={() => rmCat(c)}>×</button>}</span>)}
        {editCats ? <span className="qnew"><input className="inp" value={newCat} placeholder={f.type === 'expense' ? 'New expense type' : 'New income type'} aria-label="New category"
          onChange={e => setNewCat(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addCat() } }} /><button type="button" className="btn sm" onClick={addCat}>Add</button><button type="button" className="btn sm" onClick={() => setEditCats(false)}>Done</button></span>
          : <button type="button" className="chipbtn ghost" onClick={() => setEditCats(true)}>+ Edit types</button>}</div>
      <input className="inp" placeholder="Note (optional)" value={f.note} onChange={e => setF(x => ({ ...x, note: e.target.value }))} aria-label="Note" />
      <input className="inp qdate" type="date" value={f.date} onChange={e => setF(x => ({ ...x, date: e.target.value }))} aria-label="Date" />
      <button className="btn primary" type="submit">Add</button>
    </form>

    <div className="mhead"><button className="btn sm" aria-label="Previous month" onClick={() => go(-1)}>←</button><b>{MONTHS[ym.m]} {ym.y}</b><button className="btn sm" aria-label="Next month" onClick={() => go(1)}>→</button>
      <label className="mlink"><input type="checkbox" checked={link} onChange={e => setM({ linkTrading: e.target.checked })} /> Include trading <Info text="Payouts from your funded accounts count as income; challenge purchases, resets and activation fees as expenses. They come from Accounts automatically — edit them there." /></label>
      {cur !== '$' && <label className="mrate" title={manual ? 'Your own rate — clear it to use the market rate' : 'Market rate, updated daily — type your own to override'}>1 USD =<input className="inp" inputMode="decimal" value={(M.rates || {})[cur] ?? (cur === legacy ? M.usdRate ?? '' : '')} placeholder={auto ? String(Math.round(auto * 100) / 100) : 'rate'} onChange={e => setM({ rates: { ...(M.rates || {}), [cur]: e.target.value.replace(',', '.') } })} aria-label="Dollar exchange rate" />{cur}{!manual && auto ? <small className="note"> market</small> : null}</label>}

      <select className="sel vsel" value={cur} onChange={e => setM({ currency: e.target.value })} aria-label="Currency">{CURRENCIES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
    {noRate.length > 0 && <div className="note neg" style={{ marginBottom: 8 }}>No exchange rate for {noRate.join(', ')} yet{fx ? '' : ' — loading'}; those entries aren’t counted in {cur}.{cur !== '$' ? ' You can type the dollar rate above.' : ''}</div>}

    <div className="card cap">
      <div className="cap-l">
        <small>All your money<Info text="What you have in total. Tell it once how much you have today — every income and expense you log moves it up or down from there, past months included, so you see the growth. Trading payouts and prop fees count too if linked. “Fix the total” re-syncs with reality any time; your entries stay as they are." /></small>
        <b className="cap-v">{fmtCur(C.now, cur)}</b>
        <div className="cap-d">
          <span className={C.now - C.prev >= 0 ? 'pos' : 'neg'}>{fmtCur(C.now - C.prev, cur, true)}{C.prev > 0 && ` · ${C.now >= C.prev ? '+' : ''}${pct(C.now, C.prev)}%`}</span> this month
          {base && base.date !== todayStr() && <span className="mut"> · {fmtCur(C.since, cur, true)} since {nice(base.date)}{base.date.slice(0, 4) !== String(now.getFullYear()) && ' ' + base.date.slice(0, 4)}</span>}
        </div>
        {haveNow == null
          ? <button className="btn sm cap-fix" onClick={() => setHaveNow('')}>{base ? 'Fix the total' : 'Set how much you have'}</button>
          : <form className="cap-form" onSubmit={saveHave}><input className="inp" inputMode="decimal" autoFocus placeholder={`I have now, ${cur}`} value={haveNow} onChange={e => setHaveNow(e.target.value)} aria-label="How much money you have now" /><button className="btn sm primary">Save</button><button type="button" className="btn sm" onClick={() => setHaveNow(null)}>Cancel</button></form>}
        {!base && <div className="note">Type what you have across cash, cards and accounts today — growth is tracked from here.</div>}
      </div>
      {C.has && <div className="cap-r"><StippleLines height={170} labels={C.hist.map(h => h.l)} fmt={v => fmtCur(v, cur)} zero={false} series={[{ name: 'Total', data: C.hist.map(h => h.v), main: true }]} /></div>}
    </div>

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
        <div className="budgets">{[...expCats, ...(linked.some(x => x.cat === 'Prop fees') && !expCats.includes('Prop fees') ? ['Prop fees'] : [])].map(c => {
          const v = byCat.find(x => x.name === c)?.v || 0, b = +budgets[c] || 0
          return <div key={c} className="bud"><span>{c}</span>
            <input className="inp sm" inputMode="decimal" placeholder="limit" value={budgets[c] ?? ''} onChange={e => setM({ budgets: { ...budgets, [c]: e.target.value } })} aria-label={c + ' budget'} />
            <b className={b && v > b ? 'danger' : ''}>{fmtCur(v, cur)}</b>
            <i className="kbar"><i style={{ width: (b ? Math.min(100, v / b * 100) : v ? 100 : 0) + '%', background: b && v > b ? '#ff453a' : undefined, opacity: b ? 1 : .35 }} /></i></div>
        })}</div></div>
    </div>

    <div className="grid g21 mt">
      <div className="card vcard"><VHead title="Insights" info="Plain-language read of this month compared with the one before." />
        <ul className="insights">
          {A.pExp > 0 && <li>Spending is <b>{pct(exp, A.pExp) > 0 ? '+' : ''}{pct(exp, A.pExp)}%</b> vs last month ({fmtCur(A.pExp, cur)} → {fmtCur(exp, cur)}){isNow ? ' so far' : ''}.</li>}
          {A.pInc > 0 && <li>Income is <b>{pct(inc, A.pInc) > 0 ? '+' : ''}{pct(inc, A.pInc)}%</b> vs last month.</li>}
          {A.catList[0] && <li><b>{A.catList[0][0]}</b> is your biggest category: {fmtCur(A.catList[0][1], cur)}, {Math.round(A.catList[0][1] / (exp || 1) * 100)}% of spending.</li>}
          {A.jump && A.jump[1] > 0 && A.pExp > 0 && <li>Grew the most: <b>{A.jump[0]}</b> (+{fmtCur(A.jump[1], cur)} vs last month).</li>}
          {A.big && <li>Largest single expense: <b>{fmtCur(A.big.amount, cur)}</b> · {A.big.cat}{A.big.note ? ' — ' + A.big.note : ''} on {nice(A.big.date)}.</li>}
          {A.weDays > 0 && A.wdDays > 0 && <li>On weekends you spend <b>{fmtCur(A.we / A.weDays, cur)}</b> a day vs {fmtCur(A.wd / A.wdDays, cur)} on weekdays.</li>}
          {inc > 0 && <li>{inc - exp >= 0 ? 'You kept' : 'You overspent by'} <b>{fmtCur(Math.abs(inc - exp), cur)}</b> — {inc - exp >= 0 ? `${Math.round((inc - exp) / inc * 100)}% of income` : 'more than you earned'}.</li>}
          {link && (() => { const ti = month.filter(x => x.linked && x.type === 'income').reduce((a, x) => a + x.amount, 0), te = month.filter(x => x.linked && x.type === 'expense').reduce((a, x) => a + x.amount, 0)
            return (ti || te) ? <li>Trading this month: <b>{fmtCur(ti - te, cur, true)}</b> ({fmtCur(ti, cur)} payouts − {fmtCur(te, cur)} prop fees){exp ? `, covering ${Math.round(ti / exp * 100)}% of your spending` : ''}.</li> : null })()}
          {!month.length && <li>Log a few days of spending and this fills in.</li>}
        </ul>
        {A.catList.length > 0 && <StippleBars data={A.catList.map(([c, v]) => ({ name: c.length > 8 ? c.slice(0, 7) + '…' : c, pnl: v, n: v }))} height={190} best={false} fmt={v => fmtCur(v, cur)} />}
      </div>
      <div className="card vcard"><VHead title="Last 6 months" info="Income (solid with dots), spending (dashed) and what was left (thin)." />
        <StippleLines height={300} labels={A.months.map(m => m.l)} fmt={v => fmtCur(v, cur)} series={[{ name: 'Income', data: A.months.map(m => m.inc), main: true }, { name: 'Spent', data: A.months.map(m => m.exp), dashed: true, alpha: .75 }, { name: 'Left', data: A.months.map(m => m.inc - m.exp), alpha: .4 }]} /></div>
    </div>

    <div className="grid g21 mt">
      <div className="card vcard"><VHead title="Entries" right={`${month.length}`} />
        {groups.length ? <div className="elist">{groups.map(([d, xs]) => <div key={d}>
          <div className="eday"><span>{new Date(d + 'T12:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</span>
            <b>{fmtCur(xs.reduce((a, x) => a + (x.type === 'income' ? x.amount : -x.amount), 0), cur, true)}</b></div>
          {xs.map(x => <div key={x.id} className="erow"><span className="ecat">{x.cat}{x.linked && <small className="elink">trading</small>}</span><span className="enote">{x.note}</span>
            <b className={x.type === 'income' ? 'pos' : ''}>{fmtCur(x.type === 'income' ? x.orig : -x.orig, x.ocur, true)}{x.ocur !== cur && <small className="econv">≈ {fmtCur(x.amount, cur)}</small>}</b>
            {x.linked ? <button className="lk-x" title="From Accounts — edit it there" aria-label="Open in Accounts" onClick={() => goTab?.('acc')}>↗</button> : <button className="lk-x" aria-label="Delete entry" onClick={() => del(x.id)}>×</button>}</div>)}</div>)}</div>
          : <div className="note" style={{ padding: '14px 18px 18px' }}>Nothing logged this month. Add your first expense above — type an amount, tap a category, press Enter.</div>}
      </div>
      <div className="card vcard"><VHead title="Recurring bills" info="Rent, subscriptions, phone — add them once, then tick each month when paid." />
        <div className="recs">{rec.map(r => <div key={r.id} className={'rec' + (paidThisMonth(r) ? ' paid' : '')}>
          <button className="chk" aria-label={(paidThisMonth(r) ? 'Paid: ' : 'Mark paid: ') + r.name} disabled={paidThisMonth(r)} onClick={() => payRec(r)}>{paidThisMonth(r) ? '✓' : ''}</button>
          <span>{r.name}<small>{r.cat}</small></span><b>{fmtCur(+r.amount, r.cur || legacy)}</b>
          <button className="lk-x" aria-label={'Remove ' + r.name} onClick={() => setM({ recurring: rec.filter(x => x.id !== r.id) })}>×</button></div>)}
          <form className="recadd" onSubmit={e => { e.preventDefault(); if (!nr.name || !+nr.amount) return; setM({ recurring: [...rec, { ...nr, id: uid(), amount: +nr.amount, cur }] }); setNr({ name: '', amount: '', cat: 'Bills' }) }}>
            <input className="inp" placeholder="e.g. Rent" value={nr.name} onChange={e => setNr({ ...nr, name: e.target.value })} aria-label="Bill name" />
            <input className="inp" inputMode="decimal" placeholder="amount" value={nr.amount} onChange={e => setNr({ ...nr, amount: e.target.value })} aria-label="Bill amount" />
            <select className="sel" value={nr.cat} onChange={e => setNr({ ...nr, cat: e.target.value })} aria-label="Bill category">{expCats.map(c => <option key={c}>{c}</option>)}</select>
            <button className="btn sm" type="submit">Add</button></form>
          {rec.length > 0 && <div className="note">Unpaid this month: {fmtCur(rec.filter(r => !paidThisMonth(r)).reduce((a, r) => a + (conv(+r.amount, r.cur) || 0), 0), cur)}</div>}
        </div></div>
    </div>
  </div>
}
