import { useEffect, useState } from 'react'
import { animate, motion } from 'framer-motion'
import { money, plain, tone } from './utils'

export function CountUp({ value, fmt = v => v.toFixed(0), dur = 1.1 }) {
  const [v, setV] = useState(0)
  useEffect(() => { const c = animate(0, value, { duration: dur, ease: [.16, 1, .3, 1], onUpdate: setV }); return () => c.stop() }, [value])
  return <>{fmt(isFinite(v) ? v : value)}</>
}
export const fadeUp = i => ({ initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, transition: { delay: i * 0.04, duration: .45, ease: [.16, 1, .3, 1] } })

export function Tile({ label, value, fmt, color, sub, i = 0 }) {
  return (
    <motion.div className="card tile hover" {...fadeUp(i)}>
      <small>{label}</small>
      <b className={color}>{typeof value === 'number' ? <CountUp value={value} fmt={fmt} /> : value}</b>
      {sub && <div><span>{sub}</span></div>}
    </motion.div>
  )
}
export const Tip = ({ active, payload, label, f = money }) => active && payload?.length ? (
  <div className="rc-tip"><div style={{ color: '#8b8b94' }}>{label ?? payload[0].payload.name}</div>
    {payload.map((p, i) => <div key={i} className={tone(p.value)}>{f(p.value)}</div>)}</div>) : null
export { money, plain }

// Number field that lets you clear it, type decimals ("1.", "0.5") and negative signs.
// Keeps its own text while focused and reports a number upward only when the text is a valid number.
export function NumInput({ value, onChange, min, max, step = 'any', className = 'inp', ...rest }) {
  const [txt, setTxt] = useState(value ?? '')
  const [focus, setFocus] = useState(false)
  useEffect(() => { if (!focus) setTxt(value ?? '') }, [value, focus])
  const commit = s => {
    if (s === '' || s === '-' || s === '.' || /[.,]$/.test(s)) return
    let n = +String(s).replace(',', '.'); if (!isFinite(n)) return
    if (min != null && n < min) return
    if (max != null && n > max) return
    onChange(n)
  }
  return <input {...rest} className={className} type="text" inputMode="decimal" value={txt}
    onFocus={() => setFocus(true)}
    onChange={e => { const s = e.target.value.replace(/[^\d.,-]/g, ''); setTxt(s); commit(s) }}
    onBlur={() => { setFocus(false); let n = +String(txt).replace(',', '.'); if (txt === '' || !isFinite(n)) n = min ?? 0; if (min != null) n = Math.max(min, n); if (max != null) n = Math.min(max, n); onChange(n); setTxt(n) }} />
}
