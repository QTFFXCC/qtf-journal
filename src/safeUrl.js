// Links typed by mentors (lesson materials, recordings) open only as http(s), so a `javascript:` link can't run code in a student's session.
export const safeUrl = u => { try { const x = new URL(String(u || '').trim()); return x.protocol === 'https:' || x.protocol === 'http:' ? x.href : '' } catch { return '' } }
