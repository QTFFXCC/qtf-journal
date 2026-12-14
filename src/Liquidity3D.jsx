import { useEffect, useRef } from 'react'
import * as THREE from 'three'

// 3D liquidity heatmap: columns = time, rows = price, bar height = resting limit size.
// Walls sit at a round number and beyond the path's extremes; once price trades through a wall it is eaten.
// p (0..1) reveals time; drag rotates. Monochrome with a gold price path, like the rest of the site.
const TC = 54, PR = 34, ROUND = 17
function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647 }
const DATA = (() => {
  const r = rng(11), path = [12]
  for (let c = 1; c < TC; c++) { const tgt = c < 16 ? 6 : c < 30 ? 22 : c < 40 ? 15 : 27; path.push(Math.max(2, Math.min(PR - 3, path[c - 1] + Math.sign(tgt - path[c - 1]) * (r() < .62 ? 1 : 0) + (r() < .2 ? (r() < .5 ? -1 : 1) : 0)))) }
  const base = Array.from({ length: PR }, () => .15 + r() * .35)
  const walls = { [ROUND]: 2.6, 4: 2.1, 24: 1.9, 29: 2.4 }
  const h = [], eaten = new Set()
  for (let c = 0; c < TC; c++) { h.push([])
    for (let p = 0; p < PR; p++) { if (Math.abs(path[c] - p) < 1) eaten.add(p)
      let v = base[p] * (.7 + r() * .6) + (walls[p] && !eaten.has(p) ? walls[p] * (.85 + r() * .3) : 0)
      if (Math.abs(path[c] - p) <= 1) v *= .35
      h[c].push(v) } }
  return { path, h }
})()

export default function Liquidity3D({ p }) {
  const box = useRef(null), st = useRef({ p: 0 })
  st.current.p = p
  useEffect(() => { try { return setup() } catch (e) { console.error('3D', e); if (box.current) box.current.textContent = '3D is unavailable in this browser.' } }, [])
  function setup() {
    const el = box.current; if (!el) return
    let renderer; try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }) } catch { el.textContent = 'WebGL is off in this browser.'; return }
    const reduce = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); el.appendChild(renderer.domElement)
    const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0x0a0a0b, 70, 130)
    const cam = new THREE.PerspectiveCamera(38, 640 / 400, .1, 300)
    const N = TC * PR, geo = new THREE.BoxGeometry(.8, 1, .8); geo.translate(0, .5, 0)
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .9 })
    const bars = new THREE.InstancedMesh(geo, mat, N); scene.add(bars)
    const dot = new THREE.InstancedMesh(new THREE.SphereGeometry(.42, 10, 8), new THREE.MeshBasicMaterial({ color: 0xf5a524 }), TC); scene.add(dot)
    const grid = new THREE.GridHelper(Math.max(TC, PR) + 6, Math.max(TC, PR) + 6, 0x333333, 0x1a1a1a); grid.position.set(0, -.01, 0); scene.add(grid)
    const ox = -TC / 2, oz = -PR / 2, m = new THREE.Matrix4(), col = new THREE.Color(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), pos = new THREE.Vector3()
    let yaw = -.55, pitch = .62, drag = null, raf
    const size = () => { const w = el.clientWidth || 640, h = w * 400 / 640; renderer.setSize(w, h, false); renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%' }
    size(); const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(size) : null; ro?.observe(el)
    const down = e => { drag = [e.clientX, e.clientY, yaw, pitch]; el.setPointerCapture?.(e.pointerId) }
    const move = e => { if (!drag) return; yaw = drag[2] - (e.clientX - drag[0]) * .008; pitch = Math.max(.2, Math.min(1.3, drag[3] + (e.clientY - drag[1]) * .006)) }
    const up = () => { drag = null }
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up)
    const frame = () => { try {
      const shown = Math.max(1, Math.round(TC * Math.min(1, st.current.p * 1.05)))
      let i = 0
      for (let c = 0; c < TC; c++) for (let r = 0; r < PR; r++, i++) {
        const v = c < shown ? DATA.h[c][r] : 0, hh = Math.max(.001, v * 3.2)
        pos.set(ox + c, 0, oz + r); sc.set(1, hh, 1); m.compose(pos, q, sc); bars.setMatrixAt(i, m)
        const g = Math.min(1, .08 + v * .38); col.setRGB(g, g, g); bars.setColorAt(i, col) }
      for (let c = 0; c < TC; c++) { const on = c < shown; pos.set(ox + c, on ? 3.4 : -50, oz + DATA.path[c]); sc.setScalar(on ? 1 : .001); m.compose(pos, q, sc); dot.setMatrixAt(c, m) }
      bars.instanceMatrix.needsUpdate = true; if (bars.instanceColor) bars.instanceColor.needsUpdate = true; dot.instanceMatrix.needsUpdate = true
      if (!drag && !reduce) yaw += .0016
      const R = 62; cam.position.set(Math.sin(yaw) * Math.cos(pitch) * R, Math.sin(pitch) * R, Math.cos(yaw) * Math.cos(pitch) * R); cam.lookAt(0, 1.5, 0)
      renderer.render(scene, cam); raf = requestAnimationFrame(frame) } catch (e) { console.error('3D', e) }
    }
    frame()
    return () => { cancelAnimationFrame(raf); ro?.disconnect(); el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up)
      geo.dispose(); mat.dispose(); dot.geometry.dispose(); dot.material.dispose(); grid.geometry.dispose(); renderer.dispose(); renderer.domElement.remove() }
  }
  return <div ref={box} className="ls-3d-box" />
}
