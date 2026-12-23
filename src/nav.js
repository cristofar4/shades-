import { gsap, $, $$, calm, clamp, lerp, smooth, lenis, jump, topOf, hold, touch } from './lib/motion.js'

/**
 * The navbar is a pair of glasses.
 * Links live in the lenses, the logo and the bag are engraved on the arms, and the
 * marker behind the current link is a drop of tint that squeezes through the bridge
 * to reach the other lens. Following a link pulls both lenses down over the page,
 * blinks, and lifts them off somewhere else.
 */

const NS = 'http://www.w3.org/2000/svg'
const n = v => v.toFixed(1)

export const TINTS = {
  top:  { glass: '#5b2410', drop: '#a41a17' },
  lens: { glass: '#4a070a', drop: '#c4231d' },
  shop: { glass: '#4b4c1c', drop: '#7d7e33' },
  view: { glass: '#123f86', drop: '#2b6fd0' },
  worn: { glass: '#5b2410', drop: '#a05528' },
  crew: { glass: '#4a2f52', drop: '#8a5f97' },
  case: { glass: '#1f3a63', drop: '#4a73b0' }
}
const WORDS = { top: 'Tinto', lens: 'Lens', shop: 'Shop', view: 'View', worn: 'Worn', crew: 'Crew', case: 'Case' }

const S = {}                       // everything the drawing depends on
const drop = { l: 0, r: 0, a: 0 }  // left edge, right edge, opacity of the marker
let el, art, rig, P = {}, vw = 0, vh = 0, small = false
let busy = false, menu = false, folded = false, active = null, late = false, refit = () => {}
let dirty = true
const listeners = { shade: [], bag: [], arrive: [] }
export const onNav = (k, f) => listeners[k].push(f)

/* ---------- shape ---------- */

function outline(s) {
  const T = s.y0 - s.b, L = s.lx0 - s.f, R = s.rx1 + s.f
  const nl = s.lx1 + s.f, nr = s.rx0 - s.f, cx = (s.lx1 + s.rx0) / 2, g = s.rx0 - s.lx1
  const Bl = s.yl + s.f, Br = s.yr + s.f, Ro = s.ro + s.f, Ri = s.ri + s.f, c = 0.44
  const { ax0, ax1, ay, at, ae } = s, e = Math.min(9, ae / 2)
  const ul = Math.min(Bl - Ri, s.y0 + s.br + 14), ur = Math.min(Br - Ri, s.y0 + s.br + 14), top = s.y0 + s.br
  return `M${n(ax0 + e)} ${n(ay)}L${n(L - 28)} ${n(ay)}C${n(L - 8)} ${n(ay)} ${n(L - 8)} ${n(T)} ${n(L + 16)} ${n(T)}`
    + `L${n(s.lx1 - 8)} ${n(T)}C${n(s.lx1 + g * .28)} ${n(T)} ${n(cx - g * .24)} ${n(T + s.dip)} ${n(cx)} ${n(T + s.dip)}`
    + `C${n(cx + g * .24)} ${n(T + s.dip)} ${n(s.rx0 - g * .28)} ${n(T)} ${n(s.rx0 + 8)} ${n(T)}`
    + `L${n(R - 16)} ${n(T)}C${n(R + 8)} ${n(T)} ${n(R + 8)} ${n(ay)} ${n(R + 28)} ${n(ay)}L${n(ax1 - e)} ${n(ay)}`
    + `Q${n(ax1)} ${n(ay)} ${n(ax1)} ${n(ay + e)}L${n(ax1)} ${n(ay + ae - e)}Q${n(ax1)} ${n(ay + ae)} ${n(ax1 - e)} ${n(ay + ae)}`
    + `L${n(R + 15)} ${n(ay + at)}C${n(R + 5)} ${n(ay + at)} ${n(R)} ${n(ay + at + 4)} ${n(R)} ${n(Math.min(ay + at + 14, Br - Ro))}`
    + `L${n(R)} ${n(Br - Ro)}C${n(R)} ${n(Br - Ro * c)} ${n(R - Ro * c)} ${n(Br)} ${n(R - Ro)} ${n(Br)}`
    + `L${n(nr + Ri)} ${n(Br)}C${n(nr + Ri * c)} ${n(Br)} ${n(nr)} ${n(Br - Ri * c)} ${n(nr)} ${n(Br - Ri)}L${n(nr)} ${n(ur)}`
    + `C${n(nr)} ${n(top + 4)} ${n(cx + g * .2)} ${n(top)} ${n(cx)} ${n(top)}C${n(cx - g * .2)} ${n(top)} ${n(nl)} ${n(top + 4)} ${n(nl)} ${n(ul)}`
    + `L${n(nl)} ${n(Bl - Ri)}C${n(nl)} ${n(Bl - Ri * c)} ${n(nl - Ri * c)} ${n(Bl)} ${n(nl - Ri)} ${n(Bl)}`
    + `L${n(L + Ro)} ${n(Bl)}C${n(L + Ro * c)} ${n(Bl)} ${n(L)} ${n(Bl - Ro * c)} ${n(L)} ${n(Bl - Ro)}`
    + `L${n(L)} ${n(Math.min(ay + at + 14, Bl - Ro))}C${n(L)} ${n(ay + at + 4)} ${n(L - 5)} ${n(ay + at)} ${n(L - 15)} ${n(ay + at)}`
    + `L${n(ax0 + e)} ${n(ay + ae)}Q${n(ax0)} ${n(ay + ae)} ${n(ax0)} ${n(ay + ae - e)}L${n(ax0)} ${n(ay + e)}Q${n(ax0)} ${n(ay)} ${n(ax0 + e)} ${n(ay)}Z`
}
function pane(x0, x1, y0, y1, tl, tr, br, bl) {
  const c = 0.44, m = Math.min(x1 - x0, y1 - y0) / 2
  tl = Math.min(tl, m); tr = Math.min(tr, m); br = Math.min(br, m * 1.5); bl = Math.min(bl, m * 1.5)
  return `M${n(x0 + tl)} ${n(y0)}L${n(x1 - tr)} ${n(y0)}C${n(x1 - tr * c)} ${n(y0)} ${n(x1)} ${n(y0 + tr * c)} ${n(x1)} ${n(y0 + tr)}`
    + `L${n(x1)} ${n(y1 - br)}C${n(x1)} ${n(y1 - br * c)} ${n(x1 - br * c)} ${n(y1)} ${n(x1 - br)} ${n(y1)}`
    + `L${n(x0 + bl)} ${n(y1)}C${n(x0 + bl * c)} ${n(y1)} ${n(x0)} ${n(y1 - bl * c)} ${n(x0)} ${n(y1 - bl)}`
    + `L${n(x0)} ${n(y0 + tl)}C${n(x0)} ${n(y0 + tl * c)} ${n(x0 + tl * c)} ${n(y0)} ${n(x0 + tl)} ${n(y0)}Z`
}

/* the drop: a pill that has to thin out to get through the bridge */
const NARROW = 3.2
function flow(x) {                                   // 1 inside a lens, 0 inside the bridge
  const e = 26
  if (x <= S.lx1 - e || x >= S.rx0 + e) return 1
  return smooth(clamp(x < S.cx ? (S.lx1 + 4 - x) / (e + 4) : (x - S.rx0 + 4) / (e + 4)))
}
const midY = x => lerp(S.y0 - S.b + S.dip + (S.br + S.b - S.dip) / 2, (S.y0 + S.bar) / 2, flow(x))
function ribbon(x0, x1, H, caps) {
  const N = 40, up = [], dn = [], w = x1 - x0
  for (let i = 0; i <= N; i++) {
    const x = x0 + w * (0.5 - 0.5 * Math.cos(Math.PI * i / N)), k = flow(x)
    const cr = Math.min(H, w / 2), d = Math.min(x - x0, x1 - x)
    const cap = caps && d < cr ? Math.sqrt(1 - (1 - d / cr) ** 2) : 1
    const h = Math.min(lerp(NARROW, H, k), H * cap), y = midY(x)
    up.push(`${n(x)} ${n(y - h)}`); dn.push(`${n(x)} ${n(y + h)}`)
  }
  return `M${up.join('L')}L${dn.reverse().join('L')}Z`
}

function draw() {
  S.cx = (S.lx1 + S.rx0) / 2
  const l = pane(S.lx0, S.lx1, S.y0, S.yl, S.rt, S.rt, S.ri, S.ro)
  const r = pane(S.rx0, S.rx1, S.y0, S.yr, S.rt, S.rt, S.ro, S.ri)
  P.frame.setAttribute('d', outline(S) + l + r)
  P.shine.setAttribute('d', outline(S))
  P.glassL.setAttribute('d', l); P.glassR.setAttribute('d', r)
  P.clipL.setAttribute('d', l); P.clipR.setAttribute('d', r)
  if (busy) P.box.style.clipPath = `path("${l}${r}")`                                  // the big word lives inside the glass
  const L = S.lx0 - S.f - 13, R = S.rx1 + S.f + 13, y = S.ay + S.at / 2
  P.riv.forEach((c, i) => { c.setAttribute('cx', i < 2 ? L : R); c.setAttribute('cy', y + (i % 2 ? 6 : -6)) })
  const tube = S.open ? '' : ribbon(S.lx1 - 2, S.rx0 + 2, NARROW, false)
  P.tube.setAttribute('d', tube); P.clipT.setAttribute('d', tube)
  const w = drop.r - drop.l
  const H = clamp(17 * Math.sqrt((drop.rest || w) / Math.max(w, 1)), 6, 17)
  P.drop.setAttribute('d', w > 2 && !S.open ? ribbon(drop.l, drop.r, H, true) : '')
  P.drop.style.opacity = drop.a
}
gsap.ticker.add(() => { if (dirty && el) { dirty = false; draw() } })
const redraw = () => { dirty = true }

/* ---------- poses ---------- */

function pose(name) {
  const m = small
  if (name === 'cover') return { lx0: -80, lx1: vw / 2 - 7, rx0: vw / 2 + 7, rx1: vw + 80, y0: -90, yl: vh + 160, yr: vh + 160, f: 7, b: 9, rt: 40, ro: 60, ri: Math.min(vw * .16, 190), ax0: -200, ax1: vw + 200, ay: -80, at: 34, ae: 30, dip: 8, br: 20, bar: m ? 59 : 66, open: 1 }
  if (name === 'menu') {
    const h = Math.min(vh - 120, 392)
    return { lx0: 14, lx1: vw / 2 - 13, rx0: vw / 2 + 13, rx1: vw - 14, y0: 18, yl: 18 + h, yr: 18 + h, f: 7, b: 11, rt: 34, ro: 52, ri: 84, ax0: -40, ax1: vw + 40, ay: 12, at: 38, ae: 34, dip: 9, br: 22, bar: 59, open: 1 }
  }
  const gap = m ? 40 : 74, h = m ? 44 : 50, y0 = m ? 15 : 16
  let lw, rw, cx = vw / 2
  if (m) lw = rw = Math.min(190, (vw - 58 - gap) / 2)
  else { lw = P.ul[0].offsetWidth; rw = P.ul[1].offsetWidth; cx += (lw - rw) / 2 }
  const lx1 = cx - gap / 2, rx0 = cx + gap / 2, lx0 = lx1 - lw, rx1 = rx0 + rw, f = m ? 6 : 7
  const fold = name === 'fold' && !m
  return { lx0, lx1, rx0, rx1, y0, yl: y0 + h, yr: y0 + h, bar: y0 + h, f, b: m ? 8 : 10, rt: 15, ro: m ? 23 : 27, ri: m ? 28 : 33,
    ax0: fold ? lx0 - f - 98 : -30, ax1: fold ? rx1 + f + 98 : vw + 30, ay: y0 - 5, at: m ? 30 : 36, ae: m ? 26 : 32, dip: 7, br: m ? 14 : 15, open: 0 }
}

function place() {
  if (small) { el.style.setProperty('--lw', pose('bar').lx1 - pose('bar').lx0 + 'px'); P.ul.forEach(u => { u.style.transform = '' }); return }
  const p = pose('bar')
  P.ul[0].style.transform = `translate(${n(p.lx0)}px, ${p.y0}px)`
  P.ul[1].style.transform = `translate(${n(p.rx0)}px, ${p.y0}px)`
}
function arms(anim = true) {
  if (small) { gsap.set([P.logo, P.bag, P.shade], { x: 0 }); return }
  const p = pose('bar'), f = folded ? 1 : 0, o = { duration: anim && !calm ? .7 : 0, ease: 'settle', overwrite: 'auto' }
  gsap.to(P.logo, { x: f ? p.lx0 - p.f - 88 - P.logo.offsetLeft : 0, ...o })
  gsap.to(P.bag, { x: f ? p.rx1 + p.f + 88 - (P.bag.offsetLeft + P.bag.offsetWidth) : 0, ...o })
  gsap.to(P.shade, { ...(busy ? {} : { autoAlpha: f ? 0 : 1 }), x: f ? -60 : 0, ...o })   // mid-move, the links bring it back themselves
}
const go = (name, o = {}) => gsap.to(S, { ...pose(name), duration: calm ? 0 : .7, ease: 'settle', overwrite: true, onUpdate: redraw, onComplete: redraw, ...o })

/* ---------- marker ---------- */

function spot(id) {
  const a = $(`.nav__lens a[href="#${id}"]`, el)
  if (!a || small) return null
  const p = pose('bar'), side = P.ul[0].contains(a) ? p.lx0 : p.rx0
  return { l: side + a.offsetLeft + 1, r: side + a.offsetLeft + a.offsetWidth - 1 }
}
function run(id, instant) {
  active = id
  $$('.nav__lens a', el).forEach(a => a.hash === '#' + id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'))
  const t = TINTS[id] || TINTS.top
  gsap.to(el, { '--glass': t.glass, '--drop': t.drop, duration: instant ? 0 : .6, overwrite: 'auto' })
  const p = spot(id)
  if (!p) { gsap.to(drop, { a: 0, duration: .25, onUpdate: redraw }); return }
  drop.rest = p.r - p.l
  gsap.killTweensOf(drop)
  if (instant || calm || drop.a < .1) { Object.assign(drop, p); gsap.to(drop, { a: 1, duration: .3, onUpdate: redraw }); redraw(); return }
  const right = p.l > drop.l
  drop.a = 1
  gsap.to(drop, { [right ? 'r' : 'l']: right ? p.r : p.l, duration: .5, ease: 'power3.out', onUpdate: redraw })
  gsap.to(drop, { [right ? 'l' : 'r']: right ? p.l : p.r, duration: .95, delay: .1, ease: 'elastic.out(1, .78)', onUpdate: redraw })
}

/* ---------- the big move ---------- */

function settled() { busy = false; el.classList.remove('is-cover'); late ? refit() : redraw() }

function blink(tl, at) {
  tl.fromTo(P.eyes, { autoAlpha: 0 }, { autoAlpha: 1, duration: .16 }, at - .26)
    .fromTo(P.pupil, { attr: { cy: -14 } }, { attr: { cy: 12 }, duration: .34, ease: 'power2.inOut' }, at - .26)
    .to(P.lid, { scaleY: .05, duration: .09, ease: 'power2.in' }, at)
    .to(P.lid, { scaleY: 1, duration: .16, ease: 'power2.out' }, at + .12)
    .to(P.eyes, { autoAlpha: 0, duration: .14 }, at + .3)
}

export function travel(id) {
  const target = document.getElementById(id)
  if (!target || busy) return
  if (menu) { menu = false; P.menu.setAttribute('aria-expanded', 'false'); P.menu.textContent = 'Menu'; hold(false) }
  run(id)
  const land = () => {
    jump(id === 'top' ? 0 : topOf(target))
    history.replaceState(null, '', id === 'top' ? location.pathname + location.search : '#' + id)
    listeners.arrive.forEach(f => f(id))
    for (const h of [$('h1, h2', target), target]) if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); if (document.activeElement === h) break }   // a heading that is still hidden cannot take focus
  }
  if (calm) { land(); el.classList.remove('is-menu'); go('bar'); return }
  busy = true
  el.classList.add('is-cover')
  P.word.textContent = WORDS[id]
  const c = pose('cover'), T = TINTS[id]
  gsap.killTweensOf(S); gsap.killTweensOf(P.links, 'autoAlpha,opacity,visibility')      // the bar may still be unfolding from the click itself
  const big = clamp(Math.min(vw, vh) / 620, .62, 1.5), type = Math.min(vw * .27, vh * .46)
  const brow = Math.min(vh * .44, vh * .94 - type - big * 84)                          // eyes sit just above the word
  P.eye.forEach((g, i) => g.setAttribute('transform', `translate(${vw * (i ? .75 : .25)} ${brow}) scale(${big})`))
  const { yl, yr, ...rest } = c
  const tl = gsap.timeline({ onUpdate: redraw, onComplete: settled })
  tl.to(P.links, { autoAlpha: 0, duration: .16 }, 0)
    .to(S, { yl: '-=5', yr: '-=5', duration: .12, ease: 'power2.out' }, 0)          // a breath in
    .to(S, { ...rest, duration: .62, ease: 'pour' }, .1)
    .to(S, { yl, duration: .6, ease: 'pour' }, .1)
    .to(S, { yr, duration: .6, ease: 'pour' }, .17)
    .to(el, { '--glass': T.glass, '--veil': 1, duration: .4 }, .22)
    .fromTo(P.word, { yPercent: 110, y: 0, opacity: 1, fontStretch: '125%' }, { yPercent: 0, fontStretch: '100%', duration: .5, ease: 'settle' }, .36)
  blink(tl, .92)
  tl.add(land, .98)
    .to(P.word, { y: () => -vh * .4, duration: .5, ease: 'power2.in' }, 1.1).to(P.word, { opacity: 0, duration: .12 }, 1.36)
    .add(() => { folded = false; el.classList.remove('is-menu', 'is-folded'); arms(false) }, 1.1)
  const b = pose('bar'), { yl: bl, yr: br, ...brest } = b
  tl.to(S, { ...brest, duration: .8, ease: 'settle' }, 1.2)
    .to(S, { yr: br, duration: .72, ease: 'settle' }, 1.16)
    .to(S, { yl: bl, duration: .72, ease: 'settle' }, 1.22)
    .to(el, { '--veil': 0, duration: .22 }, 1.18)
    .to(P.links, { autoAlpha: 1, duration: .3 }, 1.5)
  tl.timeScale(1.12)
}

/* ---------- menu on small screens ---------- */

function toggleMenu(on = !menu) {
  if (busy || on === menu) return
  menu = on
  P.menu.setAttribute('aria-expanded', on)
  P.menu.textContent = on ? 'Close' : 'Menu'
  hold(on)
  if (on) {
    el.classList.add('is-menu')
    go('menu', { duration: calm ? 0 : .75, ease: 'settle' })
    gsap.fromTo($$('.nav__lens a', el), { yPercent: 60, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: calm ? 0 : .5, stagger: .04, delay: calm ? 0 : .12, ease: 'settle' })
  } else {
    gsap.to($$('.nav__lens a', el), { autoAlpha: 0, duration: calm ? 0 : .15 })
    go('bar', { onComplete() { redraw(); el.classList.remove('is-menu') } })
  }
}

/* ---------- small physics: the frame slides on your nose as you scroll ---------- */

let tilt = 0, vt = 0, y = 0, vy = 0, lastY = 0, still = 0
function nose() {
  if (calm || !rig) return
  const sv = clamp((scrollY - lastY) / 60, -1, 1); lastY = scrollY
  vt += (sv * 1.5 - tilt) * .10; vt *= .82; tilt += vt
  vy += (sv * -5 - y) * .12; vy *= .80; y += vy
  if (Math.abs(vt) + Math.abs(vy) + Math.abs(tilt) + Math.abs(y) < .01) { if (still++ > 2) return } else still = 0
  rig.style.transform = S.open || busy ? '' : `translateY(${y.toFixed(2)}px) rotate(${(tilt * (small ? .5 : .55)).toFixed(3)}deg)`
}
export function nod(k = 1) { vy += 5 * k; vt += (Math.random() > .5 ? .5 : -.5) * k; still = 0 }

/* ---------- letters widen near the pointer, like type under a lens ---------- */

function magnify() {
  $$('.nav__lens a', el).forEach(a => {
    const t = a.textContent; a.setAttribute('aria-label', t)
    a.innerHTML = `<span aria-hidden="true">${[...t].map(c => `<i>${c}</i>`).join('')}</span>`
  })
  if (touch || calm) return
  const L = $$('.nav__lens i', el)
  P.ul.forEach((ul, k) => {
    ul.addEventListener('pointermove', e => {
      L.forEach(i => { const b = i.getBoundingClientRect(), d = Math.abs(e.clientX - b.left - b.width / 2), v = clamp(1 - d / 46); i.style.fontVariationSettings = `"wdth" ${100 + 25 * v}, "wght" ${560 + 340 * v}` })
      const x = e.clientX; P.glint[k].style.transform = `translateX(${x}px) skewX(-18deg)`; P.glint[k].style.opacity = .22
    })
    ul.addEventListener('pointerleave', () => { L.forEach(i => { i.style.fontVariationSettings = '' }); P.glint[k].style.opacity = 0 })
  })
}

/* ---------- boot ---------- */

export function setBag(count) {
  P.count.textContent = count
  P.bag.setAttribute('aria-label', `Bag ${count} ${count === 1 ? 'pair' : 'pairs'}`)
  P.bag.classList.toggle('has', count > 0)
}
export const bagSpot = () => { const b = P.count.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 } }
export function setShade(on) { P.shade.setAttribute('aria-pressed', on) }

function layout() {
  vw = document.documentElement.clientWidth; vh = innerHeight
  small = vw < 700
  el.classList.toggle('is-small', small)
  art.setAttribute('viewBox', `0 0 ${vw} ${vh}`); art.style.width = vw + 'px'; art.style.height = vh + 'px'
  place()
}
export function initNav() {
  el = $('#nav'); art = $('.nav__art', el); rig = $('.nav__rig', el)
  const id = s => $('#' + s, art)
  P = { frame: id('n-frame'), shine: id('n-shine'), glassL: id('n-gl'), glassR: id('n-gr'), clipL: id('n-cl'), clipR: id('n-cr'), clipT: id('n-ct'), tube: id('n-tube'), drop: id('n-drop'),
    riv: $$('.n-riv', art), glint: $$('.n-glint', art), eyes: id('n-eyes'), eye: $$('.n-eye', art), lid: $$('.n-lid', art), pupil: $$('.n-pupil', art),
    ul: $$('.nav__lens', el), logo: $('.nav__logo', el), bag: $('.nav__bag', el), count: $('.nav__bag b', el), shade: $('.nav__shade', el), menu: $('.nav__menu', el), box: $('.nav__word', el), word: $('.nav__word span', el) }
  P.links = [...P.ul, P.logo, P.bag, P.shade, P.menu]
  magnify()
  layout()
  Object.assign(S, pose(calm ? 'bar' : 'cover'))
  draw()

  el.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]')
    if (a) { e.preventDefault(); nod(1.4); travel(a.hash.slice(1) || 'top') }
  })
  P.menu.addEventListener('click', () => toggleMenu())
  P.bag.addEventListener('click', () => { nod(.6); toggleMenu(false); listeners.bag.forEach(f => f()) })
  P.shade.addEventListener('click', () => listeners.shade.forEach(f => f()))
  addEventListener('keydown', e => { if (e.key === 'Escape' && menu) { toggleMenu(false); P.menu.focus() } })

  let w0 = vw
  refit = () => {
    late = false
    if (menu && !small) { menu = false; hold(false); el.classList.remove('is-menu'); gsap.set($$('.nav__lens a', el), { clearProps: 'all' }) }
    if (vw !== w0 || !menu) { w0 = vw; gsap.killTweensOf(S); Object.assign(S, pose(menu ? 'menu' : folded ? 'fold' : 'bar')); arms(false); run(active, true); redraw() }
  }
  addEventListener('resize', () => { layout(); busy ? late = true : refit() })

  // arms fold away while you read down the page, and open again when you head back up
  let py = scrollY, acc = 0
  addEventListener('scroll', () => {
    const d = scrollY - py; py = scrollY
    acc = Math.sign(d) === Math.sign(acc) ? acc + d : d
    if (busy || menu || small) return
    const want = scrollY > innerHeight * .5 && acc > 60 ? true : acc < -40 || scrollY < 60 ? false : folded
    if (want !== folded) { folded = want; el.classList.toggle('is-folded', folded); go(folded ? 'fold' : 'bar'); arms() }
  }, { passive: true })
  el.addEventListener('focusin', () => { if (folded && !busy) { folded = false; el.classList.remove('is-folded'); go('bar'); arms() } })
  gsap.ticker.add(nose)
  run('top', true)
}

/** First thing you see: you are already wearing them. They lift off and become the navbar. */
export function openShades() {
  if (calm) { gsap.set(P.links, { autoAlpha: 1 }); return gsap.timeline() }
  busy = true
  el.classList.add('is-cover')
  gsap.set(P.links, { autoAlpha: 0 }); gsap.set(el, { '--veil': 1 })
  const b = pose('bar'), { yl, yr, ...rest } = b
  return gsap.timeline({ onUpdate: redraw, onComplete: settled })
    .to(el, { '--veil': 0, duration: .3 }, 0)
    .to(S, { ...rest, duration: 1, ease: 'settle' }, .04)
    .to(S, { yr, duration: .9, ease: 'settle' }, 0)
    .to(S, { yl, duration: .9, ease: 'settle' }, .08)
    .to(P.links, { autoAlpha: 1, duration: .4 }, .5)
}

export function spy(sections) {
  let on = null
  const tick = () => {
    if (busy) return
    const y = innerHeight * .42
    let id = 'top'
    for (const s of sections) { const b = s.getBoundingClientRect(); if (b.top + (parseFloat(s.dataset.land || 0) * innerHeight * .8) <= y) id = s.id }
    if (id !== on || active !== id) { on = id; run(id) }
  }
  addEventListener('scroll', tick, { passive: true }); tick()
}
