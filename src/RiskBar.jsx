import { motion } from 'framer-motion'
import { dayStatus } from './risk'

const COL = { ok: '#4ade80', warn: '#fb923c', stop: '#f87171', off: 'rgba(255,255,255,.3)' }
export default function RiskBar({ trades, accounts, settings, goSettings }) {
  const s = dayStatus(trades, accounts, settings)
  if (!s.configured && !s.acc.length) return <div className="note" style={{ margin: '0 0 12px' }}>
    Set your daily risk rules in <a style={{ textDecoration: 'underline', cursor: 'pointer' }} onClick={goSettings}>Data & settings</a> to get live alerts here.</div>
  return (
    <motion.div className="card riskbar" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }}
      style={{ padding: '12px 16px', marginBottom: 14, borderColor: s.level === 'stop' ? 'rgba(248,113,113,.45)' : s.level === 'warn' ? 'rgba(251,146,60,.35)' : undefined }}>
      {s.dayStop && <div style={{ fontWeight: 600, marginBottom: 10, color: '#fca5a5' }}>Stop trading for today — a limit is hit. Close the platform.</div>}
      <div className="riskgrid">
        {s.items.map(i => <div key={i.k}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 12 }}><span className="note">{i.label}</span><b style={{ color: COL[i.level], fontWeight: 600 }}>{i.value}</b></div>
          <div className="bar" style={{ height: 4, marginTop: 5 }}><motion.div initial={{ width: 0 }} animate={{ width: Math.min(100, i.pct * 100) + '%' }} transition={{ duration: .8 }} style={{ background: COL[i.level] }} /></div></div>)}
        {s.acc.map(a => <div key={a.name} style={{ fontSize: 12 }}><span className="note">{a.name}</span><div style={{ color: COL[a.level], fontWeight: 600 }}>{a.text}</div></div>)}
      </div>
    </motion.div>)
}
