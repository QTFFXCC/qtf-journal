// temporary: checks which public data sources the server can reach (removed after the check)
const U = ['https://api.bls.gov/publicAPI/v1/timeseries/data/CUSR0000SA0', 'https://api.db.nomics.world/v22/series/BLS/cu/CUSR0000SA0?observations=1&format=json', 'https://www.forexfactory.com/calendar?week=nov23.2026', 'https://api.stlouisfed.org/fred/series/vintagedates?series_id=UNRATE&file_type=json', 'https://nfs.faireconomy.media/ff_calendar_thisweek.xml']
export default async function handler(req, res) {
  const out = {}
  for (const u of U) { try { const r = await fetch(u, { headers: { 'user-agent': 'Mozilla/5.0' } }); out[u] = r.status + ' ' + (await r.text()).slice(0, 400) } catch (e) { out[u] = 'ERR ' + e.message } }
  res.status(200).json(out)
}
