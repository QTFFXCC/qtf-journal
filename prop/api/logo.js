// A firm's own logo: the largest icon its home page declares (apple-touch-icon, icon), else the favicon service.
// Only domains listed in data.js; cached at the edge for 30 days.
import { ALL_FIRMS as FIRMS } from '../data.js'

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'
const get = (url, ms = 8000) => { const ac = new AbortController(), t = setTimeout(() => ac.abort(), ms); return fetch(url, { signal: ac.signal, redirect: 'follow', headers: { 'user-agent': UA } }).finally(() => clearTimeout(t)) }

async function candidates(domain) {
  const list = []
  try {
    const r = await get(`https://${domain}/`)
    if (r.ok) {
      const html = (await r.text()).slice(0, 300000)
      for (const m of html.matchAll(/<link\b[^>]*>/gi)) {
        const tag = m[0], rel = (tag.match(/rel=["']([^"']+)/i) || [])[1] || '', href = (tag.match(/href=["']([^"']+)/i) || [])[1]
        if (!href || !/icon/i.test(rel) || /mask-icon/i.test(rel)) continue
        const size = parseInt((tag.match(/sizes=["'](\d+)/i) || [])[1] || (/apple-touch/i.test(rel) ? '180' : /\.svg/i.test(href) ? '512' : '32'), 10)
        list.push({ url: new URL(href, r.url).href, size })
      }
    }
  } catch {}
  list.sort((a, b) => b.size - a.size)
  list.push({ url: `https://www.google.com/s2/favicons?domain=${domain}&sz=128`, size: 128 })
  return list
}

export default async function handler(req, res) {
  const d = String(req.query.d || '').toLowerCase()
  if (!FIRMS.some(f => f.domain === d)) return res.status(404).end()
  for (const c of await candidates(d)) {
    try {
      const r = await get(c.url)
      const type = r.headers.get('content-type') || ''
      if (!r.ok || !/^image\//.test(type)) continue
      const buf = Buffer.from(await r.arrayBuffer())
      if (buf.length < 100) continue
      res.setHeader('Content-Type', type)
      res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=2592000, stale-while-revalidate=604800')
      return res.status(200).send(buf)
    } catch {}
  }
  res.setHeader('Cache-Control', 'public, s-maxage=3600')
  res.status(404).end()
}
