/* Little interface sounds, made on the spot. Silent until someone turns them on. */
let ctx = null, on = false, out
export const soundOn = () => on
export function setSound(v) {
  on = v
  if (!v) return
  try {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)()
    if (!out) { out = ctx.createGain(); out.gain.value = .5; out.connect(ctx.destination) }
    ctx.resume()
  } catch { on = false }
}
function blip(f0, f1, dur, vol = .16, type = 'sine', at = 0) {
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain()
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur)
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + dur)
  o.connect(g).connect(out); o.start(t); o.stop(t + dur + .02)
}
function click(vol = .2, freq = 2600, at = 0) {
  const t = ctx.currentTime + at, n = ctx.sampleRate * .03 | 0, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0)
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 6
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain()
  s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 1.4; g.gain.value = vol
  s.connect(f).connect(g).connect(out); s.start(t)
}
const S = {
  tap: () => click(.32, 2400),
  pop: () => { blip(320, 760, .09, .14); click(.12, 3200) },
  drop: () => { blip(620, 210, .16, .15); blip(300, 640, .1, .07, 'sine', .1) },
  bell: () => { blip(1318, 1310, .7, .11); blip(1976, 1970, .5, .06, 'sine', .04); blip(2637, 2630, .4, .03, 'sine', .08) },
  open: () => { click(.4, 1500); blip(140, 260, .18, .12, 'triangle', .02) },
  shut: () => { blip(260, 120, .12, .12, 'triangle'); click(.5, 1200, .1) },
  hinge: () => { click(.3, 3400); click(.24, 2700, .07) }
}
export const play = k => { if (on && ctx) try { S[k]() } catch {} }
