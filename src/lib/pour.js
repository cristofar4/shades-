import { $, $$, calm, clamp } from './motion.js'

/*
 * Sections do not stack here, they pour. The colour of the next one climbs over the last in
 * uneven columns that run into each other, then settles flat. A section that opens on a photo
 * pours the photo itself, mirrored at the seam, so there is no line where one becomes the other.
 */
const EDGE = [0, .13, .28, .42, .58, .71, .86, 1], RISE = [.4, .92, .26, 1, .5, .8, .18]

export function pours() {
  const all = $$('[data-pour]').map(sec => {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), pic = sec.dataset.mirror && $(sec.dataset.mirror, sec), id = `pour-${sec.id}`
    s.setAttribute('class', 'pour'); s.setAttribute('aria-hidden', 'true')
    s.innerHTML = pic ? `<defs><clipPath id="${id}"><path/></clipPath></defs><g clip-path="url(#${id})"><image href="${pic.getAttribute('src')}" preserveAspectRatio="none"/></g>` : '<path/>'
    sec.prepend(s)
    const p = $('path', s), o = { sec, s, p, last: -1, flip: sec.dataset.pour % 2 }
    if (!pic) p.style.fill = getComputedStyle(sec).backgroundColor
    else {
      const im = $('image', s), [px, py] = getComputedStyle(pic).objectPosition.split(' ').map(v => parseFloat(v) / 100)
      o.fit = () => {
        const ratio = pic.naturalWidth ? pic.naturalWidth / pic.naturalHeight : 1.2025
        const W = pic.clientWidth, H = pic.clientHeight, w = Math.max(W, H * ratio), h = w / ratio
        im.setAttribute('width', w); im.setAttribute('height', h); im.setAttribute('y', (H - h) * py)
        im.setAttribute('transform', `translate(${(W - w) * px} ${s.clientHeight}) scale(1 -1)`)
      }
      o.fit(); pic.addEventListener('load', o.fit)
    }
    return o
  })
  const draw = o => {
    const w = o.s.clientWidth, h = o.s.clientHeight, t = o.sec.getBoundingClientRect().top, H = innerHeight
    if (t > H + h + 60 || t < -80) return
    const k = calm ? .55 : clamp((H + h * .4 - t) / (H * .95))
    if (Math.abs(k - o.last) < .0015) return
    o.last = k
    const few = w < 700, n = few ? 4 : 7, x = few ? [0, .22, .5, .74, 1] : EDGE, r = clamp(w * .034, 20, 50)
    const top = i => { const j = o.flip ? n - 1 - i : i; return h - h * RISE[few ? j + 1 : j] * Math.sin(Math.PI * clamp(k * 1.15 - (j * 37 % 11) / 60)) }
    let d = `M-60 ${h + 40}V${top(0).toFixed(1)}`
    for (let i = 1; i < n; i++) {
      const a = top(i - 1), b = top(i), c = (o.flip ? 1 - x[n - i] : x[i]) * w
      d += `H${(c - r).toFixed(1)}C${(c + r * .1).toFixed(1)} ${a.toFixed(1)} ${(c - r * .1).toFixed(1)} ${b.toFixed(1)} ${(c + r).toFixed(1)} ${b.toFixed(1)}`
    }
    o.p.setAttribute('d', d + `H${w + 60}V${h + 40}Z`)
  }
  const run = () => all.forEach(draw)
  addEventListener('scroll', run, { passive: true })
  addEventListener('resize', () => { all.forEach(o => { o.last = -1; o.fit?.() }); run() })
  run()
}
