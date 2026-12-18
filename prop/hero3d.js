// Hero scene (three.js): the five tiers as glass slabs stacked in space, each program a lit bead on its tier,
// and the QTF dust drifting through. Slow turn, follows the pointer a little; stops off screen;
// one still frame under reduced motion. If WebGL is refused, the frame keeps its SVG still.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const TIER_COL = { S: 0xe8c26a, A: 0x4ad39a, B: 0x6aa6ff, C: 0xf29a4a, D: 0xf2555a }

export function mountHero(el, items) {
  let renderer
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' }) } catch { return null }
  if (!renderer.getContext()) return null
  // a shader that fails to compile or link (a strict GPU) leaves the SVG still in place
  let failed = false
  renderer.debug.onShaderError = () => { failed = true }
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  const canvas = renderer.domElement; canvas.className = 'hero3d__canvas'; canvas.setAttribute('aria-hidden', 'true')
  el.appendChild(canvas)

  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, 0.1, 100)
  cam.position.set(0, 0.6, 12.5)
  scene.add(new THREE.AmbientLight(0xffffff, 0.55))
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(4, 6, 6); scene.add(key)
  const rim = new THREE.PointLight(0xe8c26a, 18, 30); rim.position.set(-5, 3, -2); scene.add(rim)

  const stack = new THREE.Group(); scene.add(stack)
  const tiers = ['S', 'A', 'B', 'C', 'D'], gap = 1.12, geo = new RoundedBoxGeometry(5.2, 0.16, 3.2, 4, 0.08)
  const slabs = tiers.map((t, i) => {
    const y = (2 - i) * gap
    const mat = new THREE.MeshPhysicalMaterial({ color: 0x1c1c20, metalness: 0.1, roughness: 0.25, transmission: 0.35, thickness: 0.6, transparent: true, opacity: 0.92, clearcoat: 1, clearcoatRoughness: 0.2 })
    const slab = new THREE.Mesh(geo, mat); slab.position.y = y; stack.add(slab)
    // an edge line in the tier's colour
    const edge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(5.22, 0.17, 3.22)), new THREE.LineBasicMaterial({ color: TIER_COL[t], transparent: true, opacity: 0.55 }))
    edge.position.y = y; stack.add(edge)
    // the letter on a small plate at the front-left corner
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')
    g.fillStyle = '#' + TIER_COL[t].toString(16).padStart(6, '0'); g.font = '700 92px Manrope, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 64, 70)
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace
    const label = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), new THREE.MeshBasicMaterial({ map: tex, transparent: true }))
    label.position.set(-3.05, y + 0.02, 1.2); stack.add(label)
    return { t, y, slab, label }
  })

  // beads: one per program on its tier, glowing in the tier colour
  const beads = []
  const byTier = {}; items.forEach(p => (byTier[p.tier] ||= []).push(p))
  // beads in rows of up to 9 across each slab; one shared geometry, no per-bead lights (70 programs)
  const bgeo = new THREE.SphereGeometry(0.13, 20, 12), mats = {}
  for (const s of slabs) (byTier[s.t] || []).forEach((p, k, arr) => {
    const per = 9, rows = Math.ceil(arr.length / per), row = Math.floor(k / per), inRow = Math.min(per, arr.length - row * per), col = k % per
    const m = new THREE.Mesh(bgeo, mats[s.t] ||= new THREE.MeshStandardMaterial({ color: TIER_COL[s.t], emissive: TIER_COL[s.t], emissiveIntensity: 1.1, roughness: 0.3 }))
    m.position.set((col - (inRow - 1) / 2) * 0.5, s.y + 0.24, (row - (rows - 1) / 2) * 0.55)
    m.userData.base = m.position.y; m.userData.ph = Math.random() * 6; stack.add(m); beads.push(m)
  })
  for (const s of slabs) { const glow = new THREE.PointLight(TIER_COL[s.t], 3, 4); glow.position.set(0, s.y + 0.6, 0.4); stack.add(glow) }


  // dust
  const N = 900, pos = new Float32Array(N * 3), spd = new Float32Array(N)
  for (let i = 0; i < N; i++) { pos[i * 3] = (Math.random() - 0.5) * 14; pos[i * 3 + 1] = (Math.random() - 0.5) * 9; pos[i * 3 + 2] = (Math.random() - 0.5) * 8; spd[i] = 0.002 + Math.random() * 0.006 }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  const dust = new THREE.Points(dg, new THREE.PointsMaterial({ color: 0xf2f2f3, size: 0.028, transparent: true, opacity: 0.55, depthWrite: false })); scene.add(dust)

  stack.rotation.set(0.32, -0.55, 0)
  let tx = 0, ty = 0, running = false, raf = 0, t0 = performance.now()
  const resize = () => { const r = el.getBoundingClientRect(); if (!r.width) return; renderer.setSize(r.width, r.height, false); cam.aspect = r.width / r.height; cam.position.z = r.width / r.height < 0.9 ? 15.5 : 12.5; cam.updateProjectionMatrix(); if (!running) draw(performance.now()) }
  const draw = now => {
    const t = (now - t0) / 1000
    stack.rotation.y += ((-0.55 + Math.sin(t * 0.18) * 0.22 + tx * 0.25) - stack.rotation.y) * 0.05
    stack.rotation.x += ((0.32 + ty * 0.12) - stack.rotation.x) * 0.05
    beads.forEach(b => { b.position.y = b.userData.base + Math.sin(t * 1.3 + b.userData.ph) * 0.06 })
    const a = dg.attributes.position.array
    for (let i = 0; i < N; i++) { a[i * 3 + 1] += spd[i]; if (a[i * 3 + 1] > 4.5) a[i * 3 + 1] = -4.5 }
    dg.attributes.position.needsUpdate = true
    renderer.render(scene, cam)
  }
  const loop = now => { draw(now); raf = requestAnimationFrame(loop) }
  const start = () => { if (running || reduce || failed) return; running = true; raf = requestAnimationFrame(loop) }
  const stop = () => { running = false; cancelAnimationFrame(raf) }
  addEventListener('resize', resize); resize()
  el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width - 0.5; ty = (e.clientY - r.top) / r.height - 0.5 })
  el.addEventListener('pointerleave', () => { tx = ty = 0 })
  new IntersectionObserver(([e]) => e.isIntersecting ? start() : stop()).observe(el)
  document.addEventListener('visibilitychange', () => document.hidden ? stop() : start())
  draw(performance.now())
  const gl = renderer.getContext()
  if (failed || gl.isContextLost() || gl.getError() === gl.INVALID_OPERATION) {
    stop(); canvas.remove(); renderer.dispose(); return null
  }
  el.classList.add('is-live')
  return { stop }
}
