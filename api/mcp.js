// A minimal remote MCP server (Streamable HTTP, JSON responses) so Claude / ChatGPT can read the journal as a connector.
// URL: https://journal.qprime.studio/api/mcp?k=<token>   — read-only, revocable from Data → "Share with your AI".
import { load, rows, filter, stats, breakdown, BY, accounts, playbook, days, GUIDE } from './_ai.js'
import { LAB_TOOLS, LAB_NAMES, labEnabled, runLab } from './_strat.js'

const VERSIONS = ['2025-06-18', '2025-03-26', '2024-11-05']
const DATE = { type: 'string', description: 'YYYY-MM-DD' }, MODE = { type: 'string', enum: ['live', 'backtest', 'all'], default: 'all', description: 'live trades, backtest trades or both' }
const TOOLS = [
  { name: 'get_overview', description: 'Overall stats of the trader\'s journal (win rate, average R, total R, profit factor, net P&L, % on plan) for an optional date range. ' + GUIDE, inputSchema: { type: 'object', properties: { from: DATE, to: DATE, mode: MODE } } },
  { name: 'get_breakdown', description: 'Stats grouped by one dimension: ' + BY.join(', ') + '. Use it to find which setups, hours or days make or lose money.', inputSchema: { type: 'object', properties: { by: { type: 'string', enum: BY }, from: DATE, to: DATE, instrument: { type: 'string' }, mode: MODE }, required: ['by'] } },
  { name: 'get_trades', description: 'Individual trades (newest last) with date, time, instrument, side, setup code, R, P&L, on-plan flag, mistake, emotion, MAE/MFE in R, account and note. Filter by date range, setup code, instrument or account name.', inputSchema: { type: 'object', properties: { from: DATE, to: DATE, setup: { type: 'string', description: 'setup code like T1+M2+I1' }, instrument: { type: 'string' }, account: { type: 'string' }, mode: MODE, limit: { type: 'integer', minimum: 1, maximum: 1000, default: 200 } } } },
  { name: 'get_accounts', description: 'Prop/live accounts: firm, size, status, drawdown type, cost, fees and payouts.', inputSchema: { type: 'object', properties: {} } },
  { name: 'get_playbook', description: 'The trader\'s playbook: setup cards with code, instrument, when it shows up, entry rules and when not to take it.', inputSchema: { type: 'object', properties: {} } },
  { name: 'get_journal_days', description: 'Daily journal entries: plan, review, mood and focus scores.', inputSchema: { type: 'object', properties: { from: DATE, to: DATE, limit: { type: 'integer', minimum: 1, maximum: 400, default: 60 } } } },
]
const RO = { readOnlyHint: true, openWorldHint: false }

function run(name, a, data) {
  const list = filter(rows(data), a)
  switch (name) {
    case 'get_overview': return { range: { from: list[0]?.date || null, to: list[list.length - 1]?.date || null }, ...stats(list) }
    case 'get_breakdown': return breakdown(list, BY.includes(a.by) ? a.by : 'setup')
    case 'get_trades': return list.slice(-Math.min(1000, Math.max(1, +a.limit || 200)))
    case 'get_accounts': return accounts(data)
    case 'get_playbook': return playbook(data)
    case 'get_journal_days': return days(data, a).slice(-Math.min(400, Math.max(1, +a.limit || 60)))
    default: throw Object.assign(new Error('unknown tool'), { code: -32602 })
  }
}

const ok = (id, result) => ({ jsonrpc: '2.0', id, result })
const fail = (id, code, message) => ({ jsonrpc: '2.0', id, error: { code, message } })

export const config = { maxDuration: 60 }

export default async function handler(req, res) {
  res.setHeader('cache-control', 'no-store'); res.setHeader('access-control-allow-origin', '*'); res.setHeader('access-control-allow-headers', 'content-type, mcp-session-id, mcp-protocol-version, authorization')
  if (req.method === 'OPTIONS') return res.status(204).end()
  if (req.method !== 'POST') { res.setHeader('allow', 'POST, OPTIONS'); return res.status(405).json(fail(null, -32000, 'POST JSON-RPC only')) }
  const token = (req.query || {}).k || (req.headers.authorization || '').replace(/^Bearer\s+/i, '')
  let body = req.body; if (typeof body === 'string') { try { body = JSON.parse(body || 'null') } catch { return res.status(400).json(fail(null, -32700, 'parse error')) } }
  const batch = Array.isArray(body), msgs = batch ? body : [body]
  let data = null, loaded = false
  const get = async () => { if (!loaded) { data = await load(token); loaded = true } return data }
  const out = []
  for (const m of msgs) {
    if (!m || m.jsonrpc !== '2.0' || !m.method) { out.push(fail(m?.id ?? null, -32600, 'invalid request')); continue }
    const id = m.id
    if (id === undefined) continue                                           // notifications (e.g. notifications/initialized)
    try {
      if (m.method === 'initialize') {
        if (!(await get())) { out.push(fail(id, -32001, 'link not found or revoked')); continue }
        const want = m.params?.protocolVersion
        out.push(ok(id, { protocolVersion: VERSIONS.includes(want) ? want : VERSIONS[0], capabilities: { tools: { listChanged: false } }, serverInfo: { name: 'qtf-journal', title: 'QTF Journal', version: '1.0.0' }, instructions: GUIDE }))
      } else if (m.method === 'ping') out.push(ok(id, {}))
      else if (m.method === 'tools/list') {
        const lab = await labEnabled(token)
        out.push(ok(id, { tools: [...TOOLS.map(t => ({ ...t, annotations: RO })), ...(lab ? LAB_TOOLS.map(({ ro, ...t }) => ({ ...t, annotations: ro ? RO : { readOnlyHint: false, destructiveHint: false, openWorldHint: false } })) : [])] }))
      }
      else if (m.method === 'tools/call') {
        const d = await get(); if (!d) { out.push(fail(id, -32001, 'link not found or revoked')); continue }
        const name = m.params?.name; if (!TOOLS.some(t => t.name === name) && !LAB_NAMES.includes(name)) { out.push(fail(id, -32602, 'unknown tool: ' + name)); continue }
        let result
        if (LAB_NAMES.includes(name)) { try { result = await runLab(token, name, m.params?.arguments || {}) } catch (e) { out.push(ok(id, { content: [{ type: 'text', text: 'Error: ' + e.message }], isError: true })); continue } }
        else result = run(name, m.params?.arguments || {}, d)
        out.push(ok(id, { content: [{ type: 'text', text: JSON.stringify(result) }], structuredContent: Array.isArray(result) ? { items: result } : result, isError: false }))
      } else if (m.method === 'resources/list') out.push(ok(id, { resources: [] }))
      else if (m.method === 'prompts/list') out.push(ok(id, { prompts: [] }))
      else out.push(fail(id, -32601, 'method not found'))
    } catch (e) { out.push(fail(id, e.code || -32603, e.code ? e.message : 'internal error')) }
  }
  if (!out.length) return res.status(202).end()
  return res.status(200).json(batch ? out : out[0])
}
