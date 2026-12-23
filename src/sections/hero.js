import { gsap, $, $$, calm, touch, clamp, lerp } from '../lib/motion.js'
import { meld, mixBox } from '../lib/meld.js'
import { TINTS, byId, money } from '../data/products.js'
import * as store from '../store.js'
import { play, setSound, soundOn } from '../lib/sound.js'

/*
 * Four people, one collage. `box` is where the cut-out sat in its original photo, so the
 * wall behind can be laid down in exactly the right place. `at` is x, y, width per artboard.
 * `panes` trace the real lenses, which is how a tint can be poured into them.
 */
export const LOOKS = [
  { id: 'leo', name: 'Leo', product: 'overhang', free: true, src: [2400, 3601], box: [396, 672, 1861, 2867], cut: [828, 1240],
    at: { wide: [304, 54, 383], mid: [140, 128, 280], narrow: [78, 138, 280] },
    alt: 'Leo crouches down low in a black leather jacket and black flat-top shades, one hand on the ground',
    quote: 'The sun was loud, so we turned it down.', eye: { x: 520, y: 225, w: 80, h: 68, r: 0 },
    panes: [[382, 200, 400, 193, 425, 191, 445, 196, 458, 207, 457, 222, 447, 243, 430, 256, 415, 260, 398, 256, 386, 242, 379, 222], [480, 212, 484, 202, 497, 194, 520, 191, 540, 193, 555, 202, 560, 216, 557, 234, 545, 249, 527, 259, 510, 254, 495, 243, 484, 226]] },
  { id: 'mara', name: 'Mara', product: 'trellis', src: [2000, 3000], box: [0, 741, 2000, 3000], cut: [1098, 1240],
    at: { wide: [204, 234, 612], mid: [126, 168, 340], narrow: [60, 188, 320] },
    alt: 'Mara laughs in round gold-rimmed shades and throws two peace signs at the camera',
    quote: 'Squinting is not a personality.', eye: { x: 742, y: 282, w: 92, h: 106, r: 24 },
    panes: [[560, 175, 566, 150, 580, 137, 600, 133, 625, 137, 650, 157, 666, 180, 670, 200, 662, 218, 645, 230, 620, 232, 595, 222, 574, 203], [690, 262, 700, 240, 718, 230, 742, 232, 765, 245, 785, 266, 795, 290, 790, 312, 775, 330, 755, 336, 730, 328, 708, 310, 694, 288]] },
  { id: 'nia', name: 'Nia', product: 'parasol', src: [2000, 2000], box: [436, 203, 1599, 2000], cut: [803, 1240],
    at: { wide: [336, 126, 404], mid: [150, 118, 284], narrow: [108, 148, 260] },
    alt: 'Nia, with big curls, a denim jacket and round gold shades, grins off to the side',
    quote: 'Nobody can tell you just woke up.', eye: { x: 390, y: 275, w: 84, h: 84, r: 4 },
    panes: [[236, 262, 245, 245, 262, 237, 283, 236, 303, 243, 315, 258, 318, 278, 312, 298, 298, 312, 278, 319, 258, 314, 242, 299, 235, 280], [348, 262, 358, 245, 376, 235, 398, 233, 415, 237, 428, 252, 432, 275, 426, 297, 412, 312, 392, 318, 371, 312, 355, 297, 347, 280]] },
  { id: 'theo', name: 'Theo', product: 'parasol', src: [2000, 2347], box: [64, 186, 1676, 2347], cut: [925, 1240],
    at: { wide: [334, 126, 440], mid: [144, 118, 304], narrow: [106, 136, 300] },
    alt: 'Theo looks back over one shoulder in a brown leather jacket and gold wire shades',
    quote: 'Indoors counts too.', eye: { x: 524, y: 216, w: 70, h: 78, r: 0 },
    panes: [[377, 197, 384, 180, 402, 171, 424, 169, 443, 178, 453, 194, 453, 215, 446, 235, 430, 248, 410, 251, 392, 244, 381, 225], [489, 200, 496, 184, 512, 178, 532, 178, 548, 187, 559, 201, 558, 222, 548, 243, 531, 254, 514, 255, 499, 246, 490, 228]] }
]

const PANE = { overhang: [481, 439, 222, 212], trellis: [544, 571, 186, 185], parasol: [473, 434, 208, 206] }       // the front lens in each 860 px product shot: middle, width, height
const BOARD = { wide: 1392, mid: 720, narrow: 366 }
const ROUND = { wide: [64, 46, 46, 38], mid: [38, 27, 30, 22], narrow: [36, 26, 30, 24] }   // outside, inside, card, photo

let stage, u = 1, bp = 'wide', W = 0, H = 0, look = null, booted = false
const parts = []
const art = {}
const soft = { lens: 1 }          // 1 while the colour fields are still two big lenses
let frame = 0
const figs = {}

const curve = p => {              // closed smooth curve through points
  const n = p.length / 2, at = i => [p[((i + n) % n) * 2], p[((i + n) % n) * 2 + 1]]
  let d = `M${at(0)}`
  for (let i = 0; i < n; i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    d += `C${(b[0] + (c[0] - a[0]) / 6).toFixed(1)} ${(b[1] + (c[1] - a[1]) / 6).toFixed(1)} ${(c[0] - (e[0] - b[0]) / 6).toFixed(1)} ${(c[1] - (e[1] - b[1]) / 6).toFixed(1)} ${c[0]} ${c[1]}`
  }
  return d + 'Z'
}

/* ---------- liquid ---------- */

function measure() {
  const w = document.documentElement.clientWidth
  bp = w >= 1080 ? 'wide' : w >= 700 ? 'mid' : 'narrow'
  W = stage.offsetWidth; H = stage.offsetHeight; u = W / BOARD[bp]
  for (const p of parts) {
    const cs = getComputedStyle(p.el), g = k => parseFloat(cs.getPropertyValue(k)) * u
    p.base = { x: g('--x'), y: g('--y'), w: g('--w'), h: g('--h') }
    p.from = start(p)
  }
}
function start(p) {
  const tall = bp === 'narrow' ? Math.min(H, innerHeight * .82) : H, gap = 10 * u
  const top = bp === 'narrow' ? 0 : H * .05, h = bp === 'narrow' ? tall : H * .9
  if (p.kind === 'brown') return { x: 0, y: top, w: W / 2 - gap, h }
  if (p.kind === 'red') return { x: W / 2 + gap, y: top, w: W / 2 - gap, h }
  const b = p.base
  if (p.kind === 'strip') return { x: b.x + b.w, y: b.y + b.h * .5, w: 0, h: 0 }
  return { x: b.x + b.w * .4, y: b.y + b.h, w: b.w * .2, h: 0 }
}
function draw() {
  frame = 0
  const [ro, ri, rc, rp] = ROUND[bp].map(v => v * u), big = Math.min(W * .24, H * .3)
  const boxes = kind => parts.filter(p => p.kind === kind).map(p => { const b = mixBox(p.from, p.base, p.k); return { x: b.x + p.dx, y: b.y + p.dy, w: b.w + p.dw, h: b.h + p.dh } })
  const r = lerp(ro, big, soft.lens), q = lerp(ri, big * .5, soft.lens)
  art.brown.setAttribute('d', meld(boxes('brown'), r, q))
  art.red.setAttribute('d', meld(boxes('red'), r, q))
  art.strip.setAttribute('d', meld(boxes('strip'), 34 * u, 20 * u))
  art.card.setAttribute('d', meld(boxes('card'), rc, rc * .8))
  const photo = meld(boxes('photo'), rp, rp * 1.05)
  art.photo.style.clipPath = photo ? `path("${photo}")` : 'inset(50%)'
  // a head may leave the photo through the top, a hand may rest on its lower edge, nothing else gets out
  const ph = parts.filter(p => p.kind === 'photo').map(p => p.base), top = Math.min(...ph.map(b => b.y)), foot = Math.max(...ph.map(b => b.y + b.h)) + 30 * u
  for (const id in figs) figs[id].man.style.clipPath = figs[id].free ? `path("M${-W} ${-H}H${2 * W}V${foot.toFixed(1)}H${-W}Z")` : `path("M${-W} ${-H}H${2 * W}V${(top + 1.5).toFixed(1)}H${-W}Z${photo}")`
}
const wet = () => { if (!frame) frame = requestAnimationFrame(draw) }

/** A panel that gets touched wobbles like something poured. */
export function poke(cls, key = 'dw', by = 12) {
  if (calm) return
  const p = parts.find(p => p.el.classList.contains(cls)); if (!p) return
  gsap.killTweensOf(p, key)
  gsap.timeline({ onUpdate: wet }).to(p, { [key]: by * u, duration: .16, ease: 'power2.out' }).to(p, { [key]: 0, duration: 1.1, ease: 'elastic.out(1.1, .38)' })
}

/* ---------- people ---------- */

function build(l) {
  const [cw, ch] = l.cut, man = document.createElement('div')
  man.className = 'man'; man.dataset.look = l.id
  const d = l.panes.map(curve)
  man.innerHTML = `<div class="fig">${l.free ? '<div class="fig__floor"></div>' : ''}<img src="./img/look-${l.id}.webp" alt="${l.alt}" width="${cw}" height="${ch}" draggable="false">
    <svg viewBox="0 0 ${cw} ${ch}" aria-hidden="true"><defs><clipPath id="pane-${l.id}">${d.map(x => `<path d="${x}"/>`).join('')}</clipPath></defs>
    ${d.map(x => `<path class="pane--dark" d="${x}"/><path class="pane" d="${x}"/>`).join('')}
    <g clip-path="url(#pane-${l.id})"><g class="glint"><path class="gl" d="M-14 -200h16l-60 700h-16zM10 -200h5l-60 700h-5z"/></g></g></svg></div>`
  $('#who').append(man)
  const wall = new Image(); wall.alt = ''; wall.decoding = 'async'; wall.src = `./img/wall-${l.id}.webp`; wall.style.opacity = 0; wall.draggable = false
  $('.photo__wall').append(wall)
  figs[l.id] = { man, fig: $('.fig', man), glint: $('.glint', man), wall, free: l.free }
  seat(l)
}
/** Puts a person on the panel and lines the photo behind them up with where they were standing. */
function seat(l) {
  const f = figs[l.id]; if (!f) return
  const [x, y, w] = l.at[bp], h = w * l.cut[1] / l.cut[0]
  Object.assign(f.fig.style, { left: x * u + 'px', top: y * u + 'px', width: w * u + 'px', height: h * u + 'px' })
  f.box = { x: x * u, y: y * u, k: w * u / l.cut[0] }
  let s = w / (l.box[2] - l.box[0]), iw = l.src[0] * s, ih = l.src[1] * s, ix = x - l.box[0] * s, iy = y - l.box[1] * s
  const P = parts.filter(p => p.kind === 'photo').map(p => p.base), m = 10
  const px0 = Math.min(...P.map(b => b.x)) / u - m, py0 = Math.min(...P.map(b => b.y)) / u - m, px1 = Math.max(...P.map(b => b.x + b.w)) / u + m, py1 = Math.max(...P.map(b => b.y + b.h)) / u + m
  const cx = x + w / 2, cy = y + h / 2
  const z = Math.max(1, (cx - px0) / (cx - ix), (px1 - cx) / (ix + iw - cx), (cy - py0) / (cy - iy), (py1 - cy) / (iy + ih - cy))
  ix = cx - (cx - ix) * z; iy = cy - (cy - iy) * z
  Object.assign(f.wall.style, { left: ix * u + 'px', top: iy * u + 'px', width: iw * z * u + 'px', height: ih * z * u + 'px' })
}

function say(el, text) {
  if (!el || el.textContent === text) return
  if (calm || !booted) { el.textContent = text; return }
  gsap.timeline().to(el, { yPercent: -60, autoAlpha: 0, duration: .2, ease: 'power2.in' }).add(() => { el.textContent = text }).fromTo(el, { yPercent: 60 }, { yPercent: 0, autoAlpha: 1, duration: .5, ease: 'settle' })
}

export function wear(id) {
  const l = LOOKS.find(x => x.id === id); if (!l || look === l) return
  const old = look; look = l
  if (!figs[l.id]) { build(l); draw() }
  const a = figs[l.id], b = old && figs[old.id], p = byId(l.product), dur = calm || !booted ? 0 : 1
  gsap.killTweensOf([a.fig, a.wall, a.man])
  if (b) {
    gsap.killTweensOf([b.fig, b.wall])
    gsap.to(b.fig, { yPercent: 104, duration: .42 * dur, ease: 'power2.in' })
    gsap.set(b.man, { autoAlpha: 0, delay: .42 * dur })
    gsap.to(b.wall, { opacity: 0, duration: .5 * dur, delay: .1 * dur })
  }
  gsap.to(a.wall, { opacity: 1, duration: .5 * dur, delay: .1 * dur })
  gsap.set(a.man, { zIndex: 2, autoAlpha: 1 }); if (b) gsap.set(b.man, { zIndex: 1 })
  gsap.fromTo(a.fig, { yPercent: 104 }, { yPercent: 0, duration: .95 * dur, delay: b ? .28 * dur : 0, ease: 'settle' })
  if (booted) { poke('c1', 'dh', 12); poke('r2', 'dh', 14); play('drop') }

  $$('.friends button', stage).forEach(x => x.setAttribute('aria-pressed', x.dataset.look === id))
  say($('.js-quote', stage), l.quote)
  $$('.js-name', stage).forEach(x => say(x, p.name))
  say($('.js-price', stage), money(p.price)); say($('.js-kind', stage), p.kind); say($('.js-who', stage), l.name)
  say($('.js-print', stage), `${p.name} 52□18 145`)
  $$('[data-quick]', stage).forEach(x => { x.dataset.quick = p.id }); $('.now__img', stage).setAttribute('aria-label', `See the ${p.name}`)
  const add = $('.now__add', stage); add.dataset.add = p.id; add.setAttribute('aria-label', `Add the ${p.name} to your bag`)
  const im = $('.js-img', stage), card = $('.now__img', stage)
  card.style.setProperty('--ground', p.ground)
  const put = () => { im.src = `./img/p-${p.id}.webp` }
  if (!booted || calm) put()
  else gsap.timeline().to(im, { xPercent: 60, opacity: 0, duration: .22, ease: 'power2.in' }).add(put).fromTo(im, { xPercent: -70 }, { xPercent: 0, opacity: 1, duration: .6, ease: 'settle', clearProps: 'transform' })
  like()
}
function like() { if (look) $('.heart', stage).setAttribute('aria-pressed', store.get('likes').includes(look.id)) }

/* ---------- the bell pill: a drop pulled away from its pill, still joined by a neck ---------- */

const neck = { k: 1, dx: 0 }
function bell() {
  const b = $('.sound', stage), w = b.offsetWidth, h = b.offsetHeight, r = h / 2, bx = w - r + neck.dx, br = r * .92, pw = w - h - h * .14, g = r * .3 * neck.k
  const px = pw - r, m = (pw + bx - br) / 2, t = .56, v = .62      // where the neck leaves the pill, and the drop
  const p = [px + r * Math.sin(t), r - r * Math.cos(t)], q = [bx - br * Math.sin(v), r - br * Math.cos(v)]
  const e = [px + r * Math.sin(t) + r * .5 * Math.cos(t), p[1] + r * .5 * Math.sin(t)], o = [q[0] - br * .42 * Math.cos(v), q[1] + br * .42 * Math.sin(v)]
  const f = n => n.toFixed(1), y = n => f(h - n)
  $('path', b).setAttribute('d', `M${f(r)} 0H${f(px)}A${f(r)} ${f(r)} 0 0 1 ${f(p[0])} ${f(p[1])}C${f(e[0])} ${f(e[1])} ${f(m - r * .34)} ${f(r - g)} ${f(m)} ${f(r - g)}C${f(m + r * .2)} ${f(r - g)} ${f(o[0])} ${f(o[1])} ${f(q[0])} ${f(q[1])}`
    + `A${f(br)} ${f(br)} 0 1 1 ${f(q[0])} ${y(q[1])}C${f(o[0])} ${y(o[1])} ${f(m + r * .2)} ${f(r + g)} ${f(m)} ${f(r + g)}C${f(m - r * .34)} ${f(r + g)} ${f(e[0])} ${y(e[1])} ${f(p[0])} ${y(p[1])}A${f(r)} ${f(r)} 0 0 1 ${f(px)} ${f(h)}H${f(r)}A${f(r)} ${f(r)} 0 0 1 ${f(r)} 0Z`)
}
function ring() {
  if (calm) return
  gsap.timeline({ onUpdate: bell }).to(neck, { dx: 10 * u, k: .35, duration: .14, ease: 'power2.out' }).to(neck, { dx: 0, k: 1, duration: 1.2, ease: 'elastic.out(1.1, .32)' })
  gsap.fromTo($('.sound__bell .ic', stage), { rotation: 22 }, { rotation: 0, duration: 1.5, ease: 'elastic.out(1.6, .16)' })
}

/* ---------- boot ---------- */

export function initHero({ quick, add }) {
  stage = $('#stage')
  $$('.stage__art path', stage).forEach(p => { art[p.dataset.shape] = p }); art.photo = $('#photo')
  $$('.m', stage).forEach(el => parts.push({ el, kind: el.dataset.m, k: calm ? 1 : 0, dx: 0, dy: 0, dw: 0, dh: 0 }))
  if (calm) soft.lens = 0

  $('.friends ul', stage).innerHTML = LOOKS.map(l => `<li><button type="button" data-look="${l.id}" aria-pressed="false"><span><img src="./img/f-${l.id}.webp" alt="" width="160" height="160" draggable="false"></span>${l.name}</button></li>`).join('')
  $('.tints__row', stage).innerHTML = TINTS.map(t => `<label class="sw" title="${t.name}" style="--c:${t.hex}"><input type="radio" name="tint" value="${t.id}"><i></i><span class="vh">${t.name}</span></label>`).join('')

  measure(); wear('leo'); draw(); bell()

  stage.addEventListener('click', e => {
    const f = e.target.closest('[data-look]'), q = e.target.closest('[data-quick]'), a = e.target.closest('[data-add]')
    if (f && f.tagName === 'BUTTON') wear(f.dataset.look)
    else if (a) { add(a.dataset.add, a); poke('r4', 'dh', 14) }
    else if (q) quick(q.dataset.quick, q)
  })
  stage.addEventListener('change', e => { if (e.target.name === 'tint') { store.setTint(e.target.value); play('drop'); poke('b3', 'dw', 16) } })
  $('.heart', stage).addEventListener('click', () => { store.toggleLike(look.id); play('pop'); poke('c1', 'dh', 8) })
  $('.sound', stage).addEventListener('click', e => {
    setSound(!soundOn()); const on = soundOn()
    e.currentTarget.setAttribute('aria-pressed', on)
    say($('.sound__txt', stage), on ? 'Sound is on. Tap to hush.' : 'Turn the sound on!')
    ring(); play('bell'); poke('r1', 'dh', 9)
  })
  const prefetch = () => { LOOKS.forEach(l => { if (!figs[l.id]) { build(l); figs[l.id].man.style.visibility = 'hidden' } }); draw() }
  $('.friends', stage).addEventListener('pointerover', prefetch, { once: true })
  $('.friends', stage).addEventListener('focusin', prefetch, { once: true })
  setTimeout(prefetch, 4200)

  store.on('likes', like, true)
  store.on('tint', id => {
    const r = $(`.sw input[value="${id}"]`, stage); if (r) r.checked = true
    $('.photo__tint').style.opacity = id === 'soot' ? 0 : .42
  }, true)

  addEventListener('resize', resize)
  document.fonts?.ready.then(resize)

  if (!touch && !calm) {
    // a little depth, and light that slides across the real lenses
    const m = { x: 0, y: 0 }
    const q = (o, k) => gsap.quickTo(o, k, { duration: .8, ease: 'power3' })
    const mx = q(m, 'x'), my = q(m, 'y')
    let live = true
    new IntersectionObserver(e => { live = e[0].isIntersecting }).observe(stage)
    addEventListener('pointermove', e => { if (live && scrollY < innerHeight) { mx(e.clientX / innerWidth * 2 - 1); my(e.clientY / innerHeight * 2 - 1) } }, { passive: true })
    gsap.ticker.add(() => {
      if (!live || !booted || !look) return
      const f = figs[look.id], [cw] = LOOKS.find(l => l === look).cut
      if (f.lx === m.x && f.ly === m.y) return
      f.lx = m.x; f.ly = m.y
      f.fig.style.translate = `${(m.x * 7).toFixed(2)}px ${(m.y * 4).toFixed(2)}px`
      f.wall.style.translate = `${(-m.x * 7).toFixed(2)}px ${(-m.y * 5).toFixed(2)}px`
      f.glint.setAttribute('transform', `translate(${(look.eye.x - 40 + m.x * cw * .16).toFixed(1)} 0)`)
    })
  } else LOOKS.forEach(l => { const g = () => figs[l.id]?.glint.setAttribute('transform', `translate(${l.eye.x + 16} 0)`); g(); setTimeout(g, 4400) })
}
function resize() { if (!stage.offsetWidth) return; measure(); LOOKS.forEach(seat); draw(); bell() }

/** The two big lenses left behind by the navbar melt into the collage. */
export function intro() {
  const tl = gsap.timeline({ onUpdate: wet, onComplete() { booted = true } })
  if (calm) { booted = true; return tl }
  const of = k => parts.filter(p => p.kind === k)
  const f = figs.leo
  const pops = ['.cta', '.fit', '.tag', '.heart', '.shadebtn', '.sound', '.friends', '.through', '.stats', '.tray', '.quote', '.handle', '.now', '.tints'].map(s => $(s, stage))
  gsap.set(pops, { autoAlpha: 0 }); gsap.set(f.man, { autoAlpha: 0 }); gsap.set('.title .ln > *', { yPercent: 115 }); gsap.set('.print span', { autoAlpha: 0 })
  tl.to(soft, { lens: 0, duration: 1.15, ease: 'pour' }, .34)
    .to(of('brown'), { k: 1, duration: 1.05, ease: 'pour', stagger: .07 }, .3)
    .to(of('red'), { k: 1, duration: 1.05, ease: 'pour', stagger: .06 }, .36)
    .to(of('strip'), { k: 1, duration: .9, ease: 'settle' }, 1.05)
    .to([...of('card'), ...of('photo')], { k: 1, duration: 1.05, ease: 'settle', stagger: .05 }, .82)
    .set(f.man, { autoAlpha: 1 }, .9)
    .fromTo(f.fig, { yPercent: 104 }, { yPercent: 0, duration: 1.15, ease: 'settle' }, .9)
    .to('.title .ln > *', { yPercent: 0, duration: .95, ease: 'settle', stagger: .09 }, .98)
    .fromTo(pops, { scale: .7, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: .8, ease: 'back.out(1.7)', stagger: .045, clearProps: 'transform,opacity,visibility' }, 1.05)
    .to('.print span', { autoAlpha: 1, duration: .5 }, 1.6)
    .add(ring, 1.75)
  return tl
}

/* ---------- where the zoom goes in ---------- */

/** The lens the page dives through: the one on the face, or on phones the one on the product card. */
export function portalSpot() {
  const hero = $('#top'), s = stage.getBoundingClientRect(), z = parseFloat(stage.dataset.z || 1)
  const stuck = innerHeight - hero.offsetHeight                       // hero top once it sticks
  const sx = (document.documentElement.clientWidth - W) / 2, sy = stuck + stage.offsetTop
  void s; void z
  if (bp === 'narrow') {
    const c = $('.now', stage), i = $('.now__img', stage)
    const [px, py, pw, ph] = PANE[look.product], k = i.offsetWidth * .92 / 860
    const lx = c.offsetLeft + i.offsetLeft + i.offsetWidth / 2 + (px - 430) * k, ly = c.offsetTop + i.offsetTop + i.offsetHeight / 2 + (py - 430) * k
    return { x: sx + lx, y: sy + ly, w: pw * k, h: ph * k, r: 0, lx, ly }
  }
  const b = figs[look.id].box, e = look.eye
  const lx = b.x + e.x * b.k, ly = b.y + e.y * b.k
  return { x: sx + lx, y: sy + ly, w: e.w * b.k, h: e.h * b.k, r: e.r, lx, ly }
}
let sharp = 0
export const zoomStage = (r, spot, dx = 0, dy = 0) => {
  if (r <= 1.0001) { stage.style.transform = ''; stage.style.willChange = ''; sharp = 0; return }
  // drawn once and stretched while it grows, but redrawn crisp each time it has doubled in size
  const l = Math.min(3, Math.floor(Math.log2(r)))
  stage.style.willChange = l === sharp ? 'transform' : 'auto'; sharp = l
  stage.style.transformOrigin = `${spot.lx}px ${spot.ly}px`
  stage.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(${r.toFixed(4)})`
}
