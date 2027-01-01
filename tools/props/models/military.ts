import { box, corners, cyl, lathe, legs, shift, spread, table, tube } from '../kit.ts'

const bag = (x: number, y: number, z: number, along: 'X' | 'Y' = 'X') =>
  along === 'X'
    ? box(x, y, z, 0.62, 0.36, 0.2, z % 0.4 < 0.1 ? 'sand' : 'khaki', [0.92, 0.8])
    : box(x, y, z, 0.36, 0.62, 0.2, 'sand', [0.8, 0.92])

export const sandbags = () =>
  spread([0, 1, 2, 3, 4], (row) => Array.from({ length: row % 2 ? 2 : 3 }, (_, i) => bag((i - (row % 2 ? 0.5 : 1)) * 0.64, 0, row * 0.19)))
export const barrier = () => [
  ...spread([-0.8, 0.8], (x) => [box(x, 0, 0, 0.08, 0.5, 0.06, 'iron'), box(x, 0, 0, 0.07, 0.07, 0.95, 'iron')]),
  ...spread([-0.8, -0.4, 0, 0.4, 0.8], (x, i) => box(x, 0, 0.72, 0.4, 0.06, 0.2, i % 2 ? 'white' : 'red')),
]
export const concreteBlock = () => [box(0, 0, 0, 1.96, 0.6, 0.25, 'stone'), box(0, 0, 0.25, 1.96, 0.55, 0.65, 'stone', [1, 0.45])]
export const hedgehog = () => [
  { ...box(0, 0, 0, 0.1, 0.1, 1.5, 'iron') },
  box(0, 0, 0.45, 1.3, 0.1, 0.1, 'iron'),
  box(0, 0, 0.6, 0.1, 1.3, 0.1, 'iron'),
  box(0, 0, 0, 0.5, 0.5, 0.06, 'stone_dark'),
]
export const radio = () => [
  ...table(1.4, 0.7, 0.72),
  box(-0.25, 0.1, 0.72, 0.7, 0.4, 0.5, 'olive'),
  ...spread([-0.45, -0.25, -0.05], (x) => tube(x, -0.11, 0.86, 0.06, 0.04, 'black', 'Y', 8)),
  box(-0.25, -0.11, 1, 0.5, 0.02, 0.14, 'lamp'),
  box(0.4, 0.1, 0.72, 0.4, 0.36, 0.3, 'field_grey'),
  cyl(0.4, 0.1, 1.02, 0.02, 0.8, 'steel', 5),
  box(0.35, -0.2, 0.72, 0.24, 0.12, 0.05, 'black'),
]
export const tapeRecorder = () => [
  box(0, 0, 0, 1.4, 0.6, 1.7, 'field_grey'),
  ...spread([-0.36, 0.36], (x) => [tube(x, -0.32, 1.25, 0.26, 0.06, 'black', 'Y', 14), tube(x, -0.36, 1.25, 0.09, 0.04, 'steel', 'Y', 8)]),
  ...spread([-0.5, -0.25, 0, 0.25, 0.5], (x, i) => box(x, -0.31, 0.72, 0.1, 0.03, 0.08, i % 2 ? 'alert' : 'screen')),
  box(0, -0.31, 0.2, 1.1, 0.02, 0.36, 'steel'),
]
export const antenna = () => [
  box(0, 0, 0, 1.3, 1.3, 0.22, 'stone'),
  ...corners(0.8, 0.8).map(([x, y]) => box(x, y, 0.2, 0.08, 0.08, 2.2, 'red')),
  ...spread([0.7, 1.4, 2.1], (z) => [box(0, -0.4, z, 0.84, 0.05, 0.05, 'white'), box(0, 0.4, z, 0.84, 0.05, 0.05, 'white'), box(-0.4, 0, z, 0.05, 0.84, 0.05, 'white'), box(0.4, 0, z, 0.05, 0.84, 0.05, 'white')]), // biome-ignore format: braces
  box(0, 0, 2.38, 0.95, 0.95, 0.06, 'iron'),
  cyl(0, 0, 2.4, 0.08, 3, 'red', 6, 0.03),
  ...spread([3, 3.7, 4.4], (z) => box(0, 0, z, 1.4 - (z - 3) * 0.5, 0.05, 0.05, 'steel')),
  cyl(0, 0, 5.4, 0.08, 0.12, 'alert', 6),
]
export const radar = () => [
  box(0, 0, 0, 1.7, 1.7, 0.7, 'olive'),
  box(0, -0.86, 0.15, 0.6, 0.02, 0.4, 'olive_dark'),
  cyl(0, 0, 0.7, 0.35, 0.35, 'olive_dark', 10),
  cyl(0, 0, 1.05, 0.1, 0.6, 'iron', 8),
  ...spread([-0.9, -0.45, 0, 0.45, 0.9], (x, i) => box(x, Math.abs(i - 2) * -0.09, 1.3, 0.42, 0.06, 1.1, 'steel')),
  ...spread([1.35, 1.8, 2.3], (z) => box(0, -0.12, z, 2.2, 0.05, 0.05, 'iron')),
  box(0, -0.7, 1.75, 0.16, 0.16, 0.16, 'black'),
  box(0, -0.35, 1.8, 0.05, 0.7, 0.05, 'iron'),
]
export const fieldGun = () => [
  tube(0, -0.7, 0.8, 0.09, 1.9, 'olive_dark', 'Y', 8),
  box(0, 0.05, 0.4, 1.3, 0.08, 0.85, 'olive'),
  box(0, 0.25, 0.55, 0.35, 0.6, 0.35, 'olive_dark'),
  ...spread([-0.62, 0.62], (x) => tube(x, 0.2, 0.38, 0.38, 0.12, 'tyre', 'X', 12)),
  ...spread([-0.3, 0.3], (x) => box(x, 1, 0.1, 0.1, 1.3, 0.12, 'olive')),
]
export const missile = () => [
  box(0, 0, 0.3, 1.2, 4.6, 0.3, 'olive_dark'),
  ...spread([-0.55, 0.55], (x) => [-1.7, -0.9, 1, 1.8].map((y) => tube(x, y, 0.32, 0.32, 0.22, 'tyre', 'X', 10))),
  tube(0, 0.2, 1.05, 0.42, 3.9, 'white', 'Y', 12),
  ...shift([box(0, -2.1, 0.8, 0.5, 0.8, 0.5, 'red', [0.4, 1])], 0, 0),
  tube(0, 1.6, 1.05, 0.44, 0.2, 'red', 'Y', 12),
  ...spread([-1, 1], (side) => box(side * 0.6, 1.9, 1, 0.5, 0.5, 0.06, 'iron')),
  box(0, 1.9, 1.4, 0.06, 0.5, 0.5, 'iron'),
]
export const tent = () => [
  box(0, 0, 0, 3.8, 2.8, 1.1, 'olive'),
  box(0, 0, 1.1, 4, 3, 1.1, 'olive_dark', [1, 0.04]),
  box(1.92, 0, 0, 0.03, 0.9, 1.5, 'black', [1, 0.5]),
  ...spread([-1.2, 0, 1.2], (x) => box(x, -1.42, 0.35, 0.4, 0.02, 0.35, 'khaki')),
]
export const generator = () => [
  box(0, 0, 0.12, 1.7, 0.85, 0.85, 'yellow'),
  ...spread([-0.5, -0.3, -0.1], (x) => box(x, -0.435, 0.35, 0.1, 0.02, 0.45, 'black')),
  box(0.5, -0.435, 0.45, 0.4, 0.03, 0.34, 'field_grey'),
  box(0.45, -0.455, 0.66, 0.08, 0.02, 0.06, 'alert'),
  cyl(-0.6, 0.2, 0.97, 0.06, 0.4, 'iron', 8),
  ...spread([-0.6, 0.6], (x) => box(x, 0, 0, 0.16, 0.9, 0.12, 'iron')),
]
export const alarm = () => [
  box(0, 0, 0, 0.3, 0.3, 0.06, 'iron'),
  box(0, 0, 0, 0.1, 0.1, 1.2, 'iron'),
  box(0, 0, 1.15, 0.42, 0.24, 0.46, 'red'),
  tube(0, -0.14, 1.38, 0.1, 0.05, 'white', 'Y', 8),
  cyl(0, 0, 1.61, 0.09, 0.14, 'alert', 8, 0.05),
]
export const flag = () => [
  cyl(0, 0, 0, 0.22, 0.12, 'stone', 8),
  cyl(0, 0, 0.1, 0.04, 3.9, 'steel', 6),
  box(0.55, 0, 3, 1.05, 0.03, 0.28, 'green'),
  box(0.55, 0, 3.28, 1.05, 0.03, 0.28, 'gold'),
  box(0.55, 0, 3.56, 1.05, 0.03, 0.28, 'green'),
]
export const searchlight = () => [
  ...legs(0.8, 0.8, 1, 'iron', 0.07),
  box(0, 0, 1, 0.85, 0.85, 0.06, 'iron'),
  tube(0, -0.05, 1.45, 0.34, 0.5, 'field_grey', 'Y', 12),
  tube(0, -0.32, 1.45, 0.3, 0.04, 'lamp', 'Y', 12),
]
export const mortar = () => [cyl(0, 0, 0, 0.35, 0.06, 'iron', 10), lathe([[0.1, 0], [0.09, 1], [0.12, 1.05], [0, 1.05]], 8, 'olive_dark', 0, 0, 0.05), box(0, -0.25, 0, 0.5, 0.05, 0.5, 'iron', [0.2, 1])] // biome-ignore format: a profile

export const watchtower = () => [
  ...[-0.85, 0.85].flatMap((x) => [-0.85, 0.85].map((y) => cyl(x, y, 0, 0.09, 2.6, 'wood_dark', 6))),
  box(0, 0, 2.6, 2.2, 2.2, 0.12, 'wood'),
  ...[-1.05, 1.05].flatMap((side) => [
    box(side, 0, 2.72, 0.08, 2.18, 0.6, 'wood_light'),
    box(0, side, 2.72, 2.18, 0.08, 0.6, 'wood_light'),
  ]),
  ...[-0.95, 0.95].flatMap((x) => [-0.95, 0.95].map((y) => cyl(x, y, 2.72, 0.05, 1.5, 'wood_dark', 5))),
  box(0, 0, 4.2, 2.2, 2.2, 0.5, 'khaki', [0.2, 0.2]),
  ...[0.4, 0.9, 1.4, 1.9].map((z) => box(0, -0.98, z, 0.5, 0.06, 0.07, 'wood')),
]
