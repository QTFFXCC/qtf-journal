import { useEffect, useRef } from 'react'

// Live 3D dot figures drawn on a 2D canvas.
// They follow the pointer through a spring-like ease (decorative, so motion is allowed),
// pause when off-screen or the tab is hidden, and draw one still frame for reduced motion.

const reduce = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

// evenly spread points on a sphere (fibonacci lattice)
function sphere(n) {
  const pts = [], g = Math.PI * (3 - Math.sqrt(5))
  for (let i = 0; i < n; i++) {
    const y = 1 - (i / (n - 1)) * 2, r = Math.sqrt(1 - y * y), a = i * g
    pts.push([Math.cos(a) * r, y, Math.sin(a) * r])
  }
  return pts
}
// torus (ring) points
function torus(n, R = 1, r = 0.28) {
  const pts = [], rows = Math.round(Math.sqrt(n / 3)), cols = Math.round(n / rows)
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const u = (i / cols) * Math.PI * 2, v = (j / rows) * Math.PI * 2
    pts.push([(R + r * Math.cos(v)) * Math.cos(u), r * Math.sin(v), (R + r * Math.cos(v)) * Math.sin(u)])
  }
  return pts
}

function useCanvasLoop(ref, draw, deps) {
  useEffect(() => {
    const cv = ref.current; if (!cv) return
    const ctx = cv.getContext('2d')
    let raf = 0, visible = true, alive = true, t0 = performance.now()
    const ptr = { x: 0, y: 0, tx: 0, ty: 0 }
    const size = () => {
      const dpr = Math.min(2, devicePixelRatio || 1), r = cv.getBoundingClientRect()
      cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      return r
    }
    let box = size()
    const onMove = e => {
      const r = cv.getBoundingClientRect()
      ptr.tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1))
      ptr.ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1))
    }
    const frame = now => {
      if (!alive) return
      ptr.x += (ptr.tx - ptr.x) * 0.06; ptr.y += (ptr.ty - ptr.y) * 0.06 // eased follow
      ctx.clearRect(0, 0, box.width, box.height)
      draw(ctx, box.width, box.height, (now - t0) / 1000, ptr)
      if (visible && !document.hidden && !reduce()) raf = requestAnimationFrame(frame)
    }
    const start = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(frame) }
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) start() })
    io.observe(cv)
    const ro = new ResizeObserver(() => { box = size(); start() }); ro.observe(cv)
    const vis = () => !document.hidden && start()
    document.addEventListener('visibilitychange', vis)
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) addEventListener('pointermove', onMove, { passive: true })
    start()
    return () => { alive = false; cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); removeEventListener('pointermove', onMove); document.removeEventListener('visibilitychange', vis) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
}

function project(p, ax, ay, cx, cy, s) {
  let [x, y, z] = p
  const ca = Math.cos(ay), sa = Math.sin(ay); [x, z] = [x * ca - z * sa, x * sa + z * ca]
  const cb = Math.cos(ax), sb = Math.sin(ax); [y, z] = [y * cb - z * sb, y * sb + z * cb]
  const f = 3.2 / (3.2 + z)
  return [cx + x * s * f, cy + y * s * f, z, f]
}

// Page background: a large slow globe + a tilted ring, both drifting toward the cursor.
export function Field() {
  const ref = useRef()
  const S = useRef({ globe: sphere(520), ring: torus(380, 1.55, 0.05) })
  useCanvasLoop(ref, (ctx, w, h, t, p) => {
    const s = Math.min(w, h) * 0.36, cx = w * 0.78 + p.x * 18, cy = h * 0.3 + p.y * 14
    const ay = t * 0.06 + p.x * 0.5, ax = -0.35 + p.y * 0.3
    for (const pt of S.current.globe) {
      const [x, y, z, f] = project(pt, ax, ay, cx, cy, s)
      const a = 0.05 + (1 - (z + 1) / 2) * 0.28
      ctx.fillStyle = `rgba(255,255,255,${a})`; ctx.beginPath(); ctx.arc(x, y, 1.05 * f, 0, 7); ctx.fill()
    }
    for (const pt of S.current.ring) {
      const [x, y, z, f] = project(pt, ax + 1.15, -ay * 1.6 + 0.4, cx, cy, s)
      const a = 0.04 + (1 - (z + 1.6) / 3.2) * 0.3
      ctx.fillStyle = `rgba(255,255,255,${a})`; ctx.beginPath(); ctx.arc(x, y, 0.9 * f, 0, 7); ctx.fill()
    }
  }, [])
  return <canvas ref={ref} className="field" aria-hidden="true" />
}

// Dashboard orb: shape reflects your numbers.
// tint = green when expectancy is positive, red when negative; wobble grows with drawdown;
// spin speed follows win rate.
export function Orb({ positive = true, winrate = 50, rough = 0.1 }) {
  const ref = useRef()
  const pts = useRef(sphere(900))
  const col = positive ? '74,222,128' : '248,113,113'
  useCanvasLoop(ref, (ctx, w, h, t, p) => {
    const s = Math.min(w, h) * 0.36, cx = w / 2, cy = h / 2
    const ay = t * (0.15 + winrate / 250) + p.x * 0.8, ax = -0.25 + p.y * 0.5
    const k = Math.min(0.35, 0.06 + rough)
    for (const [x0, y0, z0] of pts.current) {
      const d = 1 + k * Math.sin(x0 * 3 + t * 1.1) * Math.cos(y0 * 4 - t * 0.9) * Math.sin(z0 * 2 + t * 0.6)
      const [x, y, z, f] = project([x0 * d, y0 * d, z0 * d], ax, ay, cx, cy, s)
      const front = 1 - (z + 1.3) / 2.6
      ctx.fillStyle = front > 0.55 ? `rgba(${col},${0.25 + front * 0.6})` : `rgba(255,255,255,${0.05 + front * 0.25})`
      ctx.beginPath(); ctx.arc(x, y, 1.25 * f, 0, 7); ctx.fill()
    }
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, s * 1.4)
    g.addColorStop(0, `rgba(${col},.10)`); g.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h)
  }, [col, winrate, rough])
  return <canvas ref={ref} className="orb" aria-hidden="true" />
}
