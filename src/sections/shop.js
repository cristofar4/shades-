import { gsap, $, $$, calm, touch, clamp } from '../lib/motion.js'
import { Flip } from 'gsap/Flip'
import { meld } from '../lib/meld.js'
import { PRODUCTS, FILTERS, money } from '../data/products.js'
import * as store from '../store.js'
import { play } from '../lib/sound.js'

gsap.registerPlugin(Flip)

/** Decides which tiles are double width so that every row closes, whatever the filter leaves. */
export function rows(n, cols) {
  const cap = cols === 4 ? 2 : 1
  let wide = Math.round(n / (cols === 4 ? 3.2 : cols === 3 ? 4 : 6))
  while ((n + wide) % cols) wide++
  const r = (n + wide) / cols, base = Math.min(cap, Math.floor(wide / r)); let extra = wide - base * r
  const out = []
  for (let i = 0; i < r; i++) {
    const k = Math.min(cap, base + (i % Math.max(1, Math.round(r / Math.max(1, extra))) === 0 && extra > 0 ? (extra--, 1) : 0)), row = Array(cols - k * 2).fill(1)
    for (let j = 0; j < k; j++) (i + j) % 2 ? row.push(2) : row.unshift(2)
    out.push(...row)
  }
  return out.length === n ? out : Array(n).fill(1)
}
const seats = list => {
  const w = innerWidth, cols = w >= 1100 ? 4 : w >= 700 ? 3 : 2, slots = rows(list.length, cols), left = [...list]
  return slots.map(s => { let i = s === 2 ? left.findIndex(p => !p.tall) : 0; if (i < 0) i = 0; return { p: left.splice(i, 1)[0], s } })
}

export function initShop({ quick, add }) {
  const sec = $('#shop'), grid = $('#grid'), bar = $('.filters', sec), tiles = {}
  let filter = 'all'

  grid.innerHTML = PRODUCTS.map(p => `<li class="tile" data-id="${p.id}" style="--ground:${p.ground};--on:${p.ink}">
    <div class="tile__pour"><img class="tile__scene" data-src="./img/s-${p.id}.webp" alt="" draggable="false"><img class="tile__cut" src="./img/p-${p.id}.webp" alt="${p.name}, ${p.kind.toLowerCase()} shades" loading="lazy" width="860" height="860" draggable="false"></div>
    <button class="tile__open" type="button" aria-label="${p.name}, ${p.kind}, ${money(p.price)}. Take a closer look"><b>${p.name}</b><span>${p.kind}</span><em>${money(p.price)}</em></button>
    <button class="tile__add" type="button" aria-label="Add ${p.name} to your bag"><svg class="ic"><use href="#i-plus"/></svg><i></i></button></li>`).join('')
  $$('.tile', grid).forEach(el => { tiles[el.dataset.id] = { el, pour: $('.tile__pour', el), cut: $('.tile__cut', el), k: calm ? 1 : 0, n: 0, w: 0, h: 0 } })

  /* every tile is a small pool with a bay in its corner for the plus button */
  function shape(t) {
    const { w, h, k, n } = t; if (!w) return
    const bay = Math.min(66, w * .3) + n * 10, r = Math.min(40, w * .13)
    const ww = w * (.16 + .84 * clamp(k * 1.25)), hh = h * clamp(k * 1.05), x = (w - ww) / 2, y = h - hh
    const b = bay * clamp((k - .55) / .45)
    const d = k < .01 ? '' : b < 2 ? meld([{ x, y, w: ww, h: hh }], r, r) : meld([{ x, y, w: ww, h: hh - b }, { x, y, w: ww - b, h: hh }], r, r * .72)
    t.pour.style.clipPath = d ? `path("${d}")` : 'inset(50%)'
  }
  const measure = () => { for (const id in tiles) { const t = tiles[id]; t.w = t.el.offsetWidth; t.h = t.el.offsetHeight; shape(t) } }

  function arrange() {
    const list = PRODUCTS.filter(p => filter === 'all' || p.tags.includes(filter)), at = seats(list)
    PRODUCTS.forEach(p => { tiles[p.id].el.style.display = 'none' })
    at.forEach(({ p, s }, i) => { const e = tiles[p.id].el; e.style.display = ''; e.style.order = i; e.classList.toggle('wide', s === 2) })
    // reading and tab order follow what is on screen
    at.forEach(({ p }) => grid.append(tiles[p.id].el))
    measure()
  }

  bar.innerHTML = '<u aria-hidden="true"></u>' + FILTERS.map(f => `<button type="button" data-f="${f.id}" aria-pressed="${f.id === 'all'}">${f.name} <sup>${f.id === 'all' ? PRODUCTS.length : PRODUCTS.filter(p => p.tags.includes(f.id)).length}</sup></button>`).join('')
  const puck = $('u', bar)
  function mark(now) {
    const b = $(`[data-f="${filter}"]`, bar); if (!b.offsetWidth) return
    const to = { x: b.offsetLeft, width: b.offsetWidth }, x0 = +gsap.getProperty(puck, 'x'), w0 = puck.offsetWidth
    $$('button', bar).forEach(x => x.setAttribute('aria-pressed', x === b))
    if (now || calm) return gsap.set(puck, to)
    // the marker stretches over the gap before it lets go of the old word
    const l = Math.min(x0, to.x), r = Math.max(x0 + w0, to.x + to.width)
    gsap.killTweensOf(puck)
    gsap.timeline().to(puck, { x: l, width: r - l, duration: .2, ease: 'power2.out' }).to(puck, { ...to, duration: .75, ease: 'elastic.out(1, .75)' })
  }
  bar.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.dataset.f === filter) return
    filter = b.dataset.f; mark(); play('drop')
    if (calm) return arrange()
    const els = Object.values(tiles).map(t => t.el), state = Flip.getState(els)
    arrange()
    Object.values(tiles).forEach(t => { if (t.el.style.display !== 'none' && t.k < 1) { gsap.killTweensOf(t); t.k = 1; shape(t); gsap.set(t.cut, { clearProps: 'all' }) } })
    Flip.from(state, { duration: .8, ease: 'settle', scale: true, absolute: false, nested: true, stagger: .015,
      onEnter: x => gsap.fromTo(x, { scale: .4, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: .6, ease: 'back.out(1.5)', stagger: .03, clearProps: 'transform,opacity,visibility' }),
      onComplete: () => { gsap.set(els, { clearProps: 'transform' }); measure() } })
  })

  grid.addEventListener('click', e => {
    const li = e.target.closest('.tile'); if (!li) return
    if (e.target.closest('.tile__add')) { add(li.dataset.id, tiles[li.dataset.id].cut); const t = tiles[li.dataset.id]; if (!calm) gsap.timeline({ onUpdate: () => shape(t) }).to(t, { n: 2.6, duration: .14, ease: 'power2.out' }).to(t, { n: 0, duration: 1, ease: 'elastic.out(1.1, .4)' }) }
    else if (e.target.closest('.tile__open')) quick(li.dataset.id, li)
  })
  store.on('bag', bag => $$('.tile', grid).forEach(li => { const n = bag[li.dataset.id] || 0, b = $('.tile__add', li); b.classList.toggle('has', n > 0); $('i', b).textContent = n || '' }), true)

  if (!touch) $$('.tile', grid).forEach(li => {
    const t = tiles[li.dataset.id], sc = $('.tile__scene', li)
    li.addEventListener('pointerenter', () => { if (sc.dataset.src) { sc.src = sc.dataset.src; delete sc.dataset.src } if (!calm) gsap.to(t, { n: 1, duration: .5, ease: 'back.out(2)', onUpdate: () => shape(t), overwrite: 'auto' }) })
    li.addEventListener('pointerleave', () => { if (!calm) gsap.to(t, { n: 0, duration: .6, ease: 'settle', onUpdate: () => shape(t), overwrite: 'auto' }) })
  })

  arrange(); mark(true)
  // phones fire resize whenever the address bar moves, so only a new width counts
  let rz, was = grid.clientWidth
  addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (grid.clientWidth !== was) { was = grid.clientWidth; arrange() } mark(true) }, 80) })

  if (!calm) {
    // colour rises like it is being poured, then the glasses drop in and find their balance
    const io = new IntersectionObserver(es => {
      es.filter(e => e.isIntersecting).forEach((e, i) => {
        const t = tiles[e.target.dataset.id]; io.unobserve(e.target); if (t.k) return
        gsap.to(t, { k: 1, duration: 1, delay: i * .07, ease: 'settle', onUpdate: () => shape(t) })
        gsap.fromTo(t.cut, { yPercent: -46, rotation: gsap.utils.random(-22, 22), opacity: 0 }, { yPercent: 0, rotation: 0, opacity: 1, duration: 1.15, delay: .16 + i * .07, ease: 'elastic.out(1, .72)', clearProps: 'transform,opacity' })
        gsap.from([$('.tile__open', t.el).children, $('.tile__add', t.el)], { autoAlpha: 0, y: 16, duration: .5, delay: .42 + i * .07, stagger: .05, ease: 'settle', clearProps: 'all' })
      })
    }, { threshold: .18 })
    $$('.tile', grid).forEach(li => io.observe(li))
  }
}
