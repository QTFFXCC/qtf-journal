import { Thread } from './Thread'
import { sfx } from './sfx'
import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { C } from './theme'
import { DEFAULT_RULES } from './risk'
import { RulesEditor } from './Rules'
import Protocol from './Protocol'
import { setupCode } from './setup'
import { fadeUp, Tile } from './ui'
import { money, parseDay, todayStr, tone, ymd } from './utils'

const BIAS = ['Long', 'Short', 'Neutral', 'No trade']
const fmtDay = d => parseDay(d).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })

function Scale({ value, onChange, label }) {
  return <div><label>{label}</label><div style={{ display: 'flex', gap: 6 }}>{[1, 2, 3, 4, 5].map(n =>
    <motion.button key={n} whileTap={{ scale: .97 }} className="tag" onClick={() => onChange(value === n ? 0 : n)}
      style={{ cursor: 'pointer', width: 34, textAlign: 'center', padding: '5px 0', background: n <= value ? 'rgba(255,255,255,.85)' : undefined, color: n <= value ? '#0a0a0b' : undefined }}>{n}</motion.button>)}</div></div>
}

export default function Journal(props) {
  const { settings, setSettings, readOnly } = props, view = readOnly ? 'days' : settings?.journalView || 'days'
  const go = v => setSettings?.(s => ({ ...s, journalView: v }))
  if (readOnly) return <JournalDays {...props} />
  return <div>
    <div className="seg pviews" role="tablist">{[['days', 'Days'], ['rules', 'Rules'], ['protocol', 'Protocol']].map(([k, l]) => <button key={k} role="tab" aria-selected={view === k} className={view === k ? 'on' : ''} onClick={() => go(k)}>{l}</button>)}</div>
    {view === 'rules' ? <RulesEditor settings={settings} setSettings={setSettings} /> : view === 'protocol' ? <Protocol trades={props.trades} settings={settings} setSettings={setSettings} /> : <JournalDays {...props} />}
  </div>
}

function JournalDays({ trades, allTrades, days, setDays, settings, readOnly, comments }) {
  const rules = settings?.rules?.length ? settings.rules : DEFAULT_RULES
  const [sel, setSel] = useState(todayStr())
  const byDate = useMemo(() => { const m = {}; allTrades.forEach(t => { (m[t.date] ||= []).push(t) }); return m }, [allTrades])
  const dayMap = useMemo(() => Object.fromEntries(days.map(d => [d.id, d])), [days])
  const list = useMemo(() => {
    const set = new Set([todayStr(), ...days.map(d => d.id), ...Object.keys(byDate)])
    const d = new Date(); for (let i = 0; i < 7; i++) { set.add(ymd(d)); d.setDate(d.getDate() - 1) }
    return [...set].sort().reverse().slice(0, 90)
  }, [days, byDate])
  const cur = dayMap[sel] || { id: sel, date: sel, plan: '', bias: '', mood: 0, focus: 0, rules: {}, review: '', lessons: '' }
  const upd = patch => { const next = { ...cur, ...patch }; setDays(dayMap[sel] ? days.map(d => d.id === sel ? next : d) : [...days, next]) }
  const dayTrades = (byDate[sel] || []).sort((a, b) => (a.time || '').localeCompare(b.time || ''))
  const dayPnl = dayTrades.reduce((a, t) => a + (+t.pnl || 0), 0)

  // stats over the selected period (days that have a journal entry with at least one rule ticked or text)
  const periodDates = new Set(trades.map(t => t.date))
  const filled = days.filter(d => (periodDates.has(d.id) || !trades.length) && (Object.keys(d.rules || {}).length || d.plan || d.review))
  const pnlOf = id => (byDate[id] || []).reduce((a, t) => a + (+t.pnl || 0), 0)
  const allKept = filled.filter(d => rules.every(r => d.rules?.[r.id]))
  const broken = filled.filter(d => !rules.every(r => d.rules?.[r.id]))
  const avg = a => a.length ? a.reduce((x, d) => x + pnlOf(d.id), 0) / a.length : 0
  const withPlan = filled.filter(d => d.plan?.trim()), noPlan = filled.filter(d => !d.plan?.trim())
  const adherence = rules.map(r => ({ ...r, pct: filled.length ? filled.filter(d => d.rules?.[r.id]).length / filled.length * 100 : 0 }))

  return (
    <div>
      {filled.length > 0 && <div className="grid g4" style={{ marginBottom: 14 }}>
        <Tile i={0} label="Days journaled" value={filled.length} fmt={v => v.toFixed(0)} sub={`${allKept.length} with every rule kept`} />
        <Tile i={1} label="Avg P&L — all rules kept" value={avg(allKept)} fmt={v => money(v)} color={tone(avg(allKept))} sub={`${allKept.length} days`} />
        <Tile i={2} label="Avg P&L — a rule broken" value={avg(broken)} fmt={v => money(v)} color={tone(avg(broken))} sub={`${broken.length} days`} />
        <Tile i={3} label="Avg P&L — with written plan" value={avg(withPlan)} fmt={v => money(v)} color={tone(avg(withPlan))} sub={`vs ${money(avg(noPlan))} without (${noPlan.length} d)`} />
      </div>}
      <div className="grid journal" style={{ alignItems: 'start' }}>
        <motion.div className="card" style={{ padding: 8, maxHeight: 640, overflow: 'auto' }}>
          {list.map(d => { const p = pnlOf(d), n = (byDate[d] || []).length, j = dayMap[d], done = j && rules.every(r => j.rules?.[r.id])
            return <button key={d} className={'nav' + (sel === d ? ' on' : '')} style={{ width: '100%', justifyContent: 'space-between', background: sel === d ? 'rgba(255,255,255,.08)' : undefined }} onClick={() => setSel(d)}>
              <span style={{ gap: 8 }}><i style={{ width: 7, height: 7, borderRadius: 7, background: j ? (done ? C.win : 'rgba(255,255,255,.55)') : 'rgba(255,255,255,.12)' }} />{d === todayStr() ? 'Today' : fmtDay(d)}</span>
              <span className={tone(p)} style={{ fontSize: 12 }}>{n ? money(p) : ''}</span></button> })}
        </motion.div>
        <motion.div className="card" key={sel}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>{fmtDay(sel)}{sel === todayStr() ? ' · today' : ''}</h2>
            <span className="note">{dayTrades.length} trades · <b className={tone(dayPnl)}>{money(dayPnl)}</b></span></div>
          <fieldset className="rofs" disabled={readOnly}><div className="form">
            <div className="full"><label>Pre-session plan — bias, levels, which setups, max trades</label><textarea className="inp" rows="4" value={cur.plan} onChange={e => upd({ plan: e.target.value })} /></div>
            <div><label>Bias</label><div className="seg">{BIAS.map(b => <button key={b} style={{ background: cur.bias === b ? 'rgba(255,255,255,.14)' : undefined, color: cur.bias === b ? '#fff' : undefined }} onClick={() => upd({ bias: cur.bias === b ? '' : b })}>{b}</button>)}</div></div>
            <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap' }}><Scale label="Mood" value={cur.mood} onChange={v => upd({ mood: v })} /><Scale label="Focus" value={cur.focus} onChange={v => upd({ focus: v })} /></div>
            <div className="full"><label>Rules kept today</label>
              <div style={{ display: 'grid', gap: 6 }}>{rules.map(r => { const on = !!cur.rules?.[r.id]
                return <motion.label key={r.id} whileTap={{ scale: .97 }} style={{ display: 'flex', gap: 10, alignItems: 'center', cursor: 'pointer', padding: '8px 10px', borderRadius: 10, border: '1px solid var(--line)', background: on ? 'rgba(74,222,128,.08)' : 'transparent', color: 'var(--tx)', fontSize: 14, margin: 0 }}>
                  <input type="checkbox" checked={on} onChange={() => { if (!on) sfx(rules.every(x => x.id === r.id || cur.rules?.[x.id]) ? 'habit' : 'rule'); upd({ rules: { ...cur.rules, [r.id]: !on } }) }} style={{ width: 16, height: 16, accentColor: '#4ade80' }} />{r.text}</motion.label> })}</div></div>
            <div className="full"><label>Post-session review — what happened, did I follow the plan</label><textarea className="inp" rows="4" value={cur.review} onChange={e => upd({ review: e.target.value })} /></div>
            <div className="full"><label>Lesson for tomorrow</label><textarea className="inp" rows="2" value={cur.lessons} onChange={e => upd({ lessons: e.target.value })} /></div>
          </div></fieldset>
          {dayTrades.length > 0 && <div style={{ marginTop: 18 }}><label className="note">Trades this day</label>
            <div style={{ display: 'grid', gap: 4, marginTop: 6 }}>{dayTrades.map(t => <div key={t.id} style={{ display: 'flex', gap: 12, fontSize: 13, alignItems: 'center' }}>
              <span className="note" style={{ width: 44 }}>{t.time}</span><span style={{ flex: 1 }}>{setupCode(t) || t.instr}</span>
              {t.onPlan && <span className="tag" style={{ color: t.onPlan === 'yes' ? C.win : C.loss }}>{t.onPlan === 'yes' ? 'plan' : 'off-plan'}</span>}
              <b className={tone(+t.pnl)} style={{ width: 80, textAlign: 'right' }}>{money(+t.pnl)}</b></div>)}</div></div>}
          {comments && <Thread c={comments} type="day" id={sel} title={readOnly ? 'Feedback on this day' : 'Mentor feedback'} placeholder={readOnly ? 'Comment on their plan or review…' : 'Reply or ask your mentor…'} />}
        </motion.div>
      </div>
      {filled.length > 0 && <motion.div className="card mt"><h3>Rule adherence</h3>
        <div style={{ display: 'grid', gap: 10 }}>{adherence.map(r => <div key={r.id}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}><span>{r.text}</span><b>{r.pct.toFixed(0)}%</b></div>
          <div className="bar" style={{ height: 5, marginTop: 4 }}><div style={{ width: r.pct + '%', background: r.pct >= 80 ? C.win : r.pct >= 50 ? C.warn : C.loss }} /></div></div>)}</div></motion.div>}
    </div>)
}
