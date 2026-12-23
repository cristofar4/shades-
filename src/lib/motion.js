import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { CustomEase } from 'gsap/CustomEase'
import Lenis from 'lenis'

gsap.registerPlugin(ScrollTrigger, CustomEase)
CustomEase.create('pour', '0.7, 0, 0.12, 1')
CustomEase.create('settle', '0.16, 1.02, 0.24, 1')

export { gsap, ScrollTrigger }

export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
export const touch = matchMedia('(hover: none)').matches
export const $ = (s, c = document) => c.querySelector(s)
export const $$ = (s, c = document) => [...c.querySelectorAll(s)]
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const lerp = (a, b, t) => a + (b - a) * t
export const span = (v, a, b) => clamp((v - a) / (b - a))
export const smooth = t => t * t * (3 - 2 * t)

export let lenis = null
export function startScroll() {
  if (calm) return
  lenis = new Lenis({ lerp: 0.12, wheelMultiplier: 1, touchMultiplier: 1.4 })
  lenis.on('scroll', ScrollTrigger.update)
  gsap.ticker.add(t => lenis.raf(t * 1000))
  gsap.ticker.lagSmoothing(0)
}

/** A late font or a scrollbar moves things just as much as a resized window does, so everyone measures again for those too. */
export function watchSize() {
  const root = document.documentElement, again = () => dispatchEvent(new Event('resize'))
  let w = root.clientWidth
  new ResizeObserver(() => { if (root.clientWidth !== w) { w = root.clientWidth; again() } }).observe(root)
  document.fonts?.addEventListener?.('loadingdone', again)
}

/** Where a section starts once every pinned distance is counted. */
export function topOf(el) {
  return Math.round(el.getBoundingClientRect().top + scrollY + (parseFloat(el.dataset.land || 0) * innerHeight))
}
export function jump(y) {
  if (lenis) lenis.scrollTo(y, { immediate: true, force: true })
  else scrollTo({ top: y, behavior: 'instant' })
}
export function glide(y) {
  if (lenis) lenis.scrollTo(y, { duration: 1.1 })
  else scrollTo({ top: y, behavior: calm ? 'instant' : 'smooth' })
}
export const hold = on => { if (lenis) on ? lenis.stop() : lenis.start(); document.documentElement.classList.toggle('held', on) }

/** Runs fn once an element comes near the screen. */
export function near(el, fn, margin = '60% 0px') {
  const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); fn() } }, { rootMargin: margin })
  io.observe(el)
}
/** Tells fn whether an element is on screen, so loops can sleep. */
export function visible(el, fn, margin = '0px') {
  new IntersectionObserver(es => fn(es[es.length - 1].isIntersecting), { rootMargin: margin }).observe(el)
}
