import type { Color } from './kit.ts'
import type { Part, Vec3 } from './mesh.ts'
import { mound, stone } from './organic.ts'

type Lump = readonly [at: Vec3, radii: Vec3, color: Color]

const stones = (each: readonly Lump[], seed: number): Part[] => each.map(([at, radii, color], i) => stone(at, radii, color, seed * 9 + i))

// biome-ignore format: a table
const ROCKS: Lump[][] = [
  [
    [[-0.05, 0.03, 0.3], [0.56, 0.5, 0.66], 'stone'],
    [[0.4, -0.3, 0.1], [0.22, 0.2, 0.24], 'stone_dark'],
  ],
  [
    [[0.08, 0, 0.28], [0.52, 0.54, 0.7], 'stone'],
    [[-0.38, 0.22, 0.14], [0.26, 0.28, 0.34], 'stone'],
  ],
  [
    [[-0.14, -0.06, 0.28], [0.48, 0.5, 0.68], 'stone'],
    [[0.34, 0.14, 0.18], [0.3, 0.38, 0.4], 'stone_dark'],
  ],
]

export const rockOf = (variant: number) => stones(ROCKS[variant]!, variant + 1)

// biome-ignore format: a table
const BOULDERS: Lump[][] = [
  [
    [[-0.3, 0, 0.7], [1.02, 1.0, 1.5], 'stone'],
    [[0.72, 0.22, 0.35], [0.62, 0.66, 0.85], 'stone_dark'],
    [[0.55, -0.62, 0.15], [0.36, 0.34, 0.4], 'stone'],
  ],
  [
    [[0.28, 0, 0.7], [1.0, 0.98, 1.52], 'stone'],
    [[-0.68, -0.2, 0.42], [0.66, 0.74, 1.0], 'stone'],
    [[-0.5, 0.66, 0.15], [0.38, 0.32, 0.42], 'stone_dark'],
  ],
]

export const boulderOf = (variant: number) => stones(BOULDERS[variant]!, variant + 5)

const DRIFTS: (readonly [at: readonly [number, number], radii: Vec3])[][] = [
  [
    [
      [-0.16, 0],
      [0.82, 0.62, 0.58],
    ],
    [
      [0.38, 0.08],
      [0.6, 0.5, 0.42],
    ],
  ],
  [
    [
      [0.14, 0.03],
      [0.84, 0.58, 0.57],
    ],
    [
      [-0.42, -0.1],
      [0.56, 0.52, 0.38],
    ],
  ],
]

export const driftOf = (variant: number) => DRIFTS[variant]!.map(([at, radii], i) => mound(at, radii, 'snow', variant * 5 + i + 1))
