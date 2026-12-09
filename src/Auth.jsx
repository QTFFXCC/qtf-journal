import { useEffect, useState } from 'react'
import { Logo } from './ui'
import { idbGet, idbSet } from './db'

// Full-screen sign-in. Nothing of the journal renders until a user is signed in.
export function AuthScreen({ auth, recovery }) {
  // an invite link (?invite=CODE) opens straight on sign-up with the code filled in
  const urlInvite = (() => { try { return new URLSearchParams(location.search).get('invite') || '' } catch { return '' } })()
  const [mode, setMode] = useState(recovery ? 'newpw' : urlInvite ? 'up' : 'in')   // in | up | reset | newpw
  const [email, setEmail] = useState(''), [pw, setPw] = useState(''), [invite, setInvite] = useState(urlInvite)
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState(null)
  useEffect(() => { if (recovery) setMode('newpw') }, [recovery])
  const go = async () => {
    setMsg(null)
    if (mode !== 'newpw' && !/\S+@\S+\.\S+/.test(email)) return setMsg({ err: true, t: 'Enter a valid email' })
    if ((mode === 'in' || mode === 'up' || mode === 'newpw') && pw.length < 6) return setMsg({ err: true, t: 'Password must be at least 6 characters' })
    if (mode === 'up' && !invite.trim()) return setMsg({ err: true, t: 'Registration is by invitation only — enter the invite code from your mentor.' })
    setBusy(true)
    const r = mode === 'in' ? await auth.signIn(email, pw) : mode === 'up' ? await auth.signUp(email, pw, invite) : mode === 'reset' ? await auth.reset(email) : await auth.setPassword(pw)
    setBusy(false)
    if (r.error) return setMsg({ err: true, t: /invalid login/i.test(r.error.message) ? 'Wrong email or password'
      : /invite|database error saving new user/i.test(r.error.message) ? 'This invite code is not valid, already used or expired — ask your mentor for a new one.'
      : /banned/i.test(r.error.message) ? 'This account is blocked.' : r.error.message })
    if (mode === 'up' && !r.data?.session) setMsg({ t: 'Account created. Check your email for the confirmation link, then sign in.' })
    if (mode === 'reset') setMsg({ t: 'Password reset link sent — open it from your email.' })
  }
  const title = { in: 'Sign in to your journal', up: 'Create your journal', reset: 'Reset your password', newpw: 'Set a new password' }[mode]
  const cta = { in: 'Sign in', up: 'Create account', reset: 'Send reset link', newpw: 'Save password' }[mode]
  return <div className="authwrap">
    <div className="silk" aria-hidden="true"><i /><i /><i /></div><div className="grain" />
    <form className="card authcard" onSubmit={e => { e.preventDefault(); go() }}>
      <div className="authbrand"><Logo size={44} /><span className="wordmark">QTF<em>Journal</em></span></div>
      <h2>{title}</h2>
      {mode !== 'newpw' && <><label htmlFor="au-email">Email</label><input id="au-email" className="inp" type="email" autoComplete="email" autoCapitalize="none" value={email} onChange={e => setEmail(e.target.value)} autoFocus /></>}
      {mode !== 'reset' && <><label htmlFor="au-pw">{mode === 'newpw' ? 'New password' : 'Password'}</label>
        <input id="au-pw" className="inp" type="password" autoComplete={mode === 'in' ? 'current-password' : 'new-password'} value={pw} onChange={e => setPw(e.target.value)} autoFocus={mode === 'newpw'} /></>}
      {mode === 'up' && <><label htmlFor="au-inv">Invite code</label><input id="au-inv" className="inp" autoCapitalize="characters" autoComplete="off" placeholder="From your mentor" value={invite} onChange={e => setInvite(e.target.value.toUpperCase())} /></>}
      {msg && <div className={'authmsg' + (msg.err ? ' err' : '')}>{msg.t}</div>}
      <button className="btn primary authbtn" disabled={busy}>{busy ? '…' : cta}</button>
      {mode !== 'newpw' && <div className="authlinks">
        {mode === 'in' ? <><button type="button" onClick={() => { setMode('up'); setMsg(null) }}>I have an invite</button><button type="button" onClick={() => { setMode('reset'); setMsg(null) }}>Forgot password?</button></>
          : <button type="button" onClick={() => { setMode('in'); setMsg(null) }}>← Back to sign in</button>}
      </div>}
      <p className="authnote">{mode === 'up' ? 'QTF Journal is private: accounts are created by invitation from a mentor.' : 'Your journal is stored only in your account — sign in on any device to open it.'}</p>
    </form>
  </div>
}

export const Splash = ({ text = 'Loading your journal…', err, onRetry, onSignOut }) => <div className="authwrap">
  <div className="silk" aria-hidden="true"><i /><i /><i /></div><div className="grain" />
  <div className="splash"><Logo size={52} /><div>{err ? 'Could not load your journal' : text}</div>
    {err && <><div className="note">{err}</div><div style={{ display: 'flex', gap: 8 }}><button className="btn" onClick={onRetry}>Retry</button><button className="btn" onClick={onSignOut}>Sign out</button></div></>}</div>
</div>

// One-time: data that older versions kept inside this browser. It may belong to any
// account that was used here, so the user decides: import into the current account or delete.
const LEGACY = ['qtf-trades', 'qtf-accounts', 'qtf-days', 'qtf-certs']
const LS = ['qtf-settings', 'qtf-sim', 'qtf-sim-presets', 'qtf-sim-history']
export async function clearLegacy() {
  try { for (const k of LEGACY) await idbSet(k, undefined) } catch {}
  try { for (const k of [...LS, ...Object.keys(localStorage).filter(k => k.startsWith('qtf-sync-meta'))]) localStorage.removeItem(k) } catch {}
}
export function LegacyBanner({ email, j }) {
  const [old, setOld] = useState(null)
  useEffect(() => { (async () => {
    try {
      const v = await Promise.all(LEGACY.map(k => idbGet(k)))
      const o = { trades: v[0] || [], accounts: v[1] || [], days: v[2] || [], certs: v[3] || [] }
      if (o.trades.length + o.accounts.length + o.days.length + o.certs.length) setOld(o); else clearLegacy()
    } catch {}
  })() }, [])
  if (!old) return null
  const add = (set, list) => set(cur => { const ids = new Set(cur.map(x => x.id)); return [...cur, ...list.filter(x => !ids.has(x.id)).map(x => ({ ...x, imgPath: x.img ? '' : x.imgPath }))] })
  const importIt = () => { add(j.setTrades, old.trades); add(j.setAccounts, old.accounts); add(j.setDays, old.days); add(j.setCerts, old.certs); clearLegacy(); setOld(null) }
  const n = [[old.trades.length, 'trades'], [old.accounts.length, 'accounts'], [old.days.length, 'journal days'], [old.certs.length, 'certificates']].filter(x => x[0]).map(x => x.join(' ')).join(', ')
  return <div className="card legacy">
    <div><b>An old copy of a journal is stored in this browser</b><div className="note">{n}. Earlier versions kept data locally, so this copy may belong to any account that signed in here. Import adds only items your account doesn't already have.</div></div>
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}><button className="btn primary" onClick={importIt}>Import into {email}</button>
      <button className="btn" onClick={() => confirm('Delete the old copy from this browser? Your cloud journal is not affected.') && (clearLegacy(), setOld(null))}>Delete it</button></div>
  </div>
}
