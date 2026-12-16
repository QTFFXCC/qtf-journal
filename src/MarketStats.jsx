import { useEffect, useMemo, useState } from 'react'
import { sb } from './cloud'
import { getLang } from './i18n'

// Market statistics from stored snapshots (strat_stats): computed nightly on the server from 1-minute bars.
// Everyone signed in can read them (Services → Stats); the lab owner can also recompute (Strategies → Stats).
const ru = () => getLang() === 'ru'
const L = (r, e) => ru() ? r : e
const f2 = (x, d = 2) => x == null || !isFinite(x) ? '—' : (+x).toFixed(d)
const P0 = x => x == null ? '—' : Math.round(x * 100) + '%'
const heat = (v, max) => ({ background: `rgba(232,194,106,${max ? Math.max(0, Math.min(1, v / max)) * .55 : 0})` })
const hl = h => String(h).padStart(2, '0')
const SEASON = () => ({ Winter: L('Зима', 'Winter'), Spring: L('Весна', 'Spring'), Summer: L('Лето', 'Summer'), Autumn: L('Осень', 'Autumn') })
const MONTHS = () => ru() ? ['Янв', 'Фев', 'Мар', 'Апр', 'Май', 'Июн', 'Июл', 'Авг', 'Сен', 'Окт', 'Ноя', 'Дек'] : ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const DOW = () => ru() ? ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'] : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const NAMES = () => ({ NQ: 'NQ', GC: 'GC', SI: 'SI', USA100: L('Nasdaq 100 (≈NQ)', 'Nasdaq 100 (≈NQ)'), XAUUSD: L('Золото', 'Gold'), XAGUSD: L('Серебро', 'Silver'), USA500: 'S&P 500 (≈ES)' })
const periodLabel = p => p === 'all' ? L('Вся история', 'All history') : p === '3m' ? L('3 месяца', '3 months') : p === '1m' ? L('Месяц', 'Month') : p
const GROUPS = () => ({ season: L('Сезоны', 'Seasons'), month: L('Месяцы', 'Months'), year: L('Годы', 'Years'), dow: L('Дни недели', 'Weekdays') })
const SESS = () => ({ Asia: L('Азия', 'Asia'), London: L('Лондон', 'London'), 'NY AM': 'NY AM', 'NY PM': 'NY PM' })

export default function MarketStats({ owner = false }) {
  const [list, setList] = useState(null), [err, setErr] = useState(''), [sym, setSym] = useState(''), [session, setSession] = useState('full'), [period, setPeriod] = useState('all')
  const [snap, setSnap] = useState(null), [group, setGroup] = useState('season'), [busy, setBusy] = useState(''), [side, setSide] = useState('hi'), [xm, setXm] = useState('both')
  const loadList = async () => {
    const { data, error } = await sb.from('strat_stats').select('sym,session,period,label,d_from,d_to,summary,computed_at')
    if (error) { setErr(error.message); setList([]); return }
    setList(data); if (!sym && data.length) setSym(data.some(x => x.sym === 'USA100') ? 'USA100' : data[0].sym)
  }
  useEffect(() => { loadList() }, [])
  useEffect(() => { if (!sym) return; let alive = true; setSnap(null)
    sb.from('strat_stats').select('data,period,d_from,d_to,computed_at').eq('sym', sym).eq('session', session).eq('period', period).maybeSingle()
      .then(({ data, error }) => { if (!alive) return; if (error) setErr(error.message); setSnap(data || false); if (data && !data.data[group]) setGroup(Object.keys(data.data)[0]) })
    return () => { alive = false } }, [sym, session, period])
  const recompute = async (only) => { setErr('')
    try { const { data } = await sb.auth.getSession(), list0 = only ? [only] : ['USA100', 'XAUUSD', 'XAGUSD', 'NQ', 'GC', 'SI']
      for (const x of list0) { setBusy(L(`Пересчитываю ${x} на сервере… (до минуты)`, `Recomputing ${x} on the server… (up to a minute)`))
        const r = await fetch('/api/stats', { method: 'POST', headers: { authorization: 'Bearer ' + (data.session?.access_token || ''), 'content-type': 'application/json' }, body: JSON.stringify({ sym: x }) })
        const j = await r.json().catch(() => ({})); if (!r.ok && !/no bars/.test(j.error || '')) throw new Error(`${x}: ${j.error || 'HTTP ' + r.status}`) }
      await loadList(); const p = period; setPeriod('__'); setTimeout(() => setPeriod(p), 0) } catch (e) { setErr(e.message) } finally { setBusy('') } }

  const syms = useMemo(() => [...new Set((list || []).map(x => x.sym))], [list])
  const rows = useMemo(() => (list || []).filter(x => x.sym === sym && x.session === session).sort((a, b) => order(a.period) - order(b.period)), [list, sym, session])
  if (!list) return <div className="card empty">{L('Загрузка…', 'Loading…')}</div>
  if (!list.length) return <div className="card empty">{L('Статистика ещё не посчитана.', 'Statistics are not computed yet.')}{owner && <> <button className="btn primary" disabled={!!busy} onClick={() => recompute()}>{L('Посчитать', 'Compute')}</button> <span className="note">{busy}</span></>}{err && <p className="neg">{err}</p>}</div>
  const r = snap?.data?.[group], s = rows.find(x => x.period === period)?.summary
  const gl = g => group === 'season' ? SEASON()[g] || g : group === 'month' ? MONTHS()[g - 1] : group === 'dow' ? DOW()[g] : g
  const XM = [['both', L('сняли обе стороны', 'both sides taken')], ['none', L('не сняли ни одну', 'neither taken')], ['takeHigh', L('хай часа сняли позже', 'hour high taken later')], ['takeLow', L('лой часа сняли позже', 'hour low taken later')], ['dayHigh', L('хай часа = хай дня', 'hour high = day high')], ['dayLow', L('лой часа = лой дня', 'hour low = day low')], ['onlyHighCloseBack', L('сняли только хай → закрылись ниже него', 'only high taken → closed back below')], ['onlyLowCloseBack', L('сняли только лой → закрылись выше него', 'only low taken → closed back above')]]
  return <div className="ms">
    <div className="card ms-head">
      <div className="strat-row"><h3 style={{ flex: '1 1 auto' }}>{L('Статистика рынка', 'Market statistics')}</h3>
        <div className="seg">{syms.map(x => <button key={x} className={sym === x ? 'on' : ''} onClick={() => setSym(x)}>{NAMES()[x] || x}</button>)}</div>
        <div className="seg">{[['full', L('Сессия 18–17', 'Session 18–17')], ['rth', 'RTH 09:30–16']].map(([k, l]) => <button key={k} className={session === k ? 'on' : ''} onClick={() => setSession(k)}>{l}</button>)}</div></div>
      <div className="ms-periods">{rows.map(x => <button key={x.period} className={'ms-chip' + (period === x.period ? ' on' : '')} onClick={() => setPeriod(x.period)}><b>{periodLabel(x.period)}</b><small>{x.summary.days} {L('дн.', 'd')}</small></button>)}</div>
      <p className="note">{snap?.d_from} → {snap?.d_to} · {L('время Нью-Йорка, день начинается в 18:00 накануне, неполные дни исключены', 'New York time, the day starts 18:00 the evening before, short days excluded')}{rows[0] && ' · ' + L('обновлено', 'updated') + ' ' + new Date(rows[0].computed_at).toLocaleString()}
        {owner && <> · <button className="btn sm" onClick={() => recompute(sym)} disabled={!!busy}>{L('Пересчитать', 'Recompute')}</button> {busy && <span>{busy}</span>}</>}{err && <span className="neg"> {err}</span>}</p>
    </div>

    {s && <div className="ms-insights">
      <Insight k={L('Хай дня чаще всего', 'Day high most often')} v={`${hl(s.dayHighHour)}:00`} p={s.dayHighP} sub={L('час по NY', 'NY hour')} />
      <Insight k={L('Лой дня чаще всего', 'Day low most often')} v={`${hl(s.dayLowHour)}:00`} p={s.dayLowP} sub={L('час по NY', 'NY hour')} />
      <Insight k={L('Хай недели чаще', 'Week high most often')} v={DOW()[s.weekHighDow]} p={s.weekHighP} />
      <Insight k={L('Лой недели чаще', 'Week low most often')} v={DOW()[s.weekLowDow]} p={s.weekLowP} />
      <Insight k={L('Средний диапазон дня', 'Average day range')} v={f2(s.range, 1)} sub={`${f2(s.rangePct)}% · ATR ${f2(s.atr, 1)}`} />
      {s.ext?.[9] && <Insight k={L('Час 09:00: обе стороны сняты', '09:00 hour: both sides taken')} v={P0(s.ext[9].both)} sub={L(`ни одной: ${P0(s.ext[9].none)}`, `neither: ${P0(s.ext[9].none)}`)} />}
      {s.open830 && <Insight k={L('Возврат к открытию 08:30', 'Back to the 08:30 open')} v={P0(((s.open830.aboveBack || 0) + (s.open830.belowBack || 0)) / 2)} sub={L('после 09:30, в среднем по сторонам', 'after 09:30, both sides averaged')} />}
      {s.sessHigh && <Insight k={L('Хай дня чаще ставит', 'Day high is most often set by')} v={SESS()[s.sessNames[s.sessHigh.indexOf(Math.max(...s.sessHigh))]]} p={Math.max(...s.sessHigh)} />}
    </div>}

    {rows.length > 2 && <div className="card"><h3>{L('Сравнение периодов', 'Periods compared')}</h3>
      <div className="tbl-wrap"><table className="ms-heat ms-cmp"><thead><tr><th>{L('Период', 'Period')}</th><th>{L('Дней', 'Days')}</th><th>{L('Диапазон %', 'Range %')}</th><th>ATR</th><th>{L('Хай дня', 'Day high')}</th><th>{L('Лой дня', 'Day low')}</th><th>{L('Хай нед.', 'Wk high')}</th><th>{L('Лой нед.', 'Wk low')}</th>
        {[8, 9, 10].map(h => <th key={h}>{hl(h)}:00 {L('обе', 'both')}</th>)}<th>{L('08:30 возврат', '08:30 revisit')}</th></tr></thead>
        <tbody>{rows.map(x => { const v = x.summary, mx = Math.max(...rows.map(y => y.summary.rangePct)); return <tr key={x.period} className={x.period === period ? 'ms-all' : ''} onClick={() => setPeriod(x.period)} style={{ cursor: 'pointer' }}>
          <td>{periodLabel(x.period)}</td><td className="note">{v.days}</td><td style={heat(v.rangePct, mx)}>{f2(v.rangePct)}%</td><td>{f2(v.atr, 1)}</td>
          <td>{hl(v.dayHighHour)}:00 <span className="note">{P0(v.dayHighP)}</span></td><td>{hl(v.dayLowHour)}:00 <span className="note">{P0(v.dayLowP)}</span></td>
          <td>{DOW()[v.weekHighDow]} <span className="note">{P0(v.weekHighP)}</span></td><td>{DOW()[v.weekLowDow]} <span className="note">{P0(v.weekLowP)}</span></td>
          {[8, 9, 10].map(h => <td key={h} style={heat(v.ext?.[h]?.both || 0, .6)}>{P0(v.ext?.[h]?.both)}</td>)}
          <td>{v.open830 ? P0(((v.open830.aboveBack || 0) + (v.open830.belowBack || 0)) / 2) : '—'}</td></tr> })}</tbody></table></div>
      <p className="note">{L('Нажми на строку — ниже откроются подробности этого периода. Короткие периоды (месяц) — около 20 дней, это шумно: смотри на них как на «что происходит сейчас», а не как на закономерность.', 'Click a row to open its details below. Short periods (a month ≈ 20 days) are noisy: read them as "what is going on now", not as a pattern.')}</p>
    </div>}

    {snap === false && <div className="card empty">{L('Для этого периода нет снимка.', 'No snapshot for this period.')}</div>}
    {r && <>
      <div className="card"><div className="strat-row"><h3 style={{ flex: '1 1 auto' }}>{L('Подробно', 'Details')}: {periodLabel(period)}</h3>
        <div className="seg">{Object.keys(snap.data).map(g => <button key={g} className={group === g ? 'on' : ''} onClick={() => setGroup(g)}>{GROUPS()[g]}</button>)}</div></div>
        <p className="note">{L('Разбивка ниже по таблицам: ', 'Tables below are split by: ')}<b>{GROUPS()[group]}</b></p></div>

      <div className="card"><div className="strat-row"><h3 style={{ flex: '1 1 auto' }}>{L('В какой час ставится хай и лой дня', 'Which hour makes the day high and low')}</h3>
        <div className="seg">{[['hi', L('Хай', 'High')], ['lo', L('Лой', 'Low')]].map(([k, l]) => <button key={k} className={side === k ? 'on' : ''} onClick={() => setSide(k)}>{l}</button>)}</div></div>
        <div className="ms-hours">{(mx => r.hoursAxis.map((h, i) => <div key={h} className="ms-col" title={`${hl(h)}:00 — ${L('хай', 'high')} ${P0(r.hour.hi[i])}, ${L('лой', 'low')} ${P0(r.hour.lo[i])}`}>
          <div className="ms-bar hi" style={{ height: r.hour.hi[i] / mx * 140 + 'px' }} /><div className="ms-bar lo" style={{ height: r.hour.lo[i] / mx * 140 + 'px' }} /><small>{hl(h)}</small><em>{P0(r.hour[side][i])}</em></div>))(Math.max(...r.hour.hi, ...r.hour.lo) || 1)}</div>
        <p className="note">{L('Белый — хай дня, золотой — лой дня. По каждому сумма по всем часам = 100%.', 'White — day high, gold — day low. Each sums to 100% across hours.')}</p>
        <div className="tbl-wrap"><table className="ms-heat"><thead><tr><th></th><th>n</th>{r.hoursAxis.map(h => <th key={h}>{hl(h)}</th>)}</tr></thead>
          <tbody>{r.hourBy.map(row => { const mx = Math.max(...row[side]); return <tr key={row.g}><td>{gl(row.g)}</td><td className="note">{row.n}</td>{row[side].map((v, i) => <td key={i} style={heat(v, mx)}>{Math.round(v * 100)}</td>)}</tr> })}</tbody></table></div>
      </div>

      <div className="card"><h3>{L('В какой день ставится хай и лой недели', 'Which day makes the week high and low')}</h3>
        <div className="tbl-wrap"><table className="ms-heat"><thead><tr><th></th><th>n</th>{[1, 2, 3, 4, 5].map(d => <th key={d} colSpan={2}>{DOW()[d]}</th>)}</tr>
          <tr><th></th><th></th>{[1, 2, 3, 4, 5].flatMap(d => [<th key={d + 'h'} className="note">{L('хай', 'hi')}</th>, <th key={d + 'l'} className="note">{L('лой', 'lo')}</th>])}</tr></thead>
          <tbody>{[{ g: L('Все', 'All'), ...r.week, all: true }, ...(group === 'dow' ? [] : r.weekBy)].map(row => <tr key={row.g} className={row.all ? 'ms-all' : ''}><td>{row.all ? row.g : gl(row.g)}</td><td className="note">{row.n}</td>
            {[0, 1, 2, 3, 4].flatMap(k => [<td key={k + 'h'} style={heat(row.hi[k], .5)}>{P0(row.hi[k])}</td>, <td key={k + 'l'} style={heat(row.lo[k], .5)}>{P0(row.lo[k])}</td>])}</tr>)}</tbody></table></div>
      </div>

      {r.sessions && <div className="card"><h3>{L('Сессии: кто ставит хай/лой дня и как снимают друг друга', 'Sessions: who makes the day high/low and how they take each other out')}</h3>
        <p className="note">{L('Азия 18:00–02:00 · Лондон 02:00–08:00 · NY AM 08:00–12:00 · NY PM 12:00–17:00 (NY).', 'Asia 18:00–02:00 · London 02:00–08:00 · NY AM 08:00–12:00 · NY PM 12:00–17:00 (NY).')}</p>
        <div className="ms-sess">{r.sessions.names.map((nm, k) => <div key={nm} className="ms-sbox"><b>{SESS()[nm]}</b>
          <div className="ms-meter"><i style={{ width: r.sessions.dayHigh[k] * 100 + '%' }} /></div><small>{L('хай дня', 'day high')} {P0(r.sessions.dayHigh[k])}</small>
          <div className="ms-meter lo"><i style={{ width: r.sessions.dayLow[k] * 100 + '%' }} /></div><small>{L('лой дня', 'day low')} {P0(r.sessions.dayLow[k])}</small></div>)}</div>
        <div className="tbl-wrap"><table className="ms-heat"><thead><tr><th>{L('Кто → чьи уровни снимает', 'Who → whose levels it takes')}</th><th>{L('хай', 'high')}</th><th>{L('лой', 'low')}</th><th>{L('обе', 'both')}</th><th>{L('ни одну', 'neither')}</th><th>{L('первым хай', 'high first')}</th></tr></thead>
          <tbody>{r.sessions.pairs.map(x => <tr key={x.a + x.b}><td><b>{SESS()[x.b]}</b> → {SESS()[x.a]}</td>{['takeHigh', 'takeLow', 'both', 'none', 'highFirst'].map(k => <td key={k} style={heat(x[k] || 0, 1)}>{P0(x[k])}</td>)}</tr>)}</tbody></table></div>
        {group !== 'dow' && r.sessions.by?.length > 1 && <div className="tbl-wrap"><table className="ms-heat"><thead><tr><th>{L('Хай дня по сессиям', 'Day high by session')}</th>{r.sessions.names.map(nm => <th key={nm}>{SESS()[nm]}</th>)}</tr></thead>
          <tbody>{r.sessions.by.map(row => <tr key={row.g}><td>{gl(row.g)} <span className="note">{row.n}</span></td>{row.dayHigh.map((v, k) => <td key={k} style={heat(v, .5)}>{P0(v)}</td>)}</tr>)}</tbody></table></div>}
      </div>}

      {r.opens && <div className="card"><h3>{L('Уровни открытия: 18:00 · 00:00 · 08:30 · 09:30', 'Opening levels: 18:00 · 00:00 · 08:30 · 09:30')}</h3>
        <div className="tbl-wrap"><table className="ms-heat"><thead><tr><th>{L('Уровень', 'Level')}</th><th>n</th><th className="ms-wrap">{L('день закрылся выше', 'day closed above')}</th><th className="ms-wrap">{L('касание после 10:00', 'touched after 10:00')}</th>
          <th className="ms-wrap">{L('выше в 09:30 → вернулась', 'above at 09:30 → came back')}</th><th className="ms-wrap">{L('выше в 09:30 → закрылась выше', 'above at 09:30 → closed above')}</th>
          <th className="ms-wrap">{L('ниже в 09:30 → вернулась', 'below at 09:30 → came back')}</th><th className="ms-wrap">{L('ниже в 09:30 → закрылась ниже', 'below at 09:30 → closed below')}</th></tr></thead>
          <tbody>{r.opens.map(x => <tr key={x.level}><td><b>{x.level}</b></td><td className="note">{x.n}</td>{['closeAbove', 'touchAfter10', 'above930Revisit', 'above930CloseAbove', 'below930Revisit', 'below930CloseBelow'].map(k => <td key={k} style={heat(x[k] || 0, 1)}>{P0(x[k])}</td>)}</tr>)}</tbody></table></div>
        <p className="note">{L('«Вернулась» — после 09:30 и до конца сессии цена хотя бы раз торговалась на уровне.', '"Came back" — after 09:30 and before the session end price traded at the level at least once.')}</p>
      </div>}

      <div className="card"><h3>{L('Экстремумы часов 08 · 09 · 10 NY', 'Hour extremes 08 · 09 · 10 NY')}</h3>
        <p className="note">{L('Берём хай и лой часа (например 09:00–09:59) и смотрим остаток сессии после его закрытия.', 'Take the hour’s high and low (e.g. 09:00–09:59) and look at the rest of the session after it closes.')}</p>
        <div className="ms-ext">{r.extremes.map(e => <div key={e.h} className="ms-ebox"><b>{hl(e.h)}:00</b>
          <div className="ms-split"><i className="b" style={{ width: e.both * 100 + '%' }} title={L('обе', 'both')} /><i className="h" style={{ width: (e.takeHigh - e.both) * 100 + '%' }} title={L('только хай', 'high only')} /><i className="l" style={{ width: (e.takeLow - e.both) * 100 + '%' }} title={L('только лой', 'low only')} /><i className="n" style={{ width: e.none * 100 + '%' }} title={L('ни одной', 'neither')} /></div>
          <small>{L('обе', 'both')} {P0(e.both)} · {L('только хай', 'high only')} {P0(e.takeHigh - e.both)} · {L('только лой', 'low only')} {P0(e.takeLow - e.both)} · {L('ни одной', 'neither')} {P0(e.none)}</small>
          <small>{L('сняли хай и вернулись ниже', 'took the high, closed back below')}: <b>{P0(e.onlyHighCloseBack)}</b> · {L('сняли лой и вернулись выше', 'took the low, closed back above')}: <b>{P0(e.onlyLowCloseBack)}</b></small></div>)}</div>
        <div className="strat-row"><span className="note">{L('По группам:', 'By group:')}</span><select className="sel" value={xm} onChange={e => setXm(e.target.value)}>{XM.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
        <div className="tbl-wrap"><table className="ms-heat"><thead><tr><th></th>{r.extremes.map(e => <th key={e.h}>{hl(e.h)}:00</th>)}</tr></thead>
          <tbody>{(r.extremes[0]?.by || []).map((row, gi) => <tr key={row.g}><td>{gl(row.g)} <span className="note">{row.n}</span></td>{r.extremes.map(e => <td key={e.h} style={heat(e.by[gi]?.[xm] || 0, 1)}>{P0(e.by[gi]?.[xm])}</td>)}</tr>)}</tbody></table></div>
      </div>

      <div className="card"><h3>{L('Сезонность и ATR', 'Seasonality and ATR')}</h3>
        <div className="strat-two">{[[L('По месяцам', 'By month'), r.months.filter(x => x.n), x => MONTHS()[x - 1]], [L('По годам', 'By year'), r.years, x => x]].map(([t, rws, lab]) => { const mx = Math.max(...rws.map(x => x.rangePct))
          return <div key={t}><b>{t}</b><table className="ms-heat"><thead><tr><th></th><th>n</th><th>{L('Диапазон', 'Range')}</th><th>%</th><th>ATR</th><th>{L('Ср. день', 'Avg day')}</th><th>{L('Зелёных', 'Green')}</th></tr></thead>
            <tbody>{rws.map(x => <tr key={x.g}><td>{lab(x.g)}</td><td className="note">{x.n}</td><td>{f2(x.range, 1)}</td><td style={heat(x.rangePct, mx)}>{f2(x.rangePct)}%</td><td>{f2(x.atr, 1)}</td><td className={x.ret >= 0 ? 'pos' : 'neg'}>{f2(x.ret, 3)}%</td><td>{P0(x.up)}</td></tr>)}</tbody></table></div> })}</div>
        <p className="note">{L('Диапазон — хай минус лой сессии; ATR — Wilder 14 по дневным барам; «Ср. день» — close-to-close; «Зелёных» — закрылись выше открытия сессии.', 'Range — session high minus low; ATR — Wilder 14 on daily bars; "Avg day" — close-to-close; "Green" — closed above the session open.')}</p>
      </div>
      <p className="note" style={{ padding: '0 4px' }}>{L('Это частоты из истории, не прогноз и не торговый совет. Меньше ~100 дней в строке — шумно.', 'Historical frequencies, not a forecast or trading advice. Fewer than ~100 days in a row is noisy.')}</p>
    </>}
  </div>
}
const order = p => p === 'all' ? -3 : p === '3m' ? -2 : p === '1m' ? -1 : 10000 - +p
function Insight({ k, v, p, sub }) {
  return <div className="card ms-ins"><small>{k}</small><b>{v}</b>{p != null && <div className="ms-meter"><i style={{ width: Math.min(100, p * 100 * 2.5) + '%' }} /></div>}<span className="note">{p != null ? P0(p) + (sub ? ' · ' + sub : '') : sub}</span></div>
}
