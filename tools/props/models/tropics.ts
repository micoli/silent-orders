import { camel, llamaOf } from '../beasts.ts'
import { ball, box, type Color, corners, cyl, lathe, oval, shift, spread, tube } from '../kit.ts'
import type { Part } from '../mesh.ts'
import { rotate } from '../mesh.ts'

const around = (count: number, make: (angle: number, index: number) => Part[]) =>
  Array.from({ length: count }, (_, i) => make((360 / count) * i, i)).flat()
const spun = (parts: readonly Part[], degrees: number) => parts.map((part) => rotate(part, degrees, 'Z'))

export const baobab = () => [
  cyl(0, 0, 0, 1.1, 1, 'wood', 10, 0.95),
  cyl(0, 0, 1, 0.95, 2.4, 'wood', 10, 0.7),
  ...around(5, (angle, i) =>
    spun(
      [rotate(cyl(0, 0, 0, 0.22, 1.6, 'wood', 6, 0.1), 50, 'Y'), oval(1.4, 0, 1, 0.75, 0.75, 0.4, i % 2 ? 'leaf' : 'leaf_dark', 0.6, 8)],
      angle + 20,
    ).map((part) => shift([part], 0, 0, 3.2)[0]!),
  ),
]
export const acacia = () => [
  cyl(0, 0, 0, 0.17, 1.8, 'wood_dark', 7, 0.13),
  ...around(4, (angle, i) =>
    shift(
      spun(
        [
          rotate(cyl(0, 0, 0, 0.09, 1.6, 'wood_dark', 5, 0.05), 45, 'Y'),
          oval(1.1, 0, 1, 1, 0.9, 0.3, i % 2 ? 'leaf_dark' : 'olive', 0.7, 9),
        ],
        angle,
      ),
      0,
      0,
      1.7,
    ),
  ),
  oval(0, 0, 2.95, 1.3, 1.2, 0.3, 'leaf_dark', 0.65, 10),
]
export const jungleTree = () => [
  cyl(0, 0, 0, 0.36, 3.6, 'wood_dark', 8, 0.26),
  ...around(5, (angle) => spun([box(0.38, 0, 0, 0.55, 0.12, 1.3, 'wood_dark', [0.1, 1])], angle)),
  oval(0, 0, 3.3, 1.8, 1.6, 0.8, 'leaf_dark', 0.7, 10),
  oval(0.6, 0.4, 3.9, 1.2, 1.1, 0.7, 'leaf', 0.5, 9),
  oval(-0.6, -0.3, 3.9, 1.1, 1.1, 0.8, 'leaf_dark', 0.5, 9),
  ...spread([-1, 0.2, 1.1], (x) => cyl(x, 0.7 - Math.abs(x) * 0.3, 1.9, 0.03, 1.5, 'leaf', 4)),
]
export const bananaTree = () => [
  cyl(0, 0, 0, 0.16, 1.5, 'leaf', 7, 0.1),
  ...around(7, (angle, i) =>
    shift(
      spun([rotate(box(0, 0, 0, 0.3, 0.05, 0.9, 'leaf', [1.4, 1]), 35 + (i % 2) * 15, 'X'), shift([rotate(box(0, 0, 0, 0.42, 0.05, 0.8, i % 2 ? 'leaf' : 'leaf_dark', [0.2, 1]), 95, 'X')], 0, -0.6, 0.65)[0]!], angle), // biome-ignore format: a leaf
      0,
      0,
      1.4,
    ),
  ),
  cyl(0.2, -0.1, 1, 0.12, 0.4, 'yellow', 6, 0.16),
]
export const bamboo = () =>
  spread(
    [
      [-0.6, -0.3, 3],
      [-0.3, 0.3, 3.4],
      [0, -0.1, 3.8],
      [0.3, 0.35, 3.1],
      [0.55, -0.3, 3.5],
      [0.1, -0.45, 2.7],
      [-0.65, 0.35, 2.6],
    ] as const,
    ([x, y, h], i) => [
      // biome-ignore format: stems
      cyl(x, y, 0, 0.07, h, i % 2 ? 'yellow' : 'leaf', 6, 0.04),
      ...[0.5, 0.75, 0.95].map((share, k) =>
        box(x + (k % 2 ? 0.1 : -0.1), y, h * share, 0.6, 0.35, 0.08, k % 2 ? 'leaf' : 'leaf_dark', [0.4, 0.4]),
      ),
    ],
  )
export const cactus = () => [
  cyl(0, 0, 0, 0.2, 1.9, 'leaf_dark', 8, 0.17),
  ball(0, 0, 1.9, 0.17, 'leaf_dark'),
  ...spread([-1, 1], (side) => [tube(side * 0.24, 0, side > 0 ? 0.8 : 1.05, 0.1, 0.32, 'leaf_dark', 'X', 7), cyl(side * 0.34, 0, side > 0 ? 0.75 : 1, 0.1, 0.65, 'leaf_dark', 7)]), // biome-ignore format: arms
]
export const termiteMound = () => [
  cyl(0, 0, 0, 0.55, 0.9, 'copper', 8, 0.36),
  cyl(0.05, 0, 0.9, 0.36, 0.8, 'copper', 7, 0.1),
  cyl(-0.3, 0.15, 0, 0.26, 1.1, 'copper', 6, 0.07),
  cyl(0.3, -0.2, 0, 0.26, 0.8, 'copper', 6, 0.07),
]
export const sugarCane = () =>
  spread([-0.75, -0.25, 0.25, 0.75], (x) =>
    [-0.35, 0, 0.35].flatMap((y, i) => [
      cyl(x + (i % 2) * 0.12 - 0.06, y, 0, 0.06, 1.9 + ((i + (x > 0 ? 1 : 0)) % 2) * 0.3, i % 2 ? 'leaf' : 'olive', 5),
      box(x, y, 1.2, 0.4, 0.3, 1.1, 'leaf', [0.5, 0.4]),
    ]),
  )
export const paddy = () => [
  box(0, 0, 0.004, 4, 3, 0.012, 'glass'),
  ...spread([-1.95, 1.95], (x) => box(x, 0, 0.004, 0.12, 3, 0.09, 'wood_dark')),
  ...spread([-1.6, -0.96, -0.32, 0.32, 0.96, 1.6], (x) =>
    [-1.1, -0.55, 0, 0.55, 1.1].map((y) => box(x, y, 0.01, 0.16, 0.16, 0.26, 'leaf', [0.2, 0.2])),
  ),
]
const cone = (r: number, z: number, h: number, color: Color) => cyl(0, 0, z, r, h, color, 12, 0.06)
export const roundHut = () => [
  cyl(0, 0, 0, 1.4, 1.7, 'copper', 14),
  cone(1.65, 1.6, 1.4, 'khaki'),
  cone(1.1, 2.2, 0.95, 'wood_light'),
  box(0, -1.38, 0, 0.8, 0.12, 1.4, 'wood_dark'),
]
export const adobeHouse = () => [
  box(0, 0, 0, 4, 3.4, 2.7, 'sand', [0.96, 0.95]),
  ...spread([-1.7, 1.7], (y) => box(0, y * 0.93, 2.7, 3.85, 0.16, 0.3, 'sand')),
  ...spread([-1.84, 1.84], (x) => box(x, 0, 2.7, 0.16, 3.2, 0.3, 'sand')),
  ...spread([-1.4, -0.7, 0, 0.7, 1.4], (x) => tube(x, 0, 2.4, 0.07, 3.5, 'wood_dark', 'Y', 6)),
  box(-0.9, -1.69, 0, 0.9, 0.06, 1.8, 'blue'),
  ...spread([0.5, 1.3], (x) => box(x, -1.67, 1.1, 0.4, 0.06, 0.6, 'wood_dark')),
]
export const stiltHouse = () => [
  ...spread([-1.6, 0, 1.6], (x) => [-1.3, 1.3].map((y) => cyl(x, y, 0, 0.12, 1, 'wood_dark', 6))),
  box(0, 0, 0.1, 3.4, 2.8, 0.8, 'black'),
  box(0, 0, 0.95, 3.8, 3.2, 0.12, 'wood'),
  box(0, 0.2, 1.07, 3.2, 2.4, 1.2, 'wood_light'),
  box(0, 0, 2.25, 4, 3.4, 1.2, 'khaki', [0.8, 0.05]),
  box(-0.6, -1.02, 1.07, 0.7, 0.05, 1, 'wood_dark'),
  box(0.8, -1.02, 1.4, 0.6, 0.05, 0.5, 'black'),
]
export const pagoda = () => [
  box(0, 0, 0, 3.4, 3.4, 0.4, 'stone'),
  ...spread([0, 1, 2], (i) => [
    box(0, 0, 0.4 + i * 1.5, 2.5 - i * 0.6, 2.5 - i * 0.6, 1.1, 'red'),
    ...corners(2.5 - i * 0.6, 2.5 - i * 0.6).map(([x, y]) => box(x, y, 0.4 + i * 1.5, 0.14, 0.14, 1.1, 'gold')),
    box(0, 0, 1.45 + i * 1.5, 3.4 - i * 0.7, 3.4 - i * 0.7, 0.45, 'green', [0.6, 0.6]),
  ]),
  cyl(0, 0, 4.9, 0.12, 1, 'gold', 8, 0.02),
  box(0, -1.26, 0.4, 0.8, 0.04, 0.95, 'wood_dark'),
]
export const stoneLantern = () => [
  cyl(0, 0, 0, 0.34, 0.15, 'stone_dark', 6),
  cyl(0, 0, 0.15, 0.13, 0.65, 'stone', 6),
  cyl(0, 0, 0.8, 0.3, 0.1, 'stone', 6),
  box(0, 0, 0.9, 0.34, 0.34, 0.28, 'lamp'),
  cyl(0, 0, 1.18, 0.36, 0.25, 'stone_dark', 6, 0.06),
]
export const buddha = () => [
  box(0, 0, 0, 1.8, 1.5, 0.5, 'stone'),
  oval(0, -0.05, 0.5, 0.85, 0.65, 0.4, 'gold', 0.85, 12),
  oval(0, 0.05, 0.9, 0.5, 0.38, 0.85, 'gold', 0.85, 10),
  ...spread([-0.5, 0.5], (x) => box(x, -0.05, 0.85, 0.2, 0.3, 0.75, 'gold')),
  ball(0, 0, 2, 0.32, 'gold', 10),
  cyl(0, 0, 2.28, 0.14, 0.16, 'gold', 8, 0.05),
]
export const ruin = () => [
  box(0, 0, 0, 2.4, 1.2, 0.5, 'stone_dark'),
  box(-0.6, 0, 0.5, 1.2, 1, 0.65, 'stone'),
  box(0.65, 0.05, 0.5, 1, 0.95, 0.45, 'stone_dark'),
  box(-0.7, 0, 1.15, 0.95, 0.9, 0.6, 'stone'),
  box(0.4, 0, 0.95, 0.6, 0.8, 0.5, 'stone'),
  ...spread(
    [
      [-1, -0.55, 0.9],
      [0.5, -0.5, 0.6],
      [-0.3, 0.5, 1.2],
    ] as const,
    ([x, y, z]) => box(x, y, z, 0.4, 0.14, 0.4, 'leaf'),
  ),
]
export const idol = () => [
  box(0, 0, 0, 1.4, 1.2, 0.4, 'stone_dark'),
  box(0, 0, 0.4, 1.1, 0.95, 1.6, 'stone', [0.9, 0.9]),
  box(0, 0, 2, 1.25, 1.05, 0.35, 'stone_dark'),
  box(0, -0.5, 1, 0.24, 0.2, 0.55, 'stone_dark'),
  ...spread([-0.28, 0.28], (x) => box(x, -0.47, 1.45, 0.26, 0.06, 0.18, 'black')),
  box(0, -0.48, 0.65, 0.6, 0.08, 0.16, 'black'),
]
export const column = () => [
  box(0, 0, 0, 0.9, 0.9, 0.25, 'stone'),
  cyl(0, 0, 0.25, 0.34, 2.2, 'stone', 10, 0.3),
  box(0, 0, 2.45, 0.8, 0.8, 0.22, 'stone_dark'),
]
export const jars = () =>
  spread(
    [
      [-0.5, 0, 0.27],
      [0.05, 0.05, 0.3],
      [0.52, -0.05, 0.24],
    ] as const,
    ([x, y, r], i) => [
      lathe(
        [
          [r * 0.55, 0],
          [r, r * 1.2],
          [r * 0.9, r * 2],
          [r * 0.45, r * 2.6],
          [r * 0.6, r * 3],
        ],
        10,
        i % 2 ? 'orange' : 'copper',
        x,
        y,
      ),
    ],
  )
export const dromedary = camel
export const llama = llamaOf
export const carpets = () => [
  box(-0.4, 0, 0.004, 1.4, 1.4, 0.02, 'red'),
  box(-0.4, 0, 0.008, 1.1, 1.1, 0.024, 'gold'),
  box(-0.4, 0, 0.012, 0.8, 0.8, 0.028, 'navy'),
  box(0.7, 0, 0.004, 0.8, 1.3, 0.02, 'green'),
  box(0.7, 0, 0.008, 0.5, 1, 0.024, 'cream'),
]
export const bambooBarrack = () => [
  box(0, 0, 0, 3.8, 2.7, 0.25, 'wood_dark'),
  box(0, 0, 0.25, 3.7, 2.6, 1.6, 'wood_light'),
  ...spread([-1.85, -0.93, 0, 0.93, 1.85], (x) => box(x, -1.31, 0.25, 0.1, 0.06, 1.6, 'wood')),
  box(0, 0, 1.85, 4, 3, 1, 'khaki', [0.95, 0.05]),
  box(-0.8, -1.31, 0.25, 0.75, 0.05, 1.3, 'black'),
  ...spread([0.5, 1.3], (x) => box(x, -1.31, 0.95, 0.5, 0.05, 0.45, 'black')),
]
export const oxCart = () => [
  box(0, 0.35, 0.55, 1.2, 2, 0.12, 'wood'),
  ...spread([-0.56, 0.56], (x) => box(x, 0.35, 0.67, 0.08, 2, 0.4, 'wood_light')),
  box(0, 1.31, 0.67, 1.2, 0.08, 0.4, 'wood_light'),
  ...spread([-0.72, 0.72], (x) => [
    tube(x, 0.45, 0.55, 0.55, 0.12, 'wood_dark', 'X', 12),
    tube(x * 1.05, 0.45, 0.55, 0.14, 0.1, 'iron', 'X', 8),
  ]),
  ...spread([-0.3, 0.3], (x) => box(x, -1.15, 0.55, 0.09, 1.1, 0.09, 'wood_dark')),
]
export const buffalo = () => [
  oval(0, 0.1, 0.55, 0.45, 0.75, 0.7, 'charcoal', 0.9, 10),
  ...spread([-0.28, 0.28], (x) => [-0.4, 0.55].map((y) => cyl(x, y, 0, 0.11, 0.7, 'iron', 7, 0.13))),
  box(0, -0.75, 0.75, 0.38, 0.5, 0.4, 'charcoal', [0.85, 0.85]),
  ...spread([-1, 1], (side) => box(side * 0.33, -0.7, 1.12, 0.32, 0.09, 0.08, 'sand')),
  box(0, 0.98, 0.5, 0.08, 0.08, 0.6, 'charcoal'),
]
export const dike = () => [
  box(0, 0, 0, 3, 1, 0.45, 'wood_dark', [0.95, 0.5]),
  box(0, 0, 0.45, 2.85, 0.5, 0.12, 'olive', [0.95, 0.7]),
  ...spread([-1.1, -0.3, 0.5, 1.2], (x) => box(x, 0.08, 0.55, 0.1, 0.1, 0.18, 'leaf', [0.2, 0.2])),
]
