import { box, type Color, jointed, oval, shift, spread } from './kit.ts'
import type { Part, Vec3 } from './mesh.ts'
import { limb, loft, type Ring } from './organic.ts'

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
  loft(
    [
      [1.34, 0.07, 0.03, 0, 0.09],
      [1.4, 0.125, 0.065, 0, 0.07],
      [1.52, 0.13, 0.085, 0, 0.055],
      [1.63, 0.115, 0.08, 0, 0.04],
    ],
    hair,
  ),
  ...spread([-1, 1], (side) =>
    loft(
      [
        [1.4, 0.014, 0.03, side * 0.11, -0.02],
        [1.47, 0.028, 0.058, side * 0.118, -0.02],
        [1.6, 0.022, 0.05, side * 0.11, -0.015],
      ],
      hair,
      8,
    ),
  ),
]

const headOf = ({ skin = 'skin', hair, hat, moustache, woman }: Outfit) => [
  loft(
    [
      [1.455, 0.03, 0.035, 0, -0.06],
      [1.475, 0.064, 0.076, 0, -0.035],
      [1.51, woman ? 0.088 : 0.098, 0.104, 0, -0.012],
      [1.55, 0.108, 0.118],
      [1.595, 0.11, 0.122],
      [1.645, 0.1, 0.114, 0, 0.004],
      [1.682, 0.07, 0.082, 0, 0.006],
      [1.7, 0.025, 0.03, 0, 0.006],
    ],
    skin,
    12,
  ),
  box(0, -0.127, 1.53, 0.03, 0.04, 0.055, skin, [0.6, 0.4]),
  ...spread([-0.044, 0.044], (x) => [
    box(x, -0.114, 1.57, 0.024, 0.016, 0.022, 'black'),
    box(x, -0.114, 1.601, 0.045, 0.018, 0.012, hair ?? 'wood_dark'),
  ]),
  ...spread([-1, 1], (side) =>
    loft(
      [
        [1.525, 0.008, 0.012, side * 0.112, 0.012],
        [1.548, 0.018, 0.028, side * 0.114, 0.014],
        [1.584, 0.01, 0.018, side * 0.113, 0.016],
      ],
      skin,
      6,
    ),
  ),
  ...(moustache ? [box(0, -0.122, 1.503, 0.09, 0.025, 0.02, 'wood_dark')] : [box(0, -0.114, 1.497, 0.045, 0.012, 0.01, 'wood_dark')]),
  ...(hair
    ? [
        loft(
          [
            [1.49, 0.075, 0.05, 0, 0.065],
            [1.56, 0.118, 0.095, 0, 0.032],
            [1.63, 0.117, 0.122, 0, 0.014],
            [1.68, 0.09, 0.1, 0, 0.01],
            [1.712, 0.035, 0.04, 0, 0.008],
          ],
          hair,
          12,
        ),
      ]
    : []),
  ...(woman ? [box(0, -0.116, 1.492, 0.05, 0.016, 0.016, 'red')] : []),
  ...(woman && hair ? longHair(hair) : []),
  ...shift(hat, 0, 0, 0.05),
]

const womanTrunk = (coat: Color) => [
  loft(
    [
      [0.84, 0.14, 0.1],
      [0.89, 0.172, 0.122],
      [0.98, 0.138, 0.104],
      [1.05, 0.122, 0.096],
      [1.14, 0.15, 0.115, 0, -0.008],
      [1.21, 0.172, 0.14, 0, -0.022],
      [1.28, 0.17, 0.132, 0, -0.014],
      [1.35, 0.19, 0.108],
      [1.395, 0.17, 0.088],
      [1.43, 0.085, 0.066],
    ],
    coat,
    14,
  ),
  oval(0, 0, 0.955, 0.155, 0.117, 0.045, 'black'),
  box(0, -0.117, 0.956, 0.045, 0.018, 0.042, 'gold'),
]

const manTrunk = (coat: Color) => [
  loft(
    [
      [0.83, 0.142, 0.102],
      [0.89, 0.168, 0.126],
      [0.99, 0.147, 0.112],
      [1.07, 0.152, 0.114],
      [1.17, 0.182, 0.132, 0, -0.004],
      [1.27, 0.202, 0.145, 0, -0.008],
      [1.35, 0.218, 0.13],
      [1.4, 0.19, 0.104],
      [1.435, 0.09, 0.078],
    ],
    coat,
    14,
  ),
  oval(0, 0, 0.885, 0.173, 0.13, 0.05, 'black', 0.98, 14),
  box(0, -0.132, 0.888, 0.05, 0.018, 0.045, 'gold'),
]

const trunkOf = ({ coat, skin = 'skin', gear = [], woman }: Outfit) => [
  ...(woman ? womanTrunk(coat) : manTrunk(coat)),
  // The top of the shoulders, which slopes down into each arm.
  ...spread([-1, 1], (side) =>
    limb(
      [
        [side * 0.08, 0, SHOULDER - 0.01, woman ? 0.06 : 0.072],
        [side * 0.16, 0, SHOULDER - 0.004, woman ? 0.05 : 0.062],
        [side * 0.222, 0, SHOULDER - 0.012, woman ? 0.038 : 0.046],
      ],
      coat,
      10,
    ),
  ),
  loft(
    [
      [1.39, 0.07, 0.07],
      [1.43, 0.056, 0.06],
      [1.49, 0.053, 0.058, 0, -0.006],
    ],
    skin,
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
    loft(
      rings.map(([z, rx, ry, out = 0, ahead = 0]): Ring => [z, rx * slim, ry * slim, x + side * out, ahead]),
      coat,
    )
  return [
    ...jointed(
      `arm-${name}`,
      at(SHOULDER),
      [
        // Deltoid, biceps and the narrowing above the elbow.
        sleeve([
          [ELBOW - 0.025, 0.028, 0.03],
          [ELBOW, 0.047, 0.05],
          [ELBOW + 0.07, 0.049, 0.054],
          [ELBOW + 0.15, 0.057, 0.063, 0, -0.004],
          // Round around the pivot, which no turn of the arm can pull away from the trunk.
          [SHOULDER - 0.04, 0.06, 0.066],
          [SHOULDER, 0.061, 0.066],
          [SHOULDER + 0.03, 0.052, 0.057],
          [SHOULDER + 0.052, 0.033, 0.036],
          [SHOULDER + 0.062, 0.01, 0.011],
        ]),
      ],
      'torso',
    ),
    ...jointed(
      `forearm-${name}`,
      at(ELBOW),
      [
        sleeve([
          [WRIST - 0.012, 0.036, 0.041],
          [WRIST + 0.04, 0.035, 0.04],
          [ELBOW - 0.1, 0.05, 0.056],
          [ELBOW - 0.04, 0.052, 0.056],
          [ELBOW + 0.01, 0.045, 0.049],
          [ELBOW + 0.035, 0.025, 0.027],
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
