import { type Color, spread } from './kit.ts'
import type { Part, Vec3 } from './mesh.ts'
import { blob, clipped, frond, jitter, limb, skirt } from './organic.ts'

type Tuft = readonly [at: Vec3, radii: Vec3, color: Color]

const tufts = (each: readonly Tuft[], seed: number) => each.map(([at, radii, color], i) => blob(at, radii, color, seed * 7 + i))

const CROWNS: Tuft[][] = [
  [
    [[0, 0, 1.85], [0.95, 0.9, 0.62], 'leaf_dark'],
    [[-0.42, 0.25, 2.15], [0.62, 0.62, 0.55], 'leaf'],
    [[0.42, -0.28, 2.2], [0.64, 0.6, 0.56], 'leaf'],
    [[0.02, 0.1, 2.6], [0.55, 0.55, 0.46], 'leaf'],
  ],
  [
    [[0, 0, 1.75], [0.78, 0.8, 0.6], 'leaf_dark'],
    [[0.18, 0.12, 2.3], [0.7, 0.66, 0.6], 'leaf'],
    [[-0.28, -0.2, 2.15], [0.5, 0.55, 0.5], 'leaf_dark'],
    [[-0.02, -0.02, 2.9], [0.48, 0.46, 0.48], 'leaf'],
  ],
  [
    [[-0.5, 0.1, 1.85], [0.66, 0.68, 0.5], 'leaf_dark'],
    [[0.52, 0.2, 2.0], [0.62, 0.6, 0.52], 'leaf'],
    [[0.08, -0.5, 1.9], [0.62, 0.56, 0.48], 'leaf_dark'],
    [[-0.12, 0.08, 2.4], [0.7, 0.66, 0.5], 'leaf'],
  ],
] // biome-ignore format: a table

export const broadleaf = (variant: number): Part[] => [
  limb([[0, 0, 0, 0.2], [0.02, 0, 0.25, 0.13], [0.03 * jitter(variant), 0.03, 1.1, 0.11], [0, 0, 1.8, 0.08]], 'wood_dark', 7),
  limb([[0, 0, 0.95, 0.07], [0.35, -0.2, 1.7, 0.04]], 'wood_dark', 5),
  ...tufts(CROWNS[variant]!, variant + 1),
] // biome-ignore format: a table

const FIRS = [
  { height: 3.4, radius: 0.86, tiers: 4 },
  { height: 3.7, radius: 0.74, tiers: 5 },
  { height: 3.05, radius: 0.92, tiers: 4 },
]

export const fir = (variant: number, snowy = false): Part[] => {
  const { height, radius, tiers } = FIRS[variant]!
  const seed = variant * 10 + 1
  return [
    limb([[0, 0, 0, 0.15], [0, 0, 0.3, 0.1], [0, 0, height * 0.6, 0.05]], 'wood_dark', 6), // biome-ignore format: a table
    ...spread(Array.from({ length: tiers }), (_, i) => {
      const t = i / tiers
      const at: Vec3 = [0.05 * jitter(seed + i), 0.05 * jitter(seed + i + 5), height * (0.14 + t * 0.78)]
      const reach = radius * (1 - t * 0.78)
      const rise = i === tiers - 1 ? height - at[2] : height * (1.5 / tiers) * (1 - t * 0.25)
      return [
        skirt(at, reach, rise, i % 2 ? 'leaf' : 'leaf_dark', seed + i * 1.3),
        ...(snowy ? [skirt([at[0], at[1], at[2] + rise * 0.3], reach * 0.74, rise * 0.73, 'snow', seed + i * 1.3 + 0.2)] : []),
      ]
    }),
  ]
}

export const bareTree = (variant: number): Part[] => {
  const branches: [from: number, angle: number, length: number, rise: number][] = variant
    ? [[1.0, 0.4, 0.75, 0.55], [1.35, 2.7, 0.8, 0.6], [1.65, 4.6, 0.6, 0.65]]
    : [[1.1, 1.2, 0.7, 0.5], [1.4, 3.6, 0.75, 0.7], [1.75, 5.4, 0.55, 0.5]] // biome-ignore format: a table
  return [
    limb([[0, 0, 0, 0.22], [0.02, 0, 0.3, 0.14], [0.08, 0.03, 1.3, 0.1], [0, 0.08, 2, 0.06], [0.1, 0, 2.6, 0.02]], 'wood_dark', 6), // biome-ignore format: a table
    ...spread(branches, ([from, angle, length, rise]) => {
      const [c, s] = [Math.cos(angle), Math.sin(angle)]
      const bend: Vec3 = [0.06 + c * length * 0.55, 0.04 + s * length * 0.55, from + rise * 0.35]
      return [
        limb([[0.06, 0.04, from, 0.06], [...bend, 0.04], [c * length, s * length, from + rise, 0.012]], 'wood_dark', 5),
        limb([[...bend, 0.03], [bend[0] - s * 0.28, bend[1] + c * 0.28, bend[2] + 0.3, 0.01]], 'wood_dark', 4),
      ] // biome-ignore format: a table
    }),
  ]
}

const FRONDS = 9

export const palmTree = (variant: number): Part[] => {
  const [lean, height] = variant ? [-0.34, 2.95] : [0.26, 2.7]
  const top: Vec3 = [lean, 0, height]
  return [
    limb(
      Array.from({ length: 7 }, (_, i) => {
        const t = i / 6
        return [lean * t * t, 0, height * t, (i === 0 ? 0.2 : 0.14 - 0.05 * t) + (i % 2 ? 0.012 : 0)] as const
      }),
      'wood',
      7,
    ),
    ...spread(Array.from({ length: FRONDS }), (_, i) =>
      frond(
        top,
        (2 * Math.PI * i) / FRONDS + 0.22 * jitter(variant * 20 + i),
        1.25 + 0.16 * jitter(variant * 20 + i + 40),
        i % 2 ? 'leaf' : 'leaf_dark',
        1 + 0.25 * jitter(variant * 20 + i + 80),
      ),
    ),
    ...spread([0, 2.1, 4.2], (angle, i) =>
      blob([lean + Math.cos(angle) * 0.12, Math.sin(angle) * 0.12, height - 0.08], [0.09, 0.09, 0.1], 'wood_dark', i, 0),
    ),
  ]
}

const SHRUBS: Tuft[][] = [
  [
    [[-0.2, 0.05, 0.27], [0.36, 0.32, 0.4], 'leaf'],
    [[0.25, -0.08, 0.22], [0.31, 0.29, 0.32], 'leaf_dark'],
    [[0.08, 0.16, 0.24], [0.28, 0.22, 0.34], 'leaf_dark'],
  ],
  [
    [[0.02, 0.02, 0.28], [0.36, 0.34, 0.42], 'leaf_dark'],
    [[-0.3, -0.08, 0.2], [0.26, 0.26, 0.28], 'leaf'],
    [[0.32, 0.06, 0.18], [0.24, 0.26, 0.26], 'leaf'],
  ],
  [
    [[-0.27, 0, 0.23], [0.3, 0.32, 0.34], 'leaf_dark'],
    [[0.16, 0.06, 0.27], [0.36, 0.32, 0.41], 'leaf'],
    [[0.05, -0.2, 0.16], [0.26, 0.2, 0.22], 'leaf'],
  ],
] // biome-ignore format: a table

export const shrub = (variant: number): Part[] => tufts(SHRUBS[variant]!, variant + 4)

export const trimmedHedge = (variant: number): Part[] => [clipped([1.98, 0.62, 1.18], 'leaf_dark', variant * 3 + 1, 0.16, 0.05)]
