import { gsap, $, $$, calm, hold, clamp } from '../lib/motion.js'
import { PRODUCTS, byId, money } from '../data/products.js'
import * as store from '../store.js'
import { bagSpot, nod } from '../nav.js'
import { play } from '../lib/sound.js'
import { reel } from '../lib/reel.js'

/* The bag is a glasses case. Opening the drawer opens the case. */
export function initBag() {
  const d = $('#bag'), inn = $('.bag__in', d), list = $('.bag__list', d), cv = $('.bag__cv', d), toast = $('.toast')
  const film = reel(cv)
  let shut = null

  const row = p => `<li data-id="${p.id}"><span class="bag__pic" style="--ground:${p.ground}"><img src="./img/p-${p.id}.webp" alt="" width="860" height="860"></span><div><h3>${p.name}</h3><p>${p.kind}</p>
    <div class="qty"><button type="button" data-d="-1" aria-label="One less ${p.name}"><svg class="ic"><use href="#i-minus"/></svg></button><output></output><button type="button" data-d="1" aria-label="One more ${p.name}"><svg class="ic"><use href="#i-plus"/></svg></button></div></div><b class="bag__cost"></b></li>`
  function render() {
    const bag = store.get('bag'), items = PRODUCTS.filter(p => bag[p.id])
    for (const li of $$('li', list)) if (!bag[li.dataset.id]) { li.inert = true; delete li.dataset.id; calm || !d.open ? li.remove() : gsap.to(li, { x: 80, autoAlpha: 0, height: 0, paddingBlock: 0, duration: .4, ease: 'power3.inOut', onComplete: () => li.remove() }) }
    for (const p of items) {
      let li = $(`li[data-id="${p.id}"]`, list)
      if (!li) { list.insertAdjacentHTML('beforeend', row(p)); li = list.lastElementChild; if (d.open && !calm) gsap.from(li, { y: 30, autoAlpha: 0, duration: .5, ease: 'settle' }) }
      $('output', li).textContent = bag[p.id]; $('.bag__cost', li).textContent = money(bag[p.id] * p.price)
    }
    d.classList.toggle('is-empty', !items.length)
    $('.bag__sum b', d).textContent = money(store.total()); $('.bag__msg', d).textContent = ''
  }
  store.on('bag', render, true)

  function open() {
    if (d.open) return
    clearTimeout(shut); render(); d.showModal(); hold(true); film.load()
    if (calm) { film.draw(1); return }
    play('open')
    gsap.fromTo(inn, { xPercent: 104 }, { xPercent: 0, duration: .85, ease: 'settle', clearProps: 'transform' })
    film.at = 0
    gsap.fromTo(film, { at: 0 }, { at: 1, duration: 1.25, delay: .22, ease: 'power2.inOut', onUpdate: () => film.draw(film.at) })
    gsap.fromTo([$('h2', d), ...$$('li, .bag__none > *, .bag__sum > *', d)], { y: 44, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .7, stagger: .05, delay: .34, ease: 'settle', clearProps: 'all' })
  }
  function close(then) {
    if (!d.open) return then?.()
    const done = () => { d.close(); hold(false); gsap.set(inn, { clearProps: 'all' }); then?.() }
    if (calm) return done()
    gsap.killTweensOf(film); gsap.killTweensOf(inn)
    gsap.to(film, { at: 0, duration: .42, ease: 'power2.in', onUpdate: () => film.draw(film.at) })
    gsap.to(inn, { xPercent: 104, duration: .5, delay: .16, ease: 'pour', onStart: () => play('shut'), onComplete: done })
  }
  d.addEventListener('cancel', e => { e.preventDefault(); close() })
  d.addEventListener('click', e => {
    if (e.target === d || e.target.closest('.bag__x')) return close()
    const q = e.target.closest('[data-d]'); if (q) { store.put(q.closest('li').dataset.id, +q.dataset.d); play('tap') }
    if (e.target.closest('.bag__pay')) { $('.bag__msg', d).textContent = 'This is a demo shop, so this is as far as it goes. Nothing was charged or sent.'; nod(); play('bell') }
  })

  let tt
  const say = m => { toast.textContent = m; toast.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('on'), 2200) }

  /** Throws a pair across the page and into the bag on the arm of the navbar. */
  function add(id, el) {
    const p = byId(id), n = (store.get('bag')[id] || 0)
    if (n >= 9) return say(`Nine ${p.name}s is plenty.`)
    play('pop')
    const img = el?.tagName === 'IMG' ? el : el?.closest?.('.now')?.querySelector('.js-img')
    const inDialog = $('#quick').open
    const land = () => { store.put(id); nod(1.6); say(`${p.name} is in your bag`) }
    if (calm || !img) return land()
    const b = img.getBoundingClientRect(), s = bagSpot(), f = document.createElement('img')
    f.src = img.currentSrc || img.src; f.alt = ''; f.className = 'flyer'
    const w = clamp(b.width, 90, 420)
    Object.assign(f.style, { width: w + 'px', left: b.left + b.width / 2 - w / 2 + 'px', top: b.top + b.height / 2 - w / 2 + 'px' });
    (inDialog ? $('#quick') : document.body).append(f)
    const x = s.x - b.left - b.width / 2, y = s.y - b.top - b.height / 2
    gsap.timeline({ onComplete() { f.remove(); land() } })
      .to(f, { x, duration: .78, ease: 'power2.in' }, 0)
      .to(f, { y: Math.min(y, 0) - 60, duration: .46, ease: 'power2.out' }, 0).to(f, { y, duration: .32, ease: 'power2.in' }, .46)
      .to(f, { scale: 26 / w, rotation: gsap.utils.random([-1, 1]) * 200, duration: .78, ease: 'power1.in' }, 0)
  }
  return { open, close, add }
}
