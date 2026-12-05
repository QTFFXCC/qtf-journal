import { useEffect, useRef, useState } from 'react'
import { sb } from './cloud'

// Backgrounds behind the app. Procedural ones are drawn on a canvas (monochrome, slow),
// pictures come from your private storage. Everything drifts a little with the cursor.
export const BACKGROUNDS = [
  ['none', 'None'], ['flow', 'Flow'], ['dust', 'Dust'], ['terrain', 'Terrain'], ['orbit', 'Orbit'], ['candles', 'Candles'], ['horizon', 'Horizon'],
  ['winter', 'Winter'], ['spring', 'Spring'], ['summer', 'Summer'], ['autumn', 'Autumn'],
]
const KINDS = new Set(BACKGROUNDS.map(b => b[0]))
export const bgOf = s => { const b = s.bg || 'flow'; return b.startsWith('pic:') || KINDS.has(b) ? b : 'flow' }
export const CARD_STYLES = [['solid', 'Solid'], ['glass', 'Glass'], ['tint', 'Tint'], ['clear', 'Clear'], ['window', 'Window']]
export const defaultDim = bg => bg?.startsWith('pic:') ? .45 : .1

const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const rng = seed => { let x = seed >>> 0 || 1; return () => (x = (x * 1664525 + 1013904223) >>> 0) / 4294967296 }
const mod = (a, n) => ((a % n) + n) % n

// ——— our scenes: everything is made of dots, like the logo and the charts ———
export function drawScene(kind, ctx, w, h, t, thumb = false) {
  const u = Math.max(.35, Math.min(w, h) / 900), A = Math.max(.02, (w * h) / (1600 * 900))
  const B = thumb ? 2.4 : 1.7, S = thumb ? 1.5 : 1
  const dot = (x, y, s, a) => { ctx.fillStyle = `rgba(255,255,255,${Math.min(1, a * B)})`; ctx.fillRect(x, y, s * S, s * S) }
  ctx.fillStyle = '#050505'; ctx.fillRect(0, 0, w, h)
  const glow = (x, y, r, a) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h) }

  if (kind === 'dust') {                       // slow drifting dust at three depths
    glow(w * .78, h * .12, Math.max(w, h) * .55, .07)
    const r = rng(3), n = Math.round(1700 * A)
    for (let i = 0; i < n; i++) {
      const x0 = r() * w, y0 = r() * h, z = .15 + .85 * Math.pow(r(), 1.6), ph = r() * 6.28
      const x = mod(x0 + t * 10 * z, w), y = mod(y0 - t * 3 * z + Math.sin(t * .25 + ph) * 6 * z, h)
      dot(x, y, Math.max(.8, (.6 + 1.8 * z) * u * 1.4), .1 + .6 * z * z)
    }
  }

  if (kind === 'terrain') {                    // stippled hills, back to front; the front ones cover the back
    const L = 7
    for (let l = 0; l < L; l++) {
      const base = h * (.4 + l * .085), f1 = 1.6 + l * .35, ph = l * 1.3 + t * .025 * (l + 1)
      const ridge = x => base - (Math.sin(x / w * f1 * Math.PI + ph) * .5 + .5) * h * .07 - Math.sin(x / w * 8 + l * 2 + t * .04) * h * .012
      ctx.beginPath(); ctx.moveTo(0, h); for (let x = 0; x <= w; x += 8) ctx.lineTo(x, ridge(x)); ctx.lineTo(w, h); ctx.fillStyle = '#050505'; ctx.fill()
      const r = rng(20 + l), n = Math.round((700 + l * 260) * A), deep = h * .2, lift = .22 + l * .1
      for (let i = 0; i < n; i++) { const x = r() * w, d = Math.pow(r(), 1.9) * deep; dot(x, ridge(x) + d, Math.max(.8, 1.1 * u), (1 - d / deep) * lift) }
      for (let x = 0; x <= w; x += 3 * u + 1) dot(x, ridge(x), Math.max(.8, 1.2 * u), .25 + l * .08)
    }
  }

  if (kind === 'orbit') {                      // dotted rings turning at their own pace — the logo, scaled to the sky
    const cx = w * .72, cy = h * .3, R = Math.hypot(w, h) * .75, gap = 34 * u
    glow(cx, cy, R * .35, .06)
    for (let k = 1; k * gap < R; k++) {
      const rad = k * gap, n = Math.max(12, Math.floor(2 * Math.PI * rad / (9 * u))), rot = t * .05 * (k % 2 ? 1 : -1) / (1 + k * .08)
      const a = .5 * Math.exp(-rad / (R * .4))
      for (let i = 0; i < n; i++) { const an = i / n * 6.283 + rot; dot(cx + rad * Math.cos(an), cy + rad * Math.sin(an), Math.max(.8, 1.3 * u), a) }
      const pa = k * 2.39 + rot * 3; ctx.fillStyle = `rgba(255,255,255,${Math.min(.9, a * 2.2)})`; ctx.beginPath(); ctx.arc(cx + rad * Math.cos(pa), cy + rad * Math.sin(pa), Math.max(1.2, 3 * u), 0, 7); ctx.fill()
    }
  }

  if (kind === 'candles') {                    // a giant stippled chart scrolling by in the lower half
    const r = rng(77), N = 90, ser = []; let p = 0
    for (let i = 0; i < N; i++) { const o = p, c = o + (r() - .48) * 6, hi = Math.max(o, c) + r() * 3, lo = Math.min(o, c) - r() * 3; ser.push([o, c, hi, lo]); p = c }
    ser.forEach((c, i) => { const k = -p * i / N; c[0] += k; c[1] += k; c[2] += k; c[3] += k })      // closes where it opened → seamless loop
    const mn = Math.min(...ser.map(c => c[3])), mx = Math.max(...ser.map(c => c[2]))
    const top = h * .38, bot = h * .95, Y = v => bot - (v - mn) / (mx - mn) * (bot - top)
    const step = 44 * u, cw = 22 * u, span = N * step, off = mod(t * 8, span)
    const r2 = rng(5)
    for (let j = 0; j * step < w + span; j++) {
      const i = j % N, c = ser[i], x = j * step - off; if (x < -step || x > w + step) { for (let q = 0; q < 40; q++) r2(); continue }
      const bull = c[1] >= c[0], yT = Y(Math.max(c[0], c[1])), yB = Y(Math.min(c[0], c[1])), bh = Math.max(2, yB - yT)
      for (let y = Y(c[2]); y < Y(c[3]); y += 3.5 * u + .5) dot(x + cw / 2, y, Math.max(.8, 1.1 * u), .3)
      const n = Math.round(cw * bh / (bull ? 9 : 26) / u / u * u * u * 1)
      for (let q = 0; q < Math.min(n, 900); q++) dot(x + r2() * cw, yT + r2() * bh, Math.max(.8, 1.2 * u), bull ? .5 + r2() * .35 : .18 + r2() * .2)
    }
    const fade = ctx.createLinearGradient(0, top - h * .05, 0, h); fade.addColorStop(0, 'rgba(5,5,5,1)'); fade.addColorStop(.25, 'rgba(5,5,5,0)'); fade.addColorStop(1, 'rgba(5,5,5,.5)'); ctx.fillStyle = fade; ctx.fillRect(0, 0, w, h)
  }

  if (kind === 'winter') {                     // snow falling at three depths over snowy dotted hills
    glow(w * .3, h * .05, Math.max(w, h) * .6, .06)
    for (let l = 0; l < 3; l++) {
      const base = h * (.72 + l * .09), ridge = x => base - (Math.sin(x / w * (1.3 + l * .5) * Math.PI + l * 2) * .5 + .5) * h * .06
      ctx.beginPath(); ctx.moveTo(0, h); for (let x = 0; x <= w; x += 8) ctx.lineTo(x, ridge(x)); ctx.lineTo(w, h); ctx.fillStyle = '#060606'; ctx.fill()
      const r = rng(60 + l), n = Math.round((900 + l * 400) * A), deep = h * .14
      for (let i = 0; i < n; i++) { const x = r() * w, d = Math.pow(r(), 2.4) * deep; dot(x, ridge(x) + d, Math.max(.8, 1.2 * u), (1 - d / deep) * (.35 + l * .12)) }
      for (let x = 0; x <= w; x += 2.5 * u + 1) dot(x, ridge(x), Math.max(.8, 1.3 * u), .45 + l * .1)
    }
    const r = rng(11), n = Math.round(1300 * A)
    for (let i = 0; i < n; i++) {
      const x0 = r() * w, y0 = r() * h, z = .2 + .8 * Math.pow(r(), 1.5), ph = r() * 6.28, sp = 18 + 40 * z
      const y = mod(y0 + t * sp, h + 20) - 10, x = mod(x0 + Math.sin(t * .6 * (.5 + z) + ph) * 14 * z + t * 6 * z, w)
      const sz = Math.max(1, (1 + 3 * z * z) * u * 1.3)
      if (z > .8) { ctx.fillStyle = `rgba(255,255,255,${.35 * z})`; ctx.beginPath(); ctx.arc(x, y, sz * .7, 0, 7); ctx.fill() } else dot(x, y, sz, .15 + .5 * z)
    }
  }

  if (kind === 'spring') {                     // soft rain over a dotted lake; every drop leaves a ring
    const hy = h * .5
    glow(w * .5, hy, Math.max(w, h) * .5, .05)
    for (let zi = 0; zi < 46; zi++) {          // water surface in perspective
      const z = 1 + zi * .45, y = hy + h * .5 / z; if (y > h) continue
      for (let x = mod(zi * 7, 14 * u + 4); x < w; x += (14 * u + 4) / Math.sqrt(z) * 1.6) dot(x + Math.sin(t * .8 + zi + x * .01) * 2, y, Math.max(.8, 1.2 * u), Math.min(.75, 1.4 / z))
    }
    const r = rng(23), n = Math.round(110 * A)
    for (let i = 0; i < n; i++) {             // ripples: expanding dotted ellipses
      const per = 2.4 + r() * 2, off = r() * per, k = mod(t + off, per) / per, z = 1 + r() * 18
      const cx = r() * w, cy = hy + h * .5 / z; if (cy > h) continue
      const rx = k * 60 * u / Math.sqrt(z) * 2, ry = rx * .28, a = (1 - k) * Math.min(1, 2.4 / z)
      const m = Math.max(10, Math.floor(rx / 2))
      for (let q = 0; q < m; q++) { const an = q / m * 6.283; dot(cx + rx * Math.cos(an), cy + ry * Math.sin(an), Math.max(.8, u), a) }
    }
    const r2 = rng(31), m = Math.round(700 * A)
    ctx.strokeStyle = 'rgba(255,255,255,.24)'; ctx.lineWidth = Math.max(.7, u)
    ctx.beginPath()
    for (let i = 0; i < m; i++) {             // rain streaks, slightly slanted
      const x0 = r2() * w, y0 = r2() * h, z = .3 + .7 * r2(), L = (10 + 22 * z) * u
      const y = mod(y0 + t * (380 + 300 * z) * u, h + L) - L, x = mod(x0 + y * .12, w)
      ctx.moveTo(x, y); ctx.lineTo(x + L * .12, y + L)
    }
    ctx.stroke()
  }

  if (kind === 'summer') {                     // a stippled sun sinking into a warm, shimmering sea
    const hy = h * .58, sx = w * .64, sr = Math.min(w, h) * .2
    glow(sx, hy - sr * .3, Math.max(w, h) * .6, .1)
    const r = rng(9), n = Math.round(5200 * A)
    for (let i = 0; i < n; i++) {             // sun: dense in the middle, frays at the rim
      const an = r() * 6.283, d = Math.sqrt(r()) * sr, x = sx + d * Math.cos(an), y = hy - sr * .35 + d * Math.sin(an)
      if (y > hy) continue
      dot(x, y, Math.max(.8, 1.3 * u), .25 + .6 * (1 - Math.pow(d / sr, 3)))
    }
    for (let zi = 0; zi < 60; zi++) {          // sea in perspective, a bright path under the sun
      const z = 1 + zi * .4, y = hy + h * .42 / z; if (y > h) continue
      const step = (12 * u + 3) / Math.sqrt(z) * 1.4
      for (let x = mod(zi * 5, step); x < w; x += step) {
        const sh = Math.sin(x * .03 + t * 1.4 + zi * .7) * 2.5 / Math.sqrt(z), near = Math.exp(-Math.pow((x - sx) / (sr * (.5 + 1.6 / z)), 2))
        dot(x + sh, y + Math.sin(x * .05 - t + zi) * 1.2, Math.max(.8, 1.3 * u), Math.min(.85, .12 + near * .8 * (.6 + .4 * Math.sin(t * 3 + x * .2 + zi))) * Math.min(1, 1.6 / Math.sqrt(z)))
      }
    }
    ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(0, hy, w, 1)
  }

  if (kind === 'autumn') {                     // leaves tumbling in gusts over a dotted ground of fallen ones
    glow(w * .2, h * .15, Math.max(w, h) * .55, .05)
    const gy = h * .86, r0 = rng(41), g = Math.round(2600 * A)
    for (let i = 0; i < g; i++) { const x = r0() * w, d = Math.pow(r0(), 1.6) * (h - gy + 20); dot(x, gy - 6 + d + Math.sin(x * .02) * 6, Math.max(.8, 1.3 * u), .2 + .4 * (1 - d / (h - gy + 20))) }
    const gust = Math.sin(t * .23) * .5 + .5
    const r = rng(17), n = Math.round(90 * A) + 8
    for (let i = 0; i < n; i++) {
      const x0 = r() * w, y0 = r() * h, z = .3 + .7 * r(), ph = r() * 6.28, spin = (r() - .5) * 2
      const y = mod(y0 + t * (14 + 22 * z) * u * 1.6, gy + 40) - 30
      const x = mod(x0 + t * (10 + 30 * gust) * z + Math.sin(t * .9 + ph) * 30 * z, w + 60) - 30
      const L = (7 + 9 * z) * u * 1.5, rot = t * spin + ph, flip = Math.cos(t * 1.3 * (spin + .3) + ph)
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(1, Math.max(.15, Math.abs(flip)))
      ctx.fillStyle = `rgba(255,255,255,${.14 + .4 * z})`
      ctx.beginPath(); ctx.moveTo(-L, 0); ctx.quadraticCurveTo(0, -L * .55, L, 0); ctx.quadraticCurveTo(0, L * .55, -L, 0); ctx.fill()
      ctx.strokeStyle = 'rgba(5,5,5,.6)'; ctx.lineWidth = Math.max(.5, .7 * u); ctx.beginPath(); ctx.moveTo(-L * 1.25, 0); ctx.lineTo(L * .9, 0); ctx.stroke()
      ctx.restore()
    }
  }

  if (kind === 'horizon') {                    // a dotted floor rolling toward you under a soft horizon
    const hy = h * .42, H0 = h * .6, cols = 46
    glow(w * .5, hy, Math.max(w, h) * .45, .08)
    ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fillRect(0, hy, w, 1)
    const sh = mod(t * .35, .5)
    for (let zi = 0; zi < 70; zi++) {
      const z = 1 + zi * .5 - sh; if (z < .9) continue
      for (let xi = -cols; xi <= cols; xi++) {
        const X = xi * .55, e = Math.sin(X * .45 + z * .55 - t * .6) * .22 + Math.sin(X * .17 - z * .3) * .2
        const x = w / 2 + X * w * .16 / z, y = hy + H0 / z - e * H0 * .35 / z
        if (x < -5 || x > w + 5 || y < hy) continue
        dot(x, y, Math.max(.8, 2.2 * u / Math.sqrt(z)), Math.min(.75, 1.4 / z) * (.4 + e))
      }
    }
  }
}

function Scene({ kind }) {
  const ref = useRef()
  useEffect(() => {
    const cv = ref.current, ctx = cv.getContext('2d'); let raf = 0, alive = true, last = 0
    const still = reduce()
    const size = () => { cv.width = innerWidth; cv.height = innerHeight }
    const frame = now => {
      if (!alive) return
      if (now - last > 1000 / 24 && !document.hidden) { last = now; drawScene(kind, ctx, cv.width, cv.height, still ? 30 : now / 1000) }
      if (!still) raf = requestAnimationFrame(frame)
    }
    size(); frame(performance.now() + 1e4)
    const onR = () => { size(); last = 0; frame(performance.now() + 1e4) }
    addEventListener('resize', onR)
    return () => { alive = false; cancelAnimationFrame(raf); removeEventListener('resize', onR) }
  }, [kind])
  return <canvas ref={ref} className="bd-cv" />
}

const urlCache = {}
export async function picUrl(path) {
  if (urlCache[path] && urlCache[path].exp > Date.now()) return urlCache[path].url
  const { data, error } = await sb.storage.from('screenshots').createSignedUrl(path, 60 * 60 * 24)
  if (error) throw error
  urlCache[path] = { url: data.signedUrl, exp: Date.now() + 1000 * 60 * 60 * 23 }; return data.signedUrl
}

export function usePicUrl(path) {
  const [u, setU] = useState(null)
  useEffect(() => { let on = true; if (path) picUrl(path).then(x => on && setU(x)).catch(() => {}); else setU(null); return () => { on = false } }, [path])
  return u
}

// film grain: fine white and black specks over the whole UI (cards included) — the "rough paper" feel
let grainURL = null
function grainTexture() {
  if (grainURL) return grainURL
  const c = document.createElement('canvas'); c.width = c.height = 220; const x = c.getContext('2d'), im = x.createImageData(220, 220), r = rng(42)
  for (let i = 0; i < im.data.length; i += 4) { const v = r(); if (v < .5) { const lit = r() < .5; im.data[i] = im.data[i + 1] = im.data[i + 2] = lit ? 255 : 0; im.data[i + 3] = Math.floor(r() * (lit ? 34 : 60)) } }
  x.putImageData(im, 0, 0); return (grainURL = c.toDataURL())
}

export default function Backdrop({ settings }) {
  useEffect(() => { document.documentElement.style.setProperty('--grain-img', `url(${grainTexture()})`) }, [])
  useEffect(() => { document.documentElement.style.setProperty('--grain-o', String((settings.grain ?? 55) / 100)) }, [settings.grain])
  useEffect(() => {                                       // readability: one knob for how see-through every card is
    const v = settings.readability, b = document.body
    if (v == null) { delete b.dataset.read; return }
    b.dataset.read = v < 35 ? 'low' : 'on'; b.style.setProperty('--ca', String(v / 100))
  }, [settings.readability])
  const bg = bgOf(settings), dim = settings.bgDim ?? defaultDim(bg)
  const pic = bg.startsWith('pic:') ? bg.slice(4) : null, url = usePicUrl(pic)
  const wrap = useRef()
  useEffect(() => {                                       // parallax: the scene drifts a few px against the cursor
    if (reduce() || !matchMedia('(pointer: fine)').matches) return
    let raf = 0, tx = 0, ty = 0, x = 0, y = 0
    const mv = e => { tx = (e.clientX / innerWidth - .5) * -14; ty = (e.clientY / innerHeight - .5) * -10; if (!raf) raf = requestAnimationFrame(step) }
    const step = () => { x += (tx - x) * .08; y += (ty - y) * .08; if (wrap.current) wrap.current.style.transform = `translate3d(${x}px,${y}px,0) scale(1.04)`; raf = Math.abs(tx - x) + Math.abs(ty - y) > .1 ? requestAnimationFrame(step) : 0 }
    addEventListener('pointermove', mv); return () => { removeEventListener('pointermove', mv); cancelAnimationFrame(raf) }
  }, [])
  const f = settings.bgFocus || { x: 50, y: 50 }
  const hero = pic && settings.bgCover === 'hero'
  return <div className={'bd' + (hero ? ' hero' : '')} aria-hidden="true">
    <div className="bd-in" ref={wrap}>
      {bg === 'flow' && <div className="silk"><i /><i /><i /></div>}
      {KINDS.has(bg) && bg !== 'none' && bg !== 'flow' ? <Scene key={bg} kind={bg} /> : null}
      {pic && url && <div className="bd-pic" style={{ backgroundImage: `url("${url}")`, backgroundPosition: `${f.x}% ${f.y}%` }} />}
    </div>
    <div className="bd-dim" style={{ opacity: dim }} />
  </div>
}

// resize a picked image to ≤2400px JPEG and store it privately
export async function uploadBackground(uid, file) {
  const bmp = await createImageBitmap(file), s = Math.min(1, 2400 / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s)
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height)
  const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .86))
  const path = `${uid}/bg/${Date.now().toString(36)}.jpg`
  const { error } = await sb.storage.from('screenshots').upload(path, blob, { contentType: 'image/jpeg', upsert: true })
  if (error) throw error
  return path
}
export const removeBackground = path => sb.storage.from('screenshots').remove([path])

// ——— small previews for the picker ———
function Thumb({ kind }) {
  const ref = useRef()
  useEffect(() => { const cv = ref.current; if (!cv || kind === 'none' || kind === 'flow') return; cv.width = 240; cv.height = 150; drawScene(kind, cv.getContext('2d'), 240, 150, 30, true) }, [kind])
  if (kind === 'flow') return <div className="th-flow"><i /><i /></div>
  return <canvas ref={ref} />
}

// community choice: pictures picked by the QTF team, readable by every signed-in user
let commCache = null
export function useCommunityPics() {
  const [list, setList] = useState(commCache || [])
  useEffect(() => {
    if (commCache) return
    let on = true
    Promise.resolve(sb.from('community_bgs').select('path,sort').order('sort')).then(({ data }) => { commCache = (data || []).map(r => r.path); if (on) setList(commCache) }).catch(() => {})
    return () => { on = false }
  }, [])
  return list
}

function PicThumb({ path }) { const u = usePicUrl(path); return u ? <img src={u} alt="" /> : <span className="th-load" /> }

export function Look({ settings, setSettings, uid }) {
  const S = (k, v) => setSettings(s => ({ ...s, [k]: v }))
  const bg = bgOf(settings), pics = settings.bgPics || [], [busy, setBusy] = useState(false), [err, setErr] = useState('')
  const cardsDefault = 'clear'
  const pick = v => setSettings(s => ({ ...s, bg: v, bgDim: undefined }))
  const add = async f => {
    if (!f || !/^image\/(jpeg|png|webp)$/.test(f.type)) return setErr('JPG, PNG or WebP only.')
    setBusy(true); setErr('')
    try { const p = await uploadBackground(uid, f); setSettings(s => ({ ...s, bgPics: [...(s.bgPics || []), p].slice(-5), bg: 'pic:' + p, bgDim: undefined, bgFocus: { x: 50, y: 50 } })) }
    catch (e) { setErr('Upload failed — ' + (e.message || 'try again')) } finally { setBusy(false) }
  }
  const comm = useCommunityPics()
  const del = p => { if (!comm.includes(p)) removeBackground(p).catch(() => {}); setSettings(s => ({ ...s, bgPics: (s.bgPics || []).filter(x => x !== p), bg: s.bg === 'pic:' + p ? 'flow' : s.bg })) }
  const cur = bg.startsWith('pic:') ? bg.slice(4) : null, curUrl = usePicUrl(cur)
  const f = settings.bgFocus || { x: 50, y: 50 }
  const dim = settings.bgDim ?? defaultDim(bg)
  const focus = e => { const r = e.currentTarget.getBoundingClientRect(); S('bgFocus', { x: Math.round((e.clientX - r.left) / r.width * 100), y: Math.round((e.clientY - r.top) / r.height * 100) }) }
  return <div className="card look"><h3>Look</h3>
    <div className="lk-lab">Background</div>
    <div className="lk-grid">{BACKGROUNDS.map(([v, l]) => <button key={v} className={'lk-t' + (bg === v ? ' on' : '')} onClick={() => pick(v)}><span className="lk-img"><Thumb kind={v} /></span><b>{l}{bg === v && ' ✓'}</b></button>)}</div>
    <div className="note">Our own scenes, all drawn from dots. They move slowly and drift a little with your cursor.</div>

    {comm.length > 0 && <>
      <div className="lk-lab">Community choice</div>
      <div className="lk-grid">{comm.map(p => <button key={p} className={'lk-t' + (cur === p ? ' on' : '')} onClick={() => setSettings(s => ({ ...s, bg: 'pic:' + p, bgDim: undefined, bgFocus: { x: 50, y: 50 } }))}>
        <span className="lk-img"><PicThumb path={p} /></span><b>{cur === p ? 'Wearing ✓' : 'Picture'}</b></button>)}</div>
      <div className="note">Picked by the QTF team, free for everyone. Tap one to wear it.</div>
    </>}

    <div className="lk-lab">Your pictures</div>
    <div className="lk-grid">
      {pics.map(p => <div key={p} className={'lk-t' + (cur === p ? ' on' : '')}>
        <button className="lk-img" onClick={() => pick('pic:' + p)}><PicThumb path={p} /></button>
        <span className="lk-row"><b>{cur === p ? 'Wearing ✓' : 'Picture'}</b><button className="lk-x" aria-label="Remove picture" onClick={() => del(p)}>×</button></span></div>)}
      {pics.length < 5 && <label className="lk-t lk-add"><span className="lk-img">{busy ? '…' : '+'}</span><input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={e => { add(e.target.files[0]); e.target.value = '' }} /></label>}
    </div>
    <div className="note">JPG or PNG, up to 5. Private to you — stored in your account. Tap one to wear it.{err && <b className="neg"> {err}</b>}</div>

    {cur && curUrl && <>
      <div className="lk-lab">Picture · tap to set the focal point</div>
      <div className="lk-focus" onClick={focus} style={{ backgroundImage: `url("${curUrl}")`, backgroundPosition: `${f.x}% ${f.y}%` }}><i style={{ left: f.x + '%', top: f.y + '%' }} /></div>
      <div className="lk-lab">Picture covers</div>
      <div className="seg">{[['full', 'Full page'], ['hero', 'Behind the top']].map(([v, l]) => <button key={v} className={(settings.bgCover || 'full') === v ? 'on' : ''} onClick={() => S('bgCover', v)}>{l}</button>)}</div>
    </>}

    {bg !== 'none' && <><div className="lk-lab">Dim · {Math.round(dim * 100)}%</div>
      <input className="lk-range" type="range" min="0" max="85" value={Math.round(dim * 100)} onChange={e => S('bgDim', +e.target.value / 100)} /></>}

    <div className="lk-lab">Grain · {settings.grain ?? 55}%</div>
    <input className="lk-range" type="range" min="0" max="100" value={settings.grain ?? 55} onChange={e => S('grain', +e.target.value)} />

    <div className="lk-lab">Readability · {settings.readability == null ? 'auto' : settings.readability + '%'}
      {settings.readability != null && <button className="lk-reset" onClick={() => S('readability', undefined)}>reset</button>}</div>
    <input className="lk-range" type="range" min="0" max="100" value={settings.readability ?? 50} onChange={e => S('readability', +e.target.value)} />
    <div className="note">How see-through the cards are: left shows more background, right makes cards solid and text easiest to read.</div>

    <div className="lk-lab">Cards</div>
    <div className="lk-grid">{CARD_STYLES.map(([v, l]) => <button key={v} className={'lk-t' + ((settings.cards || 'clear') === v ? ' on' : '')} onClick={() => S('cards', v)}>
      <span className={'lk-img lk-cards c-' + v}><i /><i /></span><b>{l}{(settings.cards || 'clear') === v && ' ✓'}</b></button>)}</div>
  </div>
}
