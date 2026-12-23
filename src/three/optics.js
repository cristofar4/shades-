import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, BufferGeometry, Float32BufferAttribute, MeshPhysicalMaterial, MeshStandardMaterial, MeshBasicMaterial,
  PMREMGenerator, PlaneGeometry, SphereGeometry, CanvasTexture, Color, Vector3, DirectionalLight, SRGBColorSpace, ACESFilmicToneMapping, DoubleSide, BackSide, FrontSide, CatmullRomCurve3, TubeGeometry, Matrix4, RepeatWrapping
} from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import model from './shades.glb?inline'          // packed into this file, because some hosts refuse to serve .glb

/*
 * The take-apart. One pair of glasses and six real sheets of "lens" that slide out of the
 * right eye. Everything is driven from outside by a handful of numbers (see `set`).
 */

const lerp = (a, b, t) => a + (b - a) * t
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const smooth = t => t * t * (3 - 2 * t)

/* a dark studio with a few long lamps, so black plastic has something to reflect */
function studio(renderer) {
  const s = new Scene(), lamp = (x, y, z, w, h, c, k) => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(c).multiplyScalar(k), side: DoubleSide }))
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m)
  }
  s.add(new Mesh(new SphereGeometry(30, 24, 16), new MeshBasicMaterial({ color: '#2a0506', side: BackSide })))
  lamp(0, 14, 3, 22, 3.2, '#fff1dd', 13)
  lamp(-15, 5, 7, 2.2, 17, '#ffe2c4', 9)
  lamp(16, 3, 5, 1.6, 15, '#ff5a3c', 9)
  lamp(5, 8, 15, 9, 1.4, '#ffffff', 9)
  lamp(0, -13, 2, 26, 5, '#7a0d10', 3)
  lamp(-4, 3, -16, 20, 5, '#ff6a4a', 3)
  const g = new PMREMGenerator(renderer), t = g.fromScene(s, .025).texture
  g.dispose()
  return t
}

/* outline of a mesh seen from the front, as evenly spaced points around its centre */
function outline(mesh, root, n = 128) {
  mesh.updateWorldMatrix(true, false)
  const m = new Matrix4().copy(root.matrixWorld).invert().multiply(mesh.matrixWorld), p = mesh.geometry.attributes.position, v = new Vector3(), c = new Vector3(), pts = []
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); pts.push([v.x, v.y, v.z]); c.add(v) }
  c.divideScalar(p.count)
  // convex hull, then the distance to it along evenly spaced directions
  const q = pts.map(k => [k[0] - c.x, k[1] - c.y]).sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
  const half = l => { const h = []; for (const k of l) { while (h.length > 1 && cr(h[h.length - 2], h[h.length - 1], k) <= 0) h.pop(); h.push(k) } h.pop(); return h }
  const hull = [...half(q), ...half([...q].reverse())]
  let out = []
  for (let i = 0; i < n; i++) {
    const x = Math.cos(i / n * Math.PI * 2), y = Math.sin(i / n * Math.PI * 2)
    let best = 0
    for (let k = 0; k < hull.length; k++) {
      const [ax, ay] = hull[k], [bx, by] = hull[(k + 1) % hull.length], ex = bx - ax, ey = by - ay, den = x * ey - y * ex
      if (Math.abs(den) < 1e-9) continue
      const t = (ax * ey - ay * ex) / den, u = (ax * y - ay * x) / den
      if (t > 0 && u >= -1e-6 && u <= 1 + 1e-6) best = Math.max(best, t)
    }
    out.push(best)
  }
  for (let k = 0; k < 3; k++) out = out.map((r, i) => (out[(i + n - 1) % n] + r * 2 + out[(i + 1) % n]) / 4)
  return { c, pts: out.map((r, i) => [Math.cos(i / n * Math.PI * 2) * r, Math.sin(i / n * Math.PI * 2) * r]) }
}

/* a thin curved sheet cut to that outline */
const BEND = 15
function sheet(o, thick, scale = 1) {
  const n = o.length, R = 14, pos = [], uv = [], idx = []
  const add = (x, y, z) => { pos.push(x, y, z - (x * x + y * y) / (2 * BEND)); uv.push(x / 6 + .5, y / 6 + .5) }
  for (const side of [1, -1]) {
    const base = pos.length / 3
    add(0, 0, side * thick / 2)
    for (let r = 1; r <= R; r++) for (let i = 0; i < n; i++) add(o[i][0] * scale * r / R, o[i][1] * scale * r / R, side * thick / 2)
    for (let i = 0; i < n; i++) { const a = base + 1 + i, b = base + 1 + (i + 1) % n; side > 0 ? idx.push(base, a, b) : idx.push(base, b, a) }
    for (let r = 1; r < R; r++) for (let i = 0; i < n; i++) {
      const a = base + 1 + (r - 1) * n + i, b = base + 1 + (r - 1) * n + (i + 1) % n, c = a + n, d = b + n
      side > 0 ? idx.push(a, c, d, a, d, b) : idx.push(a, d, c, a, b, d)
    }
  }
  const e0 = pos.length / 3
  for (const side of [1, -1]) for (let i = 0; i < n; i++) add(o[i][0] * scale, o[i][1] * scale, side * thick / 2)
  for (let i = 0; i < n; i++) { const a = e0 + i, b = e0 + (i + 1) % n, c = a + n, d = b + n; idx.push(a, c, b, b, c, d) }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals()
  return g
}
const rim = (o, r) => new TubeGeometry(new CatmullRomCurve3(o.filter((_, i) => i % 3 === 0).map(([x, y]) => new Vector3(x, y, -(x * x + y * y) / (2 * BEND))), true), 160, r, 6, true)

function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; return t }

export async function createOptics(canvas, { tint = '#1b1412', dprCap = 2 } = {}) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
  renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05
  const scene = new Scene(), cam = new PerspectiveCamera(24, 1, 1, 200)
  scene.environment = studio(renderer)
  const key = new DirectionalLight('#fff0dc', 1.6); key.position.set(-6, 10, 12); scene.add(key)
  const back = new DirectionalLight('#ff4a30', 2.2); back.position.set(8, 3, -10); scene.add(back)

  const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder)
  const gltf = await loader.parseAsync(Uint8Array.from(atob(model.slice(model.indexOf(',') + 1)), c => c.charCodeAt(0)).buffer, '')
  const root = new Group(), rig = new Group(), glasses = gltf.scene
  rig.add(glasses); root.add(rig); scene.add(root)
  const find = n => glasses.getObjectByName(n)
  const acetate = new MeshPhysicalMaterial({ color: '#17100e', roughness: .2, metalness: 0, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: 1.15 })
  const steel = new MeshStandardMaterial({ color: '#d9c3a0', roughness: .28, metalness: 1, envMapIntensity: 1.5 })
  const glass = new MeshPhysicalMaterial({ color: tint, roughness: .04, metalness: 0, transparent: true, opacity: .8, clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: 1.5, side: FrontSide, depthWrite: false })
  const glassR = glass.clone()
  glasses.traverse(o => { if (!o.isMesh) return; const m = o.material.name; o.material = m === 'steel' ? steel : m === 'lens' ? (o.name === 'lensR' ? glassR : glass) : acetate; if (m === 'lens') o.renderOrder = 2 })
  root.updateMatrixWorld(true)

  // name engraved on the outside of each temple
  const mark = canvasTex(1024, 128, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = '#e9cf9f'; x.font = '800 92px "Mona Sans Variable", Arial'; x.textBaseline = 'middle'; try { x.letterSpacing = '6px' } catch {} x.fillText('TINTO', 6, h / 2 + 4); x.font = '600 50px "Mona Sans Variable", Arial'; try { x.letterSpacing = '1px' } catch {} x.fillText('Porch  52-18-145', 420, h / 2 + 6) })
  const markM = new MeshStandardMaterial({ map: mark, transparent: true, roughness: .35, metalness: .7, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false })
  const L = find('templeL_pivot'), Rr = find('templeR_pivot')
  ;[[L, -1], [Rr, 1]].forEach(([p, s]) => {
    const m = new Mesh(new PlaneGeometry(5.6, .7), markM); m.rotation.y = s * Math.PI / 2; m.position.set(s * .385, .06, -3.9); p.add(m)
  })

  // six sheets
  const lens = find('lensR'), o = outline(lens, glasses), stack = new Group()
  stack.position.copy(o.c); glasses.add(stack)
  const lines = canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#6b6b6b'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; for (let i = 0; i < w; i += 16) x.fillRect(i, 0, 6, h) }); lines.wrapS = lines.wrapT = RepeatWrapping
  const mk = (k, thick) => new MeshPhysicalMaterial({ roughness: .06, metalness: 0, transparent: true, side: DoubleSide, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: 1.3, depthWrite: false, ...k, userData: { op: k.opacity } })
  const spec = [
    { m: mk({ color: '#ffe9d6', opacity: .16, envMapIntensity: 2.2 }), t: .05, edge: '#fff3e2' },
    { m: mk({ color: '#ff9d7a', opacity: .3, iridescence: 1, iridescenceIOR: 1.9, iridescenceThicknessMinimum: 220, iridescenceThicknessMaximum: 520, metalness: .25, envMapIntensity: 2.4 }), t: .03, edge: '#ffc7b0' },
    { m: mk({ color: tint, opacity: .9 }), t: .16, edge: '#ffd9c2' },
    { m: mk({ color: '#c9b7a2', opacity: .46, map: lines, alphaMap: lines, roughness: .3 }), t: .04, edge: '#fff0dc' },
    { m: mk({ color: '#c8b8ff', opacity: .26, envMapIntensity: 1.8 }), t: .3, edge: '#d9ccff' },
    { m: mk({ color: '#7de0c0', opacity: .2, envMapIntensity: 2.4, metalness: .2 }), t: .04, edge: '#c9ffe9' }
  ]
  const sheets = spec.map((s, i) => {
    const g = new Group(), body = new Mesh(sheet(o.pts, s.t, .985), s.m), e = new Mesh(rim(o.pts, .026), new MeshBasicMaterial({ color: s.edge, transparent: true, opacity: .7, depthWrite: false }))
    body.renderOrder = 10 - i; e.renderOrder = 20 - i
    g.add(body, e); stack.add(g)
    return { g, body, e, m: s.m, op: s.m.opacity, on: 0 }
  })
  // three drops of water that refuse to sit on the oil-repellent film
  const water = new MeshPhysicalMaterial({ color: '#fff', roughness: .02, transparent: true, opacity: .5, clearcoat: 1, envMapIntensity: 3, depthWrite: false })
  const drops = [[-1.1, .7, .2], [.5, -.35, .3], [1.35, .85, .14], [-.4, -1.1, .13]].map(([x, y, r]) => { const d = new Mesh(new SphereGeometry(r, 24, 18), water); d.position.set(x, y, .04 - (x * x + y * y) / (2 * BEND)); d.scale.z = .55; d.renderOrder = 30; sheets[1].g.add(d); return d })

  let w = 1, h = 1, dirty = true, raf = 0, live = false, last = 0, soft = 1, seen = 0, spent = 0
  const T = { ry: 0, rx: 0, rz: 0, x: 0, y: 0, z: 0, s: 1, open: 0, gap: 1.5, at: -1, fold: 0, dim: 0 }
  const C = { ...T, ry: -.5 }

  function size() {
    w = canvas.clientWidth; h = canvas.clientHeight; if (!w || !h) return
    const dpr = Math.min(devicePixelRatio || 1, dprCap)
    renderer.setPixelRatio(Math.max(Math.min(1, dpr), dpr * soft)); renderer.setSize(w, h, false)
    cam.aspect = w / h; cam.position.set(0, 0, 60); cam.updateProjectionMatrix(); dirty = true
  }
  /** world units visible at the middle of the scene */
  const view = () => { const vh = 2 * 60 * Math.tan(cam.fov * Math.PI / 360); return { w: vh * cam.aspect, h: vh } }

  function apply() {
    rig.rotation.set(C.rx, C.ry, C.rz, 'XYZ'); root.position.set(C.x, C.y, C.z); root.scale.setScalar(C.s)
    // turn around the middle of the whole pair, temples included
    glasses.position.set(0, 0, lerp(1.2, 7, C.side || 0))
    const e = smooth(clamp(C.open))
    sheets.forEach((s, i) => {
      const on = clamp(1 - Math.abs(C.at - i)) * e
      const d = (5 - i) * C.gap * e
      s.g.position.set(0, on * .5, d + .02 * (5 - i) + on * .1)
      s.g.scale.setScalar(1 + on * .1)
      const other = e * (C.at > -.6 && C.at < 5.6 ? 1 : 0)
      s.m.opacity = s.op * lerp(1, lerp(.62, 1.35, on), other) * smooth(clamp(C.open * 2.4))
      s.e.material.opacity = lerp(.55, lerp(.34, 1, on), other) * smooth(clamp(C.open * 3))
      s.g.visible = C.open > .004
    })
    drops.forEach((d, i) => { const k = smooth(clamp(1 - Math.abs(C.at - 1) * .9)) * e; d.scale.set(k, k, .55 * k + .001); d.position.y = [.7, -.35, .85, -1.1][i] - (1 - k) * .6 })
    glassR.opacity = .8 * (1 - smooth(clamp(C.open * 4)))
    lens.visible = glassR.opacity > .01
    L.rotation.y = -C.fold * 1.5; Rr.rotation.y = C.fold * 1.42
    const dim = 1 - .55 * C.dim
    acetate.envMapIntensity = 1.15 * dim; steel.envMapIntensity = 1.5 * dim; glass.envMapIntensity = 1.5 * (1 - .8 * C.dim)
  }
  function frame(t) {
    raf = live ? requestAnimationFrame(frame) : 0
    const gap = last ? t - last : 0, dt = Math.min(.05, gap / 1000 || .016); last = t
    const k = 1 - Math.exp(-dt * 8.5)
    let move = 0
    for (const a in T) { const d = (T[a] ?? 0) - (C[a] ?? 0); if (Math.abs(d) > 1e-4) { C[a] = (C[a] ?? 0) + d * k; move = 1 } else C[a] = T[a] ?? 0 }
    if (!move && !dirty) return
    dirty = false; apply(); renderer.render(scene, cam)
    // a phone that cannot keep up gets a slightly softer picture instead of a slower one
    if (gap > 4 && gap < 250 && soft > .5) { spent += gap; if (++seen === 24) { if (spent / seen > 27) { soft *= .8; size() } seen = spent = 0 } }
  }
  size()
  return {
    view, size,
    set(v) { Object.assign(T, v) },
    snap() { Object.assign(C, T); dirty = true },
    tint(hex) { glass.color.set(hex); glassR.color.set(hex); spec[2].m.color.set(hex); dirty = true },
    run(on) { if (on === live) return; live = on; if (on) { last = 0; dirty = true; raf = requestAnimationFrame(frame) } else cancelAnimationFrame(raf) },
    draw() { Object.assign(C, T); apply(); renderer.render(scene, cam) },
    renderer
  }
}
