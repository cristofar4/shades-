import { gsap, $, calm } from '../lib/motion.js'
import * as store from '../store.js'
import { onNav, setShade, nod } from '../nav.js'
import { play } from '../lib/sound.js'

/* Put the shades on and the whole page is seen through the tint you picked. */
export function initWash() {
  const w = $('.wash'), b = $('.shadebtn'), o = { k: 0 }
  const draw = () => { w.style.clipPath = o.k >= .999 ? 'none' : `ellipse(${(70 + 60 * o.k).toFixed(1)}% ${(o.k * 135).toFixed(1)}% at 50% 0%)`; w.style.visibility = o.k > .002 ? 'visible' : 'hidden' }
  onNav('shade', () => store.setShade()); b.addEventListener('click', () => store.setShade())
  store.on('shade', on => {
    setShade(on); b.setAttribute('aria-pressed', on); nod(on ? 1.6 : -1); play(on ? 'drop' : 'tap')
    gsap.killTweensOf(o)
    if (calm) { o.k = on ? 1 : 0; return draw() }
    gsap.to(o, { k: on ? 1 : 0, duration: on ? .9 : .6, ease: 'pour', onUpdate: draw })
  })
}
