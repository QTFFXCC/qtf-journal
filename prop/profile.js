// The program profile: a six-petal rose. Each petal is one criterion, its length the score, its colour the strength;
// the centre holds the total and the tier. Petals grow in one after another when the block opens;
// hovering or focusing a criterion lights its petal and shows the reason behind it.
import { esc, tone } from './common.js'

const CX = 160, CY = 160, R0 = 36, R1 = 116, GAP = 0.05
const pt = (a, r) => [CX + r * Math.cos(a), CY + r * Math.sin(a)]
const f = n => n.toFixed(1)
function petal(a0, a1, r) {
  const [x0, y0] = pt(a0, R0), [x1, y1] = pt(a0, r), [x2, y2] = pt(a1, r), [x3, y3] = pt(a1, R0)
  return `M${f(x0)} ${f(y0)}L${f(x1)} ${f(y1)}A${r} ${r} 0 0 1 ${f(x2)} ${f(y2)}L${f(x3)} ${f(y3)}A${R0} ${R0} 0 0 0 ${f(x0)} ${f(y0)}Z`
}

// crit: [{ key, label, value (0–100 or null), why }]
export function rose(id, crit, total, tier, labels) {
  const n = crit.length, step = (Math.PI * 2) / n, start = -Math.PI / 2 - step / 2
  const rings = [0.25, 0.5, 0.75, 1].map(k => `<circle cx="${CX}" cy="${CY}" r="${f(R0 + (R1 - R0) * k)}" class="rose__ring"/>`).join('')
  const spokes = crit.map((_, i) => { const [x, y] = pt(start + i * step, R1 + 6); return `<line x1="${CX}" y1="${CY}" x2="${f(x)}" y2="${f(y)}" class="rose__spoke"/>` }).join('')
  const petals = crit.map((c, i) => {
    const a0 = start + i * step + GAP, a1 = start + (i + 1) * step - GAP
    if (c.value == null) return `<path d="${petal(a0, a1, R1)}" class="rose__na" data-k="${c.key}"/>`
    const r = R0 + (R1 - R0) * Math.max(4, c.value) / 100
    return `<path d="${petal(a0, a1, r)}" class="rose__p" data-k="${c.key}" data-s="${tone(c.value)}" style="--i:${i}"/>`
  }).join('')
  const tags = crit.map((c, i) => {
    const a = start + (i + 0.5) * step, [x, y] = pt(a, R1 + 30)
    const side = Math.cos(a) > 0.3 ? 'l' : Math.cos(a) < -0.3 ? 'r' : 'c'
    return `<button type="button" class="rose__tag rose__tag--${side}" style="left:${f(x / 3.2)}%;top:${f(y / 3.2)}%" data-k="${c.key}"${c.value == null ? '' : ` data-s="${tone(c.value)}"`}>
      <span>${esc(c.label)}</span><b>${c.value == null ? '—' : c.value}</b></button>`
  }).join('')
  return `<div class="rose" id="rose-${esc(id)}" data-tier="${tier}">
    <div class="rose__stage">
      <svg viewBox="0 0 320 320" aria-hidden="true">
        <defs><radialGradient id="rg-${esc(id)}" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff" stop-opacity=".09"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
        <circle cx="${CX}" cy="${CY}" r="${R1 + 10}" fill="url(#rg-${esc(id)})"/>
        ${rings}${spokes}<g class="rose__petals">${petals}</g>
        <circle cx="${CX}" cy="${CY}" r="${R0 - 4}" class="rose__core"/>
        <circle cx="${CX}" cy="${CY}" r="${R0 - 4}" class="rose__orbit" pathLength="100"/>
      </svg>
      <div class="rose__mid" data-t="${tier}"><b>${total}</b><span>${esc(labels.tier)} ${tier}</span></div>
      ${tags}
    </div>
    <p class="rose__why" aria-live="polite"><span>${esc(labels.hint)}</span></p>
  </div>`
}

// grow the petals once, light a criterion on hover / focus / tap and show its reason
export function wireRose(el, crit) {
  if (!el || el.dataset.wired) return
  el.dataset.wired = '1'
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('is-in')))
  const why = el.querySelector('.rose__why'), hint = why.innerHTML
  const pick = k => {
    el.classList.toggle('has-pick', !!k)
    el.querySelectorAll('[data-k]').forEach(n => n.classList.toggle('is-pick', n.dataset.k === k))
    const c = crit.find(x => x.key === k)
    why.innerHTML = c ? `<b>${esc(c.label)}${c.value == null ? '' : ' · ' + c.value}</b> ${esc(c.why || '')}` : hint
  }
  el.querySelectorAll('.rose__tag').forEach(b => {
    b.addEventListener('pointerenter', () => pick(b.dataset.k))
    b.addEventListener('focus', () => pick(b.dataset.k))
    b.addEventListener('click', () => pick(b.dataset.k))
  })
  el.querySelectorAll('.rose__p, .rose__na').forEach(p => p.addEventListener('pointerenter', () => pick(p.dataset.k)))
  el.addEventListener('pointerleave', () => pick(null))
}
