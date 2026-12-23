import { gsap, ScrollTrigger, $, $$, calm, clamp, lerp, span, smooth, near, visible, glide } from '../lib/motion.js'
import { portalSpot, zoomStage } from './hero.js'
import * as store from '../store.js'
import { play } from '../lib/sound.js'

/*
 * Scroll through the lens on somebody's face, land inside it, watch it come apart.
 * All positions are in screens scrolled since the section arrived.
 */
const IN = 1, OPEN = 1.5, OUT = 2.35, STEP = .44, SHUT = OUT + 6 * STEP, SIDE = SHUT + .6, END = SIDE + .95

export function initLens() {
  const sec = $('#lens'), pin = $('.lens__pin', sec), inner = $('.lens__in', sec), hero = $('#top'), canvas = $('.lens__gl', sec)
  const head = $('.lens__head', sec), items = $$('.lens__list li', sec), side = $('.lens__side', sec), bar = $('.lens__bar', sec)
  let webgl = false
  try { const c = document.createElement('canvas'); webgl = !!(c.getContext('webgl2')) } catch {}
  if (calm || !webgl) { sec.classList.add('is-still'); delete sec.dataset.land; return }

  sec.style.height = `calc(${(END + 1) * 100} * var(--svh, 1svh))`
  bar.innerHTML = items.map((li, i) => `<button type="button" data-i="${i}" aria-label="${$('h3', li).textContent}">${$('svg', li).outerHTML}</button>`).join('') + '<i aria-hidden="true"></i>'
  const btns = $$('button', bar), puck = $('i', bar)
  const rimSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); rimSvg.setAttribute('class', 'lens__rim'); rimSvg.innerHTML = '<path/>'; pin.prepend(rimSvg)
  const rim = rimSvg.firstChild

  let W = 0, H = 0, spot = null, top = 0, opt = null, v = -1, cur = -1, wide = true
  function size() {
    W = document.documentElement.clientWidth; H = pin.offsetHeight; wide = W >= 900
    hero.style.setProperty('--stick', Math.min(0, H - hero.offsetHeight) + 'px')
    top = sec.getBoundingClientRect().top + scrollY
    spot = null; opt?.size()
  }

  /* ---- the way in ---- */
  const shape = (x, y, a, b, r) => {
    const c = Math.cos(r), s = Math.sin(r), t = .8, u = .62, p = (i, j) => `${(x + i * a * c - j * b * s).toFixed(1)} ${(y + i * a * s + j * b * c).toFixed(1)}`
    return `M${p(-1, 0)}C${p(-1, -t)} ${p(-t, -1)} ${p(0, -1)}C${p(t, -1)} ${p(1, -t)} ${p(1, 0)}C${p(1, u)} ${p(u, 1)} ${p(0, 1)}C${p(-u, 1)} ${p(-1, u)} ${p(-1, 0)}Z`
  }
  let shut = null
  function portal(p) {
    if (p <= 0) { if (shut !== 0) { shut = 0; spot = null; inner.style.visibility = 'hidden'; rimSvg.style.display = 'none'; hero.style.visibility = ''; zoomStage(1) } return }
    if (p >= 1) { if (shut !== 1) { shut = 1; inner.style.visibility = ''; inner.style.clipPath = 'none'; rimSvg.style.display = 'none'; hero.style.visibility = 'hidden'; zoomStage(1) } return }
    if (shut === 0 || shut === 1 || !spot) { spot = portalSpot(); inner.style.visibility = ''; hero.style.visibility = ''; rimSvg.style.display = ''; shut = .5 }
    const a = spot.w / 2, b = spot.h / 2, s1 = Math.hypot(W, H) / 2 * 1.08 / Math.min(a, b), s = Math.exp(Math.log(s1) * Math.pow(p, 1.06))
    const c = Math.pow((s - 1) / (s1 - 1), .55), x = lerp(spot.x, W / 2, c), y = lerp(spot.y, H / 2, c), r = spot.r * Math.PI / 180 * (1 - smooth(clamp(p * 1.5)))
    const g = smooth(span(p, 0, .07)), d = shape(x, y, a * s * g, b * s * g, r)
    inner.style.clipPath = `path("${d}")`
    rim.setAttribute('d', d); rim.style.strokeWidth = (spot.w * .17 * s).toFixed(1); rim.style.opacity = smooth(span(p, .1, .3))
    zoomStage(s < 7 ? s : 7 * Math.pow(s / 7, .5), spot, x - spot.x, y - spot.y)
  }

  /* ---- what the camera sees ---- */
  function pose() {
    if (!opt) return
    const { w: vw, h: vh } = opt.view()
    const a = smooth(span(v, OPEN, OUT)), z = smooth(span(v, SHUT, SIDE)), open = Math.min(span(v, OPEN + .1, OUT), 1 - span(v, SHUT - .05, SHUT + .42)), into = smooth(span(v, 0, IN + .15))
    const s0 = (wide ? Math.min(vw * .58, vh * .98) : vw * .84) / 14.6, s1 = wide ? Math.min(vh * .4 / 4, vw * .066) : Math.min(vh * .25 / 4, vw * .105), s2 = (wide ? vw * .66 : vw * .9) / 16
    const gap = wide ? 1.62 : 1.06
    const t = clamp((v - OUT) / STEP - .5, -.5, 5.5)
    const drift = smooth(span(v, OUT, SHUT)) - .5
    const ry = (wide ? .84 : .8) + drift * .14, eye = (3.6 * Math.cos(ry) + Math.sin(ry)) * s1     // where the open eye sits
    const P = [
      { ry: 0, rx: .1, x: 0, y: wide ? -vh * .07 : -vh * .02, s: s0 * lerp(1.9, 1, into) },
      { ry, rx: wide ? .15 : .24, x: (wide ? -.17 : -.24) * vw - eye, y: wide ? vh * .075 : vh * .13, s: s1 },
      { ry: 1.5708, rx: .02, x: 0, y: wide ? vh * .04 : vh * .06, s: s2 }
    ]
    const m = k => lerp(lerp(P[0][k], P[1][k], a), P[2][k], z)
    opt.set({ ry: m('ry'), rx: m('rx'), x: m('x'), y: m('y'), s: m('s'), open, gap, at: v < OUT - .15 ? -1 : v > SHUT + .1 ? 7 : t, side: z, dim: a * (1 - z), fold: smooth(span(v, SIDE + .45, END + .05)) })
  }

  function words() {
    const h = 1 - span(v, OPEN - .12, OPEN + .22), hi = smooth(span(v, IN - .34, IN))
    head.style.opacity = (h * hi).toFixed(3); head.style.visibility = h * hi > .01 ? '' : 'hidden'
    head.style.transform = `translateY(${((1 - hi) * 60 - (1 - h) * 50).toFixed(1)}px)`
    const i = v > OUT - .12 && v < SHUT + .06 ? clamp(Math.floor((v - OUT) / STEP), 0, 5) : -1
    if (i !== cur) {
      const dir = i > cur ? 1 : -1
      items.forEach((li, k) => {
        if (k === i) { gsap.killTweensOf(li.children); li.classList.add('on'); gsap.fromTo(li.children, { y: 34 * dir, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .6, stagger: .05, ease: 'settle' }) }
        else if (k === cur) { gsap.killTweensOf(li.children); gsap.to(li.children, { y: -24 * dir, autoAlpha: 0, duration: .22, ease: 'power2.in', onComplete: () => li.classList.remove('on') }) }
      })
      btns.forEach((b, k) => k === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'))
      if (i >= 0) { const b = btns[i]; gsap.to(puck, { x: b.offsetLeft, width: b.offsetWidth, autoAlpha: 1, duration: .5, ease: 'settle' }); if (cur >= 0) play('tap') } else gsap.to(puck, { autoAlpha: 0, duration: .2 })
      cur = i
    }
    const b = smooth(span(v, OPEN + .3, OUT)) * (1 - smooth(span(v, SHUT, SHUT + .3)))
    bar.style.opacity = b.toFixed(3); bar.style.visibility = b > .01 ? '' : 'hidden'; bar.style.transform = `translateY(${((1 - b) * 40).toFixed(1)}px)`
    const d = smooth(span(v, SIDE - .12, SIDE + .16)); side.style.opacity = d.toFixed(3); side.style.visibility = d > .01 ? '' : 'hidden'; side.style.transform = `translateY(${((1 - d) * 40).toFixed(1)}px)`
  }

  function tick() {
    const n = clamp((scrollY - top) / H, -.2, END + 1)
    if (Math.abs(n - v) < 1e-5) return
    v = n; portal(v / IN); words(); pose()
  }

  size(); tick()
  gsap.ticker.add(tick)
  ScrollTrigger.addEventListener('refresh', () => { size(); v = -9; tick() })
  addEventListener('resize', () => { size(); v = -9; shut = null; tick() })
  bar.addEventListener('click', e => { const b = e.target.closest('button'); if (b) glide(top + (OUT + (+b.dataset.i + .5) * STEP) * H) })

  near(sec, async () => {
    try {
      const { createOptics } = await import('../three/optics.js')
      opt = await createOptics(canvas, { tint: store.tintHex(), dprCap: W < 900 ? 1.75 : 2 })
      pose(); opt.snap()
      visible(pin, on => opt.run(on))
      store.on('tint', () => opt.tint(store.tintHex()), true)
      sec.classList.add('is-live')
    } catch (e) { console.error(e); sec.classList.add('is-flat') }
  }, '150% 0px')
}
