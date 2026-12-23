import { gsap, $, $$, calm, touch, clamp, lerp, span, smooth, near, visible } from '../lib/motion.js'
import { reel } from '../lib/reel.js'
import { play } from '../lib/sound.js'

export function initCase() {
  const sec = $('#case'), pin = $('.case__pin', sec), film = reel($('.case__cv', sec)), loose = $$('.case__loose', sec), txt = $('.case__txt', sec)
  near(sec, film.load, '120% 0px')
  const D = [[-.3, -.5, -24], [1, -.7, 18], [.9, .9, -14]]
  let last = -1, live = false, was = 0
  function tick() {
    if (!live) return
    const b = sec.getBoundingClientRect(), H = pin.offsetHeight, run = Math.max(1, b.height - H), t = clamp(-b.top / run), pre = clamp((H - b.top) / H), v = t + pre
    if (Math.abs(v - last) < .0004) return
    last = v
    const o = span(t, .06, .62); film.draw(smooth(o))
    if (o > .1 && was <= .1) play('open'); was = o
    loose.forEach((el, i) => { const k = 1 - smooth(span(v, .35, 1.12)), out = smooth(span(t, .6, 1)) * .25; el.style.transform = `translate(${(D[i][0] * (k * 46 + out * 30)).toFixed(2)}vw, ${(D[i][1] * (k * 30 - t * 10)).toFixed(2)}vh) rotate(${(D[i][2] * (k * 2.4 + 1) + t * 10 * D[i][0]).toFixed(2)}deg)` })
    const q = smooth(span(t, .42, .7)); txt.style.opacity = lerp(0, 1, q).toFixed(3); txt.style.transform = `translateY(${((1 - q) * 34).toFixed(1)}px)`
  }
  if (calm) { sec.classList.add('is-still'); film.draw(1); return }
  visible(sec, v => { live = v; last = -1 }, '10% 0px'); gsap.ticker.add(tick)
}

export function initFoot() {
  const f = $('.foot'), form = $('#join'), msg = $('.join__msg', f), input = $('input', form)
  form.addEventListener('submit', e => {
    e.preventDefault()
    const ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(input.value.trim())
    input.setAttribute('aria-invalid', !ok)
    msg.textContent = ok ? 'Noted. This is a demo shop, so nothing was sent or saved.' : 'That address is missing something. It should look like you@somewhere.sunny'
    if (ok) { form.reset(); play('bell') } else { input.focus(); if (!calm) gsap.fromTo($('.join__row', form), { x: -9 }, { x: 0, duration: .7, ease: 'elastic.out(1.4, .25)' }) }
  })
  if (calm) return
  // the name stretches toward whoever is looking at it
  const L = $$('.foot__big span', f), w = L.map(() => ({ v: 0, t: 0 })); let live = false
  visible(f, v => { live = v })
  if (!touch) f.addEventListener('pointermove', e => { L.forEach((l, i) => { const b = l.getBoundingClientRect(), d = Math.hypot(e.clientX - b.left - b.width / 2, (e.clientY - b.top - b.height / 2) * .6); w[i].t = clamp(1 - d / (innerWidth * .3)) }) })
  f.addEventListener('pointerleave', () => w.forEach(o => { o.t = 0 }))
  gsap.ticker.add(t => {
    if (!live) return
    let push = 0, still = true
    w.forEach((o, i) => { const goal = touch ? Math.max(0, Math.sin(t * 1.1 - i * .75)) * .8 : o.t, d = goal - o.v; if (Math.abs(d) > .002) { o.v += d * .12; still = false } push += o.v })
    if (still) return
    // what one letter gains the others give up, so the word always fills the same line
    L.forEach((l, i) => { l.style.fontVariationSettings = `"wdth" ${clamp(97 + 30 * w[i].v - 7 * push, 75, 125).toFixed(1)}, "wght" ${(900 - 160 * w[i].v).toFixed(0)}` })
  })
  gsap.from(L, { yPercent: 105, duration: 1.1, stagger: .07, ease: 'settle', scrollTrigger: { trigger: '.foot__big', start: 'top 96%' } })
}
