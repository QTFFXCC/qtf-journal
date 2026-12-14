import { useMemo, useState } from 'react'
import { sfx } from './sfx'
import { removeUserImage, uploadUserImage } from './cloud'
import { usePicUrl } from './Backdrop'
import { DEFAULT_DIMS, DIM_LABEL } from './setup'
import { money, stats, uid as newId } from './utils'
import { Info, StippleLines, VHead } from './Viz'

// Playbook: named plays (your setups) with rules, examples and live stats from the journal,
// plus the building blocks (T / M / I / Target / RR codes) they're made of.
const matches = (t, p) => {
  if (p.sT && !(t.sT || '').split('+').some(x => p.sT.split('+').includes(x))) return false
  if (p.sM && t.sM !== p.sM) return false
  if (p.sI?.length && !p.sI.every(i => (t.sI || []).includes(i))) return false
  if (p.instr && t.instr !== p.instr) return false
  return !!(p.sT || p.sM || p.sI?.length)
}
const codeOf = p => [p.sT, p.sM, ...(p.sI || [])].filter(Boolean).join('+') || '—'

function Shot({ path, onRemove }) {
  const u = usePicUrl(path), [big, setBig] = useState(false)
  return <span className="pb-shot">{u ? <img src={u} alt="Example chart" onClick={() => setBig(true)} /> : <i />}
    {onRemove && <button className="lk-x" aria-label="Remove picture" onClick={onRemove}>×</button>}
    {big && u && <div className="pb-zoom" onClick={() => setBig(false)} role="dialog" aria-label="Example chart"><img src={u} alt="" /></div>}</span>
}

function PlayCard({ p, trades, dims, onEdit, onDelete }) {
  const list = useMemo(() => trades.filter(t => matches(t, p)), [trades, p])
  const s = stats(list), rs = list.map(t => t.r).filter(v => v !== '' && v != null && isFinite(+v)).map(Number)
  const sorted = [...list].sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || ''))); let v = 0
  const curve = sorted.map(t => (v += +t.pnl || 0))
  const name = (d, c) => (dims[d] || []).find(x => x.code === c)?.name
  return <div className="card vcard pb-card">
    <VHead title={p.name || codeOf(p)} right={<span className="pb-code">{codeOf(p)}{p.instr ? ' · ' + p.instr : ''}</span>} />
    <div className="pb-body">
      <div className="pb-stats">
        <div><small>Trades</small><b>{s.n}</b></div><div><small>Win rate</small><b>{s.n ? s.winrate.toFixed(0) + '%' : '—'}</b></div>
        <div><small>Profit factor</small><b>{s.n ? (isFinite(s.pf) ? s.pf.toFixed(2) : '∞') : '—'}</b></div><div><small>Expectancy</small><b>{s.n ? money(s.expectancy) : '—'}</b></div>
        <div><small>Avg R</small><b>{rs.length ? (rs.reduce((a, b) => a + b, 0) / rs.length).toFixed(2) + 'R' : '—'}</b></div><div><small>Net</small><b>{s.n ? money(s.total) : '—'}</b></div>
      </div>
      {curve.length > 1 && <StippleLines height={120} series={[{ name: 'Net', data: [0, ...curve], main: true }]} labels={['start', ...sorted.map(t => t.date)]} />}
      <div className="pb-parts">{[['T', p.sT], ['M', p.sM], ['I', (p.sI || []).join('+')]].filter(x => x[1]).map(([d, c]) => <span key={d}><small>{DIM_LABEL[d]}</small>{c}{c.split('+').map(x => name(d, x)).filter(Boolean).length ? ' — ' + c.split('+').map(x => name(d, x)).filter(Boolean).join(', ') : ''}</span>)}</div>
      {p.when && <div className="pb-sec"><small>When it shows up</small><p>{p.when}</p></div>}
      {p.rules?.filter(Boolean).length > 0 && <div className="pb-sec"><small>Entry rules</small><ol>{p.rules.filter(Boolean).map((r, i) => <li key={i}>{r}</li>)}</ol></div>}
      {p.manage && <div className="pb-sec"><small>Management & exit</small><p>{p.manage}</p></div>}
      {p.invalid && <div className="pb-sec"><small>Don't take it when</small><p>{p.invalid}</p></div>}
      {p.images?.length > 0 && <div className="pb-shots">{p.images.map(x => <Shot key={x} path={x} />)}</div>}
      <div className="pb-actions"><button className="btn sm" onClick={onEdit}>Edit</button><button className="btn sm" onClick={onDelete}>Delete</button></div>
    </div>
  </div>
}

function PlayForm({ init, dims, uid, onSave, onCancel }) {
  const [p, setP] = useState({ name: '', sT: '', sM: '', sI: [], instr: '', when: '', rules: ['', '', ''], manage: '', invalid: '', images: [], ...init })
  const [busy, setBusy] = useState(false), [err, setErr] = useState('')
  const set = (k, v) => setP(x => ({ ...x, [k]: v }))
  const addImgs = async files => { setBusy(true); setErr(''); try { const out = []; for (const f of files) if (f.type?.startsWith('image/')) out.push(await uploadUserImage(uid, f, 'play')); setP(x => ({ ...x, images: [...x.images, ...out] })) } catch (e) { setErr('Upload failed — ' + (e.message || 'try again')) } setBusy(false) }
  const pick = (d, c) => d === 'I' ? set('sI', p.sI.includes(c) ? p.sI.filter(x => x !== c) : [...p.sI, c].sort())
    : d === 'T' ? set('sT', (() => { const cur = p.sT ? p.sT.split('+') : []; const n = cur.includes(c) ? cur.filter(x => x !== c) : [...cur, c].slice(-2); return n.sort().join('+') })()) : set('sM', p.sM === c ? '' : c)
  const on = (d, c) => d === 'I' ? p.sI.includes(c) : d === 'T' ? (p.sT || '').split('+').includes(c) : p.sM === c
  return <form className="card pb-form" onSubmit={e => { e.preventDefault(); if (!p.sT && !p.sM && !p.sI.length) return setErr('Pick at least one building block — that’s how trades get matched.'); onSave({ ...p, rules: p.rules.filter(r => r.trim()) }) }}
    onPaste={e => { const fs = [...(e.clipboardData?.files || [])]; if (fs.length) { e.preventDefault(); addImgs(fs) } }}>
    <input className="inp pb-name" placeholder="Name, e.g. London sweep → NY reversal" value={p.name} onChange={e => set('name', e.target.value)} aria-label="Play name" />
    {['T', 'M', 'I'].map(d => <div key={d} className="pb-pick"><small>{DIM_LABEL[d]}{d === 'T' ? ' · up to 2' : d === 'I' ? ' · any' : ''}</small>
      <div className="board-chips">{(dims[d] || []).map(x => <button type="button" key={x.code} className={'chipbtn' + (on(d, x.code) ? ' on' : '')} aria-pressed={on(d, x.code)} onClick={() => pick(d, x.code)}>{x.code}{x.name ? ' · ' + x.name : ''}</button>)}</div></div>)}
    <label className="pb-l">When it shows up<textarea className="inp" rows={2} value={p.when} onChange={e => set('when', e.target.value)} placeholder="Context: session, HTF bias, what price has to do first" /></label>
    <div className="pb-l">Entry rules{p.rules.map((r, i) => <input key={i} className="inp" value={r} placeholder={`Rule ${i + 1}`} onChange={e => set('rules', p.rules.map((x, j) => j === i ? e.target.value : x))} aria-label={'Rule ' + (i + 1)} />)}
      <button type="button" className="btn sm" onClick={() => set('rules', [...p.rules, ''])}>+ Rule</button></div>
    <label className="pb-l">Management & exit<textarea className="inp" rows={2} value={p.manage} onChange={e => set('manage', e.target.value)} placeholder="Stop, partials, target, when you move to break-even" /></label>
    <label className="pb-l">Don't take it when<textarea className="inp" rows={2} value={p.invalid} onChange={e => set('invalid', e.target.value)} placeholder="News in 15 min, already 2 losses today, range too small…" /></label>
    <div className="pb-l">Example charts <span className="note">— paste with Ctrl/⌘+V or pick files</span>
      <div className="pb-shots">{p.images.map(x => <Shot key={x} path={x} onRemove={() => { removeUserImage(x).catch(() => {}); set('images', p.images.filter(y => y !== x)) }} />)}
        <label className="pb-add">{busy ? '…' : '+'}<input type="file" accept="image/*" multiple hidden onChange={e => { addImgs([...e.target.files]); e.target.value = '' }} /></label></div></div>
    {err && <div className="note neg">{err}</div>}
    <div className="pb-actions"><button className="btn primary" type="submit">Save play</button><button type="button" className="btn" onClick={onCancel}>Cancel</button></div>
  </form>
}

function Blocks({ settings, setSettings, trades }) {
  const dims = settings.dims || DEFAULT_DIMS
  const S = (d, l) => setSettings(s => ({ ...s, dims: { ...(s.dims || DEFAULT_DIMS), [d]: l } }))
  const st = (d, code) => { const key = { T: 'sT', M: 'sM', target: 'sTarget', rr: 'sRR' }[d]; const l = trades.filter(t => d === 'I' ? (t.sI || []).includes(code) : d === 'T' ? (t.sT || '').split('+').includes(code) : t[key] === code); return l.length ? stats(l) : null }
  return <div className="card vcard"><VHead title="Building blocks" info="The codes your trades are tagged with. Plays are combinations of these. Renaming a code doesn't change trades already logged with the old one." />
    <div className="pb-blocks">{Object.keys(DEFAULT_DIMS).map(d => { const list = dims[d] || []
      return <div key={d}><div className="pb-bh">{DIM_LABEL[d]}</div>
        {list.map((it, i) => { const s = st(d, it.code); return <div key={i} className="pb-brow">
          <input className="inp" value={it.code} onChange={e => S(d, list.map((x, j) => j === i ? { ...x, code: e.target.value.trim() } : x))} aria-label={DIM_LABEL[d] + ' code'} />
          <input className="inp" placeholder="what it means" value={it.name} onChange={e => S(d, list.map((x, j) => j === i ? { ...x, name: e.target.value } : x))} aria-label={DIM_LABEL[d] + ' name'} />
          <span className="pb-bs">{s ? `${s.n} · ${s.winrate.toFixed(0)}% · ${money(s.total)}` : '—'}</span>
          <button className="lk-x" aria-label={'Remove ' + it.code} onClick={() => S(d, list.filter((_, j) => j !== i))}>×</button></div> })}
        <button className="btn sm" onClick={() => { const pre = { T: 'T', M: 'M', I: 'I' }[d]; S(d, [...list, { code: pre ? pre + (list.length + 1) : '', name: '' }]) }}>+ Add</button></div> })}</div>
  </div>
}

export default function Playbook({ allTrades, trades, settings, setSettings, uid }) {
  const all = allTrades || trades, plays = settings.playbook || [], dims = settings.dims || DEFAULT_DIMS
  const [edit, setEdit] = useState(null), [view, setView] = useState('plays')
  const save = p => { sfx('add'); setSettings(s => { const l = s.playbook || []; return { ...s, playbook: l.some(x => x.id === p.id) ? l.map(x => x.id === p.id ? p : x) : [...l, { ...p, id: newId() }] } }); setEdit(null) }
  const del = p => { if (!confirm(`Delete play “${p.name || codeOf(p)}”?`)) return; (p.images || []).forEach(x => removeUserImage(x).catch(() => {})); setSettings(s => ({ ...s, playbook: (s.playbook || []).filter(x => x.id !== p.id) })) }
  const ranked = [...plays].map(p => ({ p, s: stats(all.filter(t => matches(t, p))) })).sort((a, b) => b.s.total - a.s.total)
  return <div>
    <div className="pb-top"><div className="seg" role="tablist">{[['plays', `Plays · ${plays.length}`], ['blocks', 'Building blocks']].map(([k, l]) => <button key={k} role="tab" aria-selected={view === k} className={view === k ? 'on' : ''} onClick={() => setView(k)}>{l}</button>)}</div>
      {view === 'plays' && !edit && <button className="btn primary" onClick={() => setEdit({})}>+ New play</button>}</div>
    {view === 'blocks' ? <Blocks settings={settings} setSettings={setSettings} trades={all} /> : <>
      {edit && <PlayForm init={edit} dims={dims} uid={uid} onSave={save} onCancel={() => setEdit(null)} />}
      {!plays.length && !edit && <div className="card pb-empty"><b>Write down your setups once.</b><p className="note">A play is a combination of your building blocks (e.g. T1 + M2) with the rules you follow, what invalidates it and example charts. Every trade tagged with those codes is counted, so each play shows its real win rate and expectancy.</p><button className="btn primary" onClick={() => setEdit({})}>+ New play</button></div>}
      {ranked.length > 1 && <div className="card vcard pb-rank"><VHead title="Plays ranked" info="All your plays by net P&L from the journal." />
        <div className="budgets">{ranked.map(({ p, s }) => <div key={p.id} className="bud" style={{ gridTemplateColumns: '1fr auto auto' }}><span>{p.name || codeOf(p)}</span><small className="note">{s.n} trades · {s.winrate.toFixed(0)}%</small><b>{money(s.total)}</b>
          <i className="kbar"><i style={{ width: Math.min(100, Math.abs(s.total) / Math.max(1, ...ranked.map(r => Math.abs(r.s.total))) * 100) + '%', opacity: s.total < 0 ? .4 : 1 }} /></i></div>)}</div></div>}
      <div className="pb-grid">{plays.map(p => edit?.id === p.id ? null : <PlayCard key={p.id} p={p} trades={all} dims={dims} onEdit={() => setEdit(p)} onDelete={() => del(p)} />)}</div>
    </>}
  </div>
}
