import { box, type Color, cyl, jointed, spread, tube } from '../kit.ts'
import type { Part } from '../mesh.ts'

interface Outfit {
  coat: Color
  trousers: Color
  skin?: Color
  hair?: Color
  hands?: Color
  // Drawn on the head, above 1.42.
  hat: Part[]
  // Drawn on the trunk.
  gear?: Part[]
  rifle?: boolean
  long?: boolean
}

const HIP = 0.78
const SHOULDER = 1.28

// About 1.75 tall, the height sight is computed with.
const person = ({ coat, trousers, skin = 'skin', hair, hands = skin, hat, gear = [], rifle, long }: Outfit): Part[] => [
  box(0, 0, HIP - 0.05, 0.4, 0.26, 0.57, coat, [1.12, 1]),
  box(0, 0, HIP - 0.02, 0.43, 0.28, 0.07, 'black'),
  ...(long ? [box(0, 0, 0.42, 0.5, 0.36, 0.36, coat, [0.82, 0.75])] : []),
  cyl(0, 0, 1.28, 0.07, 0.1, skin, 6),
  box(0, 0, 1.36, 0.24, 0.25, 0.27, skin, [0.95, 0.95]),
  box(0, -0.135, 1.45, 0.05, 0.04, 0.06, skin),
  ...(hair ? [box(0, 0.05, 1.42, 0.26, 0.2, 0.23, hair)] : []),
  ...hat,
  ...gear,
  ...spread([-1, 1], (side) =>
    jointed(
      side < 0 ? 'leg-left' : 'leg-right',
      [side * 0.11, 0, HIP],
      [box(side * 0.11, 0, 0.1, 0.16, 0.19, HIP - 0.1, trousers), box(side * 0.11, -0.04, 0, 0.17, 0.3, 0.13, 'black')],
    ),
  ),
  ...spread([-1, 1], (side) =>
    jointed(
      side < 0 ? 'arm-left' : 'arm-right',
      [side * 0.27, 0, SHOULDER],
      [
        box(side * 0.28, 0, 0.82, 0.12, 0.15, 0.46, coat),
        box(side * 0.28, -0.01, 0.72, 0.1, 0.12, 0.11, hands),
        ...(rifle && side > 0
          ? [tube(0.2, -0.2, 0.86, 0.025, 0.75, 'black', 'Y', 5), box(0.2, 0.12, 0.78, 0.05, 0.3, 0.12, 'wood_dark')]
          : []),
      ],
    ),
  ),
]

const cap = (color: Color, peak: Color = 'black') => [
  cyl(0, 0, 1.6, 0.15, 0.06, color, 10, 0.18),
  cyl(0, 0, 1.66, 0.18, 0.04, color, 10),
  box(0, -0.18, 1.6, 0.22, 0.12, 0.025, peak),
]
const helmet = (color: Color) => [cyl(0, 0, 1.54, 0.19, 0.05, color, 10, 0.18), cyl(0, 0, 1.59, 0.175, 0.13, color, 10, 0.09)]
const beret = (color: Color) => [cyl(0.02, 0, 1.61, 0.15, 0.05, color, 10, 0.19), cyl(0.04, 0, 1.66, 0.19, 0.03, color, 10, 0.1)]
const pouches = (color: Color) => [
  ...spread([-0.13, 0.13], (x) => box(x, -0.15, 0.84, 0.13, 0.07, 0.14, color)),
  box(0, 0.19, 0.88, 0.3, 0.13, 0.32, color),
]
const vest = (color: Color) => [
  box(0, 0, 0.88, 0.45, 0.32, 0.36, color),
  ...spread([-0.12, 0, 0.12], (x) => box(x, -0.17, 0.9, 0.09, 0.05, 0.14, 'black')),
]

export const infiltrator = () =>
  person({
    coat: 'leaf_dark',
    trousers: 'black',
    hands: 'black',
    hat: [box(0, 0, 1.54, 0.27, 0.28, 0.12, 'black'), box(0, 0, 1.34, 0.26, 0.27, 0.1, 'black')],
    gear: [box(0.24, 0, 0.62, 0.05, 0.08, 0.2, 'steel')],
  })
export const marksman = () =>
  person({
    coat: 'olive',
    trousers: 'olive_dark',
    hat: beret('olive_dark'),
    hair: 'wood',
    gear: [box(0, 0.18, 0.85, 0.3, 0.12, 0.36, 'khaki')],
    rifle: true,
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
      cyl(0, 0, 1.58, 0.25, 0.025, 'wood_dark', 12),
      cyl(0, 0, 1.6, 0.15, 0.13, 'wood_dark', 10, 0.12),
      cyl(0, 0, 1.605, 0.155, 0.03, 'black', 10),
    ],
    long: true,
    gear: [box(0, -0.14, 1.05, 0.06, 0.02, 0.24, 'red')],
  })
export const technician = () =>
  person({ coat: 'blue', trousers: 'navy', hat: cap('blue', 'navy'), hair: 'black', gear: [box(0.24, 0, 0.7, 0.1, 0.26, 0.2, 'red')] })

export const guard1943 = () =>
  person({ coat: 'field_grey', trousers: 'field_grey', hat: helmet('olive_dark'), gear: pouches('wood_dark'), rifle: true })
export const officer1943 = () =>
  person({
    coat: 'field_grey',
    trousers: 'olive_dark',
    hat: cap('field_grey'),
    long: true,
    gear: [box(0, -0.14, 1.12, 0.1, 0.02, 0.08, 'gold'), box(0, 0, 1.25, 0.46, 0.2, 0.04, 'red')],
  })
export const guardColdWar = () =>
  person({ coat: 'khaki', trousers: 'khaki', hat: helmet('olive'), gear: pouches('olive_dark'), rifle: true })
export const officerColdWar = () =>
  person({
    coat: 'olive',
    trousers: 'navy',
    hat: [...cap('olive'), cyl(0, 0, 1.625, 0.17, 0.03, 'red', 10)],
    gear: [box(0, 0, 1.25, 0.46, 0.2, 0.04, 'gold')],
  })
export const guard2020s = () =>
  person({
    coat: 'black',
    trousers: 'iron',
    hat: helmet('black'),
    hands: 'black',
    gear: [...vest('navy'), box(0, -0.13, 1.48, 0.22, 0.04, 0.07, 'iron')],
    rifle: true,
  })
export const officer2020s = () => person({ coat: 'white', trousers: 'black', hat: beret('red'), hair: 'black', gear: vest('black') })
