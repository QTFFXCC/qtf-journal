// Market-data feed for the strategy lab. Stage 1: a probe to see whether Dukascopy answers this server.
import { day } from './_dukascopy.js'

export default async function handler(req, res) {
  res.setHeader('cache-control', 'no-store')
  if (req.query?.probe) {
    const d = new Date(Date.now() - 2 * 86400000), out = {}
    for (const sym of ['XAUUSD', 'USA100']) {
      try { const bars = await day(sym, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()))); out[sym] = { ok: true, bars: bars.length, first: bars[0], last: bars[bars.length - 1] } }
      catch (e) { out[sym] = { ok: false, error: e.message, blocked: !!e.blocked } }
    }
    return res.status(200).json({ day: d.toISOString().slice(0, 10), ...out })
  }
  return res.status(404).json({ error: 'not found' })
}
