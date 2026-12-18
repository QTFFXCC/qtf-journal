import { Thread } from './Thread'
import { CommissionsEditor } from './Rules'
import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
const ImportTrades = lazy(() => import('./Import'))
import { AnimatePresence, motion } from 'framer-motion'
import Calendar from './Calendar'
import { ARGUMENTS, EMOTIONS, INSTRUMENTS, MISTAKES, SETUPS, TICKER_PRESETS } from './config'
import { hasSetup, parseSetupCode, setupCode } from './setup'
import { sfx } from './sfx'
import { tradeRisk, tradeWarnings } from './risk'
import { accName, accOf, calcPnl, calcR, money, resizeImage, tone, todayStr, uid, ymd } from './utils'

const isOpenAcc = a => !['Blown', 'Failed', 'Passed'].includes(a.status)
const lastAcc = (accounts, trades = []) => { const open = accounts.filter(isOpenAcc)
  const last = [...trades].sort((x, y) => (x.date + (x.time || '')).localeCompare(y.date + (y.time || ''))).reverse().find(t => open.some(a => a.id === t.accountId))
  return open.find(a => a.id === last?.accountId) || open[0] || accounts[0] }
const blank = (accounts, trades, settings) => ({ id: uid(), date: todayStr(), time: new Date().toTimeString().slice(0, 5), instr: 'NQ', side: 'Long', ...(a => ({ accountId: a?.id || '', account: a?.name || '' }))(accounts.find(a => a.id === settings?.lastAccId && isOpenAcc(a)) || lastAcc(accounts, trades)), setup: '', sT: '', sM: '', sI: [], sTarget: '', sRR: '',
  entry: '', exit: '', stop: '', qty: 1, fees: '', pnl: '', r: '', mae: '', mfe: '', maeR: '', mfeR: '', holdMin: '', tags: [], rating: 3, emotion: EMOTIONS[0], mistake: 'None', note: '', img: '' })

function TagPicker({ value, onChange, known }) {
  const [txt, setTxt] = useState('')
  const all = [...new Set([...ARGUMENTS, ...known, ...value])]
  const tog = g => onChange(value.includes(g) ? value.filter(x => x !== g) : [...value, g])
  return <div>
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>{all.map(g => <motion.button whileTap={{ scale: .97 }} key={g} onClick={() => tog(g)} className="tag"
      style={{ cursor: 'pointer', background: value.includes(g) ? 'rgba(255,255,255,.18)' : undefined, borderColor: value.includes(g) ? 'rgba(255,255,255,.35)' : undefined, color: value.includes(g) ? '#fff' : undefined }}>{g}</motion.button>)}</div>
    <input className="inp" style={{ marginTop: 8 }} placeholder="+ custom argument (Enter)" value={txt} onChange={e => setTxt(e.target.value)}
      onKeyDown={e => { if (e.key === 'Enter' && txt.trim()) { e.preventDefault(); if (!value.includes(txt.trim())) onChange([...value, txt.trim()]); setTxt('') } }} /></div>
}

function Chips({ items, value, multi, max, onChange }) {
  // max: several picks stored as one "T1+T2" string (theories can combine)
  const arr = max ? String(value || '').split('+').filter(Boolean) : null
  const on = c => max ? arr.includes(c) : multi ? (value || []).includes(c) : value === c
  const tog = c => max ? onChange((on(c) ? arr.filter(x => x !== c) : [...arr.slice(-(max - 1)), c]).sort().join('+'))
    : multi ? onChange(on(c) ? (value || []).filter(x => x !== c) : [...(value || []), c].sort()) : onChange(on(c) ? '' : c)
  return <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>{items.map(it => <motion.button whileTap={{ scale: .97 }} key={it.code} title={it.name || ''} onClick={() => tog(it.code)} className="tag"
    style={{ cursor: 'pointer', padding: '4px 11px', background: on(it.code) ? 'rgba(255,255,255,.9)' : undefined, color: on(it.code) ? '#0a0a0b' : undefined, fontWeight: on(it.code) ? 600 : 400 }}>
    {it.code}{it.name ? <span style={{ opacity: .6, marginLeft: 6, fontWeight: 400 }}>{it.name}</span> : null}</motion.button>)}</div>
}
function SetupBuilder({ t, setT, dims }) {
  const [txt, setTxt] = useState('')
  const apply = () => { const p = parseSetupCode(txt); if (!p) return; setT(o => ({ ...o, ...Object.fromEntries(Object.entries(p).filter(([k, v]) => k === 'sI' ? v.length : v)) })); setTxt('') }
  const row = (k, field, multi, max) => <div style={{ display: 'grid', gridTemplateColumns: '96px 1fr', gap: 10, alignItems: 'center' }}>
    <span className="note">{({ T: 'Theory', M: 'Entry model', I: 'Tools', target: 'Target', rr: 'RR' })[k]}{max && <small style={{ display: 'block', fontSize: 10, opacity: .7 }}>up to {max}</small>}</span>
    <Chips items={dims[k] || []} value={t[field]} multi={multi} max={max} onChange={v => setT(o => ({ ...o, [field]: v }))} /></div>
  const code = setupCode(t)
  return <div style={{ border: '1px solid var(--line)', borderRadius: 14, padding: 14, display: 'grid', gap: 10, background: 'rgba(255,255,255,.02)' }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
      <b style={{ fontSize: 15, letterSpacing: '-.01em' }}>{hasSetup(t) ? code : <span className="note">Pick parts below or paste a code</span>}</b></div>
    <input className="inp" placeholder="Paste code, e.g. T1+M2+I1+0.5+1:1/NQ 9:50 — Enter" value={txt} onChange={e => setTxt(e.target.value)} onBlur={apply} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); apply() } }} />
    {row('T', 'sT', false, 2)}{row('M', 'sM')}{row('I', 'sI', true)}{row('target', 'sTarget')}{row('rr', 'sRR')}
  </div>
}

// Net P&L with a Win/Loss toggle: type 250, tap Loss → −250
function PnlField({ value, onChange }) {
  const v = value === '' || value == null ? '' : +value
  const neg = v !== '' && v < 0
  return <div className="pnl-f">
    <div className="seg pnl-sign"><button type="button" className={'l' + (v !== '' && !neg ? ' on' : '')} onClick={() => v !== '' && onChange(Math.abs(v))}>Win</button>
      <button type="button" className={'s' + (neg ? ' on' : '')} onClick={() => v !== '' && onChange(-Math.abs(v))}>Loss</button></div>
    <input className={'inp pnl-in ' + (neg ? 'neg' : v ? 'pos' : '')} type="number" step="any" inputMode="decimal" placeholder="e.g. 250" value={value} onChange={e => onChange(e.target.value)} />
  </div>
}

// Entry time: type "950", "9.50", "14 05", "2:05pm" — or tap a chip. Your most-used times are offered.
export function parseTime(raw) {
  let s = String(raw || '').trim().toLowerCase(); if (!s) return ''
  const pm = /p/.test(s), am = /a/.test(s); s = s.replace(/[apm\s]+$/g, '').trim()
  let h, m
  const sep = s.match(/^(\d{1,2})\s*[:.,\s]\s*(\d{1,2})$/)
  if (sep) { h = +sep[1]; m = +sep[2].padEnd(2, '0') }
  else if (/^\d{1,4}$/.test(s)) { if (s.length <= 2) { h = +s; m = 0 } else { h = +s.slice(0, s.length - 2); m = +s.slice(-2) } }
  else return null
  if (pm && h < 12) h += 12; if (am && h === 12) h = 0
  if (h > 23 || m > 59) return null
  return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0')
}
const shift = (v, d) => { const [h, m] = (v || '00:00').split(':').map(Number); const x = ((h * 60 + m + d) % 1440 + 1440) % 1440; return String(Math.floor(x / 60)).padStart(2, '0') + ':' + String(x % 60).padStart(2, '0') }
function TimeField({ value, onChange, recent = [] }) {
  const [txt, setTxt] = useState(null), [bad, setBad] = useState(false)
  const top = useMemo(() => { const c = {}; for (const t of recent.slice(-300)) if (t.time) { const [h, m] = t.time.split(':').map(Number); const k = shift(`${h}:${m - m % 5}`, 0); c[k] = (c[k] || 0) + 1 }
    return Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 4).map(x => x[0]).sort() }, [recent.length])
  const commit = () => { if (txt == null) return; const v = parseTime(txt); if (v === null) { setBad(true); return } setBad(false); if (v) onChange(v); setTxt(null) }
  const show = v => v ? v.replace(/^0(\d)/, '$1') : ''
  return <div>
    <input className={'inp' + (bad ? ' bad' : '')} inputMode="numeric" placeholder="e.g. 950 or 9:50" value={txt ?? show(value)}
      onFocus={e => e.target.select()} onChange={e => { setTxt(e.target.value); setBad(false) }} onBlur={commit} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); commit() } }} />
    <div className="quick-t">
      <button type="button" className="qt" onClick={() => onChange(new Date().toTimeString().slice(0, 5))}>Now</button>
      <button type="button" className="qt" onClick={() => onChange(shift(value, -5))}>−5m</button>
      <button type="button" className="qt" onClick={() => onChange(shift(value, 5))}>+5m</button>
      {top.map(v => <button key={v} type="button" className={'qt' + (value === v ? ' on' : '')} onClick={() => onChange(v)}>{show(v)}</button>)}
    </div>
  </div>
}

// Screenshots: the first is the cover (t.img), the rest live in t.shots. Paste (Ctrl/Cmd+V anywhere in the form), drop several, or choose files.
export const shotsOf = t => [...(t?.img || t?.imgPath ? [{ id: 'main', img: t.img, imgPath: t.imgPath }] : []), ...(t?.shots || [])]
function Shots({ t, setT, readOnly }) {
  const [over, setOver] = useState(false), [msg, setMsg] = useState(''), [view, setView] = useState(-1)
  const list = shotsOf(t)
  const addImgs = imgs => setT(p => {
    let n = { ...p, shots: [...(p.shots || [])] }
    for (const img of imgs) { if (!n.img && !n.imgPath) n = { ...n, img, imgPath: '' }; else n.shots.push({ id: uid().slice(0, 8), img, imgPath: '' }) }
    return n
  })
  const take = async files => { const ok = [...(files || [])].filter(f => f?.type?.startsWith('image/')); if (!ok.length) return false; addImgs(await Promise.all(ok.map(f => resizeImage(f, 1600)))); setMsg(''); return true }
  const remove = i => setT(p => {
    if (i > 0 || !(p.img || p.imgPath)) { const k = (p.img || p.imgPath) ? i - 1 : i; return { ...p, shots: (p.shots || []).filter((_, j) => j !== k) } }
    const [first, ...rest] = p.shots || []
    return first ? { ...p, img: first.img, imgPath: first.imgPath || '', shots: rest } : { ...p, img: '', imgPath: '' }
  })
  useEffect(() => {
    if (readOnly) return
    const h = e => { const fs = [...(e.clipboardData?.items || [])].filter(i => i.type.startsWith('image/')).map(i => i.getAsFile()); if (fs.length) { e.preventDefault(); take(fs) } }
    window.addEventListener('paste', h); return () => window.removeEventListener('paste', h)
  }, [readOnly])
  useEffect(() => { if (view < 0) return; const h = e => { if (e.key === 'ArrowRight') setView(v => (v + 1) % list.length); if (e.key === 'ArrowLeft') setView(v => (v - 1 + list.length) % list.length); if (e.key === 'Escape') { e.stopPropagation(); setView(-1) } }; window.addEventListener('keydown', h, true); return () => window.removeEventListener('keydown', h, true) }, [view, list.length])
  const fromClipboard = async () => {
    try {
      const got = []
      for (const item of await navigator.clipboard.read()) { const type = item.types.find(x => x.startsWith('image/')); if (type) got.push(new File([await item.getType(type)], 'clip', { type })) }
      if (!(await take(got))) setMsg('No image in the clipboard')
    } catch { setMsg('Browser blocked clipboard access — press Ctrl/Cmd+V instead') }
  }
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)
  const cur = list[view]
  return <div>
    {list.length > 0 && <div className={'shots' + (list.length === 1 ? ' one' : '')}>{list.map((x, i) => <div key={x.id} className="shot-t">
      {x.img ? <img src={x.img} alt="" onClick={() => setView(i)} /> : <div className="shot-ph">Loading…</div>}
      {i === 0 && list.length > 1 && <span className="shot-cov">cover</span>}
      {!readOnly && <button type="button" className="shot-x" aria-label="Remove screenshot" onClick={() => remove(i)}>×</button>}</div>)}</div>}
    {readOnly && !list.length && <div className="note">No screenshot</div>}
    {!readOnly && <label className={'dropzone' + (over ? ' over' : '') + (list.length ? ' compact' : '')}
      onDragOver={e => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)}
      onDrop={e => { e.preventDefault(); setOver(false); take(e.dataTransfer.files) }}>
      <input type="file" accept="image/*" multiple hidden onChange={e => { take(e.target.files); e.target.value = '' }} />
      {!list.length && <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="4" /><circle cx="9" cy="9" r="2" /><path d="M21 15l-5-5L5 21" /></svg>}
      <b className="dz-title">{list.length ? 'Add another screenshot' : 'Paste a screenshot'} <kbd>{isMac ? '⌘' : 'Ctrl'}</kbd><kbd>V</kbd></b>
      <span>{list.length ? 'drop images here · click to choose files' : 'or drop images here · click to choose files · several at once'}</span>
      <button type="button" className="btn sm" onClick={e => { e.preventDefault(); fromClipboard() }}>Paste from clipboard</button>
    </label>}
    {msg && <div className="note" style={{ marginTop: 6 }}>{msg}</div>}
    {cur && createPortal(<div className="lightbox" role="dialog" aria-label="Screenshot" onClick={e => e.target === e.currentTarget && setView(-1)}>
      {cur.img && <img src={cur.img} alt="" />}
      <button type="button" className="lb-x" aria-label="Close" onClick={() => setView(-1)}>×</button>
      {list.length > 1 && <><button type="button" className="lb-nav l" aria-label="Previous screenshot" onClick={() => setView(v => (v - 1 + list.length) % list.length)}>‹</button>
        <button type="button" className="lb-nav r" aria-label="Next screenshot" onClick={() => setView(v => (v + 1) % list.length)}>›</button>
        <span className="lb-n">{view + 1} / {list.length}</span></>}
    </div>, document.body)}
  </div>
}

const DETAIL_KEYS = ['entry', 'exit', 'stop', 'qty', 'fees', 'holdMin', 'emotion', 'mistake']
const hasDetails = t => { const b = blank([], []); return DETAIL_KEYS.some(k => t[k] !== '' && t[k] != null && String(t[k]) !== String(b[k] ?? '')) || (t.tags || []).length > 0 }
// add your own ticker: symbol + $ per 1.0 move (P&L from points needs it)
function AddTicker({ settings, onAdd }) {
  const [k, setK] = useState(''), [pv, setPv] = useState('')
  const mine = settings?.instruments || {}
  const sym = k.trim().toUpperCase().replace(/[^A-Z0-9!._-]/g, '')
  const ok = sym && +pv > 0 && !(INSTRUMENTS[sym] && !INSTRUMENTS[sym].custom)
  return <div className="addt">
    <div className="addt-row"><input className="inp" placeholder="Ticker, e.g. ES" value={k} autoCapitalize="characters" autoCorrect="off" onChange={e => setK(e.target.value)} />
      <input className="inp" inputMode="decimal" placeholder="$ per 1.0 move" value={pv} onChange={e => setPv(e.target.value.replace(',', '.'))} onKeyDown={e => e.key === 'Enter' && ok && onAdd(sym, { label: sym, pv: +pv })} />
      <button type="button" className="btn sm primary" disabled={!ok} onClick={() => onAdd(sym, { label: sym, pv: +pv })}>Add</button></div>
    <div className="quick-t">{TICKER_PRESETS.filter(([s]) => !INSTRUMENTS[s]).map(([s, v]) => <button key={s} type="button" className="qt" title={`$${v} per 1.0`} onClick={() => onAdd(s, { label: s, pv: v })}>{s}</button>)}</div>
    {sym && INSTRUMENTS[sym] && !INSTRUMENTS[sym].custom && <div className="note">{sym} is already in the list.</div>}
    {Object.keys(mine).length > 0 && <div className="note" style={{ marginTop: 4 }}>Yours: {Object.entries(mine).map(([s, o]) => `${s} ($${o.pv})`).join(' · ')} — edit or remove in Trades → Commissions.</div>}
  </div>
}

function Form({ init, accounts, known, comm, dims, settings, setSettings, allTrades, onSave, onDelete, onClose, isNew , readOnly, comments }) {
  const [full, setFullS] = useState(() => !!settings?.tradeFormFull || hasDetails(init) || readOnly)
  const setFull = v => { setFullS(v); setSettings?.(s => ({ ...s, tradeFormFull: v })) }   // remembered for next time
  const [t, setT] = useState({ tags: [], mae: '', mfe: '', maeR: '', mfeR: '', holdMin: '', fees: '', ...init, accountId: init.accountId || accounts.find(a => a.name === init.account)?.id || '' })
  const set = (k, v) => setT(p => ({ ...p, [k]: v }))
  const [addT, setAddT] = useState(false)
  // R is required: typed, or worked out from entry / stop / P&L
  const rEff = t.r !== '' && t.r != null && isFinite(+t.r) ? +t.r : calcR(t), needR = !readOnly && rEff == null
  const riskDef = +(settings?.risk?.maxRisk || 0)
  const auto = () => {
    const gross = calcPnl(t); if (gross === null) return
    const fees = t.fees !== '' ? +t.fees : +((comm?.[t.instr] || 0) * (+t.qty || 1)).toFixed(2)
    const n = { ...t, fees, pnl: +(gross - fees).toFixed(2) }; const r = calcR(n); setT({ ...n, r: r ?? n.r })
  }
  const sel = (k, opts) => <select className="sel" value={t[k]} onChange={e => set(k, e.target.value)}>{opts.map(o => <option key={o.v ?? o} value={o.v ?? o}>{o.l ?? o}</option>)}</select>
  const num = (k, l) => <div><label>{l}</label><input className="inp" type="number" step="any" value={t[k]} onChange={e => set(k, e.target.value)} /></div>
  // number with one-tap presets (R values, minutes)
  const pick = (k, l, opts, suf = 'R') => <div><label>{l}</label><input className="inp" type="number" step="any" inputMode="decimal" value={t[k] ?? ''} onChange={e => set(k, e.target.value)} />
    <div className="quick-t">{opts.map(v => <button key={v} type="button" className={'qt' + (t[k] !== '' && t[k] != null && +t[k] === v ? ' on' : '')} onClick={() => set(k, +t[k] === v && t[k] !== '' ? '' : v)}>{v > 0 && suf === 'R' && k === 'r' ? '+' : ''}{v}{suf}</button>)}</div></div>
  return <>
    <h2>{isNew ? 'New trade' : 'Trade'}{readOnly && <span className="badge" style={{ marginLeft: 10, fontSize: 11, verticalAlign: 'middle' }}>read-only</span>}</h2>
    <fieldset className="rofs" disabled={readOnly}><div className="form">
      <div><label>Date</label><input className="inp" type="date" value={t.date} onChange={e => set('date', e.target.value)} />
        <div className="quick-t">{[['Today', 0], ['Yesterday', 1]].map(([l, n]) => { const d = new Date(); d.setDate(d.getDate() - n); const v = ymd(d)
          return <button key={l} type="button" className={'qt' + (t.date === v ? ' on' : '')} onClick={() => set('date', v)}>{l}</button> })}</div></div>
      <div><label>Entry time</label><TimeField value={t.time} onChange={v => set('time', v)} recent={allTrades} /></div>
      <div><label>Instrument</label>
        <div style={{ display: 'flex', gap: 6 }}><select className="sel" style={{ flex: 1 }} value={t.instr} onChange={e => set('instr', e.target.value)}>
          {Object.entries(INSTRUMENTS).map(([v, o]) => <option key={v} value={v}>{o.label}</option>)}
          {t.instr && !INSTRUMENTS[t.instr] && <option value={t.instr}>{t.instr}</option>}</select>
          {setSettings && !readOnly && <button type="button" className="btn sm" title="Add a ticker" onClick={() => setAddT(v => !v)}>{addT ? '×' : '+'}</button>}</div>
        {addT && <AddTicker settings={settings} onAdd={(k, o) => { setSettings(s => ({ ...s, instruments: { ...(s.instruments || {}), [k]: o } })); set('instr', k); setAddT(false) }} />}</div>
      <div><label>Side</label><div className="seg"><button className={'l' + (t.side === 'Long' ? ' on' : '')} onClick={() => set('side', 'Long')}>Long</button><button className={'s' + (t.side === 'Short' ? ' on' : '')} onClick={() => set('side', 'Short')}>Short</button></div></div>
      <div><label>Account</label>{accounts.length ? <><select className="sel" value={t.accountId} onChange={e => setT(p => ({ ...p, accountId: e.target.value, account: accounts.find(a => a.id === e.target.value)?.name || '' }))}><option value="">—</option>
        {accounts.filter(isOpenAcc).map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
        {accounts.some(a => !isOpenAcc(a)) && <optgroup label="Closed">{accounts.filter(a => !isOpenAcc(a)).map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</optgroup>}</select>
</> : <input className="inp" value={t.account} placeholder="Add accounts in Accounts tab" onChange={e => set('account', e.target.value)} />}</div>
      <div><label>Net P&L $ (after fees)</label><PnlField value={t.pnl} onChange={v => set('pnl', v)} /></div>
      <div className={needR ? 'need-r' : ''}>{pick('r', 'Result, R — required', [-1, -0.5, 0, 0.5, 1, 1.5, 2, 3])}
        {needR && <div className="need-r-msg">{riskDef > 0 && t.pnl !== '' ? <button type="button" className="btn sm" onClick={() => set('r', +(+t.pnl / riskDef).toFixed(2))}>= P&L ÷ ${riskDef} risk</button> : null}
          <small>Enter R (or entry and stop in details) — without R the trade can’t be compared or reviewed.</small></div>}</div>
      {pick('maeR', 'MAE, R — went against you', [0.1, 0.25, 0.5, 0.75, 1])}
      {pick('mfeR', 'MFE, R — went in your favor', [0.25, 0.5, 0.75, 1, 1.5, 2, 3])}
      <div className="full"><label>Setup</label><SetupBuilder t={t} setT={setT} dims={dims} /></div>
      <div className="full"><label>Taken by plan?</label><div className="seg" style={{ maxWidth: 320 }}>
        <button className={'l' + (t.onPlan === 'yes' ? ' on' : '')} onClick={() => set('onPlan', t.onPlan === 'yes' ? '' : 'yes')}>By plan</button>
        <button className={'s' + (t.onPlan === 'no' ? ' on' : '')} onClick={() => set('onPlan', t.onPlan === 'no' ? '' : 'no')}>Off plan</button></div></div>
      <div className="full"><label>Execution quality</label><div className="stars">{[1, 2, 3, 4, 5].map(n => <button key={n} className={n <= t.rating ? 'on' : ''} onClick={() => set('rating', n)}>★</button>)}</div></div>
      <div className="full"><label>Screenshots</label><Shots t={t} setT={setT} readOnly={readOnly} /></div>
      <div className="full"><label>Note</label><textarea className="inp" rows={full ? 4 : 2} placeholder="Why you took it, what you learned…" value={t.note} onChange={e => set('note', e.target.value)} /></div>
    </div>
    {!readOnly && <button type="button" className="more-btn" onClick={() => setFull(!full)}>
      <span>{full ? '− Hide details' : '+ More details'}</span><em>{full ? 'quick mode next time' : 'entry / exit / stop, fees, hold time, tags, emotion'}</em></button>}
    {full && <div className="form details">
      <div className="full"><label>Entry arguments (tags)</label><TagPicker value={t.tags || []} onChange={v => set('tags', v)} known={known} /></div>
      {num('entry', 'Entry')}{num('exit', 'Exit')}{num('stop', 'Stop')}{num('qty', 'Contracts')}
      <div><label>Commissions & fees $</label><input className="inp" type="number" step="any" placeholder={comm?.[t.instr] ? `auto: ${(comm[t.instr] * (+t.qty || 1)).toFixed(2)}` : '0'} value={t.fees} onChange={e => set('fees', e.target.value)} /></div>
      <div className="full"><button className="btn sm" onClick={auto}>⚡ Auto-calc net P&L and R from entry / exit / stop / fees</button></div>
      {pick('holdMin', 'Hold time, min', [1, 5, 15, 30, 60, 120], 'm')}
      <div />
      <div><label>Emotion</label>{sel('emotion', EMOTIONS)}</div>
      <div><label>Mistake</label>{sel('mistake', MISTAKES)}</div>
    </div>}
    </fieldset>
    {(() => { const w = tradeWarnings(t, allTrades || [], settings, isNew); const risk = tradeRisk(t)
      return <>{risk > 0 && <div className="note" style={{ marginTop: 14 }}>Risk on this trade: ${risk.toFixed(0)}</div>}
        {w.map((x, i) => <div key={i} className="warnbox" style={{ marginTop: 8, borderColor: 'rgba(248,113,113,.4)', color: '#fecaca' }}>{x}</div>)}</> })()}
    {!isNew && comments && <Thread c={comments} type="trade" id={t.id} title={readOnly ? 'Feedback on this trade' : 'Mentor feedback'} placeholder={readOnly ? 'What should they notice about this trade?' : 'Reply or ask your mentor…'} />}
    <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 22 }}>
      {readOnly ? <button className="btn" onClick={onClose}>Close</button> : <>
      {!isNew && <button className="btn danger" onClick={() => confirm('Delete this trade?') && onDelete(t.id)}>Delete</button>}
      <button className="btn" onClick={onClose}>Cancel</button>
      <button className="btn primary" disabled={needR} title={needR ? 'Enter the result in R first' : undefined} onClick={() => !needR && onSave({ ...t, pnl: t.pnl === '' ? 0 : +t.pnl, fees: t.fees === '' ? '' : +t.fees, r: rEff, maeR: t.maeR === '' || t.maeR == null ? '' : Math.abs(+t.maeR), mfeR: t.mfeR === '' || t.mfeR == null ? '' : Math.abs(+t.mfeR) })}>Save</button></>}</div>
  </>
}

export default function Trades({ trades: liveTrades, btTrades = [], allTrades, setTrades, accounts, settings, setSettings, focus, clearFocus, readOnly, comments }) {
  const [scope, setScope] = useState('live')
  const trades = scope === 'bt' ? btTrades : scope === 'all' ? [...liveTrades, ...btTrades] : liveTrades
  const cnt = useMemo(() => { const m = {}; for (const c of comments?.list || []) if (c.target_type === 'trade') m[c.target_id] = (m[c.target_id] || 0) + 1; return m }, [comments?.list])
  const [view, setView] = useState('table'), [imp, setImp] = useState(false), [msg, setMsg] = useState(''), [showComm, setShowComm] = useState(false)
  const [q, setQ] = useState(''), [f, setF] = useState({ instr: '', account: '', side: '', res: '', tag: '' }), [sort, setSort] = useState({ k: 'date', d: -1 }), [edit, setEdit] = useState(null)
  useEffect(() => { if (focus) { const t = allTrades.find(x => x.id === focus); if (t) setEdit({ t, isNew: false }); clearFocus?.() } }, [focus])
  const known = useMemo(() => [...new Set(trades.flatMap(t => t.tags || []))], [trades])
  const rows = useMemo(() => trades.filter(t =>
    (!f.instr || t.instr === f.instr) && (!f.account || accName(accounts, t) === f.account) && (!f.side || t.side === f.side) && (!f.tag || (t.tags || []).includes(f.tag)) &&
    (!f.res || (f.res === 'win' ? t.pnl > 0 : t.pnl < 0)) && (!q || (setupCode(t) + ' ' + JSON.stringify({ ...t, img: '' })).toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => { const x = a[sort.k], y = b[sort.k]; const n = typeof x === 'number'; return (n ? x - y : String(x).localeCompare(String(y))) * sort.d || (a.time || '').localeCompare(b.time || '') * sort.d }), [trades, q, f, sort])
  const save = t => { if (t.accountId && t.accountId !== settings?.lastAccId) setSettings?.(s => ({ ...s, lastAccId: t.accountId }))
    const isNew = !allTrades.some(x => x.id === t.id), full = hasSetup(t) && shotsOf(t).length && (t.note || '').trim()
    sfx(isNew ? (full ? 'complete' : +t.pnl > 0 ? 'win' : 'trade') : full ? 'complete' : 'add')
    setTrades(isNew ? [...allTrades, t] : allTrades.map(x => x.id === t.id ? t : x)); setEdit(null) }
  useEffect(() => { const h = e => e.key === 'Escape' && setEdit(null); window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h) }, [])
  const open = t => setEdit({ t, isNew: false })
  const th = (k, l) => <th onClick={() => setSort(s => ({ k, d: s.k === k ? -s.d : -1 }))}>{l}{sort.k === k ? (sort.d > 0 ? ' ▲' : ' ▼') : ''}</th>
  const uniq = k => [...new Set(trades.map(t => k === 'account' ? accName(accounts, t) : t[k]).filter(Boolean))]
  const F = (k, l, opts) => <select className="sel" value={f[k]} onChange={e => setF({ ...f, [k]: e.target.value })}><option value="">{l}</option>{opts.map(o => <option key={o.v ?? o} value={o.v ?? o}>{o.l ?? o}</option>)}</select>
  return (
    <div>
      <div className="toolbar">
        <div className="seg" style={{ width: 'auto' }}>{[['table', 'Table'], ['gallery', 'Gallery'], ['cal', 'Calendar']].map(([k, l]) => <button key={k} className={view === k ? 'on l' : ''} style={{ padding: '6px 14px', background: view === k ? 'rgba(255,255,255,.16)' : undefined, color: view === k ? '#fff' : undefined, fontWeight: view === k ? 700 : 400 }} onClick={() => setView(k)}>{l}</button>)}</div>
        {btTrades.length > 0 && <div className="seg" style={{ width: 'auto' }}>{[['live', 'Live'], ['bt', `Backtest · ${btTrades.length}`], ['all', 'All']].map(([k, l]) => <button key={k} className={scope === k ? 'on' : ''} style={{ padding: '6px 12px' }} onClick={() => setScope(k)}>{l}</button>)}</div>}
        <input className="inp" placeholder="Search…" value={q} onChange={e => setQ(e.target.value)} />
        {F('instr', 'Instrument', uniq('instr'))}{F('account', 'Account', uniq('account'))}{F('side', 'Side', ['Long', 'Short'])}{F('res', 'Result', [{ v: 'win', l: 'Win' }, { v: 'loss', l: 'Loss' }])}{F('tag', 'Argument', known)}
        <div style={{ flex: 1 }} /><span style={{ color: '#838994' }}>{rows.length} trades</span>
        {!readOnly && <button className={'btn' + (showComm ? ' primary' : '')} onClick={() => setShowComm(!showComm)} aria-expanded={showComm}>⚙ Commissions</button>}
        {!readOnly && <button className="btn" onClick={() => setImp(true)}>Import</button>}
        {!readOnly && <button className="btn primary" onClick={() => setEdit({ t: blank(accounts, allTrades, settings), isNew: true })}>+ Trade</button>}</div>
      {showComm && <CommissionsEditor settings={settings} setSettings={setSettings} />}
      {imp && <div className="imp-modal" role="dialog" aria-label="Import trades" onClick={e => e.target === e.currentTarget && setImp(false)}>
        <div className="card imp-card"><div className="imp-h"><b>Import trades from your platform</b><button className="lk-x" aria-label="Close" onClick={() => setImp(false)}>×</button></div>
          <Suspense fallback={<div className="note">Loading…</div>}><ImportTrades trades={allTrades} setTrades={setTrades} accounts={accounts} settings={settings} onClose={n => { setImp(false); if (n) setMsg(`Imported ${n} trade${n === 1 ? '' : 's'}.`) }} /></Suspense></div></div>}
      {msg && <div className="card imp-msg" role="status">{msg}<button className="lk-x" aria-label="Dismiss" onClick={() => setMsg('')}>×</button></div>}

      {view === 'table' && <div className="card" style={{ padding: 4, overflowX: 'auto' }}>
        {rows.length ? <table><thead><tr>{th('date', 'Date')}{th('instr', 'Instr.')}{th('side', 'Side')}{th('account', 'Account')}{th('sT', 'Setup')}{th('qty', 'Qty')}{th('pnl', 'P&L')}{th('r', 'R')}<th>Arguments</th>{th('rating', '★')}<th></th></tr></thead>
          <tbody><AnimatePresence initial={false}>{rows.map(t =>
            <motion.tr key={t.id} onClick={() => open(t)}>
              <td>{t.date} <span style={{ color: '#838994' }}>{t.time}</span></td><td>{t.instr}</td><td><span className={'tag ' + t.side.toLowerCase()}>{t.side}</span></td>
              <td>{accName(accounts, t)}{(a => a?.status === 'Funded' || a?.fromId ? <span className="ph funded">Funded</span> : null)(accOf(accounts, t))}</td><td style={{ fontWeight: 500 }}>{setupCode(t)}{t.onPlan === 'no' && <span className="tag" style={{ marginLeft: 6, color: '#f87171' }}>off-plan</span>}</td><td>{t.qty}</td><td className={tone(t.pnl)}><b>{money(+t.pnl, 2)}</b></td><td className={tone(+t.r)}>{t.r !== '' ? (+t.r).toFixed(2) : ''}</td>
              <td style={{ maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis' }}>{(t.tags || []).map(g => <span key={g} className="tag" style={{ marginRight: 4 }}>{g}</span>)}</td>
              <td style={{ color: '#d4d4d8' }}>{'★'.repeat(t.rating || 0)}</td><td style={{ whiteSpace: 'nowrap' }}>{t.img || t.imgPath ? '🖼' + ((t.shots || []).length ? ' ' + (1 + t.shots.length) : '') : ''}{cnt[t.id] ? <span className="ccount">💬 {cnt[t.id]}</span> : ''}</td></motion.tr>)}</AnimatePresence></tbody></table>
          : <div className="empty">No matching trades</div>}
      </div>}

      {view === 'gallery' && (rows.length ? <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(250px,1fr))', gap: 14 }}>
        {rows.map((t, i) => <motion.div key={t.id} className="card" style={{ padding: 0, overflow: 'hidden', cursor: 'pointer' }} onClick={() => open(t)}>
          <div style={{ height: 150, background: t.img ? `url(${t.img}) center/cover` : `linear-gradient(135deg, ${+t.pnl >= 0 ? 'rgba(63,207,142,.10)' : 'rgba(242,85,90,.10)'}, rgba(255,255,255,.015))`, display: 'grid', placeItems: 'center', position: 'relative' }}>
            {!t.img && <span style={{ fontSize: 30, fontWeight: 700, opacity: .35 }}>{t.instr}</span>}
            {(t.shots || []).length > 0 && <span className="shot-n">🖼 {1 + t.shots.length}</span>}
            <b className={tone(+t.pnl)} style={{ position: 'absolute', right: 10, top: 10, background: 'rgba(0,0,0,.7)', padding: '3px 10px', borderRadius: 999 }}>{money(+t.pnl)}</b></div>
          <div style={{ padding: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><b>{t.instr} <span className={'tag ' + t.side.toLowerCase()}>{t.side}</span></b><span style={{ color: '#838994', fontSize: 12 }}>{t.date}</span></div>
            <div style={{ color: '#838994', fontSize: 12, margin: '2px 0 8px' }}>{setupCode(t)} · {accName(accounts, t)}{t.r !== '' ? ` · ${(+t.r).toFixed(2)}R` : ''}</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>{(t.tags || []).slice(0, 4).map(g => <span key={g} className="tag">{g}</span>)}</div>
          </div></motion.div>)}</div> : <div className="card empty">No matching trades</div>)}

      {view === 'cal' && <Calendar trades={rows} onOpen={id => open(trades.find(x => x.id === id))} />}

      <AnimatePresence>{edit && <>
        <motion.div className="drawer-bg" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { duration: .3 } }} exit={{ opacity: 0, transition: { duration: .2 } }} onClick={() => setEdit(null)} />
        <motion.div className="drawer" initial={{ transform: 'translateX(105%)' }} animate={{ transform: 'translateX(0%)', transition: { duration: .4, ease: [.32, .72, 0, 1] } }} exit={{ transform: 'translateX(105%)', transition: { duration: .25, ease: [.23, 1, .32, 1] } }}>
          <Form init={edit.t} isNew={edit.isNew} accounts={accounts} known={known} comm={settings?.comm} dims={settings?.dims} settings={settings} setSettings={setSettings} allTrades={allTrades} readOnly={readOnly} comments={comments} onSave={save} onClose={() => setEdit(null)} onDelete={id => { sfx('spend'); setTrades(allTrades.filter(x => x.id !== id)); setEdit(null) }} />
        </motion.div></>}</AnimatePresence>
    </div>)
}
