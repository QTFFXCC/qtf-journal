import { useState } from 'react'

const ago = iso => {
  const s = (Date.now() - Date.parse(iso)) / 1000
  if (s < 60) return 'just now'; if (s < 3600) return Math.floor(s / 60) + 'm ago'; if (s < 86400) return Math.floor(s / 3600) + 'h ago'
  return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
}
const who = (c, me) => c.author_id === me ? 'You' : (c.author_email || 'Someone').split('@')[0]

// A feedback thread attached to a trade, a journal day, or the general channel.
export function Thread({ c, type, id = '', title = 'Mentor feedback', placeholder, compact }) {
  const [txt, setTxt] = useState(''), [busy, setBusy] = useState(false), [err, setErr] = useState('')
  if (!c) return null
  const items = c.of(type, id)
  const send = async () => {
    const body = txt.trim(); if (!body || busy) return
    setBusy(true); setErr('')
    try { await c.add(type, id, body); setTxt('') } catch (e) { setErr(e.message || 'Could not send') }
    setBusy(false)
  }
  return <div className={'thread' + (compact ? ' compact' : '')}>
    {title && <div className="thread-h"><span>{title}</span>{items.length > 0 && <small>{items.length}</small>}</div>}
    {items.map(m => <div key={m.id} className={'msg' + (m.author_id === c.me ? ' mine' : '') + (m.author_role === 'mentor' || m.author_role === 'admin' ? ' coach' : '')}>
      <div className="msg-h"><b>{who(m, c.me)}</b>{m.author_role && m.author_role !== 'student' && <span className="role">{m.author_role}</span>}<span>{ago(m.created_at)}</span>
        {m.author_id === c.me && <button className="x" title="Delete" onClick={() => confirm('Delete this message?') && c.remove(m.id)}>×</button>}</div>
      <div className="msg-b">{m.body}</div></div>)}
    <div className="composer">
      <textarea className="inp" rows={2} value={txt} placeholder={placeholder || 'Write a comment…'} onChange={e => setTxt(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) send() }} />
      <button className="btn primary sm" disabled={busy || !txt.trim()} onClick={send}>Send</button>
    </div>
    {err && <div className="note" style={{ color: 'var(--loss)' }}>{err}</div>}
  </div>
}
