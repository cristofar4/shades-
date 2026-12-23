import { gsap, $, $$, calm, touch, clamp, visible } from '../lib/motion.js'
import { WORN } from '../data/worn.js'
import { byId, money } from '../data/products.js'
import { play } from '../lib/sound.js'

/* A big wheel of photographs that only ever shows its top. Scroll, drag, flick, arrow or click it round. */
export function initWorn({ quick }) {
  const sec = $('#worn'), wheel = $('#wheel'), ul = $('ul', wheel), cap = $('.wheel__cap', sec), n = WORN.length
  ul.innerHTML = WORN.map((w, i) => `<li data-i="${i}"><button type="button" aria-label="${w.alt}. ${byId(w.is).name} in ${w.tint.toLowerCase()}"><img src="./img/w-${w.id}.webp" alt="" loading="lazy" width="660" height="880" draggable="false"><span class="bubble" style="left:${w.tag[0]}%;top:${w.tag[1]}%"><b>${byId(w.is).name}</b> in ${w.tint.toLowerCase()}</span></button></li>`).join('')
  const li = $$('li', ul)
  let W = 0, cw = 0, R = 0, step = 0, a = 0, v = 0, goal = null, drag = null, live = false, mid = -1, base = 0
  function size() {
    W = wheel.clientWidth; cw = W < 700 ? W * .6 : clamp(W * .235, 230, 380); R = W < 700 ? W * 2.1 : W * 1.02; step = 2 * Math.atan(cw * .565 / R)
    ul.style.setProperty('--cw', cw + 'px'); wheel.style.height = cw * 4 / 3 + (R - Math.sqrt(R * R - (Math.min(W, 1500) * .36) ** 2)) + 40 + 'px'; put(true)
  }
  const wrap = (x, m) => ((x + m / 2) % m + m) % m - m / 2
  function put(force) {
    const full = n * step
    li.forEach((el, i) => {
      const t = wrap(i * step + a, full), x = W / 2 + Math.sin(t) * R, y = R - Math.cos(t) * R, far = Math.abs(t) > step * 3.2 && !el.contains(document.activeElement)   // hiding a focused photo would drop the keyboard user
      if (el.hidden !== far) el.hidden = far
      if (!far || force) { el.style.transform = `translate(${(x - cw / 2).toFixed(1)}px, ${(y + 24).toFixed(1)}px) rotate(${t.toFixed(4)}rad)`; el.style.zIndex = 50 - Math.round(Math.abs(t / step) * 4) }
    })
    const m = ((Math.round(-a / step) % n) + n) % n
    if (m !== mid) {
      if (mid >= 0 && live && (drag || goal !== null)) play('tap')
      mid = m; const p = byId(WORN[m].is)
      li.forEach((el, i) => { el.classList.toggle('mid', i === m); $('button', el).tabIndex = i === m ? 0 : -1 })
      cap.innerHTML = `Looks like the <b>${p.name}</b>, ${money(p.price)}`
    }
  }
  const snapTo = i => { const full = n * step, t = -i * step, d = wrap(t - a, full); goal = a + d }
  let sy = scrollY
  function tick(_, dt) {
    if (!live) { sy = scrollY; return }
    const f = Math.min(3, dt / 16.7), ds = scrollY - sy; sy = scrollY
    if (drag) return
    if (goal !== null) { a += (goal - a) * (1 - Math.pow(.86, f)); if (Math.abs(goal - a) < .0004) { a = goal; goal = null } }
    else if (Math.abs(v) > .00002) { a += v * f; v *= Math.pow(.94, f); if (Math.abs(v) < .0006) { v = 0; snapTo(((Math.round(-a / step) % n) + n) % n) } }
    else if (!calm && ds) { a -= ds * .00042; base = 1 }
    else if (base) { base = 0; snapTo(((Math.round(-a / step) % n) + n) % n) }
    else return
    put()
  }
  let moved = 0
  wheel.addEventListener('pointerdown', e => { if (e.button) return; drag = { x: e.clientX, t: e.timeStamp }; goal = null; v = 0; moved = 0 })
  addEventListener('pointermove', e => {
    if (!drag) return
    const dx = e.clientX - drag.x, dt = Math.max(1, e.timeStamp - drag.t); moved += Math.abs(dx)
    if (moved > 6 && !wheel.classList.contains('drag')) { wheel.classList.add('drag') }
    a += dx / R; v = v * .6 + dx / R / dt * 16.7 * .4; drag = { x: e.clientX, t: e.timeStamp }; put()
  }, { passive: true })
  const up = () => { if (!drag) return; drag = null; wheel.classList.remove('drag'); if (calm || Math.abs(v) < .0006) { v = 0; snapTo(((Math.round(-a / step) % n) + n) % n) } }
  addEventListener('pointerup', up); addEventListener('pointercancel', up)
  wheel.addEventListener('click', e => {
    const el = e.target.closest('li'); if (!el || moved > 6) { moved = 0; return }
    const i = +el.dataset.i; if (i === mid) quick(WORN[i].is, el); else { snapTo(i); v = 0 }
  })
  const nudge = k => { v = 0; snapTo((mid + k + n) % n); if (calm) { a = goal; goal = null; put() } }
  sec.addEventListener('click', e => { const b = e.target.closest('[data-step]'); if (b) nudge(+b.dataset.step) })
  wheel.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); nudge(e.key === 'ArrowRight' ? 1 : -1); $('button', li[mid]).focus({ preventScroll: true }) } })
  size(); addEventListener('resize', size)
  visible(sec, x => { live = x; sy = scrollY }, '10% 0px'); gsap.ticker.add(tick)
  if (!calm) {
    // dealt like a hand of cards the first time you get here
    const io = new IntersectionObserver(es => {
      if (!es[0].isIntersecting) return
      io.disconnect(); const o = { a: a + step * 3.4 }, to = a; a = o.a; put()
      gsap.to(o, { a: to, duration: 1.5, ease: 'settle', onUpdate: () => { if (!drag && goal === null) { a = o.a; put() } } })
      gsap.from($$('.bubble', ul), { scale: 0, duration: .7, delay: .7, stagger: .03, ease: 'back.out(2)', clearProps: 'transform' })
    }, { threshold: .25 }); io.observe(wheel)
  }
  void touch
}
