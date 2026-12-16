// Read-only journal export for the user's own AI.
// GET /api/ai?k=<token>[&format=md|json][&lang=ru|en]   — the token comes from Data → "Share with your AI".
import { load, markdown, rows, stats, accounts, playbook, days, GUIDE } from './_ai.js'

export default async function handler(req, res) {
  res.setHeader('cache-control', 'no-store'); res.setHeader('x-robots-tag', 'noindex'); res.setHeader('access-control-allow-origin', '*')
  if (req.method !== 'GET') return res.status(405).json({ error: 'GET only' })
  const { k, format = 'md', lang = 'en' } = req.query || {}
  let data
  try { data = await load(k) } catch { return res.status(503).json({ error: 'unavailable' }) }
  if (!data) return res.status(404).json({ error: 'link not found or revoked' })
  if (format === 'json') return res.status(200).json({ guide: GUIDE, generated_at: data.generated_at, summary: stats(rows(data)), trades: rows(data), accounts: accounts(data), playbook: playbook(data), days: days(data) })
  res.setHeader('content-type', 'text/markdown; charset=utf-8')
  return res.status(200).send(markdown(data, lang === 'ru' ? 'ru' : 'en'))
}
