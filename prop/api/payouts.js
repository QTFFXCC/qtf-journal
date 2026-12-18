// Payout tracker sync. Supabase pg_cron calls it every 20 minutes with the secret in x-watch-secret (passed straight
// back to the database, never stored here). For each Rise company account in payouts.config.js it reads new RiseUSD
// transfers on Arbitrum One through the Etherscan V2 API (key in the Vercel env ETHERSCAN_API_KEY) and stores every
// transfer out of the account as one payout. Rise records the firm-to-trader payment on-chain before the trader withdraws.
import { RISE, RISE_USD } from '../payouts.config.js'

const SB = 'https://nyyidbwfxzvfnxghgpdf.supabase.co', KEY = 'sb_publishable_xjeRDm_pFePNGbaGdzlh6w_y3K3YZpF'
const ES = 'https://api.etherscan.io/v2/api'
const sleep = ms => new Promise(r => setTimeout(r, ms))

const rpc = async (secret, action, p) => {
  const r = await fetch(`${SB}/rest/v1/rpc/prop_payout_sync`, { method: 'POST', headers: { apikey: KEY, authorization: 'Bearer ' + KEY, 'content-type': 'application/json' }, body: JSON.stringify({ p_secret: secret, p_action: action, p: p || {} }) })
  const j = await r.json().catch(() => null)
  if (!r.ok) throw Object.assign(new Error('db ' + r.status), { status: r.status })
  return j
}

async function transfers(acct, startblock, key) {
  const u = `${ES}?chainid=42161&module=account&action=tokentx&contractaddress=${RISE_USD}&address=${acct}&startblock=${startblock}&endblock=999999999&page=1&offset=1000&sort=asc&apikey=${key}`
  const r = await fetch(u), j = await r.json().catch(() => null)
  if (!j) throw new Error('explorer ' + r.status)
  if (j.status !== '1') { if (/no transactions/i.test(j.message || '') || (Array.isArray(j.result) && !j.result.length)) return []; throw new Error(String(j.result || j.message).slice(0, 120)) }
  return j.result
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  const secret = req.headers['x-watch-secret']
  if (!secret) return res.status(401).json({ error: 'unauthorized' })
  const key = process.env.ETHERSCAN_API_KEY
  let state
  try { state = await rpc(secret, 'get') } catch (e) { return res.status(e.status === 400 ? 401 : 502).json({ error: 'unauthorized or db' }) }
  if (!key) return res.status(503).json({ error: 'ETHERSCAN_API_KEY is not set' })
  const cur = Object.fromEntries((state || []).map(x => [x.acct, x.last_block]))
  const log = [], t0 = Date.now()
  for (const a of RISE) {
    if (Date.now() - t0 > 270000) break
    let start = cur[a.acct] ?? 0, added = 0, err = null
    try {
      for (let page = 0; page < 40 && Date.now() - t0 < 270000; page++) {
        const rows = await transfers(a.acct, start, key); await sleep(260)
        const seen = {}, items = []
        let last = start
        for (const t of rows) {
          last = Math.max(last, +t.blockNumber)
          if (t.from.toLowerCase() !== a.acct) continue
          const idx = seen[t.hash] = (seen[t.hash] ?? -1) + 1
          items.push({ tx: t.hash, idx, amount: (+t.value / 10 ** +(t.tokenDecimal || 6)).toFixed(2), ts: +t.timeStamp, block: +t.blockNumber })
        }
        const r = await rpc(secret, 'put', { acct: a.acct, firm: a.firm, items, last_block: last })
        added += r?.inserted || 0
        if (rows.length < 1000) break
        start = last          // the next page starts at the last block read; repeats are ignored by the database
      }
    } catch (e) { err = String(e.message || e).slice(0, 160); try { await rpc(secret, 'put', { acct: a.acct, firm: a.firm, items: [], err }) } catch {} }
    log.push({ firm: a.firm, added, err })
  }
  console.log('payouts', JSON.stringify(log))
  res.status(200).json({ ok: true, log })
}
