import { useEffect, useState } from 'react'
import { sb } from './cloud'
import { getLang } from './i18n'
import { markdown, rows, stats, accounts as accOf, playbook, days as daysOf, GUIDE } from '../api/_ai.js'
import { downloadFile, todayStr } from './utils'

// "Share with your AI": copy/download an AI-ready report, or create a private revocable link
// (plain data URL + MCP connector URL) that an AI can read on its own.
const APP = 'https://journal.qprime.studio'
const ru = () => getLang() === 'ru'
const PROMPT = () => ru()
  ? 'Ты — аналитик моего торгового журнала. Ниже мои данные. Найди, что приносит деньги и где я теряю: по сетапам, часам, дням недели, сделкам по плану и вне плана, ошибкам. Опирайся на цифры, учитывай маленькие выборки. Дай 3 конкретных действия на следующую неделю.\n\n'
  : 'You are the analyst of my trading journal. My data is below. Find what makes money and where I lose: by setup, hour, weekday, on/off plan and mistakes. Cite numbers, mind small samples. Give 3 concrete actions for next week.\n\n'

export default function ShareAI({ trades, accounts, days, settings }) {
  const data = () => ({ generated_at: new Date().toISOString(), accounts, trades: trades.map(({ img, imgPath, shots, ...t }) => t), days, settings: { playbook: settings?.playbook, lessons: settings?.lessons } })
  const [copied, setCopied] = useState(''), [links, setLinks] = useState(null), [fresh, setFresh] = useState(null), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const flash = k => { setCopied(k); setTimeout(() => setCopied(''), 1800) }
  const copy = async (text, k) => { try { await navigator.clipboard.writeText(text); flash(k) } catch { setErr(ru() ? 'Не удалось скопировать — разреши доступ к буферу обмена.' : 'Copy failed — allow clipboard access.') } }
  const md = () => markdown(data(), ru() ? 'ru' : 'en')
  const json = () => { const d = data(); return JSON.stringify({ guide: GUIDE, summary: stats(rows(d)), trades: rows(d), accounts: accOf(d), playbook: playbook(d), days: daysOf(d) }) }
  const load = async () => { const { data: l, error } = await sb.from('ai_links').select('id,label,created_at,last_used,uses,revoked').order('created_at', { ascending: false }); if (error) setErr(error.message); else setLinks(l) }
  useEffect(() => { load() }, [])
  const create = async () => { setBusy(true); setErr(''); const { data: tok, error } = await sb.rpc('ai_link_create', { p_label: (ru() ? 'Ссылка от ' : 'Link from ') + todayStr() }); setBusy(false); if (error) return setErr(error.message); setFresh(tok); load() }
  const revoke = async id => { if (!confirm(ru() ? 'Отозвать ссылку? ИИ, у которого она есть, потеряет доступ.' : 'Revoke this link? Any AI holding it loses access.')) return; await sb.rpc('ai_link_revoke', { p_id: id }); if (fresh) setFresh(null); load() }
  const when = s => s ? new Date(s).toLocaleString() : '—'
  const active = (links || []).filter(l => !l.revoked)
  return <div className="card" style={{ gridColumn: '1 / -1' }}><h3>{ru() ? 'Поделиться с ИИ' : 'Share with your AI'}</h3>
    <p className="note">{ru() ? 'Дай свой журнал ChatGPT, Claude или другому ИИ — для разбора статистики, поиска утечек и подготовки к неделе. Скриншоты и почта не передаются.' : 'Give your journal to ChatGPT, Claude or another AI — to review stats, find leaks and prepare for the week. Screenshots and your email are never shared.'}</p>
    <div className="ai-grid">
      <div className="ai-box"><b>{ru() ? '1. Разово: скопировать отчёт' : '1. One-off: copy a report'}</b>
        <p className="note">{ru() ? 'Готовый текст со статистикой, последними 200 сделками и запросом. Вставь в чат с ИИ.' : 'Ready text with stats, the last 200 trades and a prompt. Paste it into an AI chat.'} ({trades.length} {ru() ? 'сделок' : 'trades'})</p>
        <div className="ai-row"><button className="btn primary" onClick={() => copy(PROMPT() + md(), 'md')}>{copied === 'md' ? '✓ ' + (ru() ? 'Скопировано' : 'Copied') : (ru() ? 'Скопировать для ИИ' : 'Copy for AI')}</button>
          <button className="btn" onClick={() => downloadFile(`qtf-journal-ai-${todayStr()}.md`, md(), 'text/markdown')}>.md</button>
          <button className="btn" onClick={() => downloadFile(`qtf-journal-ai-${todayStr()}.json`, json(), 'application/json')}>.json</button></div>
      </div>
      <div className="ai-box"><b>{ru() ? '2. Постоянно: личная ссылка для ИИ' : '2. Ongoing: a private AI link'}</b>
        <p className="note">{ru() ? 'ИИ сам читает свежие данные по ссылке. Можно подключить как коннектор в Claude или ChatGPT. Только чтение, отзывается в один клик.' : 'The AI reads fresh data from the link itself. Can be added as a connector in Claude or ChatGPT. Read-only, revocable in one click.'}</p>
        {fresh ? <div className="ai-fresh"><div className="warn">{ru() ? 'Сохрани ссылки сейчас — потом их не показать. Любой, у кого есть ссылка, может читать журнал.' : 'Save these links now — they won\'t be shown again. Anyone with a link can read your journal.'}</div>
          {[['data', ru() ? 'Ссылка на данные (для чата)' : 'Data link (for chat)', `${APP}/api/ai?k=${fresh}${ru() ? '&lang=ru' : ''}`], ['mcp', ru() ? 'Адрес коннектора (MCP)' : 'Connector URL (MCP)', `${APP}/api/mcp?k=${fresh}`]].map(([k, l, u]) =>
            <div key={k} className="ai-link"><small>{l}</small><code>{u}</code><button className="btn sm" onClick={() => copy(u, k)}>{copied === k ? '✓' : (ru() ? 'Копировать' : 'Copy')}</button></div>)}
          <details className="ai-how"><summary>{ru() ? 'Как подключить' : 'How to connect'}</summary>
            <p><b>Claude:</b> {ru() ? 'Настройки → Коннекторы → Добавить свой коннектор → вставь адрес коннектора. Затем в чате: «проанализируй мой журнал».' : 'Settings → Connectors → Add custom connector → paste the connector URL. Then in chat: "analyse my journal".'}</p>
            <p><b>ChatGPT:</b> {ru() ? 'в режиме разработчика добавь адрес коннектора как MCP-сервер; или просто вставь ссылку на данные в чат и попроси прочитать её.' : 'in developer mode add the connector URL as an MCP server; or simply paste the data link into a chat and ask it to read it.'}</p>
            <p><b>{ru() ? 'Другие ИИ' : 'Other AIs'}:</b> {ru() ? 'дай ссылку на данные — это обычный текст (markdown), для JSON добавь &format=json.' : 'give the data link — it\'s plain markdown; add &format=json for JSON.'}</p></details>
          <button className="btn sm" onClick={() => setFresh(null)}>{ru() ? 'Готово, ссылки сохранил' : 'Done, I saved them'}</button></div>
        : <button className="btn" disabled={busy || active.length >= 5} onClick={create}>{busy ? '…' : (ru() ? 'Создать ссылку' : 'Create a link')}</button>}
        {active.length > 0 && <table className="tbl ai-tbl"><thead><tr><th>{ru() ? 'Ссылка' : 'Link'}</th><th>{ru() ? 'Последнее чтение' : 'Last read'}</th><th>{ru() ? 'Чтений' : 'Reads'}</th><th /></tr></thead>
          <tbody>{active.map(l => <tr key={l.id}><td>{l.label || '—'}<div className="note">{when(l.created_at)}</div></td><td>{when(l.last_used)}</td><td>{l.uses}</td><td className="act"><button className="btn sm" onClick={() => revoke(l.id)}>{ru() ? 'Отозвать' : 'Revoke'}</button></td></tr>)}</tbody></table>}
      </div>
    </div>
    {err && <div className="note" style={{ color: 'var(--loss)', marginTop: 8 }}>{err}</div>}
  </div>
}
