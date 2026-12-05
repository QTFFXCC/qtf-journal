import { useEffect, useRef, useState } from 'react'

// Focus music: a small player that lives in the corner of every page and keeps playing while you switch tabs.
// Three kinds of sound: live ambient radio (SomaFM, listener-supported), sounds generated right in the browser
// (work offline), and any YouTube link you paste.

const RADIO = [
  ['groovesalad', 'Groove Salad', 'chilled electronic'],
  ['fluid', 'Fluid', 'instrumental hip-hop'],
  ['deepspaceone', 'Deep Space One', 'deep ambient'],
  ['dronezone', 'Drone Zone', 'atmospheric, no beats'],
  ['spacestation', 'Space Station', 'mid-tempo electronica'],
]
const NOISE = [['brown', 'Brown noise', 'deep, like a distant waterfall'], ['rain', 'Rain', 'steady rain on a window'], ['pink', 'Pink noise', 'softer than white noise']]

// ——— one audio engine for the whole app ———
const E = { audio: null, ctx: null, node: null, gain: null, src: null, vol: .6, listeners: new Set() }
const emit = () => E.listeners.forEach(f => f())

function noiseBuffer(ctx, kind) {
  const len = ctx.sampleRate * 4, buf = ctx.createBuffer(2, len, ctx.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch); let last = 0, b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1
      if (kind === 'brown') { last = (last + .02 * w) / 1.02; d[i] = last * 3.2 }
      else {
        b0 = .99886 * b0 + w * .0555179; b1 = .99332 * b1 + w * .0750759; b2 = .969 * b2 + w * .153852; b3 = .8665 * b3 + w * .3104856
        b4 = .55 * b4 + w * .5329522; b5 = -.7616 * b5 - w * .016898; d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * .5362) * .11; b6 = w * .115926
        if (kind === 'rain' && Math.random() < .0009) d[i] += (Math.random() - .5) * .9   // droplets
      }
    }
    // crossfade the ends so the loop has no click
    const f = 2000; for (let i = 0; i < f; i++) { const t = i / f; d[i] = d[i] * t + d[len - f + i] * (1 - t) }
  }
  return buf
}

function stop() {
  if (E.audio) { const a = E.audio; E.audio = null; a.pause(); a.removeAttribute('src'); a.load() }
  if (E.node) { try { E.node.stop() } catch { /* already stopped */ } E.node.disconnect(); E.node = null }
  E.src = null; emit()
}

function play(src) {
  stop(); E.src = src
  E.note = ''
  if (src.startsWith('radio:')) { startRadio(src.slice(6), 0); return }
  if (src.startsWith('noise:')) {
    const C = E.ctx ||= new (window.AudioContext || window.webkitAudioContext)()
    C.resume?.()
    E.gain ||= (() => { const g = C.createGain(); g.connect(C.destination); return g })()
    E.gain.gain.value = E.vol * .5
    const n = C.createBufferSource(); n.buffer = noiseBuffer(C, src.slice(6)); n.loop = true
    if (src === 'noise:rain') { const lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600; n.connect(lp); lp.connect(E.gain) } else n.connect(E.gain)
    n.start(); E.node = n; E.err = ''
  }
  emit()
}

// radio: several mirrors and a lighter AAC stream; if the sound keeps stalling we hop to the next one by ourselves
const STREAMS = id => [`https://ice1.somafm.com/${id}-128-aac`, `https://ice2.somafm.com/${id}-128-aac`, `https://ice4.somafm.com/${id}-64-aac`, `https://ice6.somafm.com/${id}-64-aac`, `https://ice2.somafm.com/${id}-32-aac`, `https://ice1.somafm.com/${id}-128-mp3`]
function startRadio(id, n) {
  const list = STREAMS(id), url = list[n % list.length], src = 'radio:' + id
  if (E.audio) { E.audio.pause(); E.audio.src = '' }
  const a = new Audio(); a.preload = 'auto'; a.volume = E.vol; a.src = url
  E.audio = a; E.src = src; E.err = ''; E.tries = n
  let stallT = 0, stalls = 0
  const hop = why => { if (E.audio !== a) return; clearTimeout(stallT)
    if (n + 1 >= list.length * 2) { E.err = 'The radio keeps cutting out — your connection may be too slow right now. Try Sounds, they work offline.'; stop(); return }
    E.note = why; startRadio(id, n + 1); emit() }
  a.addEventListener('waiting', () => { stalls++; clearTimeout(stallT); stallT = setTimeout(() => hop('slow'), stalls > 2 ? 1500 : 5000) })
  a.addEventListener('playing', () => { clearTimeout(stallT); if (E.audio === a) { E.note = ''; emit() } })
  a.addEventListener('stalled', () => { clearTimeout(stallT); stallT = setTimeout(() => hop('stalled'), 6000) })
  a.addEventListener('error', () => hop('error'))
  a.play().catch(err => { if (E.audio !== a) return; if (err?.name === 'NotAllowedError') { E.err = 'Tap play again to start the sound.'; stop() } else hop('error') })
  emit()
}

function setVol(v) { E.vol = v; if (E.audio) E.audio.volume = v; if (E.gain) E.gain.gain.value = v * .5; emit() }

function useEngine() { const [, f] = useState(0); useEffect(() => { const h = () => f(x => x + 1); E.listeners.add(h); return () => E.listeners.delete(h) }, []); return E }

// Spotify: any track / album / playlist / episode / show link; plays in full when you're signed in to Spotify in this browser
const SPOTIFY = [['playlist/37i9dQZF1DWZeKCadgRdKQ', 'Deep Focus', 'Spotify · ambient for concentration'], ['playlist/37i9dQZF1DWWQRwui0ExPn', 'Lofi Beats', 'Spotify · chill beats'], ['playlist/37i9dQZF1DX4sWSpwq3LiO', 'Peaceful Piano', 'Spotify · calm piano']]
const spId = u => { const m = String(u || '').match(/spotify(?:\.com\/(?:intl-\w+\/)?|:)(track|album|playlist|episode|show|artist)[/:]([A-Za-z0-9]{22})/); return m ? m[1] + '/' + m[2] : null }
// Yandex Music and Apple Music: paste a link to a track, album or playlist — it opens in their own player in the corner
function otherEmbed(u) {
  u = String(u || '').trim()
  let m = u.match(/music\.yandex\.\w+\/album\/(\d+)\/track\/(\d+)/); if (m) return { kind: 'Yandex Music', src: `https://music.yandex.ru/iframe/#track/${m[2]}/${m[1]}`, h: 100 }
  m = u.match(/music\.yandex\.\w+\/album\/(\d+)/); if (m) return { kind: 'Yandex Music', src: `https://music.yandex.ru/iframe/#album/${m[1]}`, h: 360 }
  m = u.match(/music\.yandex\.\w+\/users\/([^/]+)\/playlists\/(\d+)/); if (m) return { kind: 'Yandex Music', src: `https://music.yandex.ru/iframe/#playlist/${m[1]}/${m[2]}`, h: 360 }
  m = u.match(/music\.yandex\.\w+\/playlists\/([\w.-]+)/); if (m) return { kind: 'Yandex Music', src: `https://music.yandex.ru/iframe/playlist/${m[1]}`, h: 360 }
  m = u.match(/^https?:\/\/(?:embed\.)?music\.apple\.com\/(.+)$/); if (m) return { kind: 'Apple Music', src: `https://embed.music.apple.com/${m[1]}`, h: /[?&]i=/.test(u) || /\/song\//.test(u) ? 175 : 450 }
  return null
}
const ytId = u => (String(u || '').match(/(?:youtu\.be\/|v=|\/embed\/|\/live\/|\/shorts\/)([\w-]{11})/) || [])[1]
const ytList = u => (String(u || '').match(/[?&]list=([\w-]+)/) || [])[1]

export default function Music({ settings, setSettings }) {
  const M = settings.music || {}, e = useEngine(), [open, setOpen] = useState(false), [yt, setYt] = useState(false), [link, setLink] = useState(M.yt || ''), [sp, setSp] = useState(null), [spLink, setSpLink] = useState(M.sp || ''), [ot, setOt] = useState(null), [otLink, setOtLink] = useState(M.other || '')
  const box = useRef()
  useEffect(() => { if (M.vol != null && !e.src) setVol(M.vol) }, [])  // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!open) return; const h = ev => { if (box.current && !box.current.contains(ev.target)) setOpen(false) }; const k = ev => ev.key === 'Escape' && setOpen(false)
    addEventListener('pointerdown', h); addEventListener('keydown', k); return () => { removeEventListener('pointerdown', h); removeEventListener('keydown', k) } }, [open])
  const save = patch => setSettings(s => ({ ...s, music: { ...(s.music || {}), ...patch } }))
  const pick = src => { setYt(false); setSp(null); setOt(null); if (e.src === src) return stop(); play(src); save({ last: src }) }
  const playing = !!e.src || yt || !!sp || !!ot
  const playSp = id => { stop(); setYt(false); setOt(null); setSp(id); save({ last: 'sp:' + id }) }
  const playOt = url => { const x = otherEmbed(url); if (!x) return; stop(); setYt(false); setSp(null); setOt(x); save({ other: url, last: 'ot' }) }
  const id = ytId(M.yt), list = ytList(M.yt)
  const toggleMain = () => { if (playing) { stop(); setYt(false); setSp(null); setOt(null) } else if (M.last === 'ot' && otherEmbed(M.other)) setOt(otherEmbed(M.other)); else if (M.last === 'yt' && id) { stop(); setYt(true) } else if (M.last?.startsWith('sp:')) setSp(M.last.slice(3)); else play(M.last || 'radio:groovesalad') }
  const nowName = ot ? ot.kind : sp ? 'Spotify' : yt ? 'YouTube' : e.src?.startsWith('radio:') ? RADIO.find(r => 'radio:' + r[0] === e.src)?.[1] : NOISE.find(n => 'noise:' + n[0] === e.src)?.[1]

  return <div className={'mus' + (open ? ' open' : '') + (playing ? ' on' : '')} ref={box}>
    {open && <div className="mus-panel" role="dialog" aria-label="Focus music">
      <div className="mus-top"><b>Focus music</b><span>Keeps playing on every page</span></div>
      <div className="mus-lab">Live radio</div>
      {RADIO.map(([k, l, d]) => <button key={k} className={'mus-row' + (e.src === 'radio:' + k ? ' on' : '')} onClick={() => pick('radio:' + k)}><i className="mus-eq" /><span><b>{l}</b><small>{d}</small></span></button>)}
      <div className="mus-lab">Sounds · work offline</div>
      {NOISE.map(([k, l, d]) => <button key={k} className={'mus-row' + (e.src === 'noise:' + k ? ' on' : '')} onClick={() => pick('noise:' + k)}><i className="mus-eq" /><span><b>{l}</b><small>{d}</small></span></button>)}
      <div className="mus-lab">Spotify</div>
      {SPOTIFY.map(([k, l, d]) => <button key={k} className={'mus-row' + (sp === k ? ' on' : '')} onClick={() => sp === k ? setSp(null) : playSp(k)}><i className="mus-eq" /><span><b>{l}</b><small>{d}</small></span></button>)}
      <form className="mus-yt" onSubmit={ev => { ev.preventDefault(); const k = spId(spLink); if (!k) return; save({ sp: spLink }); playSp(k) }}>
        <input className="inp" placeholder="Paste a Spotify link" value={spLink} onChange={ev => setSpLink(ev.target.value)} aria-label="Spotify link" />
        <button className="btn sm">Play</button>
      </form>
      {spLink && !spId(spLink) && <div className="note neg">That doesn’t look like a Spotify link.</div>}
      <div className="note">Full tracks play if you’re signed in to Spotify in this browser, otherwise 30-second previews.</div>
      <div className="mus-lab">Yandex Music · Apple Music</div>
      <form className="mus-yt" onSubmit={ev => { ev.preventDefault(); playOt(otLink) }}>
        <input className="inp" placeholder="Paste a Yandex or Apple Music link" value={otLink} onChange={ev => setOtLink(ev.target.value)} aria-label="Yandex or Apple Music link" />
        <button className="btn sm">Play</button>
      </form>
      {otLink && !otherEmbed(otLink) && <div className="note neg">Paste a link to a track, album or playlist from music.yandex or music.apple.com.</div>}
      <div className="note">Signed in to Yandex Plus or Apple Music in this browser — full tracks; otherwise previews.</div>
      <div className="mus-lab">Your YouTube</div>
      <form className="mus-yt" onSubmit={ev => { ev.preventDefault(); if (!ytId(link)) return; save({ yt: link, last: 'yt' }); stop(); setSp(null); setOt(null); setYt(true) }}>
        <input className="inp" placeholder="Paste a YouTube link" value={link} onChange={ev => setLink(ev.target.value)} aria-label="YouTube link" />
        <button className="btn sm">Play</button>
      </form>
      {link && !ytId(link) && <div className="note neg">That doesn’t look like a YouTube video link.</div>}
      {!yt && !sp && !ot && <div className="mus-vol"><span>Volume</span><input type="range" min="0" max="100" value={Math.round(e.vol * 100)} onChange={ev => { setVol(+ev.target.value / 100); save({ vol: +ev.target.value / 100 }) }} aria-label="Volume" /></div>}
      {e.err && <div className="note neg">{e.err}</div>}
      {e.src?.startsWith('radio:') && e.note && <div className="note">Connection is slow — switched to a lighter stream.</div>}
      <div className="note">Radio by SomaFM — free and listener-supported.</div>
    </div>}
    {yt && id && <div className="mus-video"><iframe title="YouTube player" src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&loop=1${list ? '&list=' + list : '&playlist=' + id}`} allow="autoplay; encrypted-media" />
      <button className="mus-x" aria-label="Stop YouTube" onClick={() => setYt(false)}>×</button></div>}
    {ot && <div className="mus-video mus-sp" style={{ height: ot.h }}><iframe title={ot.kind + ' player'} src={ot.src} allow="autoplay *; encrypted-media *; clipboard-write" sandbox="allow-forms allow-popups allow-same-origin allow-scripts allow-storage-access-by-user-activation allow-top-navigation-by-user-activation" />
      <button className="mus-x" aria-label={'Close ' + ot.kind} onClick={() => setOt(null)}>×</button></div>}
    {sp && <div className="mus-video mus-sp"><iframe title="Spotify player" src={`https://open.spotify.com/embed/${sp}?utm_source=generator&theme=0`} allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy" />
      <button className="mus-x" aria-label="Close Spotify" onClick={() => setSp(null)}>×</button></div>}
    <div className="mus-bar">
      <button className="mus-play" onClick={toggleMain} aria-label={playing ? 'Stop music' : 'Play focus music'}>{playing ? <span className="mus-bars"><i /><i /><i /></span> : <svg viewBox="0 0 24 24" width="16" height="16"><path d="M9 18V6l10-2v12M9 18a3 3 0 1 1-3-3 3 3 0 0 1 3 3Zm10-2a3 3 0 1 1-3-3 3 3 0 0 1 3 3Z" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>}</button>
      {playing && <span className="mus-now">{nowName}</span>}
      <button className="mus-more" onClick={() => setOpen(o => !o)} aria-label="Choose music" aria-expanded={open}>{open ? '×' : '⋯'}</button>
    </div>
  </div>
}
