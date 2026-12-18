// GET /api/course   Authorization: Bearer <Supabase access token>
// The course code (Methods + lessons) is not a public file: it is served only to signed-in users of the journal.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
const SB = 'https://nyyidbwfxzvfnxghgpdf.supabase.co', KEY = 'sb_publishable_xjeRDm_pFePNGbaGdzlh6w_y3K3YZpF'
let code = null
const load = () => code ??= readFileSync(join(process.cwd(), 'course', 'methods.js'), 'utf8')

export default async function handler(req, res) {
  res.setHeader('cache-control', 'private, no-store'); res.setHeader('x-robots-tag', 'noindex')
  if (req.method === 'POST' && req.query?.log) {   // browser errors from the app (clientlog.js): the error, the tab and the browser, no user data
    let b = req.body; if (typeof b === 'string') { try { b = JSON.parse(b) } catch { b = {} } }
    console.error('client error', JSON.stringify({ where: String(b?.where || '').slice(0, 40), msg: String(b?.msg || '').slice(0, 300), stack: String(b?.stack || '').slice(0, 1200), ua: String(req.headers['user-agent'] || '').slice(0, 160) }))
    return res.status(204).end()
  }
  if (req.method !== 'GET') return res.status(405).json({ error: 'GET only' })
  if (req.query?.probe) { try { return res.status(200).json({ ready: load().length > 1000 }) } catch { return res.status(200).json({ ready: false }) } }
  const tok = (req.headers.authorization || '').replace(/^Bearer\s+/i, '')
  if (!tok) return res.status(401).json({ error: 'sign in' })
  const r = await fetch(`${SB}/auth/v1/user`, { headers: { apikey: KEY, authorization: 'Bearer ' + tok } }).catch(() => null)
  if (!r?.ok) return res.status(401).json({ error: 'sign in' })
  try { res.setHeader('content-type', 'text/javascript; charset=utf-8'); return res.status(200).send(load()) }
  catch (e) { console.error('course', e.message); return res.status(503).json({ error: 'course is not built' }) }
}
