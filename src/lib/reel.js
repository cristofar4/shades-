/*
 * The case opening, rendered as 31 frames and flicked through by scroll or by the bag drawer.
 * Frames arrive coarse to fine, and until one is there its nearest neighbour stands in.
 */
const N = 31, cache = []
let started = false
const ok = im => im && im.complete && im.naturalWidth

function load(done) {
  if (!started) {
    started = true
    const order = [0, 30]
    for (const step of [8, 4, 2, 1]) for (let i = 0; i < N; i += step) if (!order.includes(i)) order.push(i)
    for (const i of order) { const im = new Image(); im.decoding = 'async'; im.src = `./img/case-${String(i).padStart(2, '0')}.webp`; cache[i] = im }
  }
  cache.forEach(im => { if (!im.complete) im.addEventListener('load', done, { once: true }) })
  done()
}

/** `draw(t)` paints the lid at t, from 0 (shut) to 1 (wide open). */
export function reel(canvas) {
  const c = canvas.getContext('2d'), o = { at: 0 }
  let want = 0, shown = -1
  o.draw = t => {
    want = Math.min(1, Math.max(0, t))
    const i = Math.round(want * (N - 1))
    let k = -1
    for (let d = 0; d < N && k < 0; d++) k = ok(cache[i - d]) ? i - d : ok(cache[i + d]) ? i + d : -1
    if (k < 0 || k === shown) return
    shown = k
    c.clearRect(0, 0, canvas.width, canvas.height); c.drawImage(cache[k], 0, 0, canvas.width, canvas.height)
  }
  o.load = () => load(() => o.draw(want))
  return o
}
