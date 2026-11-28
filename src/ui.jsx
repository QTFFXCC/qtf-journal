import { useEffect, useState } from 'react'
import { animate, motion } from 'framer-motion'
import { money, plain, tone } from './utils'

// Numbers are data the user reads: render the value, never count up from zero on mount.
export function CountUp({ value, fmt = v => v.toFixed(0) }) { return <>{fmt(value)}</> }
// Card entrances removed: tabs are switched many times a day, a stagger there reads as delay.
export const fadeUp = () => ({})

export function Tile({ label, value, fmt, color, sub, i = 0 }) {
  return (
    <motion.div className="card tile hover">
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

// Brand mark: a Q whose tail breaks out of the ring as a rising equity line.
export function Logo({ size = 30 }) {
  return <svg className="logo" width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
    <defs><linearGradient id="lg-t" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#3f3f46" /><stop offset="1" stopColor="#111113" /></linearGradient>
      <linearGradient id="lg-s" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="#a1a1aa" /><stop offset="1" stopColor="#fff" /></linearGradient></defs>
    <rect x="1" y="1" width="62" height="62" rx="18" fill="url(#lg-t)" stroke="rgba(255,255,255,.16)" />
    <path d="M41.5 41.5A14 14 0 1 1 46 31" fill="none" stroke="url(#lg-s)" strokeWidth="5" strokeLinecap="round" />
    <path className="logo-tail" d="M33 37l6-6 4 4 9-11" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" pathLength="1" />
  </svg>
}
