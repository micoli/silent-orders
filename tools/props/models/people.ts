import { ball, box, type Color, cyl, jointed, oval, shift, spread, tube } from '../kit.ts'
import type { Part, Vec3 } from '../mesh.ts'

interface Outfit {
  coat: Color
  trousers: Color
  skin?: Color
  hair?: Color
  hands?: Color
  boots?: Color
  // Drawn on the head, above 1.42.
  hat: Part[]
  // Drawn on the trunk.
  gear?: Part[]
  // Carried across the chest; the others draw a pistol when they need one.
  rifle?: boolean
  long?: boolean
  moustache?: boolean
  knife?: boolean
  // A narrow waist, thinner arms, painted lips and hair down to the shoulders.
  woman?: boolean
}

// Pivots of the joints, which `src/game/pose.ts` knows as well.
const HIP = 0.86
const KNEE = 0.47
const ANKLE = 0.09
const WAIST = 0.9
const SHOULDER = 1.36
const ELBOW = 1.08
const WRIST = 0.82
const NECK = 1.42
const SIDES = [
  [-1, 'right'],
  [1, 'left'],
] as const

const longHair = (hair: Color) => [
  oval(0, 0.055, 1.37, 0.135, 0.085, 0.26, hair, 0.92),
  ...spread([-0.118, 0.118], (x) => box(x, -0.02, 1.4, 0.045, 0.12, 0.24, hair)),
]

const headOf = ({ skin = 'skin', hair, hat, moustache, woman }: Outfit) => [
  oval(0, -0.01, 1.44, 0.085, 0.095, 0.09, skin, 1.3),
  oval(0, 0, 1.53, 0.112, 0.124, 0.11, skin, 1),
  oval(0, 0, 1.64, 0.112, 0.124, 0.06, skin, 0.55),
  box(0, -0.13, 1.53, 0.035, 0.05, 0.06, skin, [0.7, 0.5]),
  ...spread([-0.045, 0.045], (x) => box(x, -0.118, 1.575, 0.028, 0.02, 0.028, 'black')),
  ...spread([-0.115, 0.115], (x) => box(x, 0.01, 1.53, 0.03, 0.05, 0.06, skin)),
  ...(moustache ? [box(0, -0.125, 1.505, 0.1, 0.03, 0.022, 'wood_dark')] : []),
  ...(hair ? [oval(0, 0.025, 1.5, 0.122, 0.118, 0.13, hair), oval(0, 0.012, 1.63, 0.122, 0.13, 0.075, hair, 0.6)] : []),
  ...(woman ? [box(0, -0.115, 1.492, 0.055, 0.03, 0.02, 'red')] : []),
  ...(woman && hair ? longHair(hair) : []),
  ...shift(hat, 0, 0, 0.05),
]

const womanTrunk = (coat: Color) => [
  oval(0, 0, 0.86, 0.178, 0.13, 0.14, coat, 0.74),
  oval(0, 0, 1, 0.132, 0.1, 0.16, coat, 1.34),
  oval(0, -0.02, 1.16, 0.177, 0.146, 0.1, coat, 0.98),
  oval(0, -0.018, 1.26, 0.174, 0.143, 0.11, coat, 1.03),
  oval(0, 0, 1.37, 0.184, 0.132, 0.065, coat, 0.42),
  oval(0, 0, 0.98, 0.142, 0.11, 0.05, 'black'),
  box(0, -0.112, 0.982, 0.05, 0.02, 0.045, 'gold'),
]

const manTrunk = (coat: Color) => [
  oval(0, 0, 0.86, 0.165, 0.12, 0.24, coat, 1.1),
  oval(0, 0, 1.1, 0.182, 0.132, 0.2, coat, 1.12),
  oval(0, 0, 1.3, 0.204, 0.148, 0.075, coat, 1.02),
  oval(0, 0, 1.375, 0.208, 0.15, 0.065, coat, 0.42),
  oval(0, 0, 0.88, 0.178, 0.133, 0.055, 'black'),
  box(0, -0.133, 0.885, 0.05, 0.02, 0.045, 'gold'),
]

const trunkOf = ({ coat, skin = 'skin', gear = [], woman }: Outfit) => [
  ...(woman ? womanTrunk(coat) : manTrunk(coat)),
  cyl(0, 0, 1.38, 0.062, 0.09, skin, 8),
  ...gear,
]

const pistol = (x: number) => [
  box(x, -0.05, WRIST - 0.18, 0.03, 0.05, 0.1, 'black'),
  box(x, -0.02, WRIST - 0.2, 0.035, 0.15, 0.05, 'black'),
]
const blade = (x: number) => [
  box(x, -0.01, WRIST - 0.24, 0.02, 0.045, 0.16, 'steel'),
  box(x, -0.01, WRIST - 0.1, 0.03, 0.06, 0.06, 'black'),
]

const armOf = ({ coat, skin = 'skin', hands = skin, knife, rifle, woman }: Outfit, side: -1 | 1, name: string) => {
  const x = side * 0.222
  const slim = woman ? 0.82 : 1
  const at = (z: number): Vec3 => [x, 0, z]
  return [
    ...jointed(
      `arm-${name}`,
      at(SHOULDER),
      [ball(x, 0, SHOULDER, 0.075 * slim, coat), oval(x, 0, ELBOW, 0.052 * slim, 0.056 * slim, SHOULDER - ELBOW, coat, 1.3, 8)],
      'torso',
    ),
    ...jointed(
      `forearm-${name}`,
      at(ELBOW),
      [
        ball(x, 0, ELBOW, 0.054 * slim, coat),
        oval(x, 0, WRIST, 0.042 * slim, 0.046 * slim, ELBOW - WRIST, coat, 1.24, 8),
        oval(x, 0, WRIST - 0.01, 0.048 * slim, 0.052 * slim, 0.035, coat, 1, 8),
        box(x, -0.005, WRIST - 0.1, 0.05, 0.08, 0.1, hands, [0.9, 0.85]),
        box(x - side * 0.03, -0.035, WRIST - 0.075, 0.025, 0.03, 0.06, hands),
      ],
      `arm-${name}`,
    ),
    ...(side < 0 && !rifle ? jointed('pistol', at(WRIST), pistol(x), 'forearm-right') : []),
    ...(side < 0 && knife ? jointed('knife', at(WRIST), blade(x), 'forearm-right') : []),
  ]
}

const legOf = ({ coat, trousers, boots = 'black', long }: Outfit, side: -1 | 1, name: string) => {
  const x = side * 0.092
  const at = (z: number): Vec3 => [x, 0, z]
  return [
    ...jointed(`leg-${name}`, at(HIP), [
      oval(x, 0, KNEE, 0.066, 0.072, HIP - KNEE + 0.03, trousers, 1.32, 8),
      ...(long ? [oval(side * 0.085, 0, 0.5, 0.135, 0.165, 0.42, coat, 0.78, 8)] : []),
    ]),
    ...jointed(
      `shin-${name}`,
      at(KNEE),
      [
        ball(x, 0, KNEE, 0.068, trousers),
        oval(x, 0, 0.3, 0.06, 0.066, KNEE - 0.3, trousers, 1.08, 8),
        oval(x, 0, ANKLE, 0.056, 0.062, 0.23, boots, 1.28, 8),
      ],
      `leg-${name}`,
    ),
    ...jointed(
      `foot-${name}`,
      at(ANKLE),
      [
        box(x, 0.01, 0.02, 0.105, 0.16, 0.11, boots, [0.9, 0.75]),
        box(x, -0.1, 0.02, 0.105, 0.13, 0.07, boots, [0.85, 0.7]),
        box(x, -0.04, 0, 0.112, 0.26, 0.025, 'tyre'),
      ],
      `shin-${name}`,
    ),
  ]
}

// Held at its grip, the barrel to the front.
const RIFLE: Part[] = [
  box(0, 0.14, WAIST - 0.03, 0.045, 0.24, 0.1, 'wood_dark', [0.9, 1]),
  box(0, -0.06, WAIST - 0.01, 0.05, 0.22, 0.075, 'black'),
  box(0, -0.29, WAIST, 0.045, 0.26, 0.055, 'wood_dark'),
  tube(0, -0.42, WAIST + 0.045, 0.014, 0.42, 'black', 'Y', 6),
  box(0, -0.1, WAIST - 0.12, 0.035, 0.07, 0.12, 'black'),
  box(0, -0.6, WAIST + 0.05, 0.012, 0.02, 0.04, 'black'),
]

// About 1.75 tall, the height sight is computed with.
const person = (outfit: Outfit): Part[] => [
  oval(0, 0, HIP - 0.08, 0.15, 0.115, 0.14, outfit.trousers, 1.12),
  ...jointed('torso', [0, 0, WAIST], trunkOf(outfit)),
  ...jointed('head', [0, 0, NECK], headOf(outfit), 'torso'),
  ...(outfit.rifle ? jointed('rifle', [0, 0, WAIST], RIFLE, 'torso') : []),
  ...SIDES.flatMap(([side, name]) => [...armOf(outfit, side, name), ...legOf(outfit, side, name)]),
]

const cap = (color: Color, peak: Color = 'black') => [
  cyl(0, 0, 1.6, 0.15, 0.06, color, 10, 0.18),
  cyl(0, 0, 1.66, 0.18, 0.04, color, 10),
  box(0, -0.18, 1.6, 0.22, 0.12, 0.025, peak),
]
const helmet = (color: Color) => [
  oval(0, 0, 1.55, 0.175, 0.19, 0.03, color, 0.92, 12),
  oval(0, 0, 1.58, 0.158, 0.17, 0.08, color, 0.92, 12),
  oval(0, 0, 1.66, 0.145, 0.156, 0.055, color, 0.5, 12),
]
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
  person({ coat: 'field_grey', trousers: 'field_grey', hat: helmet('olive_dark'), gear: pouches('wood_dark'), rifle: true })
export const officer1943 = () =>
  person({
    coat: 'field_grey',
    trousers: 'olive_dark',
    hat: cap('field_grey'),
    long: true,
    moustache: true,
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
