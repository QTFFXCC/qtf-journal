import { motion } from 'framer-motion'
import { C } from './theme'
import { useEffect, useMemo, useState } from 'react'
import { accOf, currentState, dow, groupSum, money, plain, stats, todayStr, WD } from './utils'
import { Equity3D, Info, ResultScatter, StippleBars, VHead, replay } from './Viz'
import { tipFor } from './help'
import { dayStatus } from './risk'
import { setupCode } from './setup'
import { nyDate, nyTime, untilText, useNews } from './news'
import { Board, DashCalendar } from './Board'


function Edge({ trades, s }) {
  const p = trades.map(t => +t.pnl || 0), n = p.length
  const mean = s.expectancy, sd = n > 1 ? Math.sqrt(p.reduce((a, x) => a + (x - mean) ** 2, 0) / (n - 1)) : 0
  const t = sd ? mean / (sd / Math.sqrt(n)) : 0
  const payoff = s.avgLoss ? s.avgWin / Math.abs(s.avgLoss) : 0
  const be = payoff ? 100 / (1 + payoff) : 100, edge = s.winrate - be
  const rs = trades.map(x => x.r).filter(v => v !== '' && v != null && isFinite(+v)).map(Number)
  const need = mean > 0 && sd ? Math.ceil((2 * sd / mean) ** 2) : null
  const verdict = n < 20 ? ['Too few trades to judge', C.mut] : t >= 2 ? ['Edge is statistically solid', C.win] : t >= 1 ? ['Promising — not proven yet', '#e4e4e7'] : mean > 0 ? ['Positive but could be luck', '#e4e4e7'] : ['No edge in this sample', C.loss]
  return <motion.div className="card">
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 8 }}><h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>Your edge vs break-even<Info text="Compares your win rate with the win rate you need to break even at your average win/loss. The t-stat says how unlikely your edge is to be luck." /></h3><b style={{ color: verdict[1], fontSize: 14, fontWeight: 600 }}>{verdict[0]}</b></div>
    <div className="edgegrid">
      <div>
        <div style={{ position: 'relative', height: 44, marginTop: 18 }}>
          <div style={{ position: 'absolute', left: 0, right: 0, top: 18, height: 8, borderRadius: 8, background: 'linear-gradient(90deg, rgba(255,255,255,.05), rgba(255,255,255,.1) 50%, rgba(255,255,255,.28))' }} />
          <motion.div style={{ left: be + '%', position: 'absolute', top: 6, width: 2, height: 32, background: 'rgba(255,255,255,.6)', transform: 'translateX(-1px)' }}>
            <span className="note" style={{ position: 'absolute', top: -16, ...(be > 65 ? { right: 6 } : { left: 6 }), whiteSpace: 'nowrap', fontSize: 11 }}>break-even {be.toFixed(1)}%</span></motion.div>
          <motion.div style={{ left: Math.min(100, s.winrate) + '%', position: 'absolute', top: 13, width: 18, height: 18, borderRadius: 18, background: edge >= 0 ? C.win : C.loss, transform: 'translateX(-9px)', boxShadow: '0 0 0 4px rgba(0,0,0,.35)' }}>
            <span style={{ position: 'absolute', top: 22, ...(s.winrate > 80 ? { right: -6 } : { left: -10 }), whiteSpace: 'nowrap', fontSize: 12, fontWeight: 600, color: edge >= 0 ? C.win : C.loss }}>you {s.winrate.toFixed(1)}%</span></motion.div>
        </div>
        <div className="note" style={{ marginTop: 18 }}>With your average win / loss of {payoff.toFixed(2)} you need {be.toFixed(1)}% winners to break even. You're <b className={edge >= 0 ? 'pos' : 'neg'}>{edge >= 0 ? '+' : ''}{edge.toFixed(1)} pp</b> {edge >= 0 ? 'above' : 'below'} it.</div>
      </div>
      <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <div><div className="note">EV per trade</div><b className={mean >= 0 ? 'pos' : 'neg'} style={{ fontSize: 22, fontWeight: 600 }}>{money(mean)}</b><div className="note">{rs.length ? `${(rs.reduce((a, b) => a + b, 0) / rs.length).toFixed(2)}R avg` : 'fill R for EV in R'}</div></div>
        <div><div className="note">Edge per $1 risked</div><b className={mean >= 0 ? 'pos' : 'neg'} style={{ fontSize: 22, fontWeight: 600 }}>{s.avgLoss ? (mean / Math.abs(s.avgLoss)).toFixed(2) : '—'}</b><div className="note">EV ÷ avg loss</div></div>
        <div><div className="note">Confidence (t-stat)</div><b style={{ fontSize: 22, fontWeight: 600 }}>{t.toFixed(2)}</b><div className="note">≥ 2 ≈ not luck</div></div>
        <div><div className="note">Trades to prove it</div><b style={{ fontSize: 22, fontWeight: 600 }}>{need == null ? '—' : need <= n ? '✓' : need}</b><div className="note">{need == null ? 'needs positive EV' : need <= n ? `proven with ${n}` : `you have ${n}`}</div></div>
      </div>
    </div></motion.div>
}

const NY = () => new Date().toLocaleString('en-US', { timeZone: 'America/New_York', weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }).replace(',', '').replace(/, /, ' · ')
const mins = t => { const [h, m] = (t || '').split(':').map(Number); return isFinite(h) ? h * 60 + (m || 0) : null }
const hhmm = v => `${Math.floor(v / 60)}:${String(Math.round(v % 60)).padStart(2, '0')}`
const isOpen = a => !['Blown', 'Failed', 'Passed'].includes(a.status)

let kFirst = true
function Kpis({ s, trades, acc }) {
  const [first] = useState(() => { const f = kFirst; kFirst = false; return f })
  const range = trades.length ? `${trades.map(t => t.date).sort()[0].slice(5)} – ${trades.map(t => t.date).sort().pop().slice(5)} · ${new Set(trades.map(t => t.date)).size} days` : ''
  const cells = [['Net P&L', money(s.total), range, 'big']]
  if (acc) {
    const toGo = acc.target != null ? Math.max(0, acc.target - acc.profit) : null
    cells.push(acc.target != null ? ['To the target', plain(toGo), acc.name, null, Math.max(0, Math.min(1, acc.profit / acc.target))] : ['Funded profit', money(acc.profit), acc.name])
    cells.push(['Room to floor', plain(Math.max(0, acc.buffer)), `floor at ${plain(acc.threshold)}`, null, null, acc.buffer < acc.maxDD * .3])
  }
  cells.push(['Win rate', s.winrate.toFixed(0) + '%', `${s.wins} of ${s.n} trades`])
  cells.push(['Profit factor', isFinite(s.pf) ? s.pf.toFixed(2) : '∞', s.pf && isFinite(s.pf) ? `$1 lost, $${s.pf.toFixed(2)} back` : 'no losses yet'])
  cells.push(['Expectancy', money(s.expectancy), 'a trade'])
  if (acc && acc.odds != null) cells.push([acc.target != null ? 'Pass odds' : 'Survive odds', Math.round(acc.odds * 100) + '%', 'next 50 trades, replayed'])
  else cells.push(['Max drawdown', money(-s.maxDD), `${s.n} trades`])
  return <div className={'card kstrip' + (first ? ' first' : '')}>{cells.map(([l, v, sub, big, bar, warn]) => <div key={l} className={'kc' + (big ? ' kbig' : '')}>
    <small>{l}{tipFor(l) && <Info text={tipFor(l)} />}</small><b className={warn ? 'danger' : ''}>{v}</b><span>{sub}</span>{bar != null && <i className="kbar"><i style={{ width: bar * 100 + '%' }} /></i>}</div>)}</div>
}

function News({ go }) {
  const ev = useNews(), now = Date.now()
  if (!ev) return <div className="note">Loading the economic calendar…</div>
  const todayNY = nyDate(new Date().toISOString())
  const up = ev.filter(e => new Date(e.at).getTime() > now - 30 * 6e4 && ((e.c === 'USD' && ['High', 'Medium'].includes(e.i)) || (e.c === 'All' && e.i !== 'Low'))).slice(0, 40)
  const today = up.filter(e => nyDate(e.at) === todayNY), next = up.find(e => e.i === 'High' && e.c === 'USD' && new Date(e.at).getTime() > now)
  const soon = next && new Date(next.at).getTime() - now < 30 * 6e4
  if (!ev.length) return <div className="note">Economic calendar is unavailable right now.</div>
  return <div className="news">
    {next && <div className={'news-next' + (soon ? ' soon' : '')}><small>{soon ? 'High-impact news soon' : 'Next high-impact'}</small><b>{next.t}</b><span>{next.c} · {nyDate(next.at) === todayNY ? 'today' : new Date(next.at).toLocaleDateString('en-US', { timeZone: 'America/New_York', weekday: 'short' })} {nyTime(next.at)} ET · {untilText(new Date(next.at).getTime() - now)}</span></div>}
    <small className="news-h">Today's news (ET)</small>
    {today.length ? today.map(e => { const past = new Date(e.at).getTime() < now
      return <div key={e.t + e.at} className={'news-row' + (past ? ' past' : '') + (e.i === 'High' ? ' hi' : '')}><span>{e.i === 'Holiday' ? 'all day' : nyTime(e.at)}</span><span>{e.t}<small>{e.c}{e.f ? ` · f ${e.f}` : ''}{e.p ? ` · p ${e.p}` : ''}</small></span><i title={e.i + ' impact'} /></div> })
      : <div className="note">No USD news today.</div>}
    {go && <button className="lk-reset" onClick={() => go('services')}>Full calendar →</button>}
  </div>
}

function Today({ trades, accounts, settings, go }) {
  const st = dayStatus(trades, accounts, settings)
  const today = trades.filter(t => t.date === todayStr()).sort((a, b) => (a.time || '').localeCompare(b.time || ''))
  const kept = st.items.filter(i => i.level !== 'stop').length
  return <div className="card vcard">
    <VHead title="Today" right={st.configured ? `rules ${kept} of ${st.items.length} kept` : 'no rules'} />
    <div className="today">
      {!st.configured ? <div className="note">No daily limits yet. Set max trades, daily loss and loss streak in Journal → Rules — this panel checks them live.</div>
        : st.items.map(i => <div key={i.k} className={'rule ' + i.level}><i />{i.label}<b>{i.value}</b></div>)}
      {st.acc.map(a => <div key={a.name} className={'rule ' + a.level}><i />{a.name}<b>{a.text}</b></div>)}
      <div className="now"><small>Now</small><b>{NY()} ET</b></div>
      {today.length ? <div className="tlist">{today.map(t => <div key={t.id}><span>{t.time}</span><span>{setupCode(t) || t.instr}</span><b className={+t.pnl >= 0 ? 'pos' : 'neg'}>{money(+t.pnl)}</b></div>)}
        <div className="tsum"><span>{today.length} trade{today.length > 1 ? 's' : ''}</span><b>{money(st.pnl)}</b></div></div> : <div className="note">No trades yet today.</div>}
      <News go={go} />
    </div>
  </div>
}

export default function Dashboard({ trades, allTrades = trades, accounts = [], settings, setSettings, go }) {
  const s = stats(trades)
  useEffect(() => { if (settings?.dashLayout && !settings.discAdded && !settings.dashLayout.some(b => b.id === 'discipline')) setSettings?.(x => ({ ...x, discAdded: true, dashLayout: [...x.dashLayout, { id: 'discipline', w: 6 }] })) }, [])
  // focus account: the open account you traded last
  const open = accounts.filter(isOpen)
  const lastT = [...allTrades].sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || ''))).reverse().find(t => open.some(a => a.id === accOf(accounts, t)?.id))
  const [scope, setScope] = useState(null)
  const focus = open.find(a => a.id === accOf(accounts, lastT || {})?.id)
  const sel = scope === 'all' ? null : open.find(a => a.id === scope) || focus || null
  const acc = useMemo(() => {
    if (!sel) return null
    const mine = allTrades.filter(t => accOf(accounts, t)?.id === sel.id), st = currentState(sel, mine)
    const isEval = sel.status !== 'Funded' && !sel.instant && !sel.fromId
    const profit = st.balance - (+sel.size || 0), threshold = st.threshold, floorP = threshold - (+sel.size || 0)
    const pnls = (mine.length >= 10 ? mine : allTrades).map(t => +t.pnl || 0)
    const r = replay(pnls, profit, 50, 600, 7, isEval && +sel.target ? +sel.target : null, floorP)
    return { name: sel.name, profit, target: isEval && +sel.target ? +sel.target : null, buffer: st.buffer, threshold, maxDD: +sel.maxDD || 0, floorP,
      odds: isEval && +sel.target ? r.pass : 1 - r.touch, mine }
  }, [sel?.id, allTrades, accounts])
  const eqTrades = acc ? acc.mine : trades
  const hist = useMemo(() => { let v = 0; return [0, ...[...eqTrades].sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || ''))).map(t => (v += +t.pnl || 0))] }, [eqTrades])
  const fut = useMemo(() => replay(eqTrades.map(t => +t.pnl || 0), hist[hist.length - 1], 50, 300, 13), [eqTrades, hist])
  const halfHour = useMemo(() => {
    const m = {}; for (const t of trades) { const v = mins(t.time); if (v == null) continue; const k = Math.floor(v / 30) * 30; (m[k] ||= { k, pnl: 0, n: 0 }); m[k].pnl += +t.pnl || 0; m[k].n++ }
    return Object.values(m).sort((a, b) => a.k - b.k).map(x => ({ ...x, name: hhmm(x.k) }))
  }, [trades])
  const split = halfHour.findIndex(x => x.k >= 8 * 60) - 1
  const holdPts = trades.filter(t => +t.holdMin > 0)
  const useHold = holdPts.length >= 8
  const pts = (useHold ? holdPts : trades.filter(t => mins(t.time) != null)).map(t => ({ x: useHold ? +t.holdMin : mins(t.time), y: +t.pnl || 0, label: `${t.date} ${setupCode(t) || t.instr}` }))
  if (!trades.length) return <div className="card empty">No trades yet. Add your first trade or load demo data in Data.</div>
  const wd = WD.map((n, i) => ({ ...groupSum(trades.filter(t => dow(t.date) === i), () => n)[0], name: n })).filter(x => x.pnl !== undefined && x.n)
  const setups = groupSum(trades, t => (t.sT && t.sM ? t.sT + '+' + t.sM : t.setup)).sort((a, b) => b.pnl - a.pnl).slice(0, 9)
  const instr = groupSum(trades, t => t.instr)
  const mistakes = groupSum(trades.filter(t => t.mistake && t.mistake !== 'None'), t => t.mistake).sort((a, b) => a.pnl - b.pnl)
  const bestHH = halfHour.reduce((b, x) => !b || x.pnl > b.pnl ? x : b, null)
  const median = (() => { const e = fut.paths.map(p => p[p.length - 1]).sort((a, b) => a - b); return e[Math.floor(e.length / 2)] })()
  const blocks = {
    kpis: () => <Kpis s={s} trades={trades} acc={acc} />,
    equity: () => (
        <div className="card vcard">
          <VHead title={`Equity · next 50 trades replayed`} info="Your equity so far, then 300 possible next-50-trade paths made by resampling your own results. Drag to turn, double-click to reset."
            right={<select className="sel vsel" value={sel ? sel.id : 'all'} onChange={e => setScope(e.target.value)}><option value="all">All trades</option>{open.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select>} />
          <Equity3D hist={hist} futures={fut.paths} target={acc?.target ?? null} floor={acc ? acc.floorP : null} />
          <div className="vfoot"><span className="vtag">Signal</span>{acc ? `${acc.target != null ? 'Pass' : 'Survive'} odds ${Math.round(acc.odds * 100)}% over the next 50 trades, replayed from your results on ${acc.name}.` : `Middle of 300 replays: ${money(median - hist[hist.length - 1])} over the next 50 trades.`}<span className="vhint">drag to turn</span></div>
        </div>),
    today: () => <Today trades={allTrades} accounts={accounts} settings={settings} go={go} />,
    calendar: () => <DashCalendar trades={trades} />,
    scatter: () => (
        <div className="card vcard"><VHead title={useHold ? 'Hold time × result' : 'Entry time × result'} info="Each dot is a trade: filled = win, hollow = loss. The shaded side is where your win rate drops the most." />
          <ResultScatter points={pts} xLabel={useHold ? 'minutes held' : 'entry time'} xFmt={v => useHold ? Math.round(v) + 'm' : hhmm(v)} /></div>),
    halfhour: () => (
        <div className="card vcard"><VHead title="P&L by half hour · entry time" info="Net P&L of trades entered in each 30-minute window." right={bestHH ? `best ${bestHH.name} · ${money(bestHH.pnl)}` : ''} />
          <StippleBars data={halfHour} height={300} gapAfter={split >= 0 && split < halfHour.length - 1 ? split : -1}
            groups={split >= 0 && split < halfHour.length - 1 ? [{ label: 'London', x: (split + 1) / 2 / halfHour.length }, { label: 'New York', x: (split + 1 + (halfHour.length - split - 1) / 2) / halfHour.length }] : null} /></div>),
    edge: () => <Edge trades={trades} s={s} />,
    weekday: () => <div className="card vcard"><VHead title="By weekday" /><StippleBars data={wd} /></div>,
    instrument: () => <div className="card vcard"><VHead title="By instrument" /><StippleBars data={instr} /></div>,
    setups: () => <div className="card vcard"><VHead title="By theory + model" /><StippleBars data={setups} /></div>,
    discipline: () => <Discipline trades={allTrades} settings={settings} setSettings={setSettings} go={go} />,
    mistakes: () => mistakes.length ? (
      <div className="card vcard"><VHead title="Cost of mistakes" right={money(mistakes.reduce((a, m) => a + m.pnl, 0))} />
        <div className="grid g4">{mistakes.map(m => (
          <div key={m.name}><div style={{ display: 'flex', justifyContent: 'space-between' }}><span>{m.name}</span><b className={m.pnl < 0 ? 'neg' : 'pos'}>{money(m.pnl)}</b></div>
            <div className="bar" style={{ marginTop: 6 }}><div style={{ width: Math.min(100, Math.abs(m.pnl) / Math.abs(mistakes[0].pnl || 1) * 100) + '%', background: '#e5e5ea' }} /></div>
            <small style={{ color: C.mut }}>{m.n} trades</small></div>))}</div></div>) : <div className="card vcard"><VHead title="Cost of mistakes" /><div className="note" style={{ padding: '14px 0 18px' }}>No mistakes tagged yet — tag them on trades to see what they cost.</div></div>,
  }
  return <Board blocks={blocks} settings={settings} setSettings={setSettings} />
}

// one number a month: what breaking your own system cost — trades tagged with a mistake, off-plan trades
// and protocol cases that aren't linked to trades (linked ones are already counted through their trades)
function Discipline({ trades, settings, setSettings, go }) {
  const inc = settings?.incidents || [], now = new Date(), key = d => d.slice(0, 7)
  const m0 = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`, pm = new Date(now.getFullYear(), now.getMonth() - 1, 1), m1 = `${pm.getFullYear()}-${String(pm.getMonth() + 1).padStart(2, '0')}`
  const linked = new Set(inc.flatMap(c => c.trades || []))
  const calc = m => { const ts = trades.filter(t => t.date && key(t.date) === m)
    const mis = ts.filter(t => t.mistake && t.mistake !== 'None'), off = ts.filter(t => t.onPlan === 'no' && !(t.mistake && t.mistake !== 'None'))
    const neg = l => Math.min(0, l.reduce((a, t) => a + (+t.pnl || 0), 0))
    const cs = inc.filter(c => c.date && key(c.date) === m), csCost = -cs.filter(c => !(c.trades || []).length).reduce((a, c) => a + Math.abs(+c.cost || 0), 0)
    const parts = [['Trades tagged with a mistake', neg(mis), mis.length], ['Off-plan trades', neg(off), off.length], ['Protocol cases (not linked to trades)', csCost, cs.length]]
    return { total: parts.reduce((a, p) => a + p[1], 0), parts, cases: cs.length, n: mis.length + off.length } }
  const a = calc(m0), b = calc(m1), last = inc.reduce((x, c) => c.date > x ? c.date : x, '')
  const since = last ? Math.max(0, Math.round((new Date(todayStr()) - new Date(last)) / 864e5)) : null
  return <div className="card vcard"><VHead title="Cost of discipline · this month" info="Losses from trades tagged with a mistake, off-plan trades and protocol cases. Linked cases are counted once, through their trades." right={b.total ? `last month ${money(b.total)}` : ''} />
    <div className="disc"><b className={a.total < 0 ? 'neg' : ''}>{money(a.total)}</b>
      <span>{a.total === 0 && !a.n && !a.cases ? 'Nothing broken this month.' : `${a.n} trades · ${a.cases} cases`}{since != null ? ` · ${since} days since the last case` : ''}</span></div>
    <div className="disc-parts">{a.parts.map(([l, v, n]) => <div key={l}><span>{l}</span><small>{n}</small><b className={v < 0 ? 'neg' : ''}>{money(v)}</b></div>)}</div>
    <div className="vfoot"><button className="btn sm" onClick={() => { setSettings?.(s => ({ ...s, journalView: 'protocol' })); go?.('journal') }}>Open the protocol</button></div></div>
}
