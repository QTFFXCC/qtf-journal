// Page text and line diff for the rules robot. Pure functions, tested locally (node test).

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', euro: '€', pound: '£', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', hellip: '…', times: '×' }
const decode = s => s.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e) => {
  if (e[0] === '#') { const n = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); return Number.isFinite(n) ? String.fromCodePoint(n) : m }
  return ENT[e.toLowerCase()] ?? m
})

// lines that change on every visit and say nothing about the rules
const NOISE = /(cookie|copyright|©|all rights reserved|\b\d+\s*(sec|min|minute|hour|day)s?\s+ago\b|online now|live chat|subscribe|newsletter|trustpilot|reviews? on|follow us)/i

// visible text of a page, one block per line; navigation, header and footer dropped
export function pageText(html) {
  let s = String(html || '')
  s = s.replace(/<(script|style|noscript|svg|template|iframe|head|nav|footer|header)\b[\s\S]*?<\/\1>/gi, ' ')
  s = s.replace(/<!--[\s\S]*?-->/g, ' ')
  s = s.replace(/<(br|hr)\b[^>]*>/gi, '\n')
  s = s.replace(/<\/?(p|div|li|ul|ol|h[1-6]|tr|td|th|table|section|article|main|aside|summary|details|dt|dd|blockquote|button|label|option)\b[^>]*>/gi, '\n')
  s = s.replace(/<[^>]+>/g, ' ')
  s = decode(s)
  const out = []
  for (let line of s.split('\n')) {
    line = line.replace(/\s+/g, ' ').trim()
    if (line.length < 3 || !/[a-z]/i.test(line) || NOISE.test(line)) continue
    if (out[out.length - 1] !== line) out.push(line)
  }
  return out.join('\n').slice(0, 200000)
}

const skel = l => l.toLowerCase().replace(/[$€£]?\s?\d[\d.,]*\s?(%|k|x|usd|eur)?/g, '#').replace(/\s+/g, ' ')
const words = l => new Set(l.toLowerCase().match(/[a-z0-9%$€£.]+/g) || [])
const sim = (a, b) => { const A = words(a), B = words(b); let n = 0; for (const w of A) if (B.has(w)) n++; return n / Math.max(1, Math.max(A.size, B.size)) }
const cut = l => l.length > 400 ? l.slice(0, 397) + '…' : l

// what changed between two page texts: before → after pairs, added lines, removed lines
export function diffText(oldText, newText) {
  const a = String(oldText || '').split('\n'), b = String(newText || '').split('\n')
  const A = new Set(a), B = new Set(b)
  let removed = a.filter(l => !B.has(l)), added = b.filter(l => !A.has(l))
  removed = [...new Set(removed)]; added = [...new Set(added)]
  const pairs = []
  for (const r of [...removed]) {
    // same sentence with other numbers (a price, a percentage, a day count), or mostly the same words
    let i = added.findIndex(x => skel(x) === skel(r))
    if (i < 0) { let best = -1, bs = 0.6; added.forEach((x, k) => { const v = sim(r, x); if (v > bs) { bs = v; best = k } }); i = best }
    if (i >= 0) { pairs.push({ before: cut(r), after: cut(added[i]) }); added.splice(i, 1); removed.splice(removed.indexOf(r), 1) }
  }
  const n = pairs.length + added.length + removed.length
  if (!n) return null
  const kind = pairs.length || (added.length && removed.length) ? 'changed' : added.length ? 'added' : 'removed'
  return { kind, pairs: pairs.slice(0, 20), added: added.slice(0, 20).map(cut), removed: removed.slice(0, 20).map(cut) }
}
