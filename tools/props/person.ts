import { type Hairdo, hairOf } from './hair.ts'
import { face, jawOf, type Look, moustache, skinOf } from './head.ts'
import { box, type Color, jointed, oval, shift, spread } from './kit.ts'
import type { Part, Vec3 } from './mesh.ts'
import { limb, loft, type Ring } from './organic.ts'
import { cloth, trunk } from './trunk.ts'

export interface Outfit {
  coat: Color
  trousers: Color
  skin?: Color
  hair?: Color
  hairdo?: Hairdo
  look?: Look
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

const headOf = ({ skin = 'skin', hair, hairdo, hat, moustache: hasMoustache, woman = false, look = {} }: Outfit) => {
  const surface = skinOf(jawOf(look, woman))
  const locks = hair ?? 'hair'
  return [
    ...face(surface, skin, locks, woman, look),
    ...spread([-1, 1], (side) =>
      loft(
        [
          [1.53, 0.008, 0.013, side * 0.103, 0.004],
          [1.552, 0.015, 0.024, side * 0.107, 0.01],
          [1.582, 0.018, 0.029, side * 0.111, 0.016],
          [1.598, 0.009, 0.018, side * 0.108, 0.018],
        ],
        skin,
        6,
      ),
    ),
    ...(hasMoustache ? [moustache(surface, locks)] : []),
    ...(hair ? hairOf(surface, hair, hairdo ?? (woman ? 'long' : 'short')) : []),
    ...shift(hat, 0, 0, 0.05),
  ]
}

const trunkOf = ({ coat, skin = 'skin', gear = [], woman = false }: Outfit) => [
  ...trunk(coat, woman),
  loft(
    [
      [1.39, 0.078, 0.074],
      [1.43, woman ? 0.054 : 0.066, 0.064],
      [1.5, woman ? 0.05 : 0.064, 0.06],
    ],
    // In the shadow of the chin, which draws the jaw.
    skin === 'skin' ? 'skin_shade' : skin,
  ),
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
  const slim = woman ? 0.83 : 1
  const at = (z: number): Vec3 => [x, 0, z]
  const sleeve = (rings: readonly Ring[]) =>
    cloth(
      rings.map(([z, rx, ry, out = 0, ahead = 0]): Ring => [z, rx * slim, ry * slim, x + side * out, ahead]),
      coat,
    )
  return [
    ...jointed(
      `arm-${name}`,
      at(SHOULDER),
      [
        // Round around the pivot, which no turn of the arm can pull away from the trunk.
        sleeve([
          [ELBOW - 0.02, 0.03, 0.032],
          [ELBOW + 0.03, 0.048, 0.052],
          [ELBOW + 0.15, 0.055, 0.062],
          [SHOULDER - 0.045, 0.06, 0.068],
          [SHOULDER + 0.004, 0.057, 0.065],
          [SHOULDER + 0.034, 0.041, 0.048, -0.006],
          [SHOULDER + 0.05, 0.016, 0.02, -0.014],
        ]),
      ],
      'torso',
    ),
    ...jointed(
      `forearm-${name}`,
      at(ELBOW),
      [
        sleeve([
          // The cuff, wider than the sleeve it ends.
          [WRIST, 0.042, 0.047],
          [WRIST + 0.042, 0.043, 0.048],
          [WRIST + 0.044, 0.035, 0.04],
          [ELBOW - 0.07, 0.048, 0.054],
          [ELBOW + 0.01, 0.047, 0.051],
          [ELBOW + 0.035, 0.026, 0.028],
        ]),
        loft(
          [
            [WRIST - 0.105, 0.012, 0.028, x, -0.004],
            [WRIST - 0.08, 0.022, 0.042, x, -0.006],
            [WRIST - 0.04, 0.026, 0.044, x, -0.004],
            [WRIST + 0.005, 0.022, 0.03, x],
          ],
          hands,
          8,
        ),
        limb(
          [
            [x - side * 0.008, -0.022, WRIST - 0.02, 0.018],
            [x - side * 0.022, -0.044, WRIST - 0.052, 0.015],
            [x - side * 0.026, -0.048, WRIST - 0.084, 0.011],
          ],
          hands,
        ),
      ],
      `arm-${name}`,
    ),
    ...(side < 0 && !rifle ? jointed('pistol', at(WRIST), pistol(x), 'forearm-right') : []),
    ...(side < 0 && knife ? jointed('knife', at(WRIST), blade(x), 'forearm-right') : []),
  ]
}

const legOf = ({ coat, trousers, boots = 'black', kneePads, long, woman }: Outfit, side: -1 | 1, name: string) => {
  const x = side * 0.092
  const slim = woman ? 0.9 : 1
  const at = (z: number): Vec3 => [x, 0, z]
  const part = (rings: readonly Ring[], color: Color) =>
    loft(
      rings.map(([z, rx, ry, , ahead = 0]): Ring => [z, rx * slim, ry * slim, x, ahead]),
      color,
      8,
    )
  return [
    ...jointed(`leg-${name}`, at(HIP), [
      part(
        [
          [KNEE - 0.03, 0.036, 0.04],
          [KNEE, 0.06, 0.064],
          [KNEE + 0.08, 0.063, 0.07],
          [KNEE + 0.21, 0.08, 0.09],
          [HIP - 0.05, 0.087, 0.1],
          [HIP + 0.02, 0.074, 0.088],
          [HIP + 0.06, 0.035, 0.045],
        ],
        trousers,
      ),
      ...(long
        ? [
            loft(
              [
                [0.5, 0.135, 0.165, side * 0.085],
                [0.68, 0.12, 0.148, side * 0.08],
                [0.92, 0.096, 0.122, side * 0.078],
              ],
              coat,
              12,
            ),
          ]
        : []),
    ]),
    ...jointed(
      `shin-${name}`,
      at(KNEE),
      [
        part(
          [
            [0.2, 0.052, 0.056],
            [0.29, 0.062, 0.07, 0, 0.008],
            [0.37, 0.068, 0.078, 0, 0.012],
            [KNEE - 0.03, 0.058, 0.062],
            [KNEE + 0.01, 0.056, 0.06],
            [KNEE + 0.045, 0.028, 0.032],
          ],
          trousers,
        ),
        ...(kneePads ? [box(x, -0.06, KNEE - 0.07, 0.11, 0.05, 0.14, kneePads, [0.8, 0.8])] : []),
        part(
          [
            [ANKLE - 0.02, 0.05, 0.056],
            [ANKLE + 0.03, 0.053, 0.059],
            [0.22, 0.064, 0.072],
            [0.25, 0.066, 0.074],
          ],
          boots,
        ),
      ],
      `leg-${name}`,
    ),
    ...jointed(
      `foot-${name}`,
      at(ANKLE),
      [
        box(x, 0.012, 0.02, 0.1, 0.14, 0.1, boots, [0.85, 0.75]),
        box(x, -0.09, 0.02, 0.104, 0.12, 0.07, boots, [0.8, 0.65]),
        oval(x, -0.14, 0.02, 0.052, 0.056, 0.05, boots, 0.75),
        box(x, -0.035, 0, 0.106, 0.23, 0.025, 'tyre'),
        oval(x, -0.145, 0, 0.055, 0.058, 0.025, 'tyre'),
      ],
      `shin-${name}`,
    ),
  ]
}

// About 1.75 tall, the height sight is computed with.
export const person = (outfit: Outfit): Part[] => [
  loft(
    [
      [HIP - 0.11, 0.075, 0.07],
      [HIP - 0.06, 0.145, 0.108, 0, 0.004],
      [HIP + 0.01, outfit.woman ? 0.17 : 0.158, 0.118, 0, 0.006],
      [HIP + 0.07, 0.145, 0.108],
    ],
    outfit.trousers,
    14,
  ),
  ...jointed('torso', [0, 0, WAIST], trunkOf(outfit)),
  ...jointed('head', [0, 0, NECK], headOf(outfit), 'torso'),
  ...(outfit.rifle ? jointed('rifle', [0, 0, WAIST], outfit.rifle, 'torso') : []),
  ...SIDES.flatMap(([side, name]) => [...armOf(outfit, side, name), ...legOf(outfit, side, name)]),
]
