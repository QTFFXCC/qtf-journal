import { useEffect, useMemo, useState } from 'react'

// Course content for students: no selecting or copying, no printing, a faint watermark with the viewer's email,
// and a debugger trap — while devtools are open the content is blurred. Fields (homework answers) stay editable.
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c])

export default function Protected({ on, email = '', id = '', children }) {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (!on) return
    let t, alive = true
    const tick = () => {
      const a = performance.now()
      // eslint-disable-next-line no-debugger
      debugger                                     // a no-op unless devtools are open; then it pauses here
      const paused = performance.now() - a > 120
      if (alive) { setOpen(paused); t = setTimeout(tick, paused ? 400 : 1500) }
    }
    t = setTimeout(tick, 800)
    return () => { alive = false; clearTimeout(t) }
  }, [on])
  const mark = useMemo(() => {
    if (!on) return null
    const txt = esc(`${email}${id ? ' · ' + id.slice(0, 8) : ''} · ${new Date().toISOString().slice(0, 10)}`)
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="220"><text x="20" y="130" transform="rotate(-22 210 110)" fill="#fff" fill-opacity=".055" font-family="system-ui,sans-serif" font-size="14">${txt}</text></svg>`
    return `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`
  }, [on, email, id])
  if (!on) return children
  const stop = e => { if (!e.target?.closest?.('input,textarea,[contenteditable="true"]')) e.preventDefault() }
  return <div className={'protect' + (open ? ' trapped' : '')} onCopy={stop} onCut={stop}>
    <div className="protect-body">{children}</div>
    <div className="protect-mark" style={{ backgroundImage: mark }} aria-hidden="true" />
    {open && <div className="protect-msg">Закройте инструменты разработчика, чтобы продолжить · Close the developer tools to continue</div>}
  </div>
}
