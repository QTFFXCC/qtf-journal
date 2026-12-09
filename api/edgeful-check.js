// temporary: one call to confirm the edgeful key works (removed right after the check)
export default async function handler(req, res) {
  if (req.query.t !== '2440c1e1184d58782c02756c') return res.status(404).end()
  const r = await fetch('https://api.edgeful.com/report_calculation/gap-fill-standard/futures/NQ?start_date=2026-11-01&end_date=2026-12-08&timezone=America/New_York', { headers: { authorization: 'Bearer ' + process.env.EDGEFUL_API_KEY } })
  const b = await r.json().catch(() => null)
  res.status(200).json({ status: r.status, keyLen: (process.env.EDGEFUL_API_KEY || '').length, summary: b?.summary ?? null, detail: b?.detail ?? null })
}
