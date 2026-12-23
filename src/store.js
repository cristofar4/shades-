import { PRODUCTS, TINTS, byId } from './data/products.js'

/* One small state object with listeners. It survives a reload where the browser allows it. */
const KEY = 'tinto'
const state = { tint: 'soot', shade: false, bag: {}, likes: [] }
try {
  const s = JSON.parse(localStorage.getItem(KEY) || '{}')
  if (TINTS.some(t => t.id === s.tint)) state.tint = s.tint
  for (const [id, n] of Object.entries(s.bag || {})) if (byId(id) && n > 0) state.bag[id] = Math.min(9, n | 0)
  if (Array.isArray(s.likes)) state.likes = s.likes.filter(l => typeof l === 'string').slice(0, 20)
} catch {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ tint: state.tint, bag: state.bag, likes: state.likes })) } catch {} }

const subs = {}
export const on = (k, f, now) => { (subs[k] ||= []).push(f); if (now) f(state[k], state) }
const tell = (k, extra) => (subs[k] || []).forEach(f => f(state[k], state, extra))

export const tintHex = () => TINTS.find(t => t.id === state.tint).hex
export const get = k => state[k]
export function setTint(id) { state.tint = id; document.documentElement.style.setProperty('--tint', tintHex()); save(); tell('tint') }
export function setShade(v = !state.shade) { state.shade = v; tell('shade') }
export function toggleLike(id) {
  state.likes = state.likes.includes(id) ? state.likes.filter(l => l !== id) : [...state.likes, id]
  save(); tell('likes')
}
export const count = () => Object.values(state.bag).reduce((a, b) => a + b, 0)
export const total = () => PRODUCTS.reduce((a, p) => a + p.price * (state.bag[p.id] || 0), 0)
export function put(id, d = 1, from) {
  const n = Math.max(0, Math.min(9, (state.bag[id] || 0) + d))
  if (n) state.bag[id] = n; else delete state.bag[id]
  save(); tell('bag', { id, d, from })
}
document.documentElement.style.setProperty('--tint', tintHex())
