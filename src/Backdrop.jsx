import { useEffect, useRef, useState } from 'react'
import { sb } from './cloud'

// Backgrounds behind the app. Procedural ones are drawn on a canvas (monochrome, slow),
// pictures come from your private storage. Everything drifts a little with the cursor.
export const BACKGROUNDS = [
  ['none', 'None'], ['flow', 'Flow'], ['moon', 'Moon'], ['ink', 'Ink'], ['porcelain', 'Porcelain'],
  ['chrome', 'Chrome'], ['silk', 'Silk'], ['dunes', 'Dunes'], ['eclipse', 'Eclipse'],
]
export const CARD_STYLES = [['solid', 'Solid'], ['glass', 'Glass'], ['tint', 'Tint'], ['clear', 'Clear'], ['window', 'Window']]
const LIGHT = { ink: .55, porcelain: .62 }          // light scenes need a default dim so white text stays readable
export const defaultDim = bg => LIGHT[bg] ?? (bg?.startsWith('pic:') ? .45 : .15)

const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches

// ——— value noise + fbm ———
const P = new Uint8Array(512); { const p = [...Array(256).keys()]; let s = 9; for (let i = 255; i > 0; i--) { s = (s * 16807) % 2147483647; const j = s % (i + 1);[p[i], p[j]] = [p[j], p[i]] } for (let i = 0; i < 512; i++) P[i] = p[i & 255] }
const fade = t => t * t * (3 - 2 * t)
function noise(x, y) {
  const X = Math.floor(x), Y = Math.floor(y), xf = x - X, yf = y - Y, xi = X & 255, yi = Y & 255
  const a = P[P[xi] + yi] / 255, b = P[P[xi + 1] + yi] / 255, c = P[P[xi] + yi + 1] / 255, d = P[P[xi + 1] + yi + 1] / 255
  const u = fade(xf), v = fade(yf); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
}
const fbm = (x, y) => { let v = 0, a = .5; for (let o = 0; o < 4; o++) { v += a * noise(x, y); x *= 2.03; y *= 2.03; a *= .5 } return v / .9375 }
const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

// per-pixel scenes, rendered small and scaled up (soft, cheap)
const FIELD = {
  ink: (x, y, t) => { const w = fbm(x * 1.4 + t * .012, y * 1.4 - t * .008); const v = fbm(x * 2 + w * 2.2, y * 2 + w * 1.6 + t * .01); return 1 - ss(.5, .62, v) * .92 },
  porcelain: (x, y, t) => { const w = fbm(x * 1.2 - t * .01, y * 1.2); const v = fbm(x * 1.8 + w * 2, y * 1.8 + w * 2 + t * .008); return .97 - ss(.48, .7, v) * .38 },
  chrome: (x, y, t) => { const v = fbm(x * 1.6 + t * .015, y * 1.6 + fbm(x + t * .01, y) * 1.5); const b = Math.abs(Math.sin(v * 9)); return Math.pow(1 - b, 3.2) * .9 + Math.pow(v, 4) * .25 },
  silk: (x, y, t) => { const w = fbm(x * .9 + t * .01, y * .9); const f = Math.sin((x * .8 + y * .6) * 3.2 + w * 5 + t * .05); return Math.pow((f + 1) / 2, 7) * .9 * ss(-.2, 1.4, x + y * .3) },
}

function drawField(ctx, kind, W, H, t) {
  const img = ctx.createImageData(W, H), d = img.data, f = FIELD[kind], k = 3 / Math.max(W, H)
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const g = Math.max(0, Math.min(255, f(i * k, j * k, t) * 255)) | 0, o = (j * W + i) * 4
    d[o] = d[o + 1] = d[o + 2] = g; d[o + 3] = 255
  }
  ctx.putImageData(img, 0, 0)
}

function ridge(seed, n, rough) { const r = []; for (let i = 0; i <= n; i++) r.push(fbm(i / n * rough + seed, seed * 1.7)); return r }
function drawVector(ctx, kind, w, h, t) {
  ctx.clearRect(0, 0, w, h)
  if (kind === 'moon') {
    const sky = ctx.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#2a2a2c'); sky.addColorStop(.55, '#0e0e0f'); sky.addColorStop(1, '#050505'); ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h)
    const mx = w * .62, my = h * .24, mr = Math.min(w, h) * .055
    const glow = ctx.createRadialGradient(mx, my, mr * .8, mx, my, mr * 7); glow.addColorStop(0, 'rgba(255,255,255,.22)'); glow.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = glow; ctx.fillRect(0, 0, w, h)
    const disc = ctx.createRadialGradient(mx - mr * .3, my - mr * .3, mr * .1, mx, my, mr); disc.addColorStop(0, '#f4f4f5'); disc.addColorStop(1, '#bdbdc2'); ctx.fillStyle = disc; ctx.beginPath(); ctx.arc(mx, my, mr, 0, 7); ctx.fill()
    ;[[.5, '#1c1c1e', 3, .18], [.6, '#121213', 5, .2], [.72, '#09090a', 7, .22], [.84, '#050505', 9, .2]].forEach(([base, c, s, amp]) => {
      const r = ridge(s, 120, 4); ctx.beginPath(); ctx.moveTo(0, h)
      r.forEach((v, i) => ctx.lineTo(i / 120 * w, h * (base - v * amp + .06))); ctx.lineTo(w, h); ctx.fillStyle = c; ctx.fill()
    })
    const mist = ctx.createLinearGradient(0, h * .55, 0, h); mist.addColorStop(0, 'rgba(255,255,255,0)'); mist.addColorStop(.5, `rgba(255,255,255,${.035 + .02 * Math.sin(t * .2)})`); mist.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = mist; ctx.fillRect(0, h * .55, w, h * .45)
  }
  if (kind === 'dunes') {
    const sky = ctx.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#1a1a1b'); sky.addColorStop(.5, '#0b0b0c'); sky.addColorStop(1, '#050505'); ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h)
    const sx = w * .66, sy = h * .3, sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, h * .25); sg.addColorStop(0, 'rgba(255,255,255,.9)'); sg.addColorStop(.03, 'rgba(255,255,255,.35)'); sg.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = sg; ctx.fillRect(0, 0, w, h)
    for (let l = 0; l < 6; l++) {
      const base = h * (.5 + l * .09), ph = l * 1.7 + t * .02 * (l + 1)
      ctx.beginPath(); ctx.moveTo(0, h)
      for (let i = 0; i <= 100; i++) { const x = i / 100; ctx.lineTo(x * w, base - Math.sin(x * (2.2 + l * .4) + ph) * h * .035 - Math.sin(x * 7 + ph * 1.3) * h * .008) }
      ctx.lineTo(w, h); const g = ctx.createLinearGradient(0, base - h * .05, 0, base + h * .1)
      g.addColorStop(0, `rgba(${150 - l * 22},${150 - l * 22},${155 - l * 22},1)`); g.addColorStop(.25, `rgb(${40 - l * 5},${40 - l * 5},${42 - l * 5})`); g.addColorStop(1, '#050505')
      ctx.fillStyle = g; ctx.fill()
    }
  }
  if (kind === 'eclipse') {
    ctx.fillStyle = '#030303'; ctx.fillRect(0, 0, w, h)
    const cx = w * .5, cy = h * .42, r = Math.min(w, h) * .14, p = 1 + .04 * Math.sin(t * .4)
    const hz = ctx.createLinearGradient(0, 0, w, 0); hz.addColorStop(0, 'rgba(255,255,255,0)'); hz.addColorStop(.5, 'rgba(255,255,255,.5)'); hz.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = hz; ctx.fillRect(0, cy - .5, w, 1)
    const c = ctx.createRadialGradient(cx, cy, r * .96, cx, cy, r * 2.6 * p); c.addColorStop(0, 'rgba(255,255,255,.95)'); c.addColorStop(.06, 'rgba(255,255,255,.35)'); c.addColorStop(.3, 'rgba(255,255,255,.08)'); c.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = c; ctx.beginPath(); ctx.arc(cx, cy, r * 2.6 * p, 0, 7); ctx.fill()
    ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill()
  }
}

const VECTOR = new Set(['moon', 'dunes', 'eclipse'])

function Scene({ kind }) {
  const ref = useRef()
  useEffect(() => {
    const cv = ref.current, ctx = cv.getContext('2d'); let raf = 0, alive = true, last = 0
    const field = !VECTOR.has(kind), still = reduce()
    const size = () => {
      if (field) { const s = (kind === 'chrome' ? 320 : 220) / Math.max(innerWidth, innerHeight); cv.width = Math.round(innerWidth * s); cv.height = Math.round(innerHeight * s) }
      else { cv.width = innerWidth; cv.height = innerHeight }
    }
    const frame = now => {
      if (!alive) return
      const fps = field ? 20 : 15
      if (now - last > 1000 / fps && !document.hidden) { last = now; const t = still ? 40 : now / 1000; field ? drawField(ctx, kind, cv.width, cv.height, t) : drawVector(ctx, kind, cv.width, cv.height, t) }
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

export default function Backdrop({ settings }) {
  const bg = settings.bg || 'flow', dim = settings.bgDim ?? defaultDim(bg)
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
      {FIELD[bg] || VECTOR.has(bg) ? <Scene key={bg} kind={bg} /> : null}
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
  useEffect(() => {
    const cv = ref.current; if (!cv || kind === 'none' || kind === 'flow') return
    const ctx = cv.getContext('2d')
    if (FIELD[kind]) { cv.width = 96; cv.height = 60; drawField(ctx, kind, 96, 60, 40) } else { cv.width = 192; cv.height = 120; drawVector(ctx, kind, 192, 120, 0) }
  }, [kind])
  if (kind === 'flow') return <div className="th-flow"><i /><i /></div>
  return <canvas ref={ref} />
}

function PicThumb({ path }) { const u = usePicUrl(path); return u ? <img src={u} alt="" /> : <span className="th-load" /> }

export function Look({ settings, setSettings, uid }) {
  const S = (k, v) => setSettings(s => ({ ...s, [k]: v }))
  const bg = settings.bg || 'flow', pics = settings.bgPics || [], [busy, setBusy] = useState(false), [err, setErr] = useState('')
  const pick = v => setSettings(s => ({ ...s, bg: v, bgDim: undefined }))
  const add = async f => {
    if (!f || !/^image\/(jpeg|png|webp)$/.test(f.type)) return setErr('JPG, PNG or WebP only.')
    setBusy(true); setErr('')
    try { const p = await uploadBackground(uid, f); setSettings(s => ({ ...s, bgPics: [...(s.bgPics || []), p].slice(-5), bg: 'pic:' + p, bgDim: undefined, bgFocus: { x: 50, y: 50 } })) }
    catch (e) { setErr('Upload failed — ' + (e.message || 'try again')) } finally { setBusy(false) }
  }
  const del = p => { removeBackground(p).catch(() => {}); setSettings(s => ({ ...s, bgPics: (s.bgPics || []).filter(x => x !== p), bg: s.bg === 'pic:' + p ? 'flow' : s.bg })) }
  const cur = bg.startsWith('pic:') ? bg.slice(4) : null, curUrl = usePicUrl(cur)
  const f = settings.bgFocus || { x: 50, y: 50 }
  const dim = settings.bgDim ?? defaultDim(bg)
  const focus = e => { const r = e.currentTarget.getBoundingClientRect(); S('bgFocus', { x: Math.round((e.clientX - r.left) / r.width * 100), y: Math.round((e.clientY - r.top) / r.height * 100) }) }
  return <div className="card look"><h3>Look</h3>
    <div className="lk-lab">Background</div>
    <div className="lk-grid">{BACKGROUNDS.map(([v, l]) => <button key={v} className={'lk-t' + (bg === v ? ' on' : '')} onClick={() => pick(v)}><span className="lk-img"><Thumb kind={v} /></span><b>{l}{bg === v && ' ✓'}</b></button>)}</div>
    <div className="note">Scenes move slowly and drift a little with your cursor.</div>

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

    <div className="lk-lab">Cards</div>
    <div className="lk-grid">{CARD_STYLES.map(([v, l]) => <button key={v} className={'lk-t' + ((settings.cards || 'glass') === v ? ' on' : '')} onClick={() => S('cards', v)}>
      <span className={'lk-img lk-cards c-' + v}><i /><i /></span><b>{l}{(settings.cards || 'glass') === v && ' ✓'}</b></button>)}</div>
  </div>
}
