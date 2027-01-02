import { lying } from './beasts.ts'
import { box, type Color, jointed, oval, spread } from './kit.ts'
import type { Part, Vec3 } from './mesh.ts'
import { limb } from './organic.ts'

const COAT: Color = 'wood'
const HIPS: Vec3 = [0, 0.24, 0.47]
const HIP_X = 0.095

// The black of the back: a band just over the trunk, flattened below.
const saddle = (): Part => {
  const band = lying(
    [
      [0.31, 0.1, 0.1, 0.49],
      [0.16, 0.128, 0.118, 0.49],
      [0, 0.133, 0.128, 0.49],
      [-0.16, 0.166, 0.17, 0.482],
      [-0.27, 0.145, 0.16, 0.5],
    ],
    'black',
  )
  return { ...band, vertices: band.vertices.map(([x, y, z]) => [x, y, Math.max(0.52, z)]) }
}

const foreLeg = (name: string, x: number): Part[] =>
  jointed(
    name,
    [x, -0.22, 0.47],
    [
      limb(
        [
          [x * 0.85, -0.21, 0.52, 0.075],
          [x, -0.2, 0.37, 0.05],
          [x, -0.235, 0.22, 0.033],
          [x, -0.225, 0.05, 0.029],
        ],
        COAT,
        8,
      ),
      oval(x, -0.245, 0, 0.044, 0.062, 0.055, 'wood_light', 0.75, 8),
    ],
    'trunk',
  )

// Thigh and shank: folded, they let the dog sit.
const hindLeg = (side: 'L' | 'R', x: number): Part[] => [
  ...jointed(
    `hind${side}`,
    [x, HIPS[1], HIPS[2]],
    [
      limb(
        [
          [x * 0.8, 0.25, 0.51, 0.07],
          [x, 0.23, 0.38, 0.078],
          [x, 0.2, 0.27, 0.045],
        ],
        COAT,
        8,
      ),
    ],
    'body',
  ),
  ...jointed(
    `hock${side}`,
    [x, 0.2, 0.27],
    [
      limb(
        [
          [x, 0.2, 0.29, 0.047],
          [x, 0.33, 0.14, 0.029],
          [x, 0.305, 0.05, 0.027],
        ],
        COAT,
        8,
      ),
      oval(x, 0.29, 0, 0.044, 0.062, 0.055, 'wood_light', 0.75, 8),
    ],
    `hind${side}`,
  ),
]

const head = (): Part[] => [
  limb(
    [
      [0, -0.3, 0.52, 0.115],
      [0, -0.37, 0.63, 0.088],
      [0, -0.43, 0.72, 0.072],
    ],
    COAT,
    10,
  ),
  limb(
    [
      [0, -0.37, 0.72, 0.05],
      [0, -0.43, 0.752, 0.092],
      [0, -0.5, 0.748, 0.084],
      [0, -0.56, 0.724, 0.05],
    ],
    COAT,
    10,
  ),
  limb(
    [
      [0, -0.53, 0.722, 0.056],
      [0, -0.62, 0.715, 0.042],
      [0, -0.68, 0.714, 0.03],
    ],
    'black',
    10,
  ),
  oval(0, -0.69, 0.71, 0.024, 0.018, 0.03, 'tyre', 0.8, 8),
  ...spread([-1, 1], (side) => [
    limb(
      [
        [side * 0.052, -0.43, 0.8, 0.042],
        [side * 0.068, -0.425, 0.87, 0.028],
        [side * 0.08, -0.42, 0.935, 0.004],
      ],
      'black',
    ),
    box(side * 0.063, -0.522, 0.762, 0.022, 0.025, 0.022, 'black'),
    box(side * 0.022, -0.65, 0.672, 0.01, 0.012, 0.026, 'white', [0.4, 0.4]),
  ]),
]

const jaw = (): Part[] => [
  limb(
    [
      [0, -0.49, 0.695, 0.042],
      [0, -0.58, 0.668, 0.03],
      [0, -0.655, 0.668, 0.019],
    ],
    'black',
    8,
  ),
  box(0, -0.59, 0.69, 0.032, 0.11, 0.008, 'red'),
]

const tail = (): Part[] => [
  limb(
    [
      [0, 0.35, 0.52, 0.05],
      [0, 0.45, 0.43, 0.058],
      [0, 0.53, 0.32, 0.048],
    ],
    COAT,
    8,
  ),
  limb(
    [
      [0, 0.53, 0.32, 0.048],
      [0, 0.6, 0.25, 0.012],
    ],
    'black',
    8,
  ),
]

// A German shepherd, cut at the joints `src/game/dogPose.ts` turns.
export const dog = (): Part[] => [
  ...jointed('body', HIPS, [
    lying(
      [
        [0.38, 0.05, 0.06, 0.5],
        [0.31, 0.105, 0.11, 0.49],
        [0.2, 0.12, 0.115, 0.485],
        [0.08, 0.1, 0.095, 0.485],
      ],
      COAT,
    ),
  ]),
  ...jointed(
    'trunk',
    HIPS,
    [
      lying(
        [
          [0.22, 0.105, 0.1, 0.49],
          [0, 0.125, 0.12, 0.49],
          [-0.16, 0.158, 0.163, 0.48],
          [-0.28, 0.138, 0.165, 0.5],
          [-0.36, 0.06, 0.095, 0.52],
        ],
        COAT,
      ),
      saddle(),
    ],
    'body',
  ),
  ...jointed('neck', [0, -0.3, 0.55], head(), 'trunk'),
  ...jointed('jaw', [0, -0.48, 0.7], jaw(), 'neck'),
  ...jointed('tail', [0, 0.35, 0.52], tail(), 'trunk'),
  ...foreLeg('foreL', HIP_X),
  ...foreLeg('foreR', -HIP_X),
  ...hindLeg('L', HIP_X),
  ...hindLeg('R', -HIP_X),
]
