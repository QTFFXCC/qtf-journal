// Small UI sounds, synthesized with Web Audio (no files). Off when the user turns them off in Settings.
let on = true, ctx = null, last = {}
export const setSfx = v => { on = v !== false }
const ac = () => { try { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); return ctx } catch { return null } }
function tone(a, t, f, d, { type = 'sine', vol = .12, to } = {}) {
  const o = a.createOscillator(), g = a.createGain(); o.type = type
  o.frequency.setValueAtTime(f, a.currentTime + t); if (to) o.frequency.exponentialRampToValueAtTime(to, a.currentTime + t + d)
  g.gain.setValueAtTime(.0001, a.currentTime + t); g.gain.exponentialRampToValueAtTime(vol, a.currentTime + t + .012); g.gain.exponentialRampToValueAtTime(.0001, a.currentTime + t + d)
  o.connect(g).connect(a.destination); o.start(a.currentTime + t); o.stop(a.currentTime + t + d + .02)
}
const SOUNDS = {
  income: a => { tone(a, 0, 988, .12, { type: 'triangle', vol: .1 }); tone(a, .07, 1319, .28, { type: 'triangle', vol: .1 }) },      // coin
  spend: a => tone(a, 0, 420, .12, { type: 'sine', vol: .09, to: 300 }),                                                             // soft drop
  add: a => tone(a, 0, 660, .09, { type: 'sine', vol: .08, to: 880 }),                                                               // pop
  done: a => { tone(a, 0, 784, .1, { vol: .09 }); tone(a, .08, 1175, .22, { vol: .09 }) },                                            // tick-ding
  habit: a => { [523, 659, 784].forEach((f, i) => tone(a, i * .06, f, .2, { type: 'triangle', vol: .08 })) },                         // little arpeggio
}
export function sfx(name) {
  if (!on || typeof window === 'undefined') return
  const now = Date.now(); if (now - (last[name] || 0) < 90) return; last[name] = now
  const a = ac(); if (a && SOUNDS[name]) try { SOUNDS[name](a) } catch {}
}
