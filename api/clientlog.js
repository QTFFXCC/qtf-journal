// POST /api/clientlog { msg, stack, where }   — errors from the app in users' browsers, so they show up in the Vercel logs.
// No user data: just the error, the tab and the browser.
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end()
  let b = req.body; if (typeof b === 'string') { try { b = JSON.parse(b) } catch { b = {} } }
  const ua = String(req.headers['user-agent'] || '').slice(0, 160)
  console.error('client error', JSON.stringify({ where: String(b?.where || '').slice(0, 40), msg: String(b?.msg || '').slice(0, 300), stack: String(b?.stack || '').slice(0, 1200), ua }))
  return res.status(204).end()
}
