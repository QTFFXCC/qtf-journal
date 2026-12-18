import { useState } from 'react'
import { MONTHS, money, todayStr } from './utils'

// Dashboard blocks: order and width (out of 12 columns) are yours, saved with your settings.
export const BLOCKS = {
  kpis: 'Key numbers', equity: 'Equity · next 50 replayed', today: 'Today', calendar: 'Calendar',
  halfhour: 'P&L by half hour', scatter: 'Hold time × result', edge: 'Edge vs break-even',
  weekday: 'By weekday', instrument: 'By instrument', setups: 'By theory + model', mistakes: 'Cost of mistakes', discipline: 'Cost of discipline',
}
export const DEFAULT_LAYOUT = [
  ['kpis', 12], ['equity', 8], ['today', 4], ['calendar', 7], ['halfhour', 5], ['scatter', 12], ['edge', 12],
  ['weekday', 4], ['instrument', 4], ['setups', 4], ['mistakes', 12], ['discipline', 6],
].map(([id, w]) => ({ id, w }))
const WIDTHS = [[4, '⅓'], [5, '5/12'], [6, '½'], [7, '7/12'], [8, '⅔'], [12, 'Full']]

export function Board({ blocks, settings, setSettings }) {
  const [edit, setEdit] = useState(false)
  const layout = (settings.dashLayout || DEFAULT_LAYOUT).filter(b => BLOCKS[b.id])
  const save = l => setSettings(s => ({ ...s, dashLayout: l }))
  const move = (i, d) => { const l = [...layout], j = i + d; if (j < 0 || j >= l.length) return;[l[i], l[j]] = [l[j], l[i]]; save(l) }
  const width = (i, w) => save(layout.map((b, k) => k === i ? { ...b, w } : b))
  const remove = i => save(layout.filter((_, k) => k !== i))
  const add = id => save([...layout, { id, w: DEFAULT_LAYOUT.find(b => b.id === id)?.w || 6 }])
  const hidden = Object.keys(BLOCKS).filter(id => !layout.some(b => b.id === id))
  return <div>
    <div className="board-bar">
      {edit && <span className="note">Move, resize or remove blocks. Changes save as you go.</span>}
      {edit && <button className="btn sm" onClick={() => save(DEFAULT_LAYOUT)}>Reset layout</button>}
      <button className={'btn sm' + (edit ? ' primary' : '')} onClick={() => setEdit(e => !e)}>{edit ? 'Done' : 'Customize'}</button>
    </div>
    {edit && hidden.length > 0 && <div className="card board-add"><small>Add a block</small>
      <div className="board-chips">{hidden.map(id => <button key={id} className="btn sm" onClick={() => add(id)}>+ {BLOCKS[id]}</button>)}</div></div>}
    <div className={'board' + (edit ? ' editing' : '')}>
      {layout.map((b, i) => <div key={b.id} className="blk" style={{ '--w': b.w }}>
        {edit && <div className="blk-tools">
          <b>{BLOCKS[b.id]}</b>
          <span className="seg">{WIDTHS.map(([w, l]) => <button key={w} className={b.w === w ? 'on' : ''} onClick={() => width(i, w)}>{l}</button>)}</span>
          <button className="btn sm" aria-label="Move up" onClick={() => move(i, -1)} disabled={!i}>↑</button>
          <button className="btn sm" aria-label="Move down" onClick={() => move(i, 1)} disabled={i === layout.length - 1}>↓</button>
          <button className="btn sm" aria-label={'Remove ' + BLOCKS[b.id]} onClick={() => remove(i)}>×</button>
        </div>}
        {blocks[b.id]()}
      </div>)}
    </div>
  </div>
}

// Month calendar, monochrome: brighter = better day, ring = losing day. Weekly totals on the right.
export function DashCalendar({ trades }) {
  const now = new Date(), [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() })
  const go = d => setYm(({ y, m }) => { const n = new Date(y, m + d, 1); return { y: n.getFullYear(), m: n.getMonth() } })
  const key = d => `${ym.y}-${String(ym.m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
  const byDay = {}; trades.forEach(t => { (byDay[t.date] ||= { pnl: 0, n: 0, w: 0 }); byDay[t.date].pnl += +t.pnl || 0; byDay[t.date].n++; if (+t.pnl > 0) byDay[t.date].w++ })
  const start = (new Date(ym.y, ym.m, 1).getDay() + 6) % 7, dim = new Date(ym.y, ym.m + 1, 0).getDate()
  const cells = []; for (let i = 0; i < start; i++) cells.push(null); for (let d = 1; d <= dim; d++) cells.push(d); while (cells.length % 7) cells.push(null)
  const weeks = []; for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7))
  const inMonth = Object.entries(byDay).filter(([k]) => k.startsWith(key(1).slice(0, 7)))
  const total = inMonth.reduce((a, [, v]) => a + v.pnl, 0), green = inMonth.filter(([, v]) => v.pnl > 0).length
  const maxAbs = Math.max(1, ...inMonth.map(([, v]) => Math.abs(v.pnl)))
  const today = todayStr()
  return <div className="card vcard">
    <div className="vh"><div className="vh-l"><button className="btn sm" aria-label="Previous month" onClick={() => go(-1)}>←</button><b style={{ minWidth: 120, textAlign: 'center' }}>{MONTHS[ym.m]} {ym.y}</b><button className="btn sm" aria-label="Next month" onClick={() => go(1)}>→</button></div>
      <span className="vh-r">{money(total)} <small className="note">· {green} of {inMonth.length} days green</small></span></div>
    <div className="dcal">
      {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun', 'Week'].map(d => <small key={d} className="dcal-h">{d}</small>)}
      {weeks.map((wk, wi) => {
        const wsum = wk.reduce((a, d) => a + (d && byDay[key(d)] ? byDay[key(d)].pnl : 0), 0), wn = wk.reduce((a, d) => a + (d && byDay[key(d)] ? byDay[key(d)].n : 0), 0)
        return [...wk.map((d, i) => {
          if (!d) return <div key={wi + '-' + i} className="dc empty" />
          const v = byDay[key(d)], k = v ? Math.abs(v.pnl) / maxAbs : 0
          return <div key={wi + '-' + i} className={'dc' + (v ? v.pnl >= 0 ? ' up' : ' dn' : '') + (key(d) === today ? ' now' : '')}
            style={v ? (v.pnl >= 0 ? { background: `rgba(255,255,255,${.05 + .26 * k})` } : { boxShadow: `inset 0 0 0 1px rgba(255,255,255,${.12 + .3 * k})` }) : undefined}
            title={v ? `${key(d)} · ${money(v.pnl)} · ${v.n} trades, ${v.w} won` : key(d)}>
            <small>{d}</small>{v && <><b>{money(v.pnl)}</b><span>{v.n} trade{v.n > 1 ? 's' : ''}</span></>}</div>
        }), <div key={wi + 'w'} className="dc wk">{wn ? <><b>{money(wsum)}</b><span>{wn} trades</span></> : <span>—</span>}</div>]
      })}
    </div>
  </div>
}
