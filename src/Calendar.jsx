import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { setupCode } from './setup'
import { money, MONTHS, tone } from './utils'

export default function Calendar({ trades, onOpen }) {
  const now = new Date()
  const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() })
  const [dir, setDir] = useState(1)
  const [sel, setSel] = useState(null)
  const go = d => { setDir(d); setYm(({ y, m }) => { const n = new Date(y, m + d, 1); return { y: n.getFullYear(), m: n.getMonth() } }) }
  const byDay = {}
  trades.forEach(t => { (byDay[t.date] ||= { pnl: 0, n: 0 }); byDay[t.date].pnl += +t.pnl || 0; byDay[t.date].n++ })
  const first = new Date(ym.y, ym.m, 1), start = (first.getDay() + 6) % 7, dim = new Date(ym.y, ym.m + 1, 0).getDate()
  const cells = []; for (let i = 0; i < start; i++) cells.push(null); for (let d = 1; d <= dim; d++) cells.push(d)
  while (cells.length % 7) cells.push(null)
  const weeks = []; for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7))
  const key = d => `${ym.y}-${String(ym.m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
  const monthTotal = Object.entries(byDay).filter(([k]) => k.startsWith(key(1).slice(0, 7))).reduce((a, [, v]) => a + v.pnl, 0)
  const maxAbs = Math.max(1, ...Object.values(byDay).map(v => Math.abs(v.pnl)))
  const bg = v => v > 0 ? `rgba(123,216,143,${.1 + .32 * v / maxAbs})` : v < 0 ? `rgba(255,107,94,${.1 + .32 * -v / maxAbs})` : undefined
  return (
    <div className="card">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <button className="btn sm" onClick={() => go(-1)}>←</button><b style={{ fontSize: 15, minWidth: 190, textAlign: 'center' }}>{MONTHS[ym.m]} {ym.y}</b><button className="btn sm" onClick={() => go(1)}>→</button></div>
        <b className={tone(monthTotal)} style={{ fontSize: 18 }}>{money(monthTotal)}</b>
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={ym.y + '-' + ym.m} initial={{ opacity: 0, x: 30 * dir }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 * dir }} transition={{ duration: .22 }}>
          <div className="cal">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => <div className="h" key={d}>{d}</div>)}<div className="h">Week</div>
            {weeks.map((w, wi) => { const wt = w.reduce((a, d) => a + (d ? (byDay[key(d)]?.pnl || 0) : 0), 0); const wn = w.reduce((a, d) => a + (d ? (byDay[key(d)]?.n || 0) : 0), 0)
              return [...w.map((d, di) => { const v = d && byDay[key(d)]
                return <div key={wi + '-' + di} className={'day' + (d ? '' : ' off')} role={v ? 'button' : undefined} tabIndex={v ? 0 : -1} onKeyDown={e => (e.key === 'Enter' || e.key === ' ') && d && setSel(key(d))} onClick={() => d && setSel(key(d))} style={{ background: v ? bg(v.pnl) : undefined, cursor: v ? 'pointer' : 'default', outline: sel === key(d || 0) ? '1px solid rgba(255,255,255,.5)' : 'none' }}>
                  <small>{d || ''}</small>{v && <div><b className={tone(v.pnl)}>{money(v.pnl)}</b><div className="c">{v.n} {v.n === 1 ? 'trade' : 'trades'}</div></div>}</div> }),
                <div key={'w' + wi} className="wk"><b className={tone(wt)}>{wn ? money(wt) : '—'}</b><small style={{ color: '#838994' }}>{wn ? wn + (wn === 1 ? ' trade' : ' trades') : ''}</small></div>] })}
          </div>
        </motion.div></AnimatePresence>
      {sel && trades.some(t => t.date === sel) && <motion.div key={sel} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} style={{ marginTop: 18 }}>
        <h3 style={{ margin: '0 0 10px', fontSize: 10, color: '#838994' }}>Trades · {sel}</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(210px,1fr))', gap: 10 }}>
          {trades.filter(t => t.date === sel).map(t => <div key={t.id} className="card hover" style={{ padding: 12, cursor: 'pointer' }} onClick={() => onOpen?.(t.id)}>
            {t.img && <img src={t.img} className="shot" style={{ marginTop: 0, marginBottom: 8, height: 90, objectFit: 'cover' }} />}
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><b>{t.instr} <span className={'tag ' + t.side.toLowerCase()}>{t.side}</span></b><b className={tone(+t.pnl)}>{money(+t.pnl)}</b></div>
            <small style={{ color: '#838994' }}>{setupCode(t)}</small></div>)}</div></motion.div>}
    </div>)
}
