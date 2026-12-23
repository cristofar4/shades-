import { gsap, $, calm, touch, clamp, lerp, span, smooth, visible } from '../lib/motion.js'
import { TINTS } from '../data/products.js'
import * as store from '../store.js'
import { play } from '../lib/sound.js'

/*
 * A photo that is out of focus until you hold the shades up to it.
 * FRAME is the rendered front in its own pixels; the two lens outlines are the ones it was modelled from.
 */
const FRAME = { w: 1900, h: 620, cy: 310, cx: 950, dx: 303.5, k: 87.96 }
const FACE = { x: .505, y: .327, w: 1900, h: 1580 }        // where the face is in the photo, and how big the photo is
const LENS = (() => {                                     // right lens, model units, centre at 0,0
  const w = 4.9, h = 4.4, n = 2.8, taper = .09, pts = []
  for (let i = 0; i < 64; i++) {
    const a = i / 64 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), e = s > 0 ? n : 2.05
    let x = Math.sign(c) * Math.abs(c) ** (2 / e) * w / 2; const y = Math.sign(s) * Math.abs(s) ** (2 / e) * h / 2
    x *= 1 + taper * (y / (h / 2)); pts.push([x, y])
  }
  return pts
})()

export function initView() {
  const sec = $('#view'), stage = $('.view__stage', sec), frame = $('.view__frame', sec), sharp = $('.view__sharp', sec), hint = $('.view__hint', sec), pics = [$('.view__soft', sec), $('.view__sharp img', sec)]
  let W = 0, H = 0, fw = 0, held = false, on = false, live = false, face = { x: 0, y: 0 }
  const at = { x: .5, y: .5, r: 0 }, to = { x: .5, y: .5 }, pan = { y: 0 }
  let last = ''

  $('.view__tints', sec).innerHTML = TINTS.map(t => `<button type="button" data-t="${t.id}" style="--c:${t.hex}" aria-label="${t.name}" title="${t.name}"><i></i></button>`).join('')
  $('.view__tints', sec).addEventListener('click', e => { const b = e.target.closest('button'); if (b) { store.setTint(b.dataset.t); play('drop') } })
  store.on('tint', id => { for (const b of $('.view__tints', sec).children) b.setAttribute('aria-pressed', b.dataset.t === id); sec.classList.toggle('is-clear', id === 'soot') }, true)

  function size() {
    W = stage.clientWidth; H = stage.clientHeight; fw = W < 700 ? W * 1.46 : Math.min(W * .98, H * 1.75)
    frame.style.width = fw + 'px'; frame.style.height = fw * FRAME.h / FRAME.w + 'px'; last = ''
    const w = pics[1].offsetWidth, h = pics[1].offsetHeight, s = Math.max(w / FACE.w, h / FACE.h)      // same sums as object-fit: cover at 53% 30%
    face = { x: (w - FACE.w * s) * .53 + FACE.x * FACE.w * s, y: (h - FACE.h * s) * .3 + FACE.y * FACE.h * s }
  }
  const hole = (x, y, m, s, r) => {
    const c = Math.cos(r), q = Math.sin(r)
    return 'M' + LENS.map(([a, b]) => { const px = (m * FRAME.dx + m * a * FRAME.k) * s, py = -b * FRAME.k * s; return `${(x + px * c - py * q).toFixed(1)} ${(y + px * q + py * c).toFixed(1)}` }).join('L') + 'Z'
  }
  function draw() {
    const x = at.x * W, y = at.y * H, s = fw / FRAME.w, key = `${x.toFixed(1)},${y.toFixed(1)},${at.r.toFixed(4)},${pan.y.toFixed(1)}`
    if (key === last) return
    last = key
    frame.style.transform = `translate(${(x - fw / 2).toFixed(1)}px, ${(y - fw * FRAME.h / FRAME.w / 2).toFixed(1)}px) rotate(${at.r.toFixed(4)}rad)`
    sharp.style.clipPath = `path("${hole(x, y, 1, s, at.r)}${hole(x, y, -1, s, at.r)}")`
    for (const p of pics) p.style.transform = `translateY(${pan.y.toFixed(1)}px)`
  }
  function tick() {
    if (!live) return
    const b = sec.getBoundingClientRect(), t = clamp(-b.top / Math.max(1, b.height - H)), into = clamp((H - b.top) / H)
    pan.y = calm ? 0 : -Math.max(0, pics[1].offsetHeight - H) * .5 * smooth(t)          // starts at 0 so the pour above lines up with the sky
    if (!held && !on) {                                   // nobody is touching them: scrolling passes one lens over the face, then the other
      const d = FRAME.dx * fw / FRAME.w, up = calm ? 1 : smooth(span(into, .35, 1)), side = calm ? -1 : lerp(-1, 1, smooth(span(t, .2, .85)))
      to.x = lerp(.62, (face.x + side * d) / W, up); to.y = lerp(1.05, clamp((face.y + pan.y) / H, (78 + fw * .145) / H, .7), up)
    }
    const k = calm ? 1 : held ? .34 : .13, vx = (to.x - at.x) * k
    at.x += vx; at.y += (to.y - at.y) * k
    at.r += ((calm ? 0 : clamp(vx * 5, -.16, .16)) - at.r) * .12
    draw()
  }
  const move = e => { const b = stage.getBoundingClientRect(); to.x = clamp((e.clientX - b.left) / W, .06, .94); to.y = clamp((e.clientY - b.top) / H, .1, .92) }

  if (!touch) {
    stage.addEventListener('pointermove', e => { on = true; move(e); sec.classList.add('is-used') })
    stage.addEventListener('pointerleave', () => { on = false })
  } else {
    // thumbs drag sideways, the page keeps scrolling up and down
    let x0 = 0, s0 = 0
    frame.addEventListener('pointerdown', e => { held = true; x0 = e.clientX; s0 = to.x; frame.setPointerCapture(e.pointerId) })
    frame.addEventListener('pointermove', e => { if (held) { to.x = clamp(s0 + (e.clientX - x0) / W, .02, .98); sec.classList.add('is-used') } })
    const up = () => { if (held) { held = false; on = Math.abs(to.x - .5) > .08; setTimeout(() => { on = false }, 1600) } }
    frame.addEventListener('pointerup', up); frame.addEventListener('pointercancel', up)
  }
  let kt
  frame.addEventListener('keydown', e => {
    const d = { ArrowLeft: [-.05, 0], ArrowRight: [.05, 0], ArrowUp: [0, -.06], ArrowDown: [0, .06] }[e.key]; if (!d) return
    e.preventDefault(); on = true; clearTimeout(kt); to.x = clamp(to.x + d[0], .06, .94); to.y = clamp(to.y + d[1], .1, .92); sec.classList.add('is-used')
  })
  frame.addEventListener('blur', () => { kt = setTimeout(() => { on = false }, 800) })

  size(); addEventListener('resize', size); pics[1].addEventListener('load', size)
  visible(sec, v => { live = v }, '20% 0px')
  gsap.ticker.add(tick); live = true; tick(); live = false
  if (!calm) {
    // each word climbs out from behind its own baseline, so it never crosses the lines below
    const o = { trigger: stage, start: 'top 45%' }
    gsap.fromTo($('.view__words', sec).children, { yPercent: 105, clipPath: 'inset(-10% -12% 105% -12%)' }, { yPercent: 0, clipPath: 'inset(-10% -12% -24% -12%)', duration: 1, stagger: .12, ease: 'settle', clearProps: 'transform,clipPath', scrollTrigger: o })
    gsap.from(hint, { autoAlpha: 0, duration: .6, delay: .7, scrollTrigger: o })
  }
}
