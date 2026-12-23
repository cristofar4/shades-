// The whole catalogue. `ground` is the tile colour, `ink` the text colour that reads on it,
// `tall` marks photos that do not survive a wide crop.
export const PRODUCTS = [
  { id: 'overhang', name: 'Overhang', kind: 'Flat-top round', word: 'Flat top', tags: ['round'], price: 168, ground: '#a05528', ink: '#f7f1e1', blurb: 'One straight bar across the top, like a porch roof for your eyebrows. Black acetate, dark grey lenses.' },
  { id: 'canopy', name: 'Canopy', kind: 'Gold aviator', word: 'Aviator', tags: ['metal', 'square'], price: 184, ground: '#a41a17', ink: '#f7f1e1', blurb: 'Gold wire, two bridges, honey lenses that fade out before the dashboard. Weighs about as much as an excuse.' },
  { id: 'parasol', name: 'Parasol', kind: 'Round wire', word: 'Round', tags: ['round', 'metal'], price: 158, ground: '#6f702b', ink: '#f7f1e1', blurb: 'Fine gold rims and bottle-green glass. Good on square jaws and people who read outdoors.' },
  { id: 'porch', name: 'Porch', kind: 'Soft square', word: 'Square', tags: ['square'], price: 148, ground: '#eab99f', ink: '#2a1915', blurb: 'The one you reach for without thinking. Matte black front, cola-brown lenses, no opinions about your outfit.' },
  { id: 'cabana', name: 'Cabana', kind: 'Oversized butterfly', word: 'Butterfly', tags: ['square'], price: 172, ground: '#d8c6e0', ink: '#2a1915', blurb: 'Big peach frames with lenses that go from plum to clear. Covers most of a late night.' },
  { id: 'pergola', name: 'Pergola', kind: 'Crystal panto', word: 'Crystal', tags: ['round'], price: 162, ground: '#3f69ad', ink: '#f7f1e1', blurb: 'See-through acetate, amber lenses. Lets a little of you through the slats.' },
  { id: 'palm', tall: true, name: 'Palm', kind: 'Tortoise cat-eye', word: 'Cat-eye', tags: ['square'], price: 166, ground: '#e4d5b7', ink: '#2a1915', blurb: 'Tortoise tips that point at the sky, sea-green lenses that belong next to a pool.' },
  { id: 'awning', name: 'Awning', kind: 'Browline', word: 'Browline', tags: ['metal', 'square'], price: 164, ground: '#c4cda4', ink: '#2a1915', blurb: 'All the shade up top, a thin steel wire underneath. Grey lenses that lighten as they go down.' },
  { id: 'shutter', name: 'Shutter', kind: 'Flip-up round', word: 'Flip-up', tags: ['round', 'metal'], price: 196, ground: '#eeb1b3', ink: '#2a1915', blurb: 'Dark lenses on a hinge. Flip them up for the menu, flip them down for the bill.' },
  { id: 'trellis', tall: true, name: 'Trellis', kind: 'Gold-rim round', word: 'Gold rim', tags: ['round', 'metal'], price: 176, ground: '#2a1915', ink: '#f7f1e1', blurb: 'Black glass in a gold line. Flowers not included, though they do help.' },
  { id: 'skylight', name: 'Skylight', kind: 'Clear blue panto', word: 'Clear', tags: ['round', 'clear'], price: 138, ground: '#a9c6dc', ink: '#2a1915', blurb: 'For the hours you spend indoors pretending to be outdoors. Smoky frame, clear lenses.' },
  { id: 'curtain', tall: true, name: 'Curtain', kind: 'White oversized', word: 'Oversized', tags: ['square', 'clear'], price: 142, ground: '#a41a17', ink: '#f7f1e1', blurb: 'Bright white, very large, impossible to lose on a sofa. Clear lenses, prescription friendly.' }
]
export const byId = id => PRODUCTS.find(p => p.id === id)

export const TINTS = [
  { id: 'soot', name: 'Soot', hex: '#1b1412' },
  { id: 'tinto', name: 'Tinto', hex: '#b01c18' },
  { id: 'cola', name: 'Cola', hex: '#8a4216' },
  { id: 'honey', name: 'Honey', hex: '#e2a11c' },
  { id: 'moss', name: 'Moss', hex: '#6c7a28' },
  { id: 'dusk', name: 'Dusk', hex: '#3f6fb8' }
]

export const FILTERS = [
  { id: 'all', name: 'All' }, { id: 'round', name: 'Round' }, { id: 'square', name: 'Square' }, { id: 'metal', name: 'Metal' }, { id: 'clear', name: 'Clear lens' }
]
export const money = n => '$' + n.toLocaleString('en-US')
