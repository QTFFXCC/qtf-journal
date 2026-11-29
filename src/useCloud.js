import { useEffect, useRef, useState } from 'react'
import { downloadImg, fullSync, pushChanges, sb, uploadPendingImages } from './cloud'

export function useCloud({ trades, setTrades, accounts, setAccounts, days, setDays, certs = [], setCerts = () => {}, settings, setSettings, ready }) {
  const [session, setSession] = useState(null)
  const [status, setStatus] = useState({ state: 'local' })   // local | syncing | synced | error | offline
  const refs = useRef({}); refs.current = { trades, accounts, days, certs, settings }
  const busy = useRef(false), again = useRef(false), synced = useRef(false)
  const uid = session?.user?.id

  useEffect(() => {
    sb.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: sub } = sb.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  async function fetchImages(list, set = setTrades) {
    for (const t of list.filter(t => t.imgPath && !t.img)) {
      try { const img = await downloadImg(t.imgPath); set(cur => cur.map(x => x.id === t.id && !x.img ? { ...x, img } : x)) } catch {}
    }
  }
  async function upload(list, set) {
    const up = await uploadPendingImages(uid, list); if (!up) return list
    const paths = new Map(up.filter(t => t.imgPath).map(t => [t.id, t]))
    set(cur => cur.map(t => { const u = paths.get(t.id); return u && !t.imgPath && t.img === u.img ? { ...t, imgPath: u.imgPath } : t }))
    return up
  }
  async function run(full) {
    if (!uid) return
    if (busy.current) { again.current = true; return }
    busy.current = true; setStatus(s => ({ ...s, state: 'syncing' }))
    try {
      let { trades, accounts, days, certs, settings } = refs.current
      trades = await upload(trades, setTrades)
      certs = await upload(certs, setCerts)
      if (full || !synced.current) {
        const r = await fullSync(uid, { trades, accounts, days, certs }, settings)
        setTrades(r.trades); setAccounts(r.accounts); setDays(r.days); setCerts(r.certs)
        if (JSON.stringify(r.settings) !== JSON.stringify(settings)) setSettings(r.settings)
        synced.current = true; fetchImages(r.trades); fetchImages(r.certs, setCerts)
      } else await pushChanges(uid, { trades, accounts, days, certs }, settings)
      setStatus({ state: 'synced', at: Date.now() })
    } catch (e) { setStatus({ state: navigator.onLine ? 'error' : 'offline', msg: /fetch|network/i.test(e.message || '') ? "can't reach the server" : (e.message || String(e)) }) }
    busy.current = false
    if (again.current) { again.current = false; run(false) }
  }

  useEffect(() => { synced.current = false; if (uid && ready) run(true); if (!uid) setStatus({ state: 'local' }) }, [uid, ready])
  useEffect(() => { if (!uid || !synced.current) return; const t = setTimeout(() => run(false), 1500); return () => clearTimeout(t) }, [trades, accounts, days, certs, settings])
  useEffect(() => { const on = () => uid && run(false); window.addEventListener('online', on); return () => window.removeEventListener('online', on) }, [uid])

  const auth = {
    signIn: (email, password) => sb.auth.signInWithPassword({ email, password }),
    signUp: (email, password) => sb.auth.signUp({ email, password, options: { emailRedirectTo: /^https?:/.test(location.href) ? location.origin + location.pathname : undefined } }),
    reset: email => sb.auth.resetPasswordForEmail(email, { redirectTo: /^https?:/.test(location.href) ? location.origin + location.pathname : undefined }),
    signOut: () => sb.auth.signOut(),
  }
  return { session, user: session?.user, status, syncNow: () => run(true), auth }
}
