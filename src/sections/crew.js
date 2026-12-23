import { gsap, $, $$, calm } from '../lib/motion.js'
import { meld, boxOf } from '../lib/meld.js'
import { byId } from '../data/products.js'
import { play } from '../lib/sound.js'

/* Four clay people, four face shapes. Flip a switch and the right frame lands on their nose. */
const CREW = [
  { id: 'round', face: 'Round face', rule: 'Wear corners.', is: 'porch', kind: 'sage', alt: 'A clay character with a round face' },
  { id: 'long', face: 'Long face', rule: 'Go big and tall.', is: 'cabana', kind: 'sage', alt: 'A clay character with a long face' },
  { id: 'square', face: 'Square jaw', rule: 'Wear circles.', is: 'parasol', kind: 'lilac', alt: 'A clay character with a square jaw' },
  { id: 'heart', face: 'Pointy chin', rule: 'Lift the corners.', is: 'palm', kind: 'lilac', alt: 'A clay character with a pointed chin' }
]

export function initCrew({ quick }) {
  const sec = $('#crew'), stage = $('#crew-stage'), art = {}, all = $('.all', sec)
  $$('.crew__art path', stage).forEach(p => { art[p.dataset.shape] = p })
  stage.insertAdjacentHTML('beforeend', CREW.map(c => `<article class="mate mate--${c.id}" data-id="${c.id}">
    <div class="mate__pic"><img class="squint" src="./img/crew-${c.id}-squint.webp" alt="${c.alt}, squinting" loading="lazy" width="680" height="777"><img class="cool" src="./img/crew-${c.id}-cool.webp" alt="" loading="lazy" width="680" height="777"><img class="specs" src="./img/crew-${c.id}-shades.webp" alt="" loading="lazy" width="680" height="777"></div>
    <div class="mate__txt"><h3>${c.face}</h3><p>${c.rule}</p></div>
    <button class="switch" type="button" role="switch" aria-checked="false" aria-label="Shades on, ${c.face.toLowerCase()}"><i></i></button>
    <button class="mate__go" type="button" data-quick="${c.is}" aria-label="See the ${byId(c.is).name}"><span>See </span>${byId(c.is).name}</button></article>`).join('')
    + '<i class="joint j1" data-m="sage"></i><i class="joint j2" data-m="lilac"></i>')

  const mates = $$('.mate', stage).map((el, i) => ({ el, c: CREW[i], on: false, dw: 0, dh: 0 })), joints = $$('.joint', stage).map(el => ({ el, k: 0 }))
  function draw() {
    const w = stage.offsetWidth, r = Math.min(56, w * .06)
    for (const kind of ['sage', 'lilac']) {
      const b = mates.filter(m => m.c.kind === kind).map(m => { const b = boxOf(m.el, stage); return { x: b.x - m.dw, y: b.y - m.dh, w: b.w + m.dw * 2, h: b.h + m.dh } })
      const j = joints[kind === 'sage' ? 0 : 1], q = boxOf(j.el, stage), g = j.k * 34
      b.push(q.w > q.h * 3 || innerWidth < 700 && q.w > q.h ? { x: q.x - g, y: q.y, w: q.w + g * 2, h: q.h } : { x: q.x, y: q.y - g, w: q.w, h: q.h + g * 2 })
      art[kind].setAttribute('d', meld(b, r, r * .62))
    }
  }
  let f = 0; const wet = () => { if (!f) f = requestAnimationFrame(() => { f = 0; draw() }) }

  function put(m, on, quiet, delay = 0) {
    if (m.on === on) return
    m.on = on
    const sw = $('.switch', m.el), a = $('.squint', m.el), b = $('.cool', m.el), s = $('.specs', m.el), d = calm ? 0 : 1
    sw.setAttribute('aria-checked', on); m.el.classList.toggle('on', on)
    gsap.killTweensOf([a, b, s, $('.mate__pic', m.el)]); gsap.killTweensOf(m, 'dw,dh')
    const tl = gsap.timeline({ delay: delay * d })
    if (on) {
      tl.set(s, { autoAlpha: 1 }, 0)
        .fromTo(s, { yPercent: -92, rotation: gsap.utils.random(-16, 16) }, { yPercent: 0, rotation: 0, duration: .5 * d, ease: 'power2.in' }, 0)
        .add(() => { if (!quiet) play('drop') }, .48 * d)
        .to(b, { opacity: 1, duration: .16 * d }, .44 * d)
        .to(s, { yPercent: -4.500, duration: .12 * d, ease: 'power2.out' }, .5 * d).to(s, { yPercent: 0, duration: .2 * d, ease: 'power2.in' }, .62 * d)
        .to($('.mate__pic', m.el), { scaleY: .965, scaleX: 1.02, duration: .1 * d, ease: 'power2.out' }, .5 * d).to($('.mate__pic', m.el), { scaleY: 1, scaleX: 1, duration: .9 * d, ease: 'elastic.out(1.2, .35)' }, .6 * d)
    } else {
      tl.to(s, { yPercent: -80, rotation: 14, duration: .36 * d, ease: 'power2.in' }, 0).to(s, { autoAlpha: 0, duration: .1 * d }, .27 * d).to(b, { opacity: 0, duration: .2 * d }, .06 * d)
      if (!quiet) play('tap')
    }
    if (!calm) {
      gsap.timeline({ delay: delay + (on ? .5 : 0), onUpdate: wet }).to(m, { dh: on ? -9 : 6, dw: on ? 5 : -3, duration: .1 }).to(m, { dh: 0, dw: 0, duration: 1, ease: 'elastic.out(1.2, .35)' })
      const j = joints[m.c.kind === 'sage' ? 0 : 1], k = mates.filter(x => x.c.kind === m.c.kind && x.on).length / 2
      gsap.to(j, { k, duration: 1.2, delay: delay + .4, ease: 'elastic.out(1, .5)', onUpdate: wet })
    }
    const full = mates.every(x => x.on); all.setAttribute('aria-pressed', full); $('span', all).textContent = full ? 'Shades off, everyone' : 'Shades on, everyone'
  }
  stage.addEventListener('click', e => {
    const m = mates.find(x => x.el.contains(e.target)); if (!m) return
    const q = e.target.closest('[data-quick]'); if (q) return quick(q.dataset.quick, m.el)
    if (e.target.closest('.switch, .mate__pic')) put(m, !m.on)
  })
  all.addEventListener('click', () => { const on = !mates.every(x => x.on); mates.forEach((m, i) => put(m, on, i > 0, i * .11)) })

  draw(); addEventListener('resize', wet); document.fonts?.ready.then(draw)
  if (!calm) {
    const io = new IntersectionObserver(es => {
      if (!es[0].isIntersecting) return; io.disconnect()
      gsap.fromTo($$('.mate__pic', stage), { yPercent: 70, clipPath: 'inset(-130% -20% 70% -20%)' }, { yPercent: 0, clipPath: 'inset(-130% -20% 0% -20%)', duration: 1.1, stagger: .09, ease: 'settle', clearProps: 'transform,clipPath' })
      setTimeout(() => { if (!mates.some(m => m.on)) put(mates[2], true, true) }, 1300)
    }, { threshold: .35 }); io.observe(stage)
  }
}
