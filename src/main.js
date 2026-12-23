import './styles/base.css'
import './styles/nav.css'
import './styles/hero.css'
import './styles/lens.css'
import './styles/shop.css'
import './styles/story.css'
import { gsap, $, $$, startScroll, watchSize } from './lib/motion.js'
import { initNav, openShades, onNav, setBag, spy, travel } from './nav.js'
import { initHero, intro, poke } from './sections/hero.js'
import { initLens } from './sections/lens.js'
import { initShop } from './sections/shop.js'
import { initQuick } from './sections/quick.js'
import { initBag } from './sections/bag.js'
import { initView } from './sections/view.js'
import { initWorn } from './sections/worn.js'
import { initCrew } from './sections/crew.js'
import { initCase, initFoot } from './sections/case.js'
import { initWash } from './sections/wash.js'
import { pours } from './lib/pour.js'
import * as store from './store.js'

startScroll()
initNav()
const bag = initBag(), quick = initQuick(bag), add = bag.add
initHero({ quick, add })
initLens()
initShop({ quick, add })
initView()
initWorn({ quick })
initCrew({ quick })
initCase()
initFoot()
initWash()
pours()
watchSize()

store.on('bag', () => { setBag(store.count()); if (store.count()) poke('r4', 'dh', 14) }, true)
onNav('bag', bag.open)
$('.tray').addEventListener('click', bag.open)
spy($$('main section[id]'))
addEventListener('click', e => {
  const a = e.target.closest('a[data-go]'); if (!a) return
  e.preventDefault(); const id = a.hash.slice(1), d = a.closest('dialog')
  d ? bag.close(() => travel(id)) : travel(id)
})

const go = () => { openShades(); intro() }
document.readyState === 'complete' ? go() : addEventListener('load', go, { once: true })
if (import.meta.env.DEV) { window.__t = { travel, gsap, store, bag, quick }; if (window.__manual) { gsap.ticker.remove(gsap.updateRoot); const t0 = gsap.ticker.time; window.__step = t => gsap.updateRoot(t0 + t) } }
