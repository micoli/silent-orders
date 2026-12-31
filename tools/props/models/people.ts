import { beret, cap, helmet, pouches } from '../gear.ts'
import { box, type Color, cyl, oval, spread } from '../kit.ts'
import { person } from '../person.ts'
import { boltRifle } from '../rifles.ts'

export const infiltrator = () =>
  person({
    coat: 'leaf_dark',
    trousers: 'black',
    hands: 'black',
    hat: [
      oval(0, 0, 1.555, 0.124, 0.138, 0.05, 'black'),
      oval(0, 0, 1.605, 0.124, 0.138, 0.055, 'black', 0.5),
      oval(0, -0.005, 1.35, 0.1, 0.108, 0.115, 'black', 1.22),
    ],
    gear: [box(0.19, 0, 0.84, 0.04, 0.07, 0.2, 'black'), ...spread([-0.1, 0.1], (x) => box(x, -0.14, 0.95, 0.05, 0.03, 0.34, 'black'))],
    knife: true,
  })
export const marksman = () =>
  person({
    coat: 'olive',
    trousers: 'olive_dark',
    hat: beret('olive_dark'),
    hair: 'wood',
    gear: [box(0, 0.18, 0.85, 0.3, 0.12, 0.36, 'khaki')],
    rifle: boltRifle,
  })
export const sapper = () =>
  person({
    coat: 'orange',
    trousers: 'wood_dark',
    hat: helmet('yellow'),
    gear: [box(0, 0.21, 0.84, 0.36, 0.18, 0.42, 'wood_dark'), box(0, 0.21, 1.26, 0.38, 0.2, 0.05, 'wood')],
  })
export const diver = () =>
  person({
    coat: 'navy',
    trousers: 'navy',
    hands: 'black',
    hat: [box(0, 0, 1.5, 0.27, 0.28, 0.16, 'navy'), box(0, -0.13, 1.48, 0.2, 0.05, 0.08, 'glass')],
    gear: spread([-0.09, 0.09], (x) => cyl(x, 0.2, 0.82, 0.08, 0.44, 'yellow', 8)),
  })
export const spy = () =>
  person({
    coat: 'wood_dark',
    trousers: 'black',
    hat: [
      cyl(0, 0, 1.58, 0.225, 0.025, 'wood_dark', 12),
      cyl(0, 0, 1.6, 0.15, 0.13, 'wood_dark', 10, 0.12),
      cyl(0, 0, 1.605, 0.155, 0.03, 'red', 10),
    ],
    hair: 'copper',
    woman: true,
    long: true,
    gear: [cyl(0, 0, 1.4, 0.09, 0.045, 'red', 8), box(0.05, -0.145, 1.2, 0.06, 0.03, 0.2, 'red')],
  })
export const technician = () =>
  person({ coat: 'blue', trousers: 'navy', hat: cap('blue', 'navy'), hair: 'black', gear: [box(0.24, 0, 0.7, 0.1, 0.26, 0.2, 'red')] })

export const guard1943 = () =>
  person({ coat: 'field_grey', trousers: 'field_grey', hat: helmet('olive_dark'), gear: pouches('wood_dark'), rifle: boltRifle })
export const officer1943 = () =>
  person({
    coat: 'field_grey',
    trousers: 'olive_dark',
    hat: cap('field_grey'),
    long: true,
    moustache: true,
    gear: [box(0, -0.14, 1.12, 0.1, 0.02, 0.08, 'gold'), box(0, 0, 1.25, 0.46, 0.2, 0.04, 'red')],
  })

export const ambassador = () =>
  person({
    coat: 'black',
    trousers: 'black',
    hair: 'iron',
    hat: [cyl(0, 0, 1.6, 0.2, 0.025, 'black', 12), cyl(0, 0, 1.62, 0.13, 0.17, 'black', 12)],
    gear: [box(0, -0.14, 1.12, 0.07, 0.02, 0.24, 'red'), box(-0.1, -0.14, 1.22, 0.05, 0.02, 0.05, 'gold')],
    long: true,
    moustache: true,
  })
export const banker = () =>
  person({
    coat: 'field_grey',
    trousers: 'field_grey',
    hair: 'black',
    hat: [cyl(0, 0, 1.59, 0.17, 0.025, 'iron', 12), oval(0, 0, 1.61, 0.125, 0.135, 0.11, 'iron', 0.55)],
    gear: [box(0, -0.14, 1.14, 0.06, 0.02, 0.2, 'navy'), box(0.27, 0, 0.56, 0.08, 0.3, 0.2, 'wood_dark')],
  })
export const captive = () => person({ coat: 'khaki', trousers: 'wood_dark', hair: 'wood_dark', hat: [] })
export const resistant = () =>
  person({
    coat: 'wood',
    trousers: 'navy',
    hair: 'black',
    hat: beret('black'),
    gear: [box(0, -0.14, 1.04, 0.1, 0.02, 0.34, 'cream'), box(0.1, -0.142, 1.18, 0.05, 0.02, 0.06, 'red')],
  })
// One drawing for each member of a group in turn, so that a file is not one coat repeated.
const civilian = (coat: Color, trousers: Color, hair: Color, hat: Color, woman = false) =>
  person({
    coat,
    trousers,
    hair,
    woman,
    hat: woman
      ? [oval(0, 0.012, 1.55, 0.14, 0.15, 0.14, hat, 0.55)]
      : [cyl(0, 0, 1.59, 0.18, 0.025, hat, 12), oval(0, 0, 1.61, 0.125, 0.135, 0.1, hat, 0.8)],
    gear: [
      box(0, -0.135, 1.34, 0.22, 0.05, 0.09, 'cream'),
      box(-0.3, 0, 0.6, 0.14, 0.26, 0.2, 'khaki', [0.8, 0.7]),
      box(-0.3, 0, 0.8, 0.05, 0.08, 0.06, 'sand'),
    ],
    long: true,
  })
export const deportee = () => civilian('wood', 'navy', 'wood_dark', 'wood_dark')
export const deportee2 = () => civilian('red', 'black', 'black', 'red', true)
export const deportee3 = () => civilian('navy', 'wood_dark', 'iron', 'black')
export const deportee4 = () => civilian('sand', 'wood_dark', 'copper', 'blue', true)
