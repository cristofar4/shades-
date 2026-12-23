/**
 * meld: turns a set of rectangles into one liquid shape.
 *
 * Give it boxes that touch or overlap and it returns a single SVG path around
 * their union, with every corner rounded. Outside corners bulge, inside corners
 * scoop, so neighbouring panels look poured together instead of stacked.
 * The path is recomputed from plain numbers, so animating the boxes animates the liquid.
 */
const q = v => Math.round(v * 4) / 4

export function meld(rects, r = 36, ri = r * 0.8, k = 0.58) {
  const R = rects
    .map(a => ({ x0: q(a.x), y0: q(a.y), x1: q(a.x + a.w), y1: q(a.y + a.h) }))
    .filter(a => a.x1 - a.x0 > 0.5 && a.y1 - a.y0 > 0.5)
  if (!R.length) return ''
  const uniq = l => [...new Set(l)].sort((a, b) => a - b)
  const X = uniq(R.flatMap(a => [a.x0, a.x1]))
  const Y = uniq(R.flatMap(a => [a.y0, a.y1]))
  const nx = X.length - 1, ny = Y.length - 1
  const cell = new Uint8Array(nx * ny)
  for (const a of R) {
    const i0 = X.indexOf(a.x0), i1 = X.indexOf(a.x1), j0 = Y.indexOf(a.y0), j1 = Y.indexOf(a.y1)
    for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) cell[j * nx + i] = 1
  }
  const on = (i, j) => i >= 0 && j >= 0 && i < nx && j < ny && cell[j * nx + i]

  // boundary edges, clockwise with the filled side on the right
  const W = nx + 1
  const out = new Map()
  const add = (a, b) => { const l = out.get(a); l ? l.push(b) : out.set(a, [b]) }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    if (!on(i, j)) continue
    const a = j * W + i, b = a + 1, d = a + W, c = d + 1
    if (!on(i, j - 1)) add(a, b)
    if (!on(i + 1, j)) add(b, c)
    if (!on(i, j + 1)) add(c, d)
    if (!on(i - 1, j)) add(d, a)
  }
  const P = v => [X[v % W], Y[(v / W) | 0]]
  const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])

  let path = ''
  while (out.size) {
    const start = out.keys().next().value
    const loop = [start]
    let cur = start, prev = null
    for (;;) {
      const l = out.get(cur)
      let n = 0
      if (l.length > 1 && prev !== null) {
        // two boxes touching by a corner: turn right so they stay separate shapes
        n = l.findIndex(v => cross(P(prev), P(cur), P(v)) > 0)
        if (n < 0) n = 0
      }
      const nxt = l.splice(n, 1)[0]
      if (!l.length) out.delete(cur)
      prev = cur
      cur = nxt
      if (cur === start) break
      loop.push(cur)
    }
    let pts = loop.map(P)
    pts = settle(pts.filter((p, i) => cross(pts[(i + pts.length - 1) % pts.length], p, pts[(i + 1) % pts.length]) !== 0), r * 0.85, cross)
    path += round(pts, r, ri, k)
  }
  return path
}

/** Two boxes that almost share a corner leave a tiny staircase there. Surface tension would never allow it. */
function settle(pts, t, cross) {
  for (let i = 0; pts.length > 4 && i < pts.length; i++) {
    const n = pts.length, at = j => pts[(j + n) % n]
    const a = at(i - 1), b = at(i), c = at(i + 1)
    const l1 = Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]), l2 = Math.abs(c[0] - b[0]) + Math.abs(c[1] - b[1])
    if (l1 > t || l2 > t) continue
    const ta = cross(at(i - 2), a, b) > 0, tb = cross(a, b, c) > 0, tc = cross(b, c, at(i + 2)) > 0
    if (ta !== tc || ta === tb) continue
    const p = a[0] === at(i - 2)[0] ? [a[0], c[1]] : [c[0], a[1]]
    const drop = new Set([(i - 1 + n) % n, (i + 1) % n])
    pts[i] = p
    pts = pts.filter((_, j) => !drop.has(j))
    i = -1
  }
  return pts
}

function round(pts, r, ri, k) {
  const n = pts.length
  let d = ''
  for (let i = 0; i < n; i++) {
    const a = pts[(i + n - 1) % n], b = pts[i], c = pts[(i + 1) % n]
    const l1 = Math.hypot(b[0] - a[0], b[1] - a[1]), l2 = Math.hypot(c[0] - b[0], c[1] - b[1])
    const u1 = [(b[0] - a[0]) / l1, (b[1] - a[1]) / l1], u2 = [(c[0] - b[0]) / l2, (c[1] - b[1]) / l2]
    const convex = u1[0] * u2[1] - u1[1] * u2[0] > 0
    const s = Math.min(convex ? r : ri, l1 / 2, l2 / 2)
    const h = s * (1 - k)
    const f = (x, y) => `${x.toFixed(1)} ${y.toFixed(1)}`
    d += `${i ? 'L' : 'M'}${f(b[0] - u1[0] * s, b[1] - u1[1] * s)}C${f(b[0] - u1[0] * h, b[1] - u1[1] * h)} ${f(b[0] + u2[0] * h, b[1] + u2[1] * h)} ${f(b[0] + u2[0] * s, b[1] + u2[1] * s)}`
  }
  return d + 'Z'
}

/** Box of an element relative to a positioned ancestor, ignoring transforms. */
export function boxOf(el, root) {
  let x = 0, y = 0, n = el
  while (n && n !== root) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent }
  return { x, y, w: el.offsetWidth, h: el.offsetHeight }
}

export const mix = (a, b, t) => a + (b - a) * t
export const mixBox = (a, b, t) => ({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), w: mix(a.w, b.w, t), h: mix(a.h, b.h, t) })
