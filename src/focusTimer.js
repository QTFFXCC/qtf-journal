// Focus (Pomodoro) timer. Lives outside React and is loaded with the app, so it keeps running while you switch
// pages, and its state is kept in localStorage, so a reload (or closing the tab) does not reset it: a running timer
// resumes from its end time; one that finished while the page was closed is logged the next time Planner opens.
const KEY = 'qtf-focus-timer'
export const timer = { mode: 'focus', len: 25 * 60, left: 25 * 60, end: 0, running: false, taskId: '', pending: null, onDone: null, subs: new Set() }

const save = () => { try { const { mode, len, left, end, running, taskId, pending } = timer; localStorage.setItem(KEY, JSON.stringify({ mode, len, left, end, running, taskId, pending })) } catch {} }
const title = () => { if (typeof document === 'undefined') return; document.title = timer.running ? `${String(Math.floor(timer.left / 60)).padStart(2, '0')}:${String(timer.left % 60).padStart(2, '0')} · ${timer.mode === 'focus' ? 'Focus' : 'Break'}` : 'QTF Journal' }
export const tick = () => { save(); timer.subs.forEach(f => f()) }

const pad = n => String(n).padStart(2, '0')
const stamp = ms => { const d = new Date(ms); return { date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, at: `${pad(d.getHours())}:${pad(d.getMinutes())}` } }

function finish(silent) {
  timer.running = false; timer.left = 0; title()
  const info = { mode: timer.mode, minutes: Math.round(timer.len / 60), taskId: timer.taskId, ...stamp(timer.end || Date.now()) }
  if (!silent) chime()
  if (timer.onDone) timer.onDone(info); else { timer.pending = info; tick() }
}

let ticking = 0
export function startTicker() {
  clearInterval(ticking)
  ticking = setInterval(() => {
    if (!timer.running) return
    timer.left = Math.max(0, Math.round((timer.end - Date.now()) / 1000)); title()
    if (timer.left <= 0) { clearInterval(ticking); finish(false) }
    timer.subs.forEach(f => f())
  }, 250)
}

export function chime(soundOnly) {
  try { const a = new (window.AudioContext || window.webkitAudioContext)(); [0, .18, .36].forEach((t, i) => { const o = a.createOscillator(), g = a.createGain(); o.frequency.value = [660, 880, 990][i]; g.gain.setValueAtTime(.0001, a.currentTime + t); g.gain.exponentialRampToValueAtTime(.2, a.currentTime + t + .02); g.gain.exponentialRampToValueAtTime(.0001, a.currentTime + t + .5); o.connect(g).connect(a.destination); o.start(a.currentTime + t); o.stop(a.currentTime + t + .55) }) } catch {}
  if (soundOnly) return
  try { if (Notification?.permission === 'granted') new Notification(timer.mode === 'focus' ? 'Focus session done' : 'Break over', { body: timer.mode === 'focus' ? 'Take a short break.' : 'Back to it.' }) } catch {}
}

// restore on load
try {
  const s = JSON.parse(localStorage.getItem(KEY) || 'null')
  if (s && s.len > 0) {
    Object.assign(timer, { mode: s.mode || 'focus', len: s.len, left: s.left ?? s.len, end: s.end || 0, running: !!s.running, taskId: s.taskId || '', pending: s.pending || null })
    if (timer.running) {
      timer.left = Math.max(0, Math.round((timer.end - Date.now()) / 1000))
      if (timer.left > 0) { title(); startTicker() } else finish(true)
    }
  }
} catch {}
