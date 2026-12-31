import { box, corners, cyl, legs, shift, spread, tube } from '../kit.ts'
import { bareTree, broadleaf, fir, palmTree, shrub, trimmedHedge } from '../plants.ts'
import { boulderOf, driftOf, rockOf } from '../stones.ts'

export const tree = () => broadleaf(0)
export const pine = () => fir(0)
export const snowyPine = () => fir(0, true)
export const deadTree = () => bareTree(0)
export const palm = () => palmTree(0)
export const bush = () => shrub(0)
export const hedge = () => trimmedHedge(0)
export const rock = () => rockOf(0)
export const bigRock = () => boulderOf(0)
export const logs = () => [
  ...spread([-0.5, 0, 0.5], (y) => tube(0, y, 0.25, 0.25, 1.9, 'wood_dark', 'X', 8)),
  ...spread([-0.25, 0.25], (y) => tube(0, y, 0.67, 0.25, 1.9, 'wood', 'X', 8)),
]
export const hay = () => [
  tube(0, 0, 0.6, 0.6, 1.1, 'yellow', 'X', 12),
  ...spread([-0.3, 0.3], (x) => tube(x, 0, 0.6, 0.615, 0.06, 'wood', 'X', 12)),
]
export const lamppost = () => [
  cyl(0, 0, 0, 0.14, 0.3, 'iron', 8),
  cyl(0, 0, 0.3, 0.05, 2.9, 'iron', 6),
  box(0, -0.3, 3.15, 0.08, 0.7, 0.06, 'iron'),
  box(0, -0.55, 3.05, 0.26, 0.4, 0.1, 'lamp'),
]
export const well = () => [
  cyl(0, 0, 0, 0.62, 0.75, 'stone', 10),
  cyl(0, 0, 0.75, 0.66, 0.08, 'stone_dark', 10),
  cyl(0, 0, 0.84, 0.45, 0.01, 'black', 10),
  ...spread([-0.5, 0.5], (x) => box(x, 0, 0.75, 0.1, 0.1, 1.2, 'wood_dark')),
  box(0, 0, 1.9, 1.3, 0.9, 0.35, 'red', [1, 0.1]),
]
export const bench = () => [
  ...spread([-0.14, 0.02, 0.18], (y) => box(0, y - 0.05, 0.42, 1.7, 0.13, 0.05, 'wood')),
  box(0, 0.22, 0.55, 1.7, 0.05, 0.36, 'wood'),
  ...spread([-0.7, 0.7], (x) => [box(x, 0, 0, 0.08, 0.44, 0.42, 'iron'), box(x, 0.22, 0.4, 0.08, 0.06, 0.5, 'iron')]),
]
export const fountain = () => [
  cyl(0, 0, 0, 1.4, 0.5, 'stone', 12),
  cyl(0, 0, 0.5, 1.2, 0.02, 'glass', 12),
  cyl(0, 0, 0.4, 0.2, 0.9, 'stone_dark', 8),
  cyl(0, 0, 1.3, 0.3, 0.16, 'stone', 10, 0.6),
  cyl(0, 0, 1.46, 0.5, 0.02, 'glass', 10),
]
export const statue = () => [
  box(0, 0, 0, 1.1, 1.1, 0.9, 'stone', [0.85, 0.85]),
  cyl(0, 0, 0.9, 0.2, 0.9, 'copper', 7, 0.28),
  box(0, 0, 1.8, 0.75, 0.32, 0.18, 'copper'),
  cyl(0, 0, 1.98, 0.14, 0.3, 'copper', 7),
  box(0.42, -0.25, 1.55, 0.13, 0.6, 0.13, 'copper'),
]
export const market = () => [
  box(0, 0, 0, 1.8, 0.8, 0.8, 'wood'),
  ...corners(1.8, 1).map(([x, y]) => box(x, y, 0, 0.06, 0.06, 2, 'wood_dark')),
  ...spread([-0.72, -0.36, 0, 0.36, 0.72], (x, i) => box(x, 0, 2, 0.36, 1.2, 0.1, i % 2 ? 'white' : 'red')),
  ...spread([-0.6, 0, 0.6], (x, i) => box(x, 0, 0.8, 0.5, 0.6, 0.14, (['orange', 'leaf', 'red'] as const)[i]!)),
]
export const signpost = () => [
  cyl(0, 0, 0, 0.06, 2.1, 'wood_dark', 6),
  box(0.25, -0.05, 1.6, 0.9, 0.05, 0.22, 'cream'),
  box(-0.2, 0.05, 1.3, 0.8, 0.05, 0.22, 'cream'),
]
export const hut = () => [
  ...legs(1.9, 1.9, 0.2, 'wood_dark', 0.14),
  box(0, 0, 0.12, 1.9, 1.9, 2, 'wood'),
  box(0, -0.955, 0.15, 0.8, 0.02, 1.75, 'wood_dark'),
  ...spread([-1, 1], (side) => box(side * 0.955, 0, 1.1, 0.02, 0.8, 0.6, 'glass')),
  box(0, 0, 2.12, 2.2, 2.2, 0.5, 'olive_dark', [0.2, 0.2]),
]
export const cottage = () => [
  box(0, 0, 0, 3.8, 2.8, 2.2, 'cream'),
  box(0, 0, 2.2, 4.1, 3.1, 1.2, 'red', [0.95, 0.05]),
  box(-0.8, -1.41, 0, 0.9, 0.03, 1.8, 'wood_dark'),
  ...spread([0.4, 1.3], (x) => [box(x, -1.41, 0.9, 0.6, 0.03, 0.7, 'glass'), box(x, -1.42, 0.82, 0.7, 0.06, 0.07, 'wood')]),
  box(1.2, 0.6, 2.4, 0.4, 0.4, 1.2, 'stone_dark'),
]
export const graves = () =>
  spread([-0.6, 0.6], (x, i) =>
    shift(
      [
        box(0, 0, 0, 0.6, 0.18, 0.75, i ? 'stone' : 'stone_dark'),
        box(0, 0, 0.75, 0.6, 0.18, 0.14, i ? 'stone' : 'stone_dark', [0.5, 1]),
        box(0, -0.45, 0, 0.6, 0.7, 0.06, 'leaf_dark'),
      ],
      x,
      0.3,
    ),
  )
export const snowdrift = () => driftOf(0)
export const tyres = () => spread([[-0.4, 0, 3], [0.4, 0.05, 2]] as const, ([x, y, n]) => Array.from({ length: n }, (_, i) => cyl(x, y, i * 0.24, 0.38, 0.22, i % 2 ? 'black' : 'tyre', 12))) // biome-ignore format: stacks
export const rails = () => [
  ...spread([-1.75, -1.25, -0.75, -0.25, 0.25, 0.75, 1.25, 1.75], (x) => box(x, 0, 0.004, 0.22, 2.2, 0.05, 'wood_dark')),
  ...spread([-0.72, 0.72], (y) => box(0, y, 0.05, 4, 0.08, 0.08, 'steel')),
]
export const felledTree = () => [
  tube(-0.35, 0, 0.42, 0.42, 4, 'wood_dark', 'X', 10),
  tube(1.66, 0, 0.42, 0.34, 0.05, 'wood_light', 'X', 10),
  ...spread([1.9, 2.25], (x, i) => box(x, i ? -0.2 : 0.2, 0, 0.55, 0.7, 1.05 - i * 0.2, i ? 'leaf' : 'leaf_dark', [0.6, 0.6])),
  ...spread([-1.4, 0.3], (x) => box(x, 0.25, 0.6, 0.14, 0.14, 0.55, 'wood_dark')),
]
export const redLantern = () => [
  cyl(0, 0, 0, 0.17, 0.07, 'iron', 10),
  cyl(0, 0, 0.07, 0.12, 0.26, 'alert', 10, 0.14),
  cyl(0, 0, 0.33, 0.15, 0.04, 'iron', 10),
  cyl(0, 0, 0.37, 0.07, 0.08, 'iron', 8, 0.04),
  ...spread([-0.16, 0.16], (x) => box(x, 0, 0.05, 0.02, 0.02, 0.48, 'steel')),
  box(0, 0, 0.52, 0.34, 0.02, 0.02, 'steel'),
]
export const levelCrossingHut = () => [
  box(0, 0, 0, 1.9, 1.9, 2.1, 'copper'),
  ...spread([0.35, 0.7, 1.05, 1.4, 1.75], (z) => box(0, 0, z, 1.92, 1.92, 0.03, 'cream')),
  box(0, 0, 2.1, 2.1, 2.1, 0.75, 'stone_dark', [1, 0.08]),
  box(-0.4, -0.97, 0, 0.6, 0.04, 1.6, 'wood_dark'),
  box(0.45, -0.97, 1, 0.55, 0.04, 0.55, 'lamp'),
  box(0.45, -0.99, 0.5, 0.26, 0.1, 0.34, 'black'),
  tube(0.45, -1.06, 0.74, 0.05, 0.2, 'iron', 'X', 8),
]
export const crossingBarrier = () => [
  ...spread([-1.85, 1.85], (x) => box(x, 0, 0, 0.18, 0.28, 1.05, 'iron')),
  ...spread([-1.5, -0.9, -0.3, 0.3, 0.9, 1.5], (x, i) => box(x, 0, 0.82, 0.6, 0.08, 0.16, i % 2 ? 'white' : 'red')),
  ...spread([-1.2, 0, 1.2], (x) => box(x, 0, 0.45, 0.04, 0.04, 0.38, 'steel')),
  box(0, 0, 0.45, 3.6, 0.04, 0.04, 'steel'),
]
