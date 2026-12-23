import { gsap, $, calm, hold } from '../lib/motion.js'
import { PRODUCTS, byId, money } from '../data/products.js'
import { play } from '../lib/sound.js'

/* A closer look: the tile you clicked floods the screen with its colour. */
export function initQuick({ add }) {
  const d = $('#quick'), inn = $('.quick__in', d), pic = $('.quick__pic img', d), mini = $('.quick__mini img', d), word = $('.quick__word span', d)
  let i = 0, from = null, busy = false
  d.tabIndex = -1
  const fit = () => { word.style.transform = ''; const w = word.offsetWidth, box = inn.clientWidth; word.style.transform = `scale(${Math.min(3, box * .96 / w).toFixed(4)})` }

  function fill(p) {
    d.style.setProperty('--ground', p.ground); d.style.setProperty('--on', p.ink)
    word.textContent = p.word; pic.src = `./img/p-${p.id}.webp`; pic.alt = `${p.name}, ${p.kind.toLowerCase()} shades`; mini.src = `./img/s-${p.id}.webp`; mini.alt = `The ${p.name} photographed on location`
    $('#q-name').textContent = p.name; $('.quick__price', d).textContent = money(p.price); $('.quick__kind', d).textContent = p.kind; $('.quick__blurb', d).textContent = p.blurb
    pic.parentNode.classList.toggle('tall', !!p.tall)
    fit()
  }
  function step(k) {
    if (busy) return
    i = (i + k + PRODUCTS.length) % PRODUCTS.length; const p = PRODUCTS[i]; play('tap')
    if (calm) return fill(p)
    busy = true; inn.classList.add('is-step')
    const card = $('.quick__card', d).children, W = innerWidth
    gsap.timeline({ onComplete: () => { busy = false } })
      .to(pic, { x: -k * W * .75, rotation: -k * 26, duration: .34, ease: 'power2.in' }, 0)
      .to(word, { opacity: 0, duration: .2 }, .08).to(card, { opacity: 0, y: -10, duration: .18, stagger: .02 }, 0)
      .add(() => fill(p), .35)
      .fromTo(pic, { x: k * W * .75, rotation: k * 26 }, { x: 0, rotation: 0, duration: .8, ease: 'settle', immediateRender: false }, .37)
      .to(word, { opacity: 1, duration: .4 }, .45).fromTo(card, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: .5, stagger: .04, ease: 'settle', immediateRender: false }, .5)
  }
  function open(id, el) {
    i = PRODUCTS.indexOf(byId(id)); from = el; busy = false; inn.classList.remove('is-step')
    d.showModal(); d.focus({ preventScroll: true }); hold(true); fill(PRODUCTS[i]); play('open')
    if (calm) return
    const b = el?.getBoundingClientRect?.() || { left: innerWidth / 2, top: innerHeight / 2, right: innerWidth / 2, bottom: innerHeight / 2 }
    const c = v => Math.max(0, v).toFixed(0) + 'px'
    gsap.fromTo(inn, { clipPath: `inset(${c(b.top)} ${c(innerWidth - b.right)} ${c(innerHeight - b.bottom)} ${c(b.left)} round 40px)` }, { clipPath: 'inset(0px 0px 0px 0px round 0px)', duration: .8, ease: 'pour', clearProps: 'clipPath' })
    gsap.fromTo(pic, { scale: .55, rotation: -10 }, { scale: 1, rotation: 0, duration: 1.1, ease: 'settle', delay: .12 })
    gsap.fromTo(word, { opacity: 0 }, { opacity: 1, duration: .6, delay: .35 })
    gsap.fromTo($('.quick__card', d), { yPercent: 30, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .8, delay: .4, ease: 'settle', clearProps: 'all' })
    gsap.fromTo([...d.querySelectorAll('.round')], { scale: 0 }, { scale: 1, duration: .6, delay: .5, stagger: .06, ease: 'back.out(1.8)', clearProps: 'transform' })
  }
  function close() {
    if (!d.open) return
    const done = () => { d.close(); hold(false); gsap.set([inn, pic], { clearProps: 'all' }); from?.querySelector?.('.tile__open')?.focus({ preventScroll: true }); busy = false }
    play('shut')
    if (calm) return done()
    const b = from?.getBoundingClientRect?.(), on = b && b.bottom > 0 && b.top < innerHeight && b.width
    const c = v => Math.max(0, v).toFixed(0) + 'px'
    gsap.killTweensOf([inn, pic])
    gsap.to(inn, { clipPath: on ? `inset(${c(b.top)} ${c(innerWidth - b.right)} ${c(innerHeight - b.bottom)} ${c(b.left)} round 40px)` : 'inset(50% 50% 50% 50% round 40px)', duration: .5, ease: 'pour', startAt: { clipPath: 'inset(0px 0px 0px 0px round 0px)' }, onComplete: done })
  }
  d.addEventListener('cancel', e => { e.preventDefault(); close() })
  d.addEventListener('keydown', e => { if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1) })
  d.addEventListener('click', e => { const q = e.target.closest('[data-q]'); if (q) step(+q.dataset.q); else if (e.target.closest('.quick__x')) close(); else if (e.target.closest('.quick__add')) add(PRODUCTS[i].id, pic) })
  let sx = null
  $('.quick__pic', d).addEventListener('pointerdown', e => { sx = e.clientX })
  d.addEventListener('pointerup', e => { if (sx !== null && Math.abs(e.clientX - sx) > 60) step(e.clientX < sx ? 1 : -1); sx = null })
  addEventListener('resize', () => { if (d.open) fit() })
  return open
}
