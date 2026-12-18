// Payout tracker sync (and a temporary peek for checking the data shape).
import { RISE, RISE_USD } from '../payouts.config.js'
const BS = 'https://arbitrum.blockscout.com/api/v2'
const get = async (u) => { const r = await fetch(u, { headers: { accept: 'application/json' } }); return { status: r.status, json: await r.json().catch(() => null) } }

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  const peek = req.query.peek
  if (peek) {
    const a = RISE.find(x => x.firm === peek); if (!a) return res.status(404).end()
    const t = await get(`${BS}/addresses/${a.acct}/token-transfers?type=ERC-20&token=${RISE_USD}`)
    const items = (t.json?.items || []).slice(0, 6).map(i => ({ from: i.from?.hash, to: i.to?.hash, value: i.total?.value, dec: i.total?.decimals, sym: i.token?.symbol, method: i.method, type: i.type, ts: i.timestamp, tx: i.transaction_hash || i.tx_hash, block: i.block_number || i.block, log: i.log_index }))
    let logs = null
    if (req.query.logs && items[0]?.tx) { const l = await get(`${BS}/transactions/${items[0].tx}/logs`); logs = (l.json?.items || []).map(x => ({ addr: x.address?.hash, name: x.address?.name, decoded: x.decoded?.method_call, params: x.decoded?.parameters?.map(p => [p.name, p.type, p.value]), topics: x.topics?.slice(0, 1) })) }
    return res.status(200).json({ status: t.status, next: t.json?.next_page_params, items, logs })
  }
  res.status(401).json({ error: 'unauthorized' })
}
