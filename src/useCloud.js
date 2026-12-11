import { useEffect, useRef, useState } from 'react'
import { downloadImg, loadAll, pushChanges, sb, uploadPendingImages } from './cloud'
import { mergeSettings } from './settings'
import { getProfile, touch } from './mentor'

const EMPTY = { trades: [], accounts: [], days: [], certs: [], expenses: [], habits: [], plans: [] }
const redirect = () => /^https?:/.test(location.href) ? location.origin + location.pathname : undefined

// The journal lives only in the cloud. Data is loaded for the signed-in user,
// edits are pushed ~0.8 s later, and everything is wiped from memory on sign-out
// or when another user signs in.
export function useJournal() {
  const [session, setSession] = useState(undefined)            // undefined = still checking
  const [recovery, setRecovery] = useState(false)
  const [data, setData] = useState(EMPTY)
  const [settings, setSettingsS] = useState(() => mergeSettings(null))
  const [loaded, setLoaded] = useState(false), [profile, setProfile] = useState(null)
  const [status, setStatus] = useState({ state: 'loading' })   // loading | saving | synced | error | offline
  const snap = useRef(null), owner = useRef(null), busy = useRef(false), again = useRef(false), dirty = useRef(false)
  const refs = useRef({}); refs.current = { data, settings }
  const uid = session?.user?.id

  useEffect(() => {
    sb.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: sub } = sb.auth.onAuthStateChange((ev, s) => { setSession(s); if (ev === 'PASSWORD_RECOVERY') setRecovery(true) })
    return () => sub.subscription.unsubscribe()
  }, [])

  const setCol = k => v => setData(d => ({ ...d, [k]: typeof v === 'function' ? v(d[k]) : v }))
  const setSettings = v => setSettingsS(s => typeof v === 'function' ? v(s) : v)

  // (re)load whenever the signed-in user changes — never carry data between users
  useEffect(() => {
    let alive = true
    setData(EMPTY); setSettingsS(mergeSettings(null)); setLoaded(false); setProfile(null); snap.current = null; owner.current = null; dirty.current = false
    if (!uid) return
    setStatus({ state: 'loading' })
    getProfile(uid).then(p => alive && setProfile(p || { role: 'student' }), () => alive && setProfile({ role: 'student' })); touch()
    loadAll(uid).then(({ data: d, snap: s }) => {
      if (!alive) return
      snap.current = s; owner.current = uid
      setData({ trades: d.trades, accounts: d.accounts, days: d.days, certs: d.certs, expenses: d.expenses || [], habits: d.habits || [], plans: d.plans || [] }); setSettingsS(mergeSettings(d.settings))
      setLoaded(true); setStatus({ state: 'synced', at: Date.now() })
      fetchImages(d.trades, setCol('trades')); fetchImages(d.certs, setCol('certs'))
    }).catch(e => alive && setStatus({ state: 'error', msg: e.message || String(e) }))
    return () => { alive = false }
  }, [uid])

  async function fetchImages(list, set) {
    for (const t of list.filter(t => t.imgPath && !t.img)) {
      if (owner.current !== uid) return
      try { const img = await downloadImg(t.imgPath); set(cur => cur.map(x => x.id === t.id && !x.img ? { ...x, img } : x)) } catch {}
    }
    for (const t of list.filter(t => (t.shots || []).some(s => s.imgPath && !s.img))) for (const sh of t.shots.filter(s => s.imgPath && !s.img)) {
      if (owner.current !== uid) return
      try { const img = await downloadImg(sh.imgPath); set(cur => cur.map(x => x.id === t.id ? { ...x, shots: (x.shots || []).map(y => y.id === sh.id && !y.img ? { ...y, img } : y) } : x)) } catch {}
    }
  }
  async function upload(u, list, set) {
    const up = await uploadPendingImages(u, list); if (!up) return list
    const paths = new Map(up.filter(t => t.imgPath).map(t => [t.id, t]))
    const byId = new Map(up.map(t => [t.id, t]))
    set(cur => cur.map(t => { const x = paths.get(t.id); let n = x && !t.imgPath && t.img === x.img ? { ...t, imgPath: x.imgPath } : t
      const u = byId.get(t.id)
      if (u?.shots && n.shots?.some(s => !s.imgPath)) n = { ...n, shots: n.shots.map(s => { const m = u.shots.find(y => y.id === s.id); return m && !s.imgPath && m.imgPath && m.img === s.img ? { ...s, imgPath: m.imgPath } : s }) }
      return n }))
    return up
  }
  async function save() {
    const u = owner.current
    if (!u || !snap.current || u !== uid) return
    if (busy.current) { again.current = true; return }
    busy.current = true; setStatus(s => ({ ...s, state: 'saving' }))
    try {
      let { data: d, settings: st } = refs.current
      const trades = await upload(u, d.trades, setCol('trades')), certs = await upload(u, d.certs, setCol('certs'))
      if (owner.current !== u) return                                   // user changed mid-save
      snap.current = await pushChanges(u, { ...d, trades, certs }, st, snap.current)
      dirty.current = false; setStatus({ state: 'synced', at: Date.now() })
    } catch (e) { setStatus({ state: navigator.onLine ? 'error' : 'offline', msg: /fetch|network/i.test(e.message || '') ? "can't reach the server" : (e.message || String(e)) }) }
    finally { busy.current = false }
    if (again.current) { again.current = false; save() }
  }

  useEffect(() => {
    if (!loaded) return
    dirty.current = true
    const t = setTimeout(save, 800); return () => clearTimeout(t)
  }, [data, settings])
  useEffect(() => { const on = () => loaded && save(); window.addEventListener('online', on); return () => window.removeEventListener('online', on) }, [loaded, uid])
  useEffect(() => {
    const h = e => { if (dirty.current || busy.current) { e.preventDefault(); e.returnValue = '' } }
    window.addEventListener('beforeunload', h); return () => window.removeEventListener('beforeunload', h)
  }, [])

  const auth = {
    signIn: (email, password) => sb.auth.signInWithPassword({ email, password }),
    signUp: (email, password, invite = '') => sb.auth.signUp({ email, password, options: { emailRedirectTo: redirect(), data: { invite: String(invite || '').trim().toUpperCase() } } }),
    reset: email => sb.auth.resetPasswordForEmail(email, { redirectTo: redirect() }),
    setPassword: async password => { const r = await sb.auth.updateUser({ password }); if (!r.error) setRecovery(false); return r },
    signOut: async () => { if (dirty.current) await save(); return sb.auth.signOut() },
  }
  return {
    session, user: session?.user, profile, role: profile?.role || 'student', recovery, loaded, status, auth, syncNow: save,
    trades: data.trades, setTrades: setCol('trades'), accounts: data.accounts, setAccounts: setCol('accounts'),
    days: data.days, setDays: setCol('days'), certs: data.certs, setCerts: setCol('certs'), settings, setSettings,
    expenses: data.expenses || [], setExpenses: setCol('expenses'), habits: data.habits || [], setHabits: setCol('habits'), plans: data.plans || [], setPlans: setCol('plans'),
  }
}
