import { useMemo, useState } from 'react'
import { sfx } from './sfx'
import { INSTRUMENTS } from './config'
import { parseCSV, uid } from './utils'

// Import trades from a platform export. Recognises Tradovate (Performance), NinjaTrader (Trades),
// TopstepX / ProjectX (Trades), and raw fills (Tradovate Fills / Orders, Rithmic R|Trader, any buy/sell list),
// which are paired FIFO into round trips. Anything else → map the columns by hand.

const num = v => { if (v == null) return NaN; let s = String(v).trim().replace(/[$\s]/g, ''); if (!s) return NaN; const neg = /^\(.*\)$/.test(s) || /^-/.test(s); s = s.replace(/[()$,\s]/g, '').replace(/^-/, ''); const n = parseFloat(s); return isNaN(n) ? NaN : neg ? -n : n }
const roots = () => Object.keys(INSTRUMENTS).filter(k => k !== 'Other').sort((a, b) => b.length - a.length)
const ALIAS = { ENQ: 'NQ', EP: 'ES', GCE: 'GC', SIE: 'SI' }
export function rootOf(sym) {
  let s = String(sym || '').toUpperCase().replace(/^[/@]|^F\.US\./, '').replace(/[^A-Z0-9 .-]/g, '').trim()
  s = s.split(/[ .:-]/)[0]
  if (ALIAS[s]) return ALIAS[s]
  const m = s.match(/^([A-Z]{1,4}?)([FGHJKMNQUVXZ]\d{1,2})?$/); const base = m ? m[1] : s
  if (ALIAS[base]) return ALIAS[base]
  const ROOTS = roots(); return ROOTS.find(r => base === r) || ROOTS.find(r => s.startsWith(r) && /^[FGHJKMNQUVXZ]\d{1,2}$/.test(s.slice(r.length))) || null
}
const PV = { ES: 50, MES: 5, YM: 5, MYM: .5, RTY: 50, M2K: 5, CL: 1000, MCL: 100, SIL: 1000 }
const pvOf = r => INSTRUMENTS[r]?.pv ?? PV[r] ?? 1

// timestamps → { date: YYYY-MM-DD, time: HH:MM } in the journal's zone
function stamp(v, tz) {
  const s = String(v || '').trim(); if (!s) return null
  if (/[T ]\d{1,2}:\d{2}.*(Z|[+-]\d{2}:?\d{2})$/.test(s)) {           // has an offset → convert to the journal zone
    const d = new Date(s.replace(' ', 'T')); if (isNaN(d)) return null
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(d).map(x => [x.type, x.value]))
    return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}`, ms: d.getTime() }
  }
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})[T ](\d{1,2}):(\d{2})(?::(\d{2}))?/)
  let Y, M, D, h, mi, sec
  if (m) [, Y, M, D, h, mi, sec] = m
  else if ((m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?/i))) { [, M, D, Y, h, mi, sec] = m; if (Y.length === 2) Y = '20' + Y; if (m[7]) { h = +h % 12 + (/pm/i.test(m[7]) ? 12 : 0) } }
  else if ((m = s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})\s+(\d{1,2}):(\d{2})(?::(\d{2}))?/))) [, D, M, Y, h, mi, sec] = m
  else return null
  const p2 = x => String(x).padStart(2, '0')
  return { date: `${Y}-${p2(M)}-${p2(D)}`, time: `${p2(h)}:${p2(mi)}`, ms: new Date(+Y, M - 1, +D, +h, +mi, +(sec || 0)).getTime() }
}
const lc = h => h.toLowerCase().replace(/[^a-z0-9]/g, '')
const col = (head, ...names) => { const H = head.map(lc); for (const n of names) { const i = H.indexOf(lc(n)); if (i >= 0) return i } return -1 }

export const FORMATS = {
  tradovate: { name: 'Tradovate · Performance', test: h => col(h, 'buyPrice') >= 0 && col(h, 'sellPrice') >= 0 && col(h, 'boughtTimestamp') >= 0 },
  ninja: { name: 'NinjaTrader · Trades', test: h => col(h, 'Market pos.') >= 0 && col(h, 'Entry price') >= 0 && col(h, 'Exit time') >= 0 },
  topstepx: { name: 'TopstepX / ProjectX', test: h => col(h, 'ContractName') >= 0 && col(h, 'EnteredAt') >= 0 },
  fills: { name: 'Fills (buy/sell list)', test: h => col(h, 'B/S', 'Side', 'Buy/Sell', 'BuySell', 'Action') >= 0 && col(h, 'Avg Fill Price', 'avgPrice', 'Fill Price', 'Price', 'Avg Price') >= 0 && col(h, 'Symbol', 'Contract', 'Instrument') >= 0 },
  journal: { name: 'QTF Journal CSV', test: h => h.includes('date') && h.includes('pnl') && h.includes('instr') },
}
export const detect = head => Object.keys(FORMATS).find(k => FORMATS[k].test(head)) || null

function fromRoundTrips(rows, head, kind, tz, comm) {
  const out = [], g = (r, ...n) => { const i = col(head, ...n); return i >= 0 ? r[i] : '' }
  for (const r of rows) {
    let o
    if (kind === 'tradovate') {
      const b = stamp(g(r, 'boughtTimestamp'), tz), s = stamp(g(r, 'soldTimestamp'), tz); if (!b || !s) continue
      const long = b.ms <= s.ms, open = long ? b : s, close = long ? s : b, root = rootOf(g(r, 'symbol')), qty = Math.abs(num(g(r, 'qty'))) || 1
      const gross = num(g(r, 'pnl')), fees = comm?.[root] ? +(comm[root] * qty).toFixed(2) : 0
      o = { date: open.date, time: open.time, instr: root || 'Other', sym: g(r, 'symbol'), side: long ? 'Long' : 'Short', qty, entry: num(g(r, long ? 'buyPrice' : 'sellPrice')), exit: num(g(r, long ? 'sellPrice' : 'buyPrice')), fees: fees || '', pnl: +(gross - fees).toFixed(2), holdMin: Math.round((close.ms - open.ms) / 6e4) }
    } else if (kind === 'ninja') {
      const a = stamp(g(r, 'Entry time'), tz), z = stamp(g(r, 'Exit time'), tz); if (!a) continue
      const root = rootOf(g(r, 'Instrument')), qty = Math.abs(num(g(r, 'Qty'))) || 1, com = Math.abs(num(g(r, 'Commission'))) || 0, profit = num(g(r, 'Profit'))
      o = { date: a.date, time: a.time, instr: root || 'Other', sym: g(r, 'Instrument'), side: /short/i.test(g(r, 'Market pos.')) ? 'Short' : 'Long', qty, entry: num(g(r, 'Entry price')), exit: num(g(r, 'Exit price')),
        fees: com || '', pnl: +(profit - com).toFixed(2), holdMin: z ? Math.round((z.ms - a.ms) / 6e4) : '', mae: Math.abs(num(g(r, 'MAE'))) || '', mfe: Math.abs(num(g(r, 'MFE'))) || '', acct: g(r, 'Account') }
    } else if (kind === 'topstepx') {
      const a = stamp(g(r, 'EnteredAt'), tz), z = stamp(g(r, 'ExitedAt'), tz); if (!a) continue
      const root = rootOf(g(r, 'ContractName')), qty = Math.abs(num(g(r, 'Size'))) || 1, fees = Math.abs(num(g(r, 'Fees'))) || 0, side = String(g(r, 'Type'))
      o = { date: a.date, time: a.time, instr: root || 'Other', sym: g(r, 'ContractName'), side: /short|sell|^1$/i.test(side) ? 'Short' : 'Long', qty, entry: num(g(r, 'EntryPrice')), exit: num(g(r, 'ExitPrice')),
        fees: fees || '', pnl: +(num(g(r, 'PnL')) - fees).toFixed(2), holdMin: z ? Math.round((z.ms - a.ms) / 6e4) : '' }
    } else if (kind === 'journal') {
      o = {}; head.forEach((h, i) => { o[h] = r[i] ?? '' }); ['qty', 'pnl', 'entry', 'exit', 'fees', 'r', 'mae', 'mfe', 'holdMin', 'stop'].forEach(k => { if (o[k] !== '' && o[k] != null) o[k] = num(o[k]) })
      o.tags = o.tags ? String(o.tags).split(';').filter(Boolean) : []; o.sI = o.sI ? String(o.sI).split(';').filter(Boolean) : []
    }
    if (o && isFinite(o.pnl)) out.push(o)
  }
  return out
}

// raw fills → FIFO round trips per symbol (and account)
function fromFills(rows, head, tz, comm) {
  const g = (r, ...n) => { const i = col(head, ...n); return i >= 0 ? r[i] : '' }
  const fills = rows.map(r => {
    const st = String(g(r, 'Status')); if (st && /cancel|reject|working/i.test(st)) return null
    const t = stamp(g(r, 'Fill Time', 'Timestamp', 'Time', 'Date/Time', 'Update Time', 'Create Time', 'Date'), tz)
    const side = /^(b|buy|bot|long)/i.test(String(g(r, 'B/S', 'Side', 'Buy/Sell', 'BuySell', 'Action')).trim()) ? 1 : -1
    const qty = Math.abs(num(g(r, 'Filled Qty', 'filledQty', 'Qty Filled', 'Quantity', 'Qty', 'Fill Qty')))
    const price = num(g(r, 'Avg Fill Price', 'avgPrice', 'Fill Price', 'Avg Price', 'Price'))
    const sym = g(r, 'Symbol', 'Contract', 'Instrument')
    return t && qty && isFinite(price) ? { ...t, side, qty, price, sym, root: rootOf(sym), acct: g(r, 'Account') } : null
  }).filter(Boolean).sort((a, b) => a.ms - b.ms)
  const book = {}, out = []
  for (const f of fills) {
    const k = f.sym + '|' + f.acct, q = (book[k] ||= []); let left = f.qty
    while (left > 0 && q.length && q[0].side !== f.side) {
      const o = q[0], n = Math.min(left, o.qty), pv = pvOf(f.root), gross = (f.price - o.price) * o.side * n * pv, fees = comm?.[f.root] ? comm[f.root] * n : 0
      const last = out[out.length - 1]
      if (last && last._open === o && last._closeMs === f.ms) { last.qty += n; last.pnl = +(last.pnl + gross - fees).toFixed(2); last.fees = +((+last.fees || 0) + fees).toFixed(2) }
      else out.push({ _open: o, _closeMs: f.ms, date: o.date, time: o.time, instr: f.root || 'Other', sym: f.sym, side: o.side > 0 ? 'Long' : 'Short', qty: n, entry: o.price, exit: f.price, fees: fees ? +fees.toFixed(2) : '', pnl: +(gross - fees).toFixed(2), holdMin: Math.round((f.ms - o.ms) / 6e4), acct: f.acct })
      o.qty -= n; left -= n; if (!o.qty) q.shift()
    }
    if (left > 0) q.push({ ...f, qty: left })
  }
  const open = Object.values(book).reduce((a, q) => a + q.length, 0)
  return { trades: out.map(({ _open, _closeMs, ...t }) => t), open }
}

export function parseExport(text, tz, comm, forced) {
  const rows = parseCSV(text.replace(/^﻿/, '')).filter(r => r.some(c => String(c).trim()))
  const head = (rows.shift() || []).map(h => String(h).trim())
  const kind = forced || detect(head)
  if (!kind) return { kind: null, head, rows }
  if (kind === 'fills') { const r = fromFills(rows, head, tz, comm); return { kind, head, rows, trades: r.trades, openLeft: r.open } }
  return { kind, head, rows, trades: fromRoundTrips(rows, head, kind, tz, comm) }
}
const keyOf = t => [t.date, t.time, t.instr, t.side, +t.qty || 1, (+t.pnl).toFixed(2)].join('|')

export default function ImportTrades({ trades, setTrades, accounts, settings, onClose }) {
  const open = accounts.filter(a => !['Blown', 'Failed', 'Passed'].includes(a.status))
  const [file, setFile] = useState(null), [res, setRes] = useState(null), [err, setErr] = useState('')
  const [acc, setAcc] = useState(open[0]?.id || accounts[0]?.id || ''), [byName, setByName] = useState(true), [useComm, setUseComm] = useState(true)
  const tz = settings.tz || 'America/New_York'
  const read = async f => { setErr(''); setFile(f); try { const txt = await f.text(); const r = parseExport(txt, tz, null); if (!r.kind) setErr('Couldn’t recognise this file. Export the Performance (Tradovate), Trades (NinjaTrader / TopstepX) or Fills/Orders report and try again.'); setRes({ ...r, txt }) } catch (e) { setErr(e.message) } }
  const parsed = useMemo(() => { if (!res?.kind) return null; const comm = useComm && ['tradovate', 'fills'].includes(res.kind) ? settings.comm : null; return parseExport(res.txt, tz, comm, res.kind) }, [res, useComm, tz])
  const have = useMemo(() => new Set(trades.map(keyOf)), [trades])
  const list = parsed?.trades || []
  const accFor = t => { if (byName && t.acct) { const a = accounts.find(x => x.name.toLowerCase() === String(t.acct).toLowerCase()); if (a) return a } return accounts.find(a => a.id === acc) }
  const rows = list.map(t => ({ t, dup: have.has(keyOf(t)), a: accFor(t) }))
  const fresh = rows.filter(r => !r.dup), unknown = list.filter(t => t.instr === 'Other').length
  const total = fresh.reduce((a, r) => a + r.t.pnl, 0)
  const go = () => {
    const src = res.kind, add = fresh.map(({ t, a }) => { const { acct, sym, ...rest } = t
      return { id: uid(), img: '', tags: [], rating: 3, emotion: 'Calm', mistake: 'None', setup: '', sT: '', sM: '', sI: [], sTarget: '', sRR: '', r: '', stop: '', mae: '', mfe: '', note: t.instr === 'Other' ? `Imported ${sym}` : '', ...rest, accountId: a?.id || '', account: a?.name || '', src: 'import:' + src } })
    if (add.length) sfx('complete'); setTrades(l => [...l, ...add]); onClose(add.length)
  }
  return <div className="imp">
    <div className="imp-drop" onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) read(f) }}>
      <label className="btn primary">Choose CSV<input type="file" accept=".csv,text/csv,text/plain" hidden onChange={e => { const f = e.target.files[0]; if (f) read(f); e.target.value = '' }} /></label>
      <span className="note">{file ? file.name : 'or drop the file here'}</span></div>
    <div className="imp-help note">Works with: <b>Tradovate</b> → Reports → Performance (or Fills), <b>NinjaTrader</b> → Trade Performance → Trades → right-click Export, <b>TopstepX / ProjectX</b> → Trades → Export, <b>Rithmic R|Trader</b> → Order History (fills), and this journal’s own CSV.</div>
    {err && <div className="note neg">{err}</div>}
    {res?.kind && parsed && <>
      <div className="imp-sum"><span className="badge">{FORMATS[res.kind].name}</span><b>{fresh.length} new</b>{rows.length - fresh.length > 0 && <span className="note">{rows.length - fresh.length} already in your journal — skipped</span>}
        {parsed.openLeft > 0 && <span className="note">{parsed.openLeft} fill(s) still open — not imported</span>}{unknown > 0 && <span className="note">{unknown} with an unknown symbol → “Other”</span>}
        <b className="imp-tot">{(total >= 0 ? '+$' : '−$') + Math.abs(Math.round(total)).toLocaleString()}</b></div>
      <div className="imp-opts">
        <label>Account<select className="sel" value={acc} onChange={e => setAcc(e.target.value)}>{accounts.map(a => <option key={a.id} value={a.id}>{a.name}{open.includes(a) ? '' : ' (closed)'}</option>)}{!accounts.length && <option value="">No accounts yet</option>}</select></label>
        {list.some(t => t.acct) && <label className="imp-chk"><input type="checkbox" checked={byName} onChange={e => setByName(e.target.checked)} /> Use the file’s account column when a name matches</label>}
        {['tradovate', 'fills'].includes(res.kind) && <label className="imp-chk"><input type="checkbox" checked={useComm} onChange={e => setUseComm(e.target.checked)} /> Subtract my commissions (Data & settings) — this report shows gross P&L</label>}
      </div>
      <div className="imp-table"><table><thead><tr><th>Date</th><th>Time</th><th>Instr.</th><th>Side</th><th>Qty</th><th>Entry</th><th>Exit</th><th>Held</th><th>P&L</th><th>Account</th><th /></tr></thead>
        <tbody>{rows.slice(0, 200).map(({ t, dup, a }, i) => <tr key={i} className={dup ? 'dup' : ''}><td>{t.date}</td><td>{t.time}</td><td>{t.instr}{t.instr === 'Other' ? ` (${t.sym})` : ''}</td><td>{t.side}</td><td>{t.qty}</td><td>{isFinite(t.entry) ? t.entry : ''}</td><td>{isFinite(t.exit) ? t.exit : ''}</td><td>{t.holdMin !== '' ? t.holdMin + 'm' : ''}</td>
          <td className={t.pnl >= 0 ? 'pos' : 'neg'}>{(t.pnl >= 0 ? '+' : '−') + '$' + Math.abs(t.pnl).toLocaleString()}</td><td>{a?.name || '—'}</td><td>{dup ? 'skip' : ''}</td></tr>)}</tbody></table>
        {rows.length > 200 && <div className="note" style={{ padding: 8 }}>…and {rows.length - 200} more</div>}</div>
      <div className="imp-go"><button className="btn primary" disabled={!fresh.length} onClick={go}>Import {fresh.length} trade{fresh.length === 1 ? '' : 's'}</button><button className="btn" onClick={() => onClose(0)}>Cancel</button>
        <span className="note">Times are shown in your journal zone ({tz}). Setups, R and notes can be added afterwards.</span></div>
    </>}
  </div>
}
