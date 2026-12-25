import { beret, cap, chestRig, helmet, shades, ushanka } from '../gear.ts'
import { box, cyl, oval, spread, tube } from '../kit.ts'
import { person } from '../person.ts'
import { assaultRifle, scopedRifle } from '../rifles.ts'

export const infiltratorColdWar = () =>
  person({
    coat: 'black',
    trousers: 'olive_dark',
    hands: 'wood_dark',
    hair: 'wood_dark',
    hat: [oval(0, 0.005, 1.56, 0.138, 0.148, 0.05, 'navy'), oval(0, 0.005, 1.61, 0.13, 0.14, 0.07, 'navy', 0.6)],
    gear: [
      cyl(0, 0, 1.38, 0.08, 0.07, 'black', 8),
      ...spread([-0.13, 0.13], (x) => box(x, -0.01, 0.96, 0.045, 0.33, 0.42, 'wood')),
      box(0.2, -0.02, 1.02, 0.06, 0.12, 0.18, 'wood_dark'),
      ...spread([0.92, 0.98, 1.04], (z) => cyl(0, 0.19, z, 0.13, 0.045, 'sand', 10)),
    ],
    knife: true,
  })
export const marksmanColdWar = () =>
  person({
    coat: 'leaf_dark',
    trousers: 'olive_dark',
    hat: beret('wood_dark'),
    hair: 'wood',
    gear: [...chestRig('khaki'), tube(0, 0.18, 1.28, 0.08, 0.38, 'olive', 'X', 8)],
    rifle: scopedRifle,
  })
export const sapperColdWar = () =>
  person({
    coat: 'khaki',
    trousers: 'olive_dark',
    hands: 'wood_dark',
    hat: [
      ...helmet('orange'),
      box(0, -0.17, 1.6, 0.24, 0.05, 0.08, 'black'),
      ...spread([-0.055, 0.055], (x) => box(x, -0.198, 1.61, 0.08, 0.02, 0.06, 'glass')),
    ],
    gear: [
      box(0, -0.01, 0.98, 0.43, 0.32, 0.3, 'orange'),
      box(0, 0.23, 0.84, 0.36, 0.16, 0.46, 'olive'),
      tube(0, 0.34, 1.06, 0.13, 0.12, 'wood', 'Y', 12),
      tube(0, 0.35, 1.06, 0.1, 0.12, 'red', 'Y', 12),
    ],
  })
export const diverColdWar = () =>
  person({
    coat: 'black',
    trousers: 'black',
    hands: 'orange',
    hat: [
      oval(0, 0.01, 1.4, 0.128, 0.13, 0.08, 'black'),
      oval(0, 0.01, 1.565, 0.13, 0.142, 0.1, 'black', 0.6),
      box(0, -0.13, 1.49, 0.21, 0.05, 0.09, 'orange'),
      box(0, -0.158, 1.505, 0.17, 0.01, 0.06, 'glass'),
    ],
    gear: [
      box(0, -0.15, 1.04, 0.28, 0.1, 0.24, 'olive'),
      ...spread([-0.09, 0.09], (x) => cyl(x, 0.2, 0.82, 0.08, 0.46, 'steel', 8)),
      ...spread([0.95, 1.18], (z) => box(0, 0.2, z, 0.36, 0.18, 0.04, 'orange')),
    ],
  })
export const spyColdWar = () =>
  person({
    coat: 'cream',
    trousers: 'black',
    // A scarf tied under the chin.
    hat: [
      oval(0, 0.02, 1.545, 0.138, 0.142, 0.06, 'red'),
      oval(0, 0.02, 1.605, 0.138, 0.142, 0.06, 'red', 0.6),
      ...spread([-0.128, 0.128], (x) => box(x, 0, 1.38, 0.035, 0.14, 0.2, 'red')),
      box(0, 0.13, 1.36, 0.24, 0.04, 0.2, 'red'),
      box(0, -0.08, 1.35, 0.09, 0.05, 0.05, 'red'),
      shades(),
    ],
    hair: 'copper',
    woman: true,
    long: true,
    gear: [
      ...spread([-0.05, 0.05], (x) => spread([1.08, 1.2], (z) => box(x, -0.165, z, 0.025, 0.02, 0.025, 'wood_dark'))),
      box(0.2, 0.02, 0.76, 0.07, 0.2, 0.16, 'wood_dark'),
    ],
  })
export const technicianColdWar = () =>
  person({
    coat: 'white',
    trousers: 'iron',
    hat: [
      ...spread([-0.05, 0.05], (x) => [
        box(x, -0.13, 1.515, 0.075, 0.015, 0.06, 'black'),
        box(x, -0.139, 1.525, 0.05, 0.006, 0.04, 'glass'),
      ]),
    ],
    hair: 'black',
    long: true,
    gear: [
      box(0, -0.145, 1.1, 0.05, 0.02, 0.26, 'navy'),
      ...spread([-0.02, 0.02], (x) => box(0.11 + x, -0.15, 1.2, 0.015, 0.02, 0.09, 'blue')),
      box(0.24, 0, 0.7, 0.1, 0.26, 0.2, 'wood_dark'),
    ],
  })

export const guardColdWar = () =>
  person({
    coat: 'khaki',
    trousers: 'khaki',
    hat: ushanka('field_grey', 'wood_dark'),
    hands: 'wood_dark',
    gear: [...chestRig('olive_dark'), box(0.19, 0.06, 0.78, 0.09, 0.2, 0.2, 'olive_dark')],
    long: true,
    rifle: assaultRifle,
  })
export const officerColdWar = () =>
  person({
    coat: 'olive',
    trousers: 'navy',
    hat: [
      ...cap('olive'),
      cyl(0, 0, 1.625, 0.17, 0.03, 'red', 10),
      cyl(0, 0, 1.68, 0.21, 0.03, 'olive', 10),
      box(0, -0.18, 1.63, 0.05, 0.03, 0.05, 'gold'),
    ],
    gear: [
      box(0, 0, 1.25, 0.46, 0.2, 0.04, 'gold'),
      ...spread([-0.05, 0.05], (x) => box(x, -0.13, 1.32, 0.05, 0.05, 0.06, 'red')),
      ...spread([0.06, 0.1, 0.14], (x, i) => [
        box(x, -0.15, 1.18, 0.034, 0.02, 0.05, i % 2 ? 'blue' : 'red'),
        box(x, -0.15, 1.14, 0.03, 0.02, 0.03, 'gold'),
      ]),
    ],
    long: true,
  })
