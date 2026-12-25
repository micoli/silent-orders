import { ball, box, type Color, cyl, jointed, oval, shift, spread } from './kit.ts'
import type { Part, Vec3 } from './mesh.ts'

export interface Outfit {
  coat: Color
  trousers: Color
  skin?: Color
  hair?: Color
  hands?: Color
  boots?: Color
  kneePads?: Color
  // Drawn on the head, above 1.42.
  hat: Part[]
  // Drawn on the trunk.
  gear?: Part[]
  // Carried across the chest; the others draw a pistol when they need one.
  rifle?: Part[]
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
export const WAIST = 0.9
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

const legOf = ({ coat, trousers, boots = 'black', kneePads, long }: Outfit, side: -1 | 1, name: string) => {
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
        ...(kneePads ? [box(x, -0.06, KNEE - 0.07, 0.11, 0.05, 0.14, kneePads, [0.8, 0.8])] : []),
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

// About 1.75 tall, the height sight is computed with.
export const person = (outfit: Outfit): Part[] => [
  oval(0, 0, HIP - 0.08, 0.15, 0.115, 0.14, outfit.trousers, 1.12),
  ...jointed('torso', [0, 0, WAIST], trunkOf(outfit)),
  ...jointed('head', [0, 0, NECK], headOf(outfit), 'torso'),
  ...(outfit.rifle ? jointed('rifle', [0, 0, WAIST], outfit.rifle, 'torso') : []),
  ...SIDES.flatMap(([side, name]) => [...armOf(outfit, side, name), ...legOf(outfit, side, name)]),
]
