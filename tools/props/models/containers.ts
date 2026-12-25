import { box, corners, cyl, lathe, shift, spread } from '../kit.ts'

const planks = (w: number, d: number, h: number) => [
  box(0, 0, 0, w, d, h, 'wood'),
  ...corners(w - 0.08, d - 0.08).map(([x, y]) => box(x, y, 0, 0.1, 0.1, h + 0.01, 'wood_dark')),
  ...spread([-1, 1], (side) => [
    box(0, (side * d) / 2, h - 0.12, w, 0.03, 0.1, 'wood_dark'),
    box(0, (side * d) / 2, 0.02, w, 0.03, 0.1, 'wood_dark'),
    box((side * w) / 2, 0, h - 0.12, 0.03, d, 0.1, 'wood_dark'),
  ]),
]
const drum = (x: number, y: number, color: 'olive' | 'blue' | 'red' | 'iron') => [
  cyl(x, y, 0, 0.29, 0.88, color, 12),
  ...spread([0.02, 0.29, 0.58, 0.81], (z) => cyl(x, y, z, 0.31, 0.04, 'iron', 12)),
]

export const crate = () => planks(0.96, 0.96, 0.85)
export const crateLong = () => planks(1.96, 0.96, 0.85)
export const crateStack = () => [
  ...planks(1.9, 0.96, 0.85),
  ...shift(planks(0.9, 0.9, 0.8), -0.4, 0, 0.86),
  ...shift(planks(0.6, 0.6, 0.5), 0.5, 0, 0.86),
]
export const ammoCrate = () => [
  box(0, 0, 0, 0.94, 0.5, 0.36, 'olive'),
  box(0, 0, 0.36, 0.96, 0.52, 0.05, 'olive_dark'),
  ...spread([-0.3, 0.3], (x) => box(x, -0.26, 0.2, 0.08, 0.03, 0.14, 'steel')),
  box(0, -0.255, 0.14, 0.26, 0.02, 0.1, 'yellow'),
]
export const barrels = () => [...drum(-0.31, 0.02, 'olive'), ...drum(0.31, -0.02, 'olive')]
export const barrel = () => drum(0, 0, 'blue')
export const fuelDrums = () => [
  ...drum(-0.62, 0.31, 'red'),
  ...drum(0, 0.31, 'red'),
  ...drum(0.62, 0.31, 'iron'),
  ...drum(-0.31, -0.31, 'red'),
  ...drum(0.31, -0.31, 'red'),
]
export const sacks = () =>
  spread(
    [
      [-0.45, 0, 0],
      [0.45, 0, 0],
      [0, 0, 0.27],
    ] as const,
    ([x, y, z]) => [box(x, y, z, 0.86, 0.6, 0.14, 'khaki', [1.04, 1.04]), box(x, y, z + 0.14, 0.89, 0.62, 0.13, 'khaki', [0.85, 0.8])],
  )
export const container = () => [
  box(0, 0, 0.08, 5.9, 2.3, 2.3, 'orange'),
  ...corners(5.9, 2.3).map(([x, y]) => box(x, y, 0, 0.14, 0.14, 2.45, 'iron')),
  ...spread([-2.4, -1.6, -0.8, 0, 0.8, 1.6, 2.4], (x) => [-1, 1].map((side) => box(x, side * 1.16, 0.2, 0.36, 0.05, 2.05, 'red'))),
  ...spread([-0.5, 0.5], (y) => [box(2.97, y, 0.2, 0.04, 0.9, 2.05, 'red'), box(3, y * 0.4, 0.3, 0.04, 0.05, 1.8, 'steel')]),
]
export const pallet = () => [
  ...spread([-0.42, -0.14, 0.14, 0.42], (y) => box(0, y, 0.1, 1, 0.16, 0.04, 'wood_light')),
  ...spread([-0.42, 0, 0.42], (x) => box(x, 0, 0, 0.1, 0.96, 0.1, 'wood')),
  ...shift([box(0, 0, 0, 0.8, 0.8, 0.5, 'cream'), box(0, 0, 0.5, 0.82, 0.82, 0.04, 'khaki')], 0, 0, 0.14),
]
export const gasBottles = () =>
  spread([-0.28, 0, 0.28], (x, i) => [
    cyl(x, 0, 0, 0.12, 1.1, i === 1 ? 'blue' : 'green', 8),
    lathe([[0.12, 0], [0.05, 0.14], [0, 0.2]], 8, 'steel', x, 0, 1.1), // biome-ignore format: a profile
  ])
export const dustbin = () => [
  box(0, 0, 0.1, 1.1, 0.7, 0.95, 'green', [1.08, 1.08]),
  box(0, 0, 1.05, 1.22, 0.8, 0.1, 'leaf_dark'),
  ...spread([-0.45, 0.45], (x) => cyl(x, 0.2, 0, 0.09, 0.12, 'tyre', 8)),
]
