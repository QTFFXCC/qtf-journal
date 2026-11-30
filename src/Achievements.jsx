import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { FIRMS } from './config'
import { C } from './theme'
import { NumInput } from './ui'
import { money, plain, resizeImage, todayStr, uid } from './utils'

const tip = { contentStyle: { background: 'rgba(24,24,27,.92)', border: '1px solid rgba(255,255,255,.16)', borderRadius: 10, fontSize: 12 }, cursor: { fill: 'rgba(255,255,255,.04)' } }
const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)
const fromFile = f => resizeImage(f, 1800, 0.85)

// Milestones — unlocked from the certificates you upload.
function badges(list) {
  const n = list.length, total = list.reduce((s, c) => s + (+c.amount || 0), 0)
  const best = Math.max(0, ...list.map(c => +c.amount || 0)), firms = new Set(list.map(c => c.firm).filter(Boolean)).size
  const months = new Set(list.map(c => (c.date || '').slice(0, 7)).filter(Boolean)).size
  return [
    ['First payout', n >= 1, 'The first one is the hardest'],
    ['10 payouts', n >= 10, `${Math.min(n, 10)}/10`],
    ['50 payouts', n >= 50, `${Math.min(n, 50)}/50`],
    ['100 payouts', n >= 100, `${Math.min(n, 100)}/100`],
    ['$10k paid', total >= 1e4, plain(Math.min(total, 1e4)) + ' / $10k'],
    ['$50k paid', total >= 5e4, plain(Math.min(total, 5e4)) + ' / $50k'],
    ['$100k paid', total >= 1e5, plain(Math.min(total, 1e5)) + ' / $100k'],
    ['$5k in one payout', best >= 5000, 'best ' + plain(best)],
    ['3 firms paid you', firms >= 3, `${Math.min(firms, 3)}/3 firms`],
    ['12 paid months', months >= 12, `${Math.min(months, 12)}/12 months`],
  ]
}

export default function Achievements({ certs = [], setCerts, readOnly }) {
  const [open, setOpen] = useState(null)
  const [firm, setFirm] = useState('All'), [year, setYear] = useState('All')
  const [over, setOver] = useState(false), [msg, setMsg] = useState('')
  const fileRef = useRef()

  const addFiles = async files => {
    const imgs = [...files].filter(f => f?.type?.startsWith('image/')); if (!imgs.length) return
    const made = []
    for (const f of imgs) made.push({ id: uid(), date: todayStr(), amount: '', firm: '', note: '', img: await fromFile(f), imgPath: '' })
    setCerts(cur => [...made, ...cur])
    if (made.length === 1) setOpen(made[0])
    setMsg('')
  }
  useEffect(() => {
    const h = e => {
      if (open || readOnly) return // the editor handles its own paste
      const fs = [...(e.clipboardData?.items || [])].filter(i => i.type.startsWith('image/')).map(i => i.getAsFile())
      if (fs.length) { e.preventDefault(); addFiles(fs) }
    }
    window.addEventListener('paste', h); return () => window.removeEventListener('paste', h)
  }, [open])
  useEffect(() => { const h = e => e.key === 'Escape' && setOpen(null); window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h) }, [])
  const fromClipboard = async () => {
    try {
      const out = []
      for (const item of await navigator.clipboard.read()) { const t = item.types.find(x => x.startsWith('image/')); if (t) out.push(new File([await item.getType(t)], 'clip', { type: t })) }
      out.length ? addFiles(out) : setMsg('No image in the clipboard')
    } catch { setMsg(`Browser blocked clipboard access — press ${isMac ? '⌘' : 'Ctrl'}+V instead`) }
  }

  const firms = useMemo(() => [...new Set(certs.map(c => c.firm).filter(Boolean))].sort(), [certs])
  const years = useMemo(() => [...new Set(certs.map(c => (c.date || '').slice(0, 4)).filter(Boolean))].sort().reverse(), [certs])
  const list = certs.filter(c => (firm === 'All' || c.firm === firm) && (year === 'All' || (c.date || '').startsWith(year)))
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
  const total = list.reduce((s, c) => s + (+c.amount || 0), 0)
  const amounts = list.map(c => +c.amount || 0).filter(Boolean)
  const best = amounts.length ? Math.max(...amounts) : 0
  const first = [...list].map(c => c.date).filter(Boolean).sort()[0]
  const monthly = useMemo(() => {
    const m = {}; for (const c of list) if (c.date) m[c.date.slice(0, 7)] = (m[c.date.slice(0, 7)] || 0) + (+c.amount || 0)
    return Object.entries(m).sort().map(([k, v]) => ({ m: k, v }))
  }, [list])
  const B = badges(certs)
  const save = c => { setCerts(cur => cur.some(x => x.id === c.id) ? cur.map(x => x.id === c.id ? c : x) : [c, ...cur]); setOpen(null) }

  return <div>
    <div className="card hero payhero">
      <div className="hero-l">
        <div className="eyebrow"><i className="dot pos" />All-time payouts{firm !== 'All' || year !== 'All' ? ` · ${[firm !== 'All' && firm, year !== 'All' && year].filter(Boolean).join(' · ')}` : ''}</div>
        <div className="big pos">{plain(total)}</div>
        <div className="chips">
          {[['Payouts', list.length, amounts.length < list.length ? `${list.length - amounts.length} without amount` : 'certificates'],
            ['Largest', plain(best), list.find(c => +c.amount === best)?.firm || '—'],
            ['Average', plain(amounts.length ? total / amounts.length : 0), 'per payout'],
            ['Since', first || '—', `${new Set(list.map(c => c.firm).filter(Boolean)).size} firms`]].map(([l, v, s]) =>
            <div key={l} className="chip"><small>{l}</small><b>{v}</b><span>{s}</span></div>)}
        </div>
      </div>
      <div className="hero-r paychart">
        {monthly.length > 0 ? <ResponsiveContainer width="100%" height="100%"><BarChart data={monthly} margin={{ top: 10, right: 0, left: 0, bottom: 0 }}>
          <CartesianGrid stroke={C.grid} vertical={false} /><XAxis dataKey="m" stroke={C.axis} fontSize={11} tickLine={false} minTickGap={20} />
          <YAxis stroke={C.axis} fontSize={11} tickLine={false} width={48} tickFormatter={v => '$' + (v >= 1000 ? (v / 1000).toFixed(0) + 'k' : v)} />
          <Tooltip {...tip} formatter={v => [money(v), 'Paid']} />
          <Bar dataKey="v" fill={C.win} radius={[6, 6, 2, 2]} isAnimationActive={false} />
        </BarChart></ResponsiveContainer> : <div className="note" style={{ alignSelf: 'center' }}>Monthly payouts appear here.</div>}
      </div>
    </div>

    <div className="badges">{B.map(([t, on, sub]) => <div key={t} className={'ach' + (on ? ' on' : '')}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        {on ? <><circle cx="12" cy="9" r="6" /><path d="M8.5 14 7 22l5-3 5 3-1.5-8" /><path d="m9.5 9 1.7 1.7L14.5 7.5" /></> : <><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>}
      </svg><div><b>{t}</b><span>{sub}</span></div></div>)}</div>

    <div className="toolbar" style={{ marginTop: 18 }}>
      {!readOnly && <><button className="btn primary" onClick={() => fileRef.current.click()}>+ Upload certificates</button>
      <button className="btn" onClick={fromClipboard}>Paste from clipboard</button>
      <button className="btn" onClick={() => setOpen({ id: uid(), date: todayStr(), amount: '', firm: '', note: '', img: '', imgPath: '' })}>+ Payout without image</button></>}
      <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={e => { addFiles(e.target.files); e.target.value = '' }} />
      {firms.length > 0 && <div className="seg">{['All', ...firms].map(f => <button key={f} className={firm === f ? 'on' : ''} onClick={() => setFirm(f)}>{f}</button>)}</div>}
      {years.length > 1 && <select className="sel" style={{ width: 'auto' }} value={year} onChange={e => setYear(e.target.value)}>{['All', ...years].map(y => <option key={y}>{y}</option>)}</select>}
    </div>
    {msg && <div className="note" style={{ marginBottom: 10 }}>{msg}</div>}

    <div className={'gallery' + (over ? ' over' : '')} onDragOver={e => { e.preventDefault(); setOver(true) }} onDragLeave={e => e.currentTarget === e.target && setOver(false)}
      onDrop={e => { e.preventDefault(); setOver(false); !readOnly && addFiles(e.dataTransfer.files) }}>
      {!list.length && readOnly && <div className="card empty" style={{ gridColumn: '1 / -1' }}>No payout certificates uploaded yet.</div>}
      {!list.length && !readOnly && <div className="dropzone big-drop" onClick={() => fileRef.current.click()}>
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="9" r="6" /><path d="M8.5 14 7 22l5-3 5 3-1.5-8" /></svg>
        <b className="dz-title">Drop your payout certificates here</b>
        <span>or paste with <kbd>{isMac ? '⌘' : 'Ctrl'}</kbd> <kbd>V</kbd> · select many files at once</span></div>}
      {list.map(c => <button key={c.id} className="cert" onClick={() => setOpen(c)}>
        {c.img ? <img src={c.img} alt="" loading="lazy" /> : c.imgPath ? <div className="cert-ph">Loading…</div> : <div className="cert-ph">No image</div>}
        <div className="cert-meta"><b className={+c.amount ? 'pos' : 'mut'}>{+c.amount ? plain(+c.amount) : 'Set amount'}</b><span>{[c.firm, c.date].filter(Boolean).join(' · ')}</span></div>
      </button>)}
    </div>

    <AnimatePresence>{open && <>
      <motion.div className="drawer-bg" initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { duration: .3 } }} exit={{ opacity: 0, transition: { duration: .2 } }} onClick={() => setOpen(null)} />
      <motion.div className="drawer" initial={{ transform: 'translateX(105%)' }} animate={{ transform: 'translateX(0%)', transition: { duration: .4, ease: [.32, .72, 0, 1] } }} exit={{ transform: 'translateX(105%)', transition: { duration: .25, ease: [.23, 1, .32, 1] } }}>
        <CertForm readOnly={readOnly} init={open} firms={[...new Set([...FIRMS, ...firms])]} isOld={certs.some(x => x.id === open.id)} onSave={save} onClose={() => setOpen(null)}
          onDelete={() => confirm('Delete this certificate?') && (setCerts(cur => cur.filter(x => x.id !== open.id)), setOpen(null))} />
      </motion.div></>}</AnimatePresence>
  </div>
}

function CertForm({ init, firms, isOld, onSave, onClose, onDelete, readOnly }) {
  const [c, setC] = useState(init)
  const set = (k, v) => setC(p => ({ ...p, [k]: v }))
  const fileRef = useRef()
  const take = async f => f?.type?.startsWith('image/') && set('img', await fromFile(f)) // new image → re-upload
  useEffect(() => {
    if (readOnly) return
    const h = e => { const f = [...(e.clipboardData?.items || [])].find(i => i.type.startsWith('image/'))?.getAsFile(); if (f) { e.preventDefault(); take(f).then(() => set('imgPath', '')) } }
    window.addEventListener('paste', h); return () => window.removeEventListener('paste', h)
  }, [])
  if (readOnly) return <>
    <h2>Payout certificate</h2>
    {c.img ? <a href={c.img} target="_blank" rel="noreferrer"><img className="cert-full" src={c.img} alt="" /></a> : <div className="note">No image</div>}
    <div className="acc-sum" style={{ gridTemplateColumns: 'repeat(3,1fr)' }}><div><small>Amount</small><b className="pos">{+c.amount ? plain(+c.amount) : '—'}</b></div><div><small>Firm</small><b>{c.firm || '—'}</b></div><div><small>Date</small><b>{c.date || '—'}</b></div></div>
    {c.note && <div className="hw-body" style={{ marginTop: 12 }}>{c.note}</div>}
    <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 20 }}><button className="btn" onClick={onClose}>Close</button></div>
  </>
  return <>
    <h2>Payout certificate</h2>
    {c.img ? <img className="cert-full" src={c.img} alt="" />
      : <div className="dropzone" onClick={() => fileRef.current.click()}><b className="dz-title">Add the certificate image</b><span>click, drop or paste <kbd>{isMac ? '⌘' : 'Ctrl'}</kbd> <kbd>V</kbd></span></div>}
    <input ref={fileRef} type="file" accept="image/*" hidden onChange={async e => { await take(e.target.files[0]); set('imgPath', '') }} />
    <div className="form" style={{ marginTop: 14 }}>
      <div><label>Amount received $</label><NumInput className="inp" autoFocus={!c.amount} value={c.amount} onChange={v => set('amount', v)} /></div>
      <div><label>Date</label><input className="inp" type="date" value={c.date || ''} onChange={e => set('date', e.target.value)} /></div>
      <div className="full"><label>Firm</label><input className="inp" list="certfirms" value={c.firm} onChange={e => set('firm', e.target.value)} /><datalist id="certfirms">{firms.map(f => <option key={f} value={f} />)}</datalist></div>
      <div className="full"><label>Note</label><input className="inp" value={c.note || ''} onChange={e => set('note', e.target.value)} placeholder="Account, cycle, anything worth remembering" /></div>
    </div>
    <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 20, flexWrap: 'wrap' }}>
      {c.img && <button className="btn" onClick={() => fileRef.current.click()}>Replace image</button>}
      {isOld && <button className="btn danger" onClick={onDelete}>Delete</button>}
      <button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" onClick={() => onSave(c)}>Save</button></div>
  </>
}
