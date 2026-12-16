import { useEffect, useMemo, useRef, useState } from 'react'
import { StippleLines } from './Viz'
import { sb } from './cloud'
import { getLang } from './i18n'
import { DEFAULT_CFG, SYMS, TEMPLATE } from './stratEngine'
import { rows as journalRows } from '../api/_ai.js'
import { DEFAULTS as SIM_DEFAULTS } from './simEngine'
import { money } from './utils'

// Strategy lab — owner only. Bars live in strat_bars (one packed row per trading day), strategies in `strategies`.
// Heavy work runs in a Web Worker. The same engine backs the MCP tools, so Claude can run and save strategies too.
const ru = () => getLang() === 'ru'
const L = (r, e) => ru() ? r : e
const STATUS = [['idea', 'Идея', 'Idea'], ['testing', 'Тест', 'Testing'], ['paper', 'Демо', 'Paper'], ['live', 'Лайв', 'Live'], ['killed', 'Отклонена', 'Killed']]
const stLabel = k => { const s = STATUS.find(x => x[0] === k) || STATUS[0]; return L(s[1], s[2]) }
const f2 = (x, d = 2) => x == null || !isFinite(x) ? '—' : (+x).toFixed(d)
const thin = (a, n = 400) => a.length <= n ? a : Array.from({ length: n }, (_, i) => a[Math.round(i * (a.length - 1) / (n - 1))])
const pct = x => x == null || !isFinite(x) ? '—' : (x * 100).toFixed(1) + '%'

let worker = null, seq = 0
const pending = new Map()
function call(type, data = {}, transfer) {
  if (!worker) { worker = new Worker(new URL('./stratWorker.js', import.meta.url), { type: 'module' }); worker.onmessage = e => { const p = pending.get(e.data.id); if (!p) return; pending.delete(e.data.id); e.data.ok ? p.res(e.data.out) : p.rej(new Error(e.data.err)) } }
  const id = ++seq; return new Promise((res, rej) => { pending.set(id, { res, rej }); worker.postMessage({ id, type, ...data }, transfer || []) })
}

// the API returns at most 1000 rows per request — page through
async function selectAll(make) { const out = []; for (let i = 0; ; i += 1000) { const { data, error } = await make().range(i, i + 999); if (error) throw error; out.push(...data); if (data.length < 1000) return out } }
// bars rarely change: keep each day's packed row in IndexedDB and only ask the database for days we do not have yet
const idb = () => new Promise((res, rej) => { const r = indexedDB.open('qtf-strat', 1); r.onupgradeneeded = () => r.result.createObjectStore('bars'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error) })
async function cacheGet(key) { try { const db = await idb(); return await new Promise(res => { const q = db.transaction('bars').objectStore('bars').get(key); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null) }) } catch { return null } }
async function cachePut(key, val) { try { const db = await idb(); db.transaction('bars', 'readwrite').objectStore('bars').put(val, key) } catch { /* private mode: no cache */ } }
async function fetchRange(sym, tf, from, to, onRows) {
  const out = []
  for (;;) {
    let q = sb.from('strat_bars').select('d,data').eq('sym', sym).eq('tf', tf).order('d').limit(150)
    q = out.length ? q.gt('d', out[out.length - 1].d) : q.gte('d', from)
    q = q.lte('d', to)
    const { data, error } = await q; if (error) throw error
    out.push(...data); onRows(data.length); if (data.length < 150) break
  }
  return out
}
async function fetchBars(sym, tf, from, to, onProgress) {
  const meta = await selectAll(() => sb.from('strat_bars').select('d,n').eq('sym', sym).eq('tf', tf).gte('d', from || '1900-01-01').lte('d', to || '2999-12-31').order('d'))
  if (!meta.length) return []
  const sig = `${sym}|${tf}|${meta[0].d}|${meta[meta.length - 1].d}|${meta.length}|${meta.reduce((a, x) => a + x.n, 0)}`
  const hit = await cacheGet(sig); if (hit) { onProgress?.(hit.length, true); return hit }
  const years = [...new Set(meta.map(x => x.d.slice(0, 4)))]; let got = 0
  const parts = await Promise.all(years.map(y => fetchRange(sym, tf, `${y}-01-01`, `${y}-12-31`, n => { got += n; onProgress?.(got) })))
  const lo = from || '1900-01-01', hi = to || '2999-12-31', rows = parts.flat().filter(r => r.d >= lo && r.d <= hi)
  cachePut(sig, rows); return rows
}

export default function Strategies({ settings, trades }) {
  const [view, setView] = useState('port'), [list, setList] = useState(null), [cov, setCov] = useState([]), [sel, setSel] = useState(null), [err, setErr] = useState('')
  const load = async () => {
    const { data, error } = await sb.from('strategies').select('*').order('updated_at', { ascending: false })
    if (error) { setErr(error.message.includes('does not exist') ? L('Таблицы лаборатории ещё не созданы в базе.', 'The lab tables are not in the database yet.') : error.message); setList([]); return }
    setList(data)
    const c = await selectAll(() => sb.from('strat_bars').select('sym,tf,d,n').order('d')).catch(() => [])
    const g = {}; (c || []).forEach(r => { const k = r.sym + '|' + r.tf; const x = g[k] ||= { sym: r.sym, tf: r.tf, from: r.d, to: r.d, days: 0, bars: 0 }; x.to = r.d; x.days++; x.bars += r.n })
    setCov(Object.values(g))
  }
  useEffect(() => { load() }, [])
  const open = s => { setSel(s); setView('lab') }
  const create = async () => {
    const { data: u } = await sb.auth.getUser()
    const { data, error } = await sb.from('strategies').insert({ user_id: u.user.id, name: L('Новая стратегия', 'New strategy'), sym: cov[0]?.sym || 'NQ', tf: cov[0]?.tf || 1, code: TEMPLATE, cfg: DEFAULT_CFG, status: 'idea' }).select().single()
    if (error) return setErr(error.message); await load(); open(data)
  }
  return <div className="strat">
    <div className="card strat-head"><div><h3>{L('Стратегии', 'Strategies')}</h3>
      <p className="note">{L('Бэктест на твоих барах NQ / золота, проверка честности, симуляция пропа и портфель. Только для тебя.', 'Backtests on your NQ / gold bars, honesty checks, prop simulation and a portfolio. Private to you.')}</p></div>
      <div className="seg">{[['port', L('Портфель', 'Portfolio')], ['lab', L('Лаборатория', 'Lab')], ['stats', L('Статистика', 'Stats')], ['data', L('Данные', 'Data')], ['ai', L('С Claude', 'With Claude')]].map(([k, l]) => <button key={k} className={view === k ? 'on' : ''} onClick={() => setView(k)}>{l}</button>)}</div></div>
    {err && <div className="card warnbox">{err}</div>}
    {view === 'port' && <Portfolio list={list} cov={cov} onOpen={open} onCreate={create} settings={settings} />}
    {view === 'lab' && (sel ? <Lab key={sel.id} s={sel} cov={cov} settings={settings} trades={trades} onSaved={s => { setSel(s); setList(l => (l || []).map(x => x.id === s.id ? s : x)) }} onDeleted={() => { setSel(null); load(); setView('port') }} />
      : <div className="card empty">{L('Выбери стратегию в портфеле или создай новую.', 'Pick a strategy in the portfolio or create one.')} <button className="btn primary" onClick={create}>{L('+ Новая', '+ New')}</button></div>)}
    {view === 'stats' && <MarketStats cov={cov} />}
    {view === 'data' && <Data cov={cov} onDone={load} />}
    {view === 'ai' && <WithClaude />}
  </div>
}

// ——— portfolio: every strategy, its last verdict, and how they add up ———
function Portfolio({ list, cov, onOpen, onCreate, settings }) {
  const [on, setOn] = useState({})
  const withRes = (list || []).filter(s => s.last?.daily)
  const chosen = withRes.filter(s => on[s.id] ?? s.status !== 'killed')
  const combo = useMemo(() => {
    if (!chosen.length) return null
    const days = [...new Set(chosen.flatMap(s => Object.keys(s.last.daily)))].sort()
    const cols = chosen.map(s => days.map(d => s.last.daily[d] || 0)), sum = days.map((_, i) => cols.reduce((a, c) => a + c[i], 0))
    let eq = 0, pk = 0, dd = 0; const curve = days.map((d, i) => { eq += sum[i]; pk = Math.max(pk, eq); dd = Math.min(dd, eq - pk); const o = { d, all: +eq.toFixed(0) }; let e2 = 0; chosen.forEach((s, j) => { e2 = cols[j].slice(0, i + 1).reduce((a, b) => a + b, 0); o['s' + j] = +e2.toFixed(0) }); return o })
    const m = sum.reduce((a, b) => a + b, 0) / sum.length, sdv = Math.sqrt(sum.reduce((a, x) => a + (x - m) ** 2, 0) / Math.max(1, sum.length - 1))
    const corr = (a, b) => { const ma = a.reduce((x, y) => x + y, 0) / a.length, mb = b.reduce((x, y) => x + y, 0) / b.length; let n = 0, da = 0, db = 0; a.forEach((x, i) => { n += (x - ma) * (b[i] - mb); da += (x - ma) ** 2; db += (b[i] - mb) ** 2 }); return da && db ? n / Math.sqrt(da * db) : 0 }
    return { curve, net: eq, dd, sharpe: sdv ? m / sdv * Math.sqrt(252) : 0, corr: cols.map(a => cols.map(b => corr(a, b))) }
  }, [chosen.map(s => s.id + s.last?.at).join()])
  if (!list) return <div className="card empty">{L('Загрузка…', 'Loading…')}</div>
  return <>
    <div className="card"><div className="strat-row"><h3>{L('Стратегии', 'Strategies')} ({list.length})</h3><button className="btn primary" onClick={onCreate}>{L('+ Новая стратегия', '+ New strategy')}</button></div>
      {!cov.length && <p className="note">{L('Сначала загрузи бары во вкладке «Данные» — без них тестировать не на чем.', 'Upload bars in the Data tab first — there is nothing to test on without them.')}</p>}
      {list.length ? <div className="tbl-wrap"><table className="lboard"><thead><tr><th></th><th>{L('Стратегия', 'Strategy')}</th><th>{L('Статус', 'Status')}</th><th>{L('Сделок', 'Trades')}</th><th>EV R</th><th>PF</th><th>Sharpe</th><th>{L('Макс. просадка', 'Max DD')}</th><th>OOS EV</th><th>{L('Вердикт', 'Verdict')}</th><th>{L('Вариантов', 'Tried')}</th></tr></thead>
        <tbody>{list.map(s => { const a = s.last?.all, c = s.id in on ? on[s.id] : s.status !== 'killed'
          return <tr key={s.id} className="hover" style={{ cursor: 'pointer' }} onClick={() => onOpen(s)}>
            <td onClick={e => e.stopPropagation()}>{s.last?.daily && <input type="checkbox" checked={c} onChange={e => setOn(o => ({ ...o, [s.id]: e.target.checked }))} title={L('В портфеле', 'In portfolio')} />}</td>
            <td><b>{s.name}</b><div className="note">{s.sym} · {s.tf}m{s.setup ? ' · ' + s.setup : ''}</div></td><td><span className={'tag st-' + s.status}>{stLabel(s.status)}</span></td>
            <td>{a ? a.n : '—'}</td><td className={a ? (a.evR >= 0 ? 'pos' : 'neg') : ''}>{a ? f2(a.evR) : '—'}</td><td>{a ? f2(a.pf) : '—'}</td><td>{a ? f2(a.sharpe) : '—'}</td><td>{a ? money(a.maxDD) : '—'}</td>
            <td className={s.last?.oos ? (s.last.oos.evR >= 0 ? 'pos' : 'neg') : ''}>{s.last?.oos ? f2(s.last.oos.evR) : '—'}</td><td>{s.last?.verdict ? `${s.last.verdict.passed}/6` : '—'}</td><td>{s.attempts}</td></tr> })}</tbody></table></div>
        : <p className="note">{L('Пока пусто. Создай стратегию — в ней будет шаблон Opening Range Breakout, чтобы было с чего начать.', 'Empty so far. Create one — it starts from an Opening Range Breakout template.')}</p>}
    </div>
    {combo && <div className="card"><h3>{L('Портфель вместе', 'Portfolio combined')}</h3>
      <p className="note">{L('Сумма дневного P&L отмеченных стратегий по их последним прогонам. Низкая корреляция между ними — это и есть смысл портфеля: просадки не совпадают.', 'Sum of daily P&L of the ticked strategies from their last runs. Low correlation is the point of a portfolio: drawdowns do not line up.')}</p>
      <div className="strat-tiles">{[[L('Итог', 'Net'), money(combo.net)], [L('Макс. просадка', 'Max drawdown'), money(combo.dd)], ['Sharpe', f2(combo.sharpe)], [L('Стратегий', 'Strategies'), chosen.length]].map(([k, v]) => <div key={k} className="strat-tile"><small>{k}</small><b>{v}</b></div>)}</div>
      <StippleLines height={240} labels={thin(combo.curve).map(x => x.d)} series={[{ name: L('Портфель', 'Portfolio'), data: thin(combo.curve).map(x => x.all), main: true }, ...chosen.slice(0, 5).map((s, j) => ({ name: s.name, data: thin(combo.curve).map(x => x['s' + j]), alpha: .45, dashed: true }))]} />
      {chosen.length > 1 && <div className="tbl-wrap"><table className="strat-corr"><thead><tr><th>{L('Корреляция дней', 'Daily correlation')}</th>{chosen.map(s => <th key={s.id}>{s.name}</th>)}</tr></thead>
        <tbody>{chosen.map((s, i) => <tr key={s.id}><td>{s.name}</td>{combo.corr[i].map((v, j) => <td key={j} style={{ background: i === j ? 'transparent' : `rgba(${v > 0 ? '232,194,106' : '120,160,255'},${Math.abs(v) * .45})` }}>{i === j ? '—' : v.toFixed(2)}</td>)}</tr>)}</tbody></table></div>}
    </div>}
  </>
}

// ——— the lab: code, settings, run, verdict, prop simulation ———
function Lab({ s, cov, settings, trades, onSaved, onDeleted }) {
  const [f, setF] = useState(() => ({ ...s, cfg: { ...DEFAULT_CFG, ...(s.cfg || {}) }, paramsText: JSON.stringify(s.params || {}, null, 1) }))
  const [res, setRes] = useState(null), [busy, setBusy] = useState(''), [err, setErr] = useState(''), [grid, setGrid] = useState('{\n "rr": [1, 1.5, 2, 3]\n}'), [sw, setSw] = useState(null)
  const [prop, setProp] = useState(null), [ptype, setPtype] = useState(''), [pRisk, setPRisk] = useState(300), [dirty, setDirty] = useState(false)
  const loaded = useRef(null)
  const set = (k, v) => { setF(x => ({ ...x, [k]: v })); setDirty(true) }
  const setC = (k, v) => { setF(x => ({ ...x, cfg: { ...x.cfg, [k]: v } })); setDirty(true) }
  const params = () => { try { return JSON.parse(f.paramsText || '{}') } catch { throw new Error(L('Параметры — неправильный JSON', 'Params are not valid JSON')) } }
  const save = async (extra = {}) => {
    const row = { name: f.name, sym: f.sym, tf: +f.tf, code: f.code, params: params(), cfg: f.cfg, status: f.status, notes: f.notes, kill: f.kill, setup: f.setup, ...extra }
    const { data, error } = await sb.from('strategies').update(row).eq('id', s.id).select().single(); if (error) throw error
    setDirty(false); setF(x => ({ ...x, attempts: data.attempts })); onSaved(data); return data
  }
  const ensureBars = async () => {
    const key = `${f.sym}|${f.tf}|${f.cfg.from || ''}|${f.cfg.to || ''}`; if (loaded.current === key) return key
    setBusy(L('Загружаю бары…', 'Loading bars…'))
    const rows = await fetchBars(f.sym, +f.tf, f.cfg.from, f.cfg.to, (n, cached) => setBusy(cached ? L(`Бары из кэша: ${n} дней`, `Bars from cache: ${n} days`) : L(`Загружаю бары… ${n} дней`, `Loading bars… ${n} days`)))
    if (!rows.length) throw new Error(L(`Нет баров ${f.sym} ${f.tf}m в этом диапазоне — загрузи во вкладке «Данные».`, `No ${f.sym} ${f.tf}m bars in this range — upload them in the Data tab.`))
    if (loaded.current) call('drop', { key: loaded.current })
    await call('load', { key, rows, sym: f.sym }); loaded.current = key; return key
  }
  const run = async () => {
    setErr(''); setSw(null); setProp(null)
    try { const saved = await save(); const key = await ensureBars(); setBusy(L('Бэктест…', 'Backtesting…'))
      const r = await call('report', { key, code: f.code, params: params(), cfg: f.cfg, sym: f.sym, attempts: saved.attempts }); setRes(r)
      const strip = x => x && Object.fromEntries(Object.entries(x).filter(([k]) => !['curve', 'byHour', 'byDow', 'byMonth', 'byExit', 'bySide'].includes(k)))
      await save({ last: { at: new Date().toISOString(), range: r.range, cut: r.cut, all: strip(r.all), oos: r.oos, x2: r.x2, rnd: r.rnd, verdict: { label: r.verdict.label, passed: r.verdict.passed }, daily: r.daily, cfg: f.cfg } })
    } catch (e) { setErr(e.message) } finally { setBusy('') }
  }
  const runSweep = async () => {
    setErr('')
    try { const g = JSON.parse(grid); const key = await ensureBars(); setBusy(L('Перебор параметров…', 'Sweeping parameters…'))
      const out = await call('sweep', { key, code: f.code, grid: { ...params(), ...g }, cfg: f.cfg, sym: f.sym }); setSw(out)
      await save({ attempts: (f.attempts || 1) + Math.max(0, out.tried - 1) })     // every combination tried raises the bar
    } catch (e) { setErr(e.message) } finally { setBusy('') }
  }
  const types = settings?.simTypes || []
  const runProp = async () => {
    if (!res) return; const t = types.find(x => x.id === ptype), config = t ? t.config : SIM_DEFAULTS
    setBusy(L('Симуляция пропа…', 'Simulating the prop…'))
    try { setProp({ ...(await call('prop', { blocks: res.blocks, config, scale: pRisk / (f.cfg.risk || 1) })), name: t?.name || L('Стандартные правила', 'Default rules') }) } catch (e) { setErr(e.message) } finally { setBusy('') }
  }
  const live = useMemo(() => { if (!f.setup) return null; const ts = journalRows({ trades }).filter(t => t.code === f.setup || t.setup === f.setup).filter(t => t.r != null && !t.backtest)
    return ts.length ? { n: ts.length, evR: ts.reduce((a, t) => a + t.r, 0) / ts.length, wr: ts.filter(t => t.r > 0).length / ts.length * 100 } : { n: 0 } }, [f.setup, trades])
  const del = async () => { if (!confirm(L(`Удалить «${s.name}»? Код и результаты пропадут.`, `Delete "${s.name}"? Code and results will be gone.`))) return; await sb.from('strategies').delete().eq('id', s.id); onDeleted() }
  const syms = [...new Set([...cov.map(c => c.sym), 'NQ', 'MNQ', 'GC', 'MGC', 'XAUUSD', 'USA100'])], tfs = [...new Set([...cov.filter(c => c.sym === f.sym).map(c => c.tf), 1, 5])]
  const a = res?.all
  return <>
    <div className="card"><div className="strat-row"><input className="inp strat-name" value={f.name} onChange={e => set('name', e.target.value)} />
      <select className="sel" value={f.status} onChange={e => set('status', e.target.value)}>{STATUS.map(([k]) => <option key={k} value={k}>{stLabel(k)}</option>)}</select>
      <span className="note">{L('вариантов перепробовано', 'variations tried')}: <b>{f.attempts || 1}</b></span>
      <button className="btn" onClick={() => save().catch(e => setErr(e.message))} disabled={!dirty}>{dirty ? L('Сохранить', 'Save') : L('Сохранено', 'Saved')}</button><button className="btn sm" onClick={del}>{L('Удалить', 'Delete')}</button></div>
      <div className="strat-grid">
        <label>{L('Инструмент', 'Instrument')}<select className="sel" value={f.sym} onChange={e => set('sym', e.target.value)}>{syms.map(x => <option key={x}>{x}</option>)}</select></label>
        <label>{L('Таймфрейм, мин', 'Timeframe, min')}<select className="sel" value={f.tf} onChange={e => set('tf', +e.target.value)}>{tfs.map(x => <option key={x} value={x}>{x}</option>)}</select></label>
        <label>{L('Контракт для размера', 'Contract for sizing')}<select className="sel" value={f.cfg.contract || ''} onChange={e => setC('contract', e.target.value)}><option value="">{f.sym}</option>{Object.keys(SYMS).filter(k => k !== f.sym && (SYMS[k].tick === SYMS[f.sym]?.tick || SYMS[f.sym]?.like?.includes(k))).map(k => <option key={k}>{k}</option>)}</select></label>
        <label>{L('Размер', 'Sizing')}<select className="sel" value={f.cfg.sizing} onChange={e => setC('sizing', e.target.value)}><option value="risk">{L('риск $ на сделку', '$ risk per trade')}</option><option value="fixed">{L('фикс. контрактов', 'fixed contracts')}</option></select></label>
        {f.cfg.sizing === 'risk' ? <label>{L('Риск на сделку, $', 'Risk per trade, $')}<input className="inp" type="number" value={f.cfg.risk} onChange={e => setC('risk', +e.target.value)} /></label>
          : <label>{L('Контрактов', 'Contracts')}<input className="inp" type="number" value={f.cfg.qty} onChange={e => setC('qty', +e.target.value)} /></label>}
        <label>{L('Комиссия за контракт (круг), $', 'Fee per contract (round turn), $')}<input className="inp" type="number" step="0.1" placeholder={String(SYMS[f.cfg.contract || f.sym]?.fee ?? 0)} value={f.cfg.fee ?? ''} onChange={e => setC('fee', e.target.value === '' ? null : +e.target.value)} /></label>
        <label>{L('Проскальзывание, тиков', 'Slippage, ticks')}<input className="inp" type="number" value={f.cfg.slip} onChange={e => setC('slip', +e.target.value)} /></label>
        <label>{L('Закрыть всё в (NY)', 'Flat at (NY)')}<input className="inp" value={f.cfg.flat} onChange={e => setC('flat', e.target.value)} placeholder="16:55" /></label>
        <label>{L('Макс. сделок в день', 'Max trades a day')}<input className="inp" type="number" value={f.cfg.maxPerDay} onChange={e => setC('maxPerDay', +e.target.value)} /></label>
        <label>{L('С даты', 'From')}<input className="inp" type="date" value={f.cfg.from} onChange={e => setC('from', e.target.value)} /></label>
        <label>{L('По дату', 'To')}<input className="inp" type="date" value={f.cfg.to} onChange={e => setC('to', e.target.value)} /></label>
        <label>{L('Доля in-sample', 'In-sample share')}<input className="inp" type="number" step="0.05" min="0.3" max="0.9" value={f.cfg.isSplit} onChange={e => setC('isSplit', +e.target.value)} /></label>
        <label>{L('Сетап в журнале (код)', 'Journal setup (code)')}<input className="inp" value={f.setup} onChange={e => set('setup', e.target.value)} placeholder="T1+M2+I1" /></label>
      </div>
      <label className="strat-kill">{L('Когда отказываюсь от стратегии (решить ДО теста)', 'When I drop this strategy (decide BEFORE testing)')}<input className="inp" value={f.kill} onChange={e => set('kill', e.target.value)} placeholder={L('напр.: OOS EV < 0.1R или просадка > 10R', 'e.g. OOS EV < 0.1R or drawdown > 10R')} /></label>
    </div>
    <div className="card"><div className="strat-row"><h3>{L('Код', 'Code')}</h3><span className="note">{L('сигнал на закрытии бара → вход со следующего бара', 'signal at bar close → filled on the next bar')}</span></div>
      <textarea className="inp strat-code" spellCheck={false} value={f.code} onChange={e => set('code', e.target.value)} onKeyDown={e => { if (e.key === 'Tab') { e.preventDefault(); const t = e.target, a0 = t.selectionStart; set('code', f.code.slice(0, a0) + '  ' + f.code.slice(t.selectionEnd)); requestAnimationFrame(() => { t.selectionStart = t.selectionEnd = a0 + 2 }) } }} />
      <div className="strat-two"><label>{L('Параметры (перекрывают params в коде), JSON', 'Params (override params in code), JSON')}<textarea className="inp strat-json" spellCheck={false} value={f.paramsText} onChange={e => set('paramsText', e.target.value)} /></label>
        <label>{L('Заметки', 'Notes')}<textarea className="inp strat-json" value={f.notes} onChange={e => set('notes', e.target.value)} placeholder={L('почему это должно работать: какой источник перевеса', 'why it should work: which source of edge')} /></label></div>
      <div className="strat-row"><button className="btn primary" onClick={run} disabled={!!busy}>{L('▶ Запустить бэктест', '▶ Run backtest')}</button>{busy && <span className="note">{busy}</span>}{err && <span className="neg">{err}</span>}</div>
    </div>
    {res && <>
      <div className="card"><div className="strat-row"><h3>{L('Вердикт', 'Verdict')}: <span className={res.verdict.passed === 6 ? 'pos' : res.verdict.passed >= 4 ? '' : 'neg'}>{verdictText(res.verdict.label)}</span></h3><span className="note">{res.range[0]} → {res.range[1]} · {res.ms} ms</span></div>
        <ul className="strat-checks">{res.verdict.checks.map(([k, ok, text]) => <li key={k} className={ok ? 'ok' : 'no'}><b>{ok ? '✓' : '✗'}</b> {checkName(k)} — {checkText(k, res, text)}</li>)}</ul>
        <div className="strat-tiles">{[[L('Сделок', 'Trades'), a.n + (a.skipped ? ` (+${a.skipped} ${L('пропущено', 'skipped')})` : '')], [L('Винрейт', 'Win rate'), f2(a.wr, 1) + '%'], ['EV', f2(a.evR) + 'R'], ['PF', f2(a.pf)], [L('Итог', 'Net'), money(a.net)], [L('Макс. просадка', 'Max DD'), money(a.maxDD) + ' · ' + f2(a.maxDDR, 1) + 'R'],
          ['Sharpe', f2(a.sharpe)], ['P(EV>0)', pct(a.pEdge)], [L('Серия минусов', 'Losing streak'), a.maxLoseStreak], [L('Сделок/день', 'Trades/day'), f2(a.perDay, 1)]].map(([k, v]) => <div key={k} className="strat-tile"><small>{k}</small><b>{v}</b></div>)}</div>
        {a.skipped > 0 && <p className="note">{L(`${a.skipped} сигналов пропущено: стоп слишком широкий для риска $${f.cfg.risk} даже на 1 контракт. Увеличь риск или возьми микро.`, `${a.skipped} signals skipped: the stop is too wide for $${f.cfg.risk} risk even at 1 contract. Raise the risk or use the micro.`)}</p>}
        <div className="tbl-wrap"><table className="strat-cmp"><thead><tr><th></th><th>{L('Сделок', 'Trades')}</th><th>EV R</th><th>{L('Винрейт', 'WR')}</th><th>PF</th><th>Sharpe</th><th>{L('Итог', 'Net')}</th></tr></thead><tbody>
          {[[L('Весь период', 'Whole period'), a], [L(`In-sample (до ${res.cut})`, `In-sample (before ${res.cut})`), res.is], [L('Out-of-sample — главное', 'Out-of-sample — what matters'), res.oos], [L('×2 издержки', '2× costs'), res.x2], [L('Перемешанные данные (должно быть ≈0)', 'Shuffled data (should be ≈0)'), res.rnd]].filter(r => r[1]).map(([k, x]) =>
            <tr key={k}><td>{k}</td><td>{x.n}</td><td className={x.evR >= 0 ? 'pos' : 'neg'}>{f2(x.evR)}</td><td>{f2(x.wr, 1)}%</td><td>{f2(x.pf)}</td><td>{f2(x.sharpe)}</td><td>{money(x.net)}</td></tr>)}</tbody></table></div>
        {live && <p className="note">{live.n ? L(`В журнале по сетапу ${f.setup}: ${live.n} живых сделок, EV ${f2(live.evR)}R, винрейт ${f2(live.wr, 1)}%. Разница с бэктестом (${f2(a.evR)}R) — твоё исполнение.`, `Journal, setup ${f.setup}: ${live.n} live trades, EV ${f2(live.evR)}R, win rate ${f2(live.wr, 1)}%. The gap to the backtest (${f2(a.evR)}R) is your execution.`) : L(`В журнале пока нет живых сделок с кодом ${f.setup}.`, `No live journal trades with code ${f.setup} yet.`)}</p>}
      </div>
      <div className="card"><h3>{L('Кривая капитала', 'Equity curve')}</h3>
        <StippleLines height={240} labels={thin(a.curve).map(x => x[0])} series={[{ name: L('Капитал', 'Equity'), data: thin(a.curve).map(x => x[1]), main: true }]} />
        <div className="strat-break">{[[L('По часу входа (NY)', 'By entry hour (NY)'), a.byHour], [L('По дню недели', 'By weekday'), a.byDow], [L('По стороне', 'By side'), a.bySide], [L('По выходу', 'By exit'), a.byExit]].map(([t, g]) => <div key={t}><b>{t}</b>
          <table><tbody>{g.map(x => <tr key={x.k}><td>{x.k}</td><td className="note">{x.n}</td><td className={x.ev >= 0 ? 'pos' : 'neg'}>{x.ev.toFixed(2)}R</td><td className="note">{x.wr}%</td></tr>)}</tbody></table></div>)}</div>
      </div>
      <div className="card"><h3>{L('Проп: дойдёт ли до выплаты', 'Prop: will it reach a payout')}</h3>
        <p className="note">{L('Монте-Карло: случайно берём реальные дни этого бэктеста и прогоняем через правила аккаунта. Аккаунты берутся из твоего симулятора (сохранённые типы).', 'Monte Carlo: real days of this backtest are drawn at random and run through the account rules. Accounts come from your simulator (saved types).')}</p>
        <div className="strat-row"><select className="sel" value={ptype} onChange={e => setPtype(e.target.value)}><option value="">{L('Стандартные правила (150K, DD $4.5K)', 'Default rules (150K, DD $4.5K)')}</option>{types.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
          <label className="note">{L('риск на сделку на аккаунте, $', 'risk per trade on the account, $')} <input className="inp" style={{ width: 90 }} type="number" value={pRisk} onChange={e => setPRisk(+e.target.value)} /></label>
          <button className="btn primary" onClick={runProp} disabled={!!busy}>{L('Симулировать', 'Simulate')}</button></div>
        {prop && <div className="strat-tiles">{[[L('Пройти челлендж', 'Pass the challenge'), pct(prop.pPass)], [L('Дойти до выплаты', 'Reach a payout'), pct(prop.pPayout)], [L('Дней до прохождения', 'Days to pass'), f2(prop.avgDays, 0)], [L('Дней до выплаты', 'Days to payout'), f2(prop.daysToPayout, 0)], [L('EV на попытку', 'EV per attempt'), money(prop.evAttempt)], [L('Цена одной выплаты', 'Cost per payout'), isFinite(prop.costPerPayout) ? money(prop.costPerPayout) : '—']].map(([k, v]) => <div key={k} className="strat-tile"><small>{k}</small><b>{v}</b></div>)}
          <p className="note" style={{ gridColumn: '1 / -1' }}>{prop.name} · {L(`риск ${money(pRisk)} вместо ${money(f.cfg.risk)} в бэктесте`, `risk ${money(pRisk)} instead of ${money(f.cfg.risk)} in the backtest`)}</p></div>}
      </div>
      <div className="card"><h3>{L('Сделки', 'Trades')} ({res.trades.length})</h3>
        <div className="tbl-wrap strat-trades"><table><thead><tr><th>{L('День', 'Day')}</th><th>NY</th><th>{L('Сторона', 'Side')}</th><th>{L('Вход', 'Entry')}</th><th>{L('Стоп', 'Stop')}</th><th>{L('Цель', 'Target')}</th><th>{L('Выход', 'Exit')}</th><th>{L('Кол.', 'Qty')}</th><th>R</th><th>$</th><th>{L('Причина', 'Why')}</th></tr></thead>
          <tbody>{res.trades.slice(-300).reverse().map((t, i) => <tr key={i}><td>{t.day}</td><td>{String(Math.floor(t.min / 60)).padStart(2, '0')}:{String(t.min % 60).padStart(2, '0')}</td><td>{t.side > 0 ? 'L' : 'S'}</td><td>{t.entry}</td><td>{t.stop}</td><td>{t.target ?? '—'}</td><td>{+t.exit.toFixed(2)}</td><td>{t.qty}</td><td className={t.r >= 0 ? 'pos' : 'neg'}>{t.r.toFixed(2)}</td><td className={t.pnl >= 0 ? 'pos' : 'neg'}>{money(t.pnl)}</td><td className="note">{t.why}</td></tr>)}</tbody></table></div>
      </div>
    </>}
    <div className="card"><h3>{L('Перебор параметров', 'Parameter sweep')}</h3>
      <p className="note">{L('Каждый перебранный вариант засчитывается в «вариантов перепробовано» и поднимает планку Sharpe. Смотри на корреляцию in-sample и out-of-sample: около нуля или ниже — значит «лучший» вариант просто повезло подогнать.', 'Every combination counts toward "variations tried" and raises the Sharpe bar. Watch the in-sample vs out-of-sample correlation: near zero or below means the "best" setting was just a lucky fit.')}</p>
      <textarea className="inp strat-json" spellCheck={false} value={grid} onChange={e => setGrid(e.target.value)} />
      <div className="strat-row"><button className="btn" onClick={runSweep} disabled={!!busy}>{L('Перебрать', 'Sweep')}</button>{sw && <span className="note">{L('вариантов', 'combinations')}: {sw.tried} · {L('корреляция IS↔OOS', 'IS↔OOS correlation')}: <b className={sw.corr > 0.3 ? 'pos' : 'neg'}>{f2(sw.corr)}</b></span>}</div>
      {sw && <div className="tbl-wrap"><table className="strat-cmp"><thead><tr><th>{L('Параметры', 'Params')}</th><th>IS EV</th><th>IS Sharpe</th><th>IS n</th><th>OOS EV</th><th>OOS Sharpe</th><th>OOS n</th><th></th></tr></thead>
        <tbody>{sw.rows.slice(0, 40).map((r, i) => <tr key={i}><td className="note">{JSON.stringify(r.p)}</td><td>{f2(r.isEV)}</td><td>{f2(r.isSharpe)}</td><td>{r.isN}</td><td className={r.oosEV >= 0 ? 'pos' : 'neg'}>{f2(r.oosEV)}</td><td>{f2(r.oosSharpe)}</td><td>{r.oosN}</td>
          <td><button className="btn sm" onClick={() => set('paramsText', JSON.stringify({ ...params(), ...r.p }, null, 1))}>{L('Взять', 'Use')}</button></td></tr>)}</tbody></table></div>}
    </div>
    <div className="card"><h3>{L('Применить: автоторговля', 'Apply: automated trading')}</h3>
      <p className="note">{L('Этап 2. Порядок: статус «Демо» → стратегия торгует на демо-счёте брокера с логом каждого решения и стоп-краном (дневной лимит убытка) → сравниваем демо с бэктестом → только потом «Лайв», и только с твоего явного подтверждения. Перед этим проверим, разрешает ли автоторговлю твоя проп-фирма.', 'Stage 2. Order: "Paper" status → the strategy trades a broker demo account with every decision logged and a kill switch (daily loss limit) → compare paper with the backtest → only then "Live", and only with your explicit go-ahead. Before that we check whether your prop firm allows automation.')}</p>
    </div>
  </>
}
const verdictText = l => ({ trust: L('можно доверять', 'trust'), 'promising — needs more proof': L('перспективно, нужно больше доказательств', 'promising — needs more proof'), 'do not trust yet': L('пока не доверять', 'do not trust yet') }[l] || l)
const checkText = (k, r, fallback) => { if (!ru()) return fallback; const a = r.all, f = (x, d = 2) => x == null ? '—' : (+x).toFixed(d)
  return ({ trades: `${a.n} сделок (нужно 100+)`, edge: `вероятность, что EV > 0: ${a.pEdge == null ? '—' : f(a.pEdge * 100, 1) + '%'} (нужно 95%+)`, oos: `на новых данных EV ${f(r.oos.evR)}R на ${r.oos.n} сделках`,
    costs: `при ×2 издержках EV ${f(r.x2.evR)}R`, random: r.rnd ? `реальный EV ${f(a.evR)}R против ${f(r.rnd.evR)}R на перемешанных (нужен отрыв 0.05R+)` : 'тест пропущен',
    dsr: `Sharpe ${f(a.sharpe)} против планки удачи ${f(a.srBar)} после ${a.attempts} вариантов; уверенность, что он выше планки: ${a.dsr == null ? '—' : f(a.dsr * 100, 1) + '%'} (нужно 95%+)` })[k] || fallback }
const checkName = k => ({ trades: L('Выборка', 'Sample'), edge: L('Перевес', 'Edge'), oos: L('Новые данные', 'Unseen data'), costs: L('Издержки', 'Costs'), random: L('Тест на случайность', 'Random test'), dsr: L('Поправка на подгонку', 'Overfit bar') }[k] || k)

// ——— data: ready-made sets (fetched straight from public GitHub repos at click time) ———
const GH = 'https://raw.githubusercontent.com/tiumbj/M1_XAUUSD/f72f8fe278f88258123347b0c4ca893573ec67a9/'
const PRESETS = [{ id: 'xau', sym: 'XAUUSD', zone: 'NY', stamp: 'open', label: 'XAUUSD M1 (spot gold, HistData via GitHub tiumbj/M1_XAUUSD)', years: [2009, 2010, 2012, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025], pick: [2022, 2023, 2024, 2025], url: y => `${GH}DAT_MT_XAUUSD_M1_${y}.csv` }]

// ——— market statistics page ———
const SEASON_RU = { Winter: L('Зима', 'Winter'), Spring: L('Весна', 'Spring'), Summer: L('Лето', 'Summer'), Autumn: L('Осень', 'Autumn') }
const MONTHS = () => ru() ? ['Янв', 'Фев', 'Мар', 'Апр', 'Май', 'Июн', 'Июл', 'Авг', 'Сен', 'Окт', 'Ноя', 'Дек'] : ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const DOW = () => ru() ? ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'] : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const P0 = x => x == null ? '—' : Math.round(x * 100) + '%'
const heat = (v, max) => ({ background: `rgba(232,194,106,${max ? Math.min(1, v / max) * .55 : 0})` })
function MarketStats({ cov }) {
  const syms = [...new Set(cov.map(c => c.sym))]
  const [o, setO] = useState({ sym: syms.includes('USA100') ? 'USA100' : syms[0] || 'USA100', session: 'full', group: 'season', from: '', to: '', hours: '8,9,10' })
  const [r, setR] = useState(null), [busy, setBusy] = useState(''), [err, setErr] = useState(''), [side, setSide] = useState('hi'), [xm, setXm] = useState('takeHigh')
  const loaded = useRef(null), set = (k, v) => setO(x => ({ ...x, [k]: v }))
  const gl = g => o.group === 'season' ? SEASON_RU[g] || g : o.group === 'month' ? MONTHS()[g - 1] : o.group === 'dow' ? DOW()[g] : g
  const run = async () => { setErr('')
    try { const key = `${o.sym}|1|${o.from}|${o.to}`
      if (loaded.current !== key) { setBusy(L('Загружаю бары…', 'Loading bars…')); const rows = await fetchBars(o.sym, 1, o.from, o.to, (n, c) => setBusy(c ? L(`Бары из кэша: ${n} дней`, `Bars from cache: ${n} days`) : L(`Загружаю бары… ${n} дней`, `Loading bars… ${n} days`)))
        if (!rows.length) throw new Error(L('Нет баров для этого инструмента', 'No bars for this instrument')); if (loaded.current) call('drop', { key: loaded.current }); await call('load', { key, rows, sym: o.sym }); loaded.current = key }
      setBusy(L('Считаю…', 'Computing…'))
      setR(await call('mstats', { key, opts: { session: o.session, group: o.group, from: o.from, to: o.to, hours: o.hours.split(/[ ,;]+/).map(Number).filter(h => h >= 0 && h < 24) } }))
    } catch (e) { setErr(e.message) } finally { setBusy('') } }
  useEffect(() => { if (syms.length) run() }, [o.sym, o.session, o.group])
  const hl = h => String(h).padStart(2, '0')
  const XM = [['takeHigh', L('хай часа снят позже', 'hour high taken later')], ['takeLow', L('лой часа снят позже', 'hour low taken later')], ['both', L('сняты обе стороны', 'both sides taken')], ['none', L('не снята ни одна', 'neither taken')], ['dayHigh', L('хай часа = хай дня', 'hour high = day high')], ['dayLow', L('лой часа = лой дня', 'hour low = day low')], ['onlyHighCloseBack', L('сняли только хай → закрытие ниже него', 'only high taken → close back below')], ['onlyLowCloseBack', L('сняли только лой → закрытие выше него', 'only low taken → close back above')]]
  return <>
    <div className="card"><div className="strat-row">
      <select className="sel" value={o.sym} onChange={e => set('sym', e.target.value)}>{syms.map(x => <option key={x}>{x}</option>)}</select>
      <div className="seg">{[['full', L('Вся сессия 18:00–17:00', 'Full session 18:00–17:00')], ['rth', 'RTH 09:30–16:00']].map(([k, l]) => <button key={k} className={o.session === k ? 'on' : ''} onClick={() => set('session', k)}>{l}</button>)}</div>
      <div className="seg">{[['season', L('Сезоны', 'Seasons')], ['month', L('Месяцы', 'Months')], ['year', L('Годы', 'Years')], ['dow', L('Дни недели', 'Weekdays')]].map(([k, l]) => <button key={k} className={o.group === k ? 'on' : ''} onClick={() => set('group', k)}>{l}</button>)}</div></div>
      <div className="strat-row"><label className="note">{L('с', 'from')} <input className="inp" type="date" value={o.from} onChange={e => set('from', e.target.value)} /></label><label className="note">{L('по', 'to')} <input className="inp" type="date" value={o.to} onChange={e => set('to', e.target.value)} /></label>
        <label className="note">{L('часы NY для экстремумов', 'NY hours for extremes')} <input className="inp" style={{ width: 90 }} value={o.hours} onChange={e => set('hours', e.target.value)} /></label>
        <button className="btn primary" onClick={run} disabled={!!busy}>{L('Пересчитать', 'Recompute')}</button>{busy && <span className="note">{busy}</span>}{err && <span className="neg">{err}</span>}</div>
      {r && <p className="note">{r.from} → {r.to} · {r.days} {L('дней', 'days')} · {r.weeks} {L('недель', 'weeks')} · {L('время — Нью-Йорк; день торговый: начинается в 18:00 накануне. Неполные дни (праздники) исключены.', 'time is New York; the trading day starts 18:00 the evening before. Short days (holidays) excluded.')}</p>}
    </div>
    {r && <>
      <div className="card"><div className="strat-row"><h3>{L('В какой час формируется хай и лой дня', 'Which hour makes the day’s high and low')}</h3>
        <div className="seg">{[['hi', L('Хай', 'High')], ['lo', L('Лой', 'Low')]].map(([k, l]) => <button key={k} className={side === k ? 'on' : ''} onClick={() => setSide(k)}>{l}</button>)}</div></div>
        <div className="ms-hours">{(mxh => r.hoursAxis.map((h, i) => <div key={h} className="ms-col" title={`${hl(h)}:00 — ${L('хай', 'high')} ${P0(r.hour.hi[i])}, ${L('лой', 'low')} ${P0(r.hour.lo[i])}`}>
          <div className="ms-bar hi" style={{ height: r.hour.hi[i] / mxh * 140 + 'px' }} /><div className="ms-bar lo" style={{ height: r.hour.lo[i] / mxh * 140 + 'px' }} /><small>{hl(h)}</small><em>{P0(r.hour[side][i])}</em></div>))(Math.max(...r.hour.hi, ...r.hour.lo) || 1)}</div>
        <p className="note">{L('Белый столбик — хай дня, золотой — лой дня. По каждому сумма по всем часам = 100%.', 'Light bar — day high, dark — day low. Each sums to 100% across hours.')}</p>
        <div className="tbl-wrap"><table className="ms-heat"><thead><tr><th></th><th>n</th>{r.hoursAxis.map(h => <th key={h}>{hl(h)}</th>)}</tr></thead>
          <tbody>{r.hourBy.map(row => { const mx = Math.max(...row[side]); return <tr key={row.g}><td>{gl(row.g)}</td><td className="note">{row.n}</td>{row[side].map((v, i) => <td key={i} style={heat(v, mx)}>{Math.round(v * 100)}</td>)}</tr> })}</tbody></table></div>
      </div>
      <div className="card"><h3>{L('В какой день формируется хай и лой недели', 'Which day makes the week’s high and low')}</h3>
        <div className="tbl-wrap"><table className="ms-heat"><thead><tr><th></th><th>n</th>{[1, 2, 3, 4, 5].map(d => <th key={d} colSpan={2}>{DOW()[d]}</th>)}</tr>
          <tr><th></th><th></th>{[1, 2, 3, 4, 5].flatMap(d => [<th key={d + 'h'} className="note">{L('хай', 'hi')}</th>, <th key={d + 'l'} className="note">{L('лой', 'lo')}</th>])}</tr></thead>
          <tbody>{[{ g: L('Все', 'All'), ...r.week, all: true }, ...r.weekBy].map(row => <tr key={row.g} className={row.all ? 'ms-all' : ''}><td>{row.all ? row.g : gl(row.g)}</td><td className="note">{row.n}</td>
            {[0, 1, 2, 3, 4].flatMap(k => [<td key={k + 'h'} style={heat(row.hi[k], .5)}>{P0(row.hi[k])}</td>, <td key={k + 'l'} style={heat(row.lo[k], .5)}>{P0(row.lo[k])}</td>])}</tr>)}</tbody></table></div>
        {o.group === 'dow' && <p className="note">{L('Для разбивки недели по группам выбери сезоны, месяцы или годы.', 'Pick seasons, months or years to split weeks into groups.')}</p>}
      </div>
      <div className="card"><h3>{L('Сезонность и ATR', 'Seasonality and ATR')}</h3>
        <div className="strat-tiles">{[[L('Средний диапазон дня', 'Average day range'), f2(r.season.range, 1)], [L('В % от цены', 'As % of price'), f2(r.season.rangePct) + '%'], ['ATR 14 (' + L('дневной', 'daily') + ')', f2(r.season.atr, 1)], [L('Зелёных дней', 'Green days'), P0(r.season.up)]].map(([k, v]) => <div key={k} className="strat-tile"><small>{k}</small><b>{v}</b></div>)}</div>
        <div className="strat-two">{[[L('По месяцам', 'By month'), r.months, x => MONTHS()[x - 1]], [o.group === 'year' ? L('По годам', 'By year') : L('По годам — как меняется ATR', 'By year — how ATR changes'), r.years, x => x]].map(([t, rows, lab]) => { const mx = Math.max(...rows.map(x => x.rangePct))
          return <div key={t}><b>{t}</b><table className="ms-heat"><thead><tr><th></th><th>n</th><th>{L('Диапазон', 'Range')}</th><th>%</th><th>ATR</th><th>{L('Ср. день', 'Avg day')}</th><th>{L('Зелёных', 'Green')}</th></tr></thead>
            <tbody>{rows.map(x => <tr key={x.g}><td>{lab(x.g)}</td><td className="note">{x.n}</td><td>{f2(x.range, 1)}</td><td style={heat(x.rangePct, mx)}>{f2(x.rangePct)}%</td><td>{f2(x.atr, 1)}</td><td className={x.ret >= 0 ? 'pos' : 'neg'}>{f2(x.ret, 3)}%</td><td>{P0(x.up)}</td></tr>)}</tbody></table></div> })}</div>
        <p className="note">{L('«Ср. день» — средний дневной результат close-to-close; «Зелёных» — доля дней, закрывшихся выше открытия сессии. ATR — Wilder 14 по дневным барам выбранной сессии.', '"Avg day" is the mean close-to-close day; "Green" is the share of days closing above the session open. ATR is Wilder 14 on the selected session’s daily bars.')}</p>
      </div>
      {r.sessions && <div className="card"><h3>{L('Сессии: кто делает хай/лой дня и как снимают друг друга', 'Sessions: who makes the day high/low and how they take each other out')}</h3>
        <p className="note">{L('Азия 18:00–02:00 · Лондон 02:00–08:00 · NY AM 08:00–12:00 · NY PM 12:00–17:00 (время NY).', 'Asia 18:00–02:00 · London 02:00–08:00 · NY AM 08:00–12:00 · NY PM 12:00–17:00 (NY time).')}</p>
        <div className="tbl-wrap"><table className="ms-heat"><thead><tr><th></th><th>n</th>{r.sessions.names.flatMap(nm => [<th key={nm + 'h'}>{nm} {L('хай', 'hi')}</th>, <th key={nm + 'l'}>{nm} {L('лой', 'lo')}</th>])}</tr></thead>
          <tbody>{[{ g: L('Все', 'All'), ...r.sessions, all: true }, ...r.sessions.by].map(row => <tr key={row.g} className={row.all ? 'ms-all' : ''}><td>{row.all ? row.g : gl(row.g)}</td><td className="note">{row.n}</td>
            {row.dayHigh.flatMap((v, k) => [<td key={k + 'h'} style={heat(v, .5)}>{P0(v)}</td>, <td key={k + 'l'} style={heat(row.dayLow[k], .5)}>{P0(row.dayLow[k])}</td>])}</tr>)}</tbody></table></div>
        <p className="note">{L('Доля дней, когда хай / лой дня поставлен в этой сессии.', 'Share of days whose high / low was made in that session.')}</p>
        <div className="tbl-wrap"><table className="ms-heat"><thead><tr><th>{L('Сессия → снимает уровни сессии', 'Session → takes the levels of')}</th><th>{L('хай', 'high')}</th><th>{L('лой', 'low')}</th><th>{L('обе', 'both')}</th><th>{L('ни одну', 'neither')}</th><th>{L('первым снят хай', 'high taken first')}</th></tr></thead>
          <tbody>{r.sessions.pairs.map(x => <tr key={x.a + x.b}><td><b>{x.b}</b> → {x.a}</td>{['takeHigh', 'takeLow', 'both', 'none', 'highFirst'].map(k => <td key={k} style={heat(x[k] || 0, 1)}>{P0(x[k])}</td>)}</tr>)}</tbody></table></div>
      </div>}
      {r.opens && <div className="card"><h3>{L('Уровни открытия: 18:00 · полночь · 08:30 · 09:30', 'Opening levels: 18:00 · midnight · 08:30 · 09:30')}</h3>
        <div className="tbl-wrap"><table className="ms-heat"><thead><tr><th>{L('Уровень', 'Level')}</th><th>n</th><th className="ms-wrap">{L('день закрылся выше', 'day closed above')}</th><th className="ms-wrap">{L('касание после 10:00', 'touched after 10:00')}</th>
          <th className="ms-wrap">{L('в 09:30 цена выше уровня', 'above the level at 09:30')}</th><th className="ms-wrap">{L('выше в 09:30 → вернулась к уровню', 'above at 09:30 → came back to it')}</th><th className="ms-wrap">{L('выше в 09:30 → закрылась выше', 'above at 09:30 → closed above')}</th>
          <th className="ms-wrap">{L('ниже в 09:30 → вернулась к уровню', 'below at 09:30 → came back to it')}</th><th className="ms-wrap">{L('ниже в 09:30 → закрылась ниже', 'below at 09:30 → closed below')}</th></tr></thead>
          <tbody>{r.opens.map(x => <tr key={x.level}><td><b>{x.level}</b></td><td className="note">{x.n}</td>{['closeAbove', 'touchAfter10', 'above930', 'above930Revisit', 'above930CloseAbove', 'below930Revisit', 'below930CloseBelow'].map(k => <td key={k} style={heat(x[k] || 0, 1)}>{P0(x[k])}</td>)}</tr>)}</tbody></table></div>
        <div className="tbl-wrap"><table className="ms-heat"><thead><tr><th>{L('По группам: «выше в 09:30 → вернулась» / «ниже → вернулась»', 'By group: "above at 09:30 → came back" / "below → came back"')}</th>{r.opens.filter(x => x.level !== '09:30').map(x => <th key={x.level}>{x.level}</th>)}</tr></thead>
          <tbody>{r.opensBy.map(row => <tr key={row.g}><td>{gl(row.g)}</td>{row.rows.filter(x => x.level !== '09:30').map(x => <td key={x.level}>{P0(x.above930Revisit)} / {P0(x.below930Revisit)}</td>)}</tr>)}</tbody></table></div>
        <p className="note">{L('«Вернулась» — цена после 09:30 и до конца сессии хотя бы раз торговалась на уровне. Для 09:30 условные колонки не считаются: это сам момент открытия.', '"Came back" = after 09:30 and before the session end price traded at the level at least once. Conditional columns are skipped for 09:30 itself.')}</p>
      </div>}
      <div className="card"><h3>{L('Экстремумы часов', 'Hour extremes')} {r.extremes.map(e => hl(e.h)).join(' · ')} NY</h3>
        <p className="note">{L('Берём хай и лой часового окна (например, 08:00–08:59) и смотрим остаток сессии после его закрытия.', 'Take the high and low of the hour (e.g. 08:00–08:59) and look at the rest of the session after it closes.')}</p>
        <div className="tbl-wrap"><table className="ms-heat"><thead><tr><th>{L('Час', 'Hour')}</th><th>n</th>{XM.map(([k, l]) => <th key={k} className="ms-wrap">{l}</th>)}</tr></thead>
          <tbody>{r.extremes.map(e => <tr key={e.h}><td><b>{hl(e.h)}:00</b></td><td className="note">{e.n}</td>{XM.map(([k]) => <td key={k} style={heat(e[k] || 0, 1)}>{P0(e[k])}</td>)}</tr>)}</tbody></table></div>
        <div className="strat-row"><span className="note">{L('По группам:', 'By group:')}</span><select className="sel" value={xm} onChange={e => setXm(e.target.value)}>{XM.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
        <div className="tbl-wrap"><table className="ms-heat"><thead><tr><th></th>{r.extremes.map(e => <th key={e.h}>{hl(e.h)}:00</th>)}</tr></thead>
          <tbody>{(r.extremes[0]?.by || []).map((row, gi) => <tr key={row.g}><td>{gl(row.g)} <span className="note">{row.n}</span></td>{r.extremes.map(e => <td key={e.h} style={heat(e.by[gi]?.[xm] || 0, 1)}>{P0(e.by[gi]?.[xm])}</td>)}</tr>)}</tbody></table></div>
        <p className="note">{L('Это частоты из истории, не прогноз. Меньше ~100 дней в группе — шумно. Хочешь проверить, есть ли на этом деньги — опиши правило, прогоню бэктестом.', 'These are historical frequencies, not a forecast. Under ~100 days in a group is noisy. To see if there is money in it, describe a rule and I will backtest it.')}</p>
      </div>
    </>}
  </>
}

// ——— data: Dukascopy feed (server pulls it nightly; backfill on demand) ———
const FEED_NAMES = { XAUUSD: L('Золото (спот)', 'Gold (spot)'), USA100: L('Nasdaq 100 (индекс, CFD — замена NQ)', 'Nasdaq 100 (index CFD — NQ stand-in)'), XAGUSD: L('Серебро (спот)', 'Silver (spot)'), USA500: L('S&P 500 (индекс, CFD — замена ES)', 'S&P 500 (index CFD — ES stand-in)') }
const feedCall = async (method, body, q = '') => { const { data } = await sb.auth.getSession()
  const r = await fetch('/api/feed' + q, { method, headers: { authorization: 'Bearer ' + (data.session?.access_token || ''), 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined })
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'HTTP ' + r.status); return j }
function Feed({ onDone }) {
  const [st, setSt] = useState(null), [sym, setSym] = useState('USA100'), [from, setFrom] = useState('2019-01-01'), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false)
  const yday = new Date(Date.now() - 86400000).toISOString().slice(0, 10)
  const load = () => feedCall('GET', null, '?status=1').then(setSt).catch(e => setMsg('✗ ' + e.message))
  useEffect(() => { load() }, [])
  const pick = k => { setSym(k); const last = st?.last?.[k]; setFrom(last ? new Date(Date.parse(last) + 86400000).toISOString().slice(0, 10) : '2019-01-01') }
  const run = async () => { setBusy(true); let f = from, days = 0
    try { while (f && f <= yday) { setMsg(L(`${sym}: качаю с ${f}… (сохранено ${days} дней)`, `${sym}: fetching from ${f}… (${days} days saved)`)); const r = await feedCall('POST', { sym, from: f, to: yday }); days += r.days; f = r.next }
      setMsg(L(`Готово: ${sym} — ${days} дней`, `Done: ${sym} — ${days} days`)); load(); onDone() } catch (e) { setMsg(L(`✗ ${e.message}. Сохранено ${days} дней — запусти ещё раз, продолжит.`, `✗ ${e.message}. ${days} days saved — run again to continue.`)) } finally { setBusy(false) } }
  return <div className="card"><h3>{L('Автообновление: Dukascopy', 'Auto-update: Dukascopy')}</h3>
    <p className="note">{L('Бесплатные минутки без ключа. Сервер сам докачивает вчерашний день каждую ночь (23:30 UTC) для золота, серебра и Nasdaq 100. Историю докачай кнопкой ниже — по месяцу за шаг.', 'Free 1-minute bars, no key. The server appends yesterday every night (23:30 UTC) for gold, silver and Nasdaq 100. Backfill history below — one month per step.')}</p>
    {st && <table className="strat-cmp"><thead><tr><th>{L('Поток', 'Feed')}</th><th>{L('Последний день', 'Last day')}</th><th>{L('Каждую ночь', 'Nightly')}</th></tr></thead>
      <tbody>{st.feeds.map(k => <tr key={k} className="hover" style={{ cursor: 'pointer' }} onClick={() => pick(k)}><td><b>{k}</b> <span className="note">{FEED_NAMES[k]}</span></td><td>{st.last[k] || '—'}</td><td>{st.auto.includes(k) ? '✓' : '—'}</td></tr>)}</tbody></table>}
    <div className="strat-row"><select className="sel" value={sym} onChange={e => pick(e.target.value)}>{Object.keys(FEED_NAMES).map(k => <option key={k} value={k}>{k}</option>)}</select>
      <label className="note">{L('с', 'from')} <input className="inp" type="date" value={from} onChange={e => setFrom(e.target.value)} /></label><span className="note">{L('по вчера', 'to yesterday')}</span>
      <button className="btn primary" disabled={busy} onClick={run}>{L('Докачать', 'Backfill')}</button></div>
    {msg && <p className="note">{msg}</p>}
    <p className="note">{L('USA100 — это CFD на индекс Nasdaq 100, а не фьючерс NQ: уровень цены чуть другой, объёма нет. Для идей и большинства тестов годится; в настройках стратегии выбери «Контракт для размера» = NQ или MNQ.', 'USA100 is a CFD on the Nasdaq 100 index, not the NQ future: price level differs slightly, no volume. Good for ideas and most tests; set "Contract for sizing" to NQ or MNQ.')}</p>
  </div>
}

// ——— data: CSV upload and coverage ———
function Data({ cov, onDone }) {
  const [sym, setSym] = useState('NQ'), [zone, setZone] = useState('NY'), [stamp, setStamp] = useState('open'), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false)
  const upload = async files => {
    setBusy(true); setMsg('')
    try {
      for (const file of files) { setMsg(L(`Читаю ${file.name}…`, `Reading ${file.name}…`))
        const r = await call('csv', { text: await file.text(), opts: { zone, stamp }, sym }); await save(r, sym, file.name); setMsg(L(`Готово: ${file.name} — ${r.n.toLocaleString()} баров ${r.tf}m, ${r.from} → ${r.to}`, `Done: ${file.name} — ${r.n.toLocaleString()} ${r.tf}m bars, ${r.from} → ${r.to}`)) }
      onDone()
    } catch (e) { setMsg('✗ ' + e.message) } finally { setBusy(false) }
  }
  const [years, setYears] = useState(() => Object.fromEntries(PRESETS.map(p => [p.id, p.pick])))
  const save = async (r, sym, name) => { const { data: u } = await sb.auth.getUser()
    for (let i = 0; i < r.rows.length; i += 60) { const chunk = r.rows.slice(i, i + 60).map(x => ({ user_id: u.user.id, sym, tf: r.tf, d: x.d, n: x.n, data: x.data }))
      const { error } = await sb.from('strat_bars').upsert(chunk); if (error) throw error; setMsg(L(`${name}: сохранено ${Math.min(i + 60, r.rows.length)} / ${r.rows.length} дней`, `${name}: saved ${Math.min(i + 60, r.rows.length)} / ${r.rows.length} days`)) } }
  const preset = async p => {
    setBusy(true); setMsg('')
    try { for (const y of [...years[p.id]].sort()) { setMsg(L(`${p.sym} ${y}: скачиваю…`, `${p.sym} ${y}: downloading…`))
        const res = await fetch(p.url(y)); if (!res.ok) throw new Error(`${y}: HTTP ${res.status}`)
        setMsg(L(`${p.sym} ${y}: разбираю…`, `${p.sym} ${y}: parsing…`))
        const r = await call('csv', { text: await res.text(), opts: { zone: p.zone, stamp: p.stamp }, sym: p.sym }); await save(r, p.sym, `${p.sym} ${y}`) }
      setMsg(L(`Готово: ${p.sym}, годы ${years[p.id].join(', ')}`, `Done: ${p.sym}, years ${years[p.id].join(', ')}`)); onDone()
    } catch (e) { setMsg('✗ ' + e.message) } finally { setBusy(false) } }
  const drop = async c => { if (!confirm(L(`Удалить все бары ${c.sym} ${c.tf}m?`, `Delete all ${c.sym} ${c.tf}m bars?`))) return; await sb.from('strat_bars').delete().eq('sym', c.sym).eq('tf', c.tf); onDone() }
  return <>
    <Feed onDone={onDone} />
    <div className="card"><h3>{L('Готовые данные', 'Ready-made data')}</h3>
      {PRESETS.map(p => <div key={p.id}><p className="note">{p.label}. {L('Нажми годы и «Загрузить» — файлы скачаются прямо с GitHub (~24 МБ за год) и сохранятся в твою лабораторию. Минутки 24/5, время Нью-Йорка, без объёма.', 'Pick years and press Load — files come straight from GitHub (~24 MB a year) into your lab. 1-minute bars 24/5, New York time, no volume.')}</p>
        <div className="strat-row">{p.years.map(y => { const on = years[p.id].includes(y), have = cov.some(c => c.sym === p.sym && c.from <= `${y}-12-31` && c.to >= `${y}-01-01`)
          return <button key={y} className={'btn sm' + (on ? ' primary' : '')} title={have ? L('уже есть в базе (перезапишется)', 'already loaded (will overwrite)') : ''} onClick={() => setYears(v => ({ ...v, [p.id]: on ? v[p.id].filter(x => x !== y) : [...v[p.id], y] }))}>{y}{have ? ' ✓' : ''}</button> })}
          <button className="btn primary" disabled={busy || !years[p.id].length} onClick={() => preset(p)}>{L('Загрузить', 'Load')} {p.sym}</button></div></div>)}
      {msg && <p className="note">{msg}</p>}
      <p className="note">{L('NQ: готовых минуток фьючерса в открытом доступе нет — выгрузи из NinjaTrader и загрузи ниже.', 'NQ: no free 1-minute futures data is public — export from NinjaTrader and upload below.')}</p>
    </div>
    <div className="card"><h3>{L('Загрузить бары (CSV)', 'Upload bars (CSV)')}</h3>
      <div className="strat-row"><label>{L('Инструмент', 'Instrument')} <select className="sel" value={sym} onChange={e => setSym(e.target.value)}>{Object.keys(SYMS).map(x => <option key={x}>{x}</option>)}</select></label>
        <label>{L('Время в файле', 'Time in the file')} <select className="sel" value={zone} onChange={e => setZone(e.target.value)}><option value="NY">New York</option><option value="CHI">Chicago</option><option value="UTC">UTC</option><option value="EST">EST без перехода (HistData)</option><option value="TAS">Tashkent</option><option value="LON">London</option></select></label>
        <label>{L('Метка бара', 'Bar stamp')} <select className="sel" value={stamp} onChange={e => setStamp(e.target.value)}><option value="open">{L('время открытия (TradingView)', 'open time (TradingView)')}</option><option value="close">{L('время закрытия (NinjaTrader)', 'close time (NinjaTrader)')}</option></select></label>
        <label className="btn primary" style={{ cursor: busy ? 'wait' : 'pointer' }}>{L('Выбрать файлы', 'Choose files')}<input type="file" accept=".csv,.txt" multiple hidden disabled={busy} onChange={e => upload([...e.target.files])} /></label></div>
      {msg && <p className="note">{msg}</p>}
      <ul className="note strat-how">
        <li><b>NinjaTrader</b> — {L('Tools → Historical Data → Export: инструмент NQ 03-25 (или «##-##» для склейки), Minute 1, Last, нужные даты. Метка — время закрытия, зона — как в настройках NT (обычно твоя локальная).', 'Tools → Historical Data → Export: instrument NQ 03-25 (or ##-## for the merged contract), Minute 1, Last, the dates you need. Stamp = close time, zone = your NT setting (usually local).')}</li>
        <li><b>TradingView</b> — {L('График → меню ⋯ → Export chart data, время UNIX. Истории мало (несколько тысяч баров на минутке), годится для проверки, не для серьёзного теста.', 'Chart → ⋯ menu → Export chart data, UNIX time. Short history (a few thousand 1m bars) — fine for a check, not for a serious test.')}</li>
        <li><b>Databento / FirstRate Data</b> — {L('платно, зато годы чистых минуток NQ и GC. CSV подходит как есть (ts_event или date+time).', 'paid, but years of clean NQ and GC 1m bars. CSV works as is (ts_event or date+time).')}</li>
        <li>{L('Для бэктеста нужно минимум 1–2 года, лучше 3+: разные режимы рынка. Повторная загрузка тех же дней просто перезаписывает их.', 'A backtest needs at least 1–2 years, 3+ is better: different market regimes. Uploading the same days again just overwrites them.')}</li></ul>
    </div>
    <div className="card"><h3>{L('Что загружено', 'What is loaded')}</h3>
      {cov.length ? <table className="strat-cmp"><thead><tr><th>{L('Инструмент', 'Instrument')}</th><th>TF</th><th>{L('С', 'From')}</th><th>{L('По', 'To')}</th><th>{L('Дней', 'Days')}</th><th>{L('Баров', 'Bars')}</th><th></th></tr></thead>
        <tbody>{cov.map(c => <tr key={c.sym + c.tf}><td>{c.sym}</td><td>{c.tf}m</td><td>{c.from}</td><td>{c.to}</td><td>{c.days}</td><td>{c.bars.toLocaleString()}</td><td><button className="btn sm" onClick={() => drop(c)}>{L('Удалить', 'Delete')}</button></td></tr>)}</tbody></table>
        : <p className="note">{L('Пока ничего.', 'Nothing yet.')}</p>}
    </div>
  </>
}

function WithClaude() {
  return <div className="card"><h3>{L('Тестировать вместе с Claude', 'Test together with Claude')}</h3>
    <p className="note">{L('Два пути, оба работают с теми же стратегиями и барами:', 'Two ways, both work on the same strategies and bars:')}</p>
    <ol className="strat-how">
      <li><b>{L('В чате', 'In chat')}</b> — {L('опиши идею своими словами: Claude задаст вопросы, пока каждое правило не станет точным (время, вход, стоп, цель, когда не торговать, когда отказаться от идеи), напишет код и сохранит стратегию сюда. Ты жмёшь «Запустить» и обсуждаешь результат.', 'describe the idea in your words: Claude asks questions until every rule is exact (time, entry, stop, target, when not to trade, when to drop it), writes the code and saves the strategy here. You press Run and discuss the result.')}</li>
      <li><b>{L('Коннектор', 'Connector')}</b> — {L('Настройки → «Поделиться с ИИ» → создай ссылку и подключи адрес MCP в Claude. Для твоего аккаунта коннектор умеет: list_strategies, get_strategy, save_strategy, run_backtest, run_sweep, data_coverage. Claude сам гоняет тесты и сохраняет версии, а каждая версия засчитывается в счётчик попыток.', 'Settings → "Share with your AI" → create a link and add the MCP address in Claude. For your account the connector can: list_strategies, get_strategy, save_strategy, run_backtest, run_sweep, data_coverage. Claude runs tests and saves versions itself, and every version counts toward the attempts counter.')}</li></ol>
    <p className="note">{L('Правила честного теста, которых Claude держится: вход только со следующего бара, издержки всегда, решаем «когда отказаться» до теста, не подгоняем на тех же данных, на которых оцениваем, и считаем каждую попытку.', 'Honest-test rules Claude sticks to: entry only from the next bar, costs always, decide "when to drop it" before testing, never tune on the data used for the verdict, count every attempt.')}</p>
  </div>
}

