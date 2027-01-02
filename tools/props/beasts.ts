import { box, type Color, jointed, oval, spread } from './kit.ts'
import type { Part, Vec3 } from './mesh.ts'
import { rotate } from './mesh.ts'
import { limb, loft, type Ring } from './organic.ts'

type Station = Parameters<typeof limb>[0][number]

// A loft lying along Y: stations from the rump (+y) to the chest (-y).
export const lying = (stations: readonly (readonly [y: number, rx: number, rz: number, height: number])[], color: Color, sides = 14) =>
  rotate(
    loft(
      stations.map(([y, rx, rz, height]): Ring => [-y, rx, rz, 0, height]),
      color,
      sides,
    ),
    90,
    'X',
  )

const hoof = (x: number, y: number) => oval(x, y - 0.015, 0, 0.075, 0.09, 0.055, 'wood_dark', 0.75)

const foreLeg = (x: number, y: number, belly: number, coat: Color): Part[] => [
  limb(
    [
      [x, y, 0.04, 0.052],
      [x, y, 0.14, 0.038],
      [x, y + 0.01, belly * 0.46, 0.042],
      [x, y - 0.01, belly * 0.52, 0.064],
      [x, y, belly * 0.6, 0.048],
      [x, y + 0.02, belly * 0.86, 0.078],
      [x * 0.9, y + 0.05, belly + 0.14, 0.12],
    ],
    coat,
    8,
  ),
  hoof(x, y),
]

const hindLeg = (x: number, y: number, belly: number, coat: Color): Part[] => [
  limb(
    [
      [x, y, 0.04, 0.052],
      [x, y + 0.01, 0.14, 0.038],
      [x, y + 0.11, belly * 0.55, 0.055],
      [x, y + 0.09, belly * 0.68, 0.06],
      [x, y - 0.01, belly * 0.95, 0.105],
      [x * 0.9, y - 0.02, belly + 0.2, 0.145],
    ],
    coat,
    8,
  ),
  hoof(x, y),
]

// Ears, eyes and nostrils on a head which ends at the muzzle.
const face = ([y, z]: readonly [number, number], coat: Color, ear: number) => [
  ...spread([-1, 1], (side) => [
    limb(
      [
        [side * 0.075, y + 0.04, z + 0.06, 0.035],
        [side * 0.11, y + 0.06, z + 0.06 + ear * 0.6, 0.028],
        [side * 0.12, y + 0.07, z + 0.06 + ear, 0.006],
      ],
      coat,
    ),
    box(side * 0.095, y - 0.08, z + 0.02, 0.03, 0.04, 0.03, 'black'),
    box(side * 0.035, y - 0.335, z - 0.07, 0.022, 0.02, 0.025, 'wood_dark'),
  ]),
]

const tail = (y: number, z: number, coat: Color) =>
  jointed(
    'tail',
    [0, y, z],
    [
      limb(
        [
          [0, y + 0.1, z - 0.42, 0.02],
          [0, y + 0.08, z - 0.2, 0.025],
          [0, y, z, 0.05],
        ],
        coat,
      ),
      oval(0, y + 0.1, z - 0.52, 0.04, 0.035, 0.12, 'wood_dark', 0.6, 8),
    ],
  )

const neckOf = (pivot: Vec3, stations: readonly Station[], head: readonly Part[], coat: Color) =>
  jointed('neck', pivot, [limb(stations, coat, 10), ...head])

const headAt = ([y, z]: readonly [number, number], coat: Color, ear: number) => [
  limb(
    [
      [0, y + 0.1, z, 0.06],
      [0, y + 0.04, z + 0.015, 0.115],
      [0, y - 0.07, z + 0.01, 0.11],
      [0, y - 0.18, z - 0.035, 0.07],
      [0, y - 0.28, z - 0.075, 0.072],
      [0, y - 0.33, z - 0.09, 0.045],
    ],
    coat,
    10,
  ),
  ...face([y, z], coat, ear),
]

// The saddle cloth: a band around the body, cut below.
const cloth = (from: number, to: number, rx: number, rz: number, height: number, hem: number, color: Color): Part => {
  const band = lying(
    [
      [from, rx, rz, height],
      [to, rx, rz, height],
    ],
    color,
    16,
  )
  return { ...band, smooth: false, vertices: band.vertices.map(([x, y, z]) => [x, y, Math.max(hem, z)]) }
}

export const camel = (): Part[] => {
  const coat: Color = 'sand'
  return [
    lying(
      [
        [0.8, 0.08, 0.09, 1.17],
        [0.68, 0.23, 0.22, 1.13],
        [0.4, 0.28, 0.26, 1.12],
        [0.05, 0.29, 0.28, 1.09],
        [-0.3, 0.3, 0.32, 1.09],
        [-0.55, 0.23, 0.27, 1.11],
        [-0.67, 0.09, 0.14, 1.11],
      ],
      coat,
    ),
    loft(
      [
        [1.24, 0.25, 0.42, 0, 0.05],
        [1.38, 0.2, 0.3, 0, 0.07],
        [1.5, 0.12, 0.18, 0, 0.09],
        [1.57, 0.045, 0.07, 0, 0.1],
      ],
      coat,
      12,
    ),
    cloth(0.34, -0.2, 0.31, 0.31, 1.11, 1.13, 'red'),
    cloth(0.26, -0.12, 0.318, 0.318, 1.11, 1.22, 'gold'),
    // The saddle frame, before and behind the hump.
    ...spread([-0.14, 0.27], (y) => box(0, y, 1.34, 0.2, 0.05, 0.15, 'wood', [0.6, 1])),
    ...spread([-0.19, 0.19], (x) => [...foreLeg(x, -0.42, 0.82, coat), ...hindLeg(x, 0.5, 0.82, coat)]),
    ...neckOf(
      [0, -0.52, 1.1],
      [
        [0, -0.46, 1.1, 0.17],
        [0, -0.68, 1.04, 0.125],
        [0, -0.8, 1.2, 0.09],
        [0, -0.79, 1.45, 0.078],
        [0, -0.7, 1.68, 0.08],
      ],
      headAt([-0.72, 1.71], coat, 0.1),
      coat,
    ),
    ...tail(0.76, 1.2, coat),
  ]
}

export const llamaOf = (): Part[] => {
  const coat: Color = 'cream'
  return [
    lying(
      [
        [0.7, 0.09, 0.12, 1],
        [0.56, 0.24, 0.24, 0.97],
        [0.15, 0.27, 0.26, 0.95],
        [-0.25, 0.26, 0.27, 0.95],
        [-0.46, 0.19, 0.22, 0.98],
        [-0.56, 0.08, 0.11, 0.99],
      ],
      coat,
    ),
    cloth(0.26, -0.14, 0.29, 0.29, 0.96, 1.06, 'red'),
    ...spread([-0.16, 0.16], (x) => [...foreLeg(x, -0.34, 0.72, coat), ...hindLeg(x, 0.42, 0.72, coat)]),
    ...neckOf(
      [0, -0.42, 1.05],
      [
        [0, -0.38, 0.98, 0.17],
        [0, -0.55, 1.12, 0.115],
        [0, -0.6, 1.4, 0.095],
        [0, -0.6, 1.62, 0.085],
      ],
      headAt([-0.62, 1.65], coat, 0.17),
      coat,
    ),
    ...tail(0.68, 1.04, coat),
  ]
}
