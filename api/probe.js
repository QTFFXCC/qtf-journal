// temporary: checks which public data sources the server can reach (removed after the check)
const U = ['https://fred.stlouisfed.org/graph/fredgraph.csv?id=UNRATE&cosd=2025-09-01', 'https://alfred.stlouisfed.org/graph/alfredgraph.csv?id=UNRATE&cosd=2025-09-01', 'https://alfred.stlouisfed.org/graph/alfredgraph.csv?id=UNRATE&cosd=2025-09-01&vintage_date=2026-11-07']
export default async function handler(req, res) {
  const out = {}
  for (const u of U) { try { const r = await fetch(u, { headers: { 'user-agent': 'Mozilla/5.0' } }); out[u] = r.status + ' ' + (await r.text()).slice(0, 700) } catch (e) { out[u] = 'ERR ' + e.message } }
  res.status(200).json(out)
}
