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
  trade: a => { tone(a, 0, 587, .08, { type: 'triangle', vol: .08 }); tone(a, .06, 880, .2, { type: 'triangle', vol: .08 }) },          // trade logged
  win: a => { [659, 880, 1319].forEach((f, i) => tone(a, i * .055, f, .22, { type: 'triangle', vol: .085 })) },                     // green trade
  complete: a => { [784, 988, 1175, 1568].forEach((f, i) => tone(a, i * .05, f, .26, { vol: .075 })); tone(a, .2, 2349, .35, { vol: .03 }) }, // fully filled trade — sparkle
  payout: a => { [523, 659, 784, 1047].forEach((f, i) => tone(a, i * .07, f, .3, { type: 'triangle', vol: .09 })); tone(a, .3, 1319, .5, { type: 'triangle', vol: .07 }) }, // payout
  pass: a => { [392, 523, 659, 784].forEach((f, i) => tone(a, i * .09, f, .32, { type: 'triangle', vol: .09 })); [784, 1047].forEach(f => tone(a, .4, f, .7, { type: 'triangle', vol: .06 })) }, // passed / certificate — fanfare
  rule: a => tone(a, 0, 1047, .07, { vol: .06, to: 1320 }),                                                                       // rule ticked
  habit: a => { [523, 659, 784].forEach((f, i) => tone(a, i * .06, f, .2, { type: 'triangle', vol: .08 })) },                         // little arpeggio
}
export function sfx(name) {
  if (!on || typeof window === 'undefined') return
  const now = Date.now(); if (now - (last[name] || 0) < 90) return; last[name] = now
  const a = ac(); if (a && SOUNDS[name]) try { SOUNDS[name](a) } catch {}
}
