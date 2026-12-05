import { useEffect, useState } from 'react'
import { animate, motion } from 'framer-motion'
import { money, plain, tone } from './utils'
import { Info } from './Viz'
import { tipFor } from './help'

// Numbers are data the user reads: render the value, never count up from zero on mount.
export function CountUp({ value, fmt = v => v.toFixed(0) }) { return <>{fmt(value)}</> }
// Card entrances removed: tabs are switched many times a day, a stagger there reads as delay.
export const fadeUp = () => ({})

const condensed = new Set()
export function Tile({ label, value, fmt, color, sub, i = 0, info }) {
  const tip = info ?? tipFor(label)
  const [first] = useState(() => { const f = !condensed.has(label); condensed.add(label); return f })
  return (
    <motion.div className={'card tile hover' + (first ? ' condense' : '')} style={first ? { '--d': (i % 8) * 50 + 'ms' } : undefined}>
      <small>{label}{tip && <Info text={tip} />}</small>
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

// Brand mark "Stipple": a Q made of dots, the tail is one solid dot. The dots gather into place once per page load.
const ringDots = n => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2 - Math.PI / 2; return [30 + 17 * Math.cos(a), 30 + 17 * Math.sin(a)] })
let logoPlayed = false
export function Logo({ size = 30, plain = false }) {
  const [gather] = useState(() => { const g = !logoPlayed; logoPlayed = true; return g })
  const n = size <= 24 ? 12 : 20, r = size <= 24 ? 3.6 : 2.7
  const ink = '#f5f5f7'
  return <svg className={'logo' + (gather ? ' gather' : '')} width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
    {!plain && <><defs><linearGradient id="lg-ink" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2a2a2d" /><stop offset="1" stopColor="#0b0b0c" /></linearGradient></defs>
      <rect x=".5" y=".5" width="63" height="63" rx="16" fill="url(#lg-ink)" stroke="rgba(255,255,255,.18)" /></>}
    <g transform="translate(-1.5 -1.5) scale(1.05)">
      {ringDots(n).map(([x, y], i) => <circle key={i} cx={x} cy={y} r={r} fill={ink} style={{ '--i': i, '--dx': (Math.cos(i * 2.4) * 22).toFixed(1) + 'px', '--dy': (Math.sin(i * 3.7) * 22).toFixed(1) + 'px' }} />)}
      <circle className="logo-tail" cx="49" cy="49" r="6" fill={ink} />
    </g>
  </svg>
}
