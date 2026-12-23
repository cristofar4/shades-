# Tinto

A one-page shop for sunglasses. The navbar is a pair of glasses, the hero is a collage of melted panels with someone crouching on it, and each section pours into the next.

Tinto is a placeholder name. Checkout and email sign-up are demos: nothing is charged, sent or stored, apart from the bag, likes and tint, which are kept in the visitor's own browser.

## Run it

```sh
npm install
npm run dev      # work on it
npm run build    # finished site in dist/
npm run preview  # look at the finished site
```

`dist/` is plain files with relative paths, so any static host will serve it, from any folder.

## What is on the page

| Section | What happens |
| --- | --- |
| Navbar | Links sit in the lenses, logo and bag on the arms. Click a link and both lenses drop over the page, blink, and lift off at the new section. On phones the lenses grow into the menu. |
| Hero | Swap between four people and six tints. The panels melt into new shapes, and the tint is poured into the real lenses in the photo. |
| Lens | Scroll through the worn lens into a live 3D pair that comes apart in six layers. |
| Shop | Twelve frames, filters, a closer look, add to bag. |
| View | The photo is out of focus until you hold the shades up to it. |
| Worn | A wheel of street photos to scroll, drag or flick. |
| Crew | Four clay characters, one per face shape. Flip a switch and the right frame lands on their nose. |
| Case | The case opens as you scroll. The bag drawer opens the same way. |

## Change things

| To change | Edit |
| --- | --- |
| Products, prices, tints, filters | `src/data/products.js` |
| Product pictures | `public/img/p-<id>.webp` (cut-out, square) and `public/img/s-<id>.webp` (on location) |
| Street photos | `src/data/worn.js` and `public/img/w-<id>.webp` |
| People in the hero | `LOOKS` in `src/sections/hero.js` |
| Clay characters | `CREW` in `src/sections/crew.js` |
| Colours | the top of `src/styles/base.css` |
| Words | `index.html` |

## Before selling anything

1. Replace the stock product photos with your own. See [CREDITS.md](CREDITS.md).
2. Connect a checkout where `.bag__pay` is handled in `src/sections/bag.js`.
3. Connect the sign-up form in `initFoot`, in `src/sections/case.js`.
4. Check the claims in the lens section (UV400, polarised and so on) against the lenses you really sell.

## How the unusual parts work

- `src/lib/meld.js` joins rectangles into one rounded, liquid outline. The hero panels, product tiles and crew cards all use it.
- `src/nav.js` draws the glasses from a handful of numbers, so the bar, the menu and the full-screen blink are one shape moving between poses.
- `src/lib/pour.js` draws the edge where one section pours over the last.
- `src/three/optics.js` is the live 3D lens. It loads only when a visitor gets close to it.
- `src/lib/reel.js` plays the 31 rendered frames of the case.

Visitors who ask their device for less motion get a still version of every section. Everything can be reached by keyboard.
