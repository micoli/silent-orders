import { hull, strut } from '../hull.ts'
import { box, type Color, corners, cyl, lathe, shift, spread, tube, turned } from '../kit.ts'

// A framed crate: boards with gaps over a dark core, corner posts and a brace on the long sides.
const planks = (w: number, d: number, h: number) => {
  const post = 0.09
  const board = (h - 0.22) / 3
  const levels = [0, 1, 2].map((i) => 0.11 + i * board)
  const across = (d - 0.2) / 3
  return [
    box(0, 0, 0, w - 0.08, d - 0.08, h - 0.04, 'wood_dark'),
    ...corners(w - post, d - post).map(([x, y]) => box(x, y, 0, post, post, h - 0.005, 'wood_dark')),
    ...spread([-1, 1], (side) => [
      ...levels.flatMap((z) => [
        box(0, side * (d / 2 - 0.03), z + 0.006, w - 0.16, 0.02, board - 0.012, 'wood'),
        box(side * (w / 2 - 0.03), 0, z + 0.006, 0.02, d - 0.16, board - 0.012, 'wood'),
      ]),
      ...[0.012, h - 0.105].flatMap((z) => [
        box(0, side * (d / 2 - 0.025), z, w - 0.14, 0.04, 0.09, 'wood_light'),
        box(side * (w / 2 - 0.025), 0, z, 0.04, d - 0.14, 0.09, 'wood_light'),
      ]),
      strut(
        [side * (0.13 - w / 2), side * (d / 2 - 0.055), 0.09],
        [side * (w / 2 - 0.13), side * (d / 2 - 0.055), h - 0.09],
        0.09,
        'wood_light',
      ),
      box(side * (w / 2 - 0.012), 0, h * 0.58, 0.014, 0.24, 0.07, 'charcoal'),
      box(0, side * (d / 2 - 0.05), h - 0.04, w - 0.004, 0.096, 0.04, 'wood_light'),
      box(side * (w / 2 - 0.05), 0, h - 0.04, 0.096, d - 0.196, 0.038, 'wood_light'),
    ]),
    ...spread([-1, 0, 1], (i) => box(0, i * across, h - 0.045, w - 0.2, across - 0.016, 0.028, 'wood')),
    ...corners(w - 0.1, d - 0.1).map(([x, y]) => box(x, y, h - 0.004, 0.022, 0.022, 0.01, 'iron')),
  ]
}

const drum = (x: number, y: number, color: Color) => [
  lathe(
    [[0.27, 0], [0.29, 0.02], [0.285, 0.05], [0.285, 0.85], [0.3, 0.86], [0.3, 0.88], [0.27, 0.88], [0.265, 0.855], [0, 0.855]], // biome-ignore format: a profile
    12,
    color,
    x,
    y,
  ),
  ...spread(
    [0.015, 0.27, 0.57],
    (z) =>
    lathe([[0.28, z], [0.304, z + 0.014], [0.304, z + 0.034], [0.28, z + 0.048]], 12, 'iron', x, y), // biome-ignore format: a profile
  ),
  cyl(x + 0.14, y - 0.08, 0.85, 0.05, 0.022, 'steel', 8),
  cyl(x - 0.15, y + 0.06, 0.85, 0.03, 0.018, 'iron', 6),
]

// A filled bag lying along X, its tied end towards +X or -X.
const sack = (x: number, z: number, color: Color, end: 1 | -1) =>
  shift(
    turned(
      [
        hull(
          [
            [-0.445, 0.05, 0.19, 0.24, 0.21],
            [-0.39, 0, 0.24, 0.29, 0.23],
            [-0.14, 0, 0.26, 0.3, 0.25],
            [0.2, 0, 0.25, 0.3, 0.24],
            [0.34, 0.01, 0.22, 0.28, 0.21],
            [0.4, 0.06, 0.17, 0.14],
          ],
          color,
          0.08,
        ),
        hull(
          [
            [0.39, 0.085, 0.145, 0.07],
            [0.445, 0.065, 0.165, 0.11],
          ],
          color,
          0.02,
        ),
        box(0, 0.402, 0.078, 0.16, 0.022, 0.074, 'wood_dark'),
        box(0, -0.15, 0.255, 0.42, 0.012, 0.01, 'wood_dark'),
        box(0, 0.02, 0.251, 0.012, 0.32, 0.01, 'wood_dark'),
      ],
      -90 * end,
    ),
    x,
    0,
    z,
  )

// A trapezoidal rib of a corrugated wall, from `inner` out to `outer` along Y.
const rib = (x: number, inner: number, outer: number) =>
  shift(
    [
      hull(
        [
          [Math.min(inner, outer), 0.2, 2.28, inner < outer ? 0.14 : 0.08],
          [Math.max(inner, outer), 0.2, 2.28, inner < outer ? 0.08 : 0.14],
        ],
        'copper',
        0.01,
      ),
    ],
    x,
    0,
  )

export const crate = () => planks(0.96, 0.96, 0.85)
export const crateLong = () => planks(1.96, 0.96, 0.85)
export const crateStack = () => [
  ...planks(1.9, 0.96, 0.85),
  ...shift(planks(0.9, 0.9, 0.8), -0.45, 0, 0.855),
  ...shift(turned(planks(0.64, 0.64, 0.52), 9), 0.5, 0.02, 0.855),
]
export const ammoCrate = () => [
  hull(
    [
      [-0.24, 0.015, 0.3, 0.45],
      [-0.215, 0, 0.31, 0.47],
      [0.215, 0, 0.31, 0.47],
      [0.24, 0.015, 0.3, 0.45],
    ],
    'olive',
    0.025,
  ),
  hull(
    [
      [-0.255, 0.31, 0.37, 0.47],
      [-0.23, 0.31, 0.388, 0.485],
      [0.23, 0.31, 0.388, 0.485],
      [0.255, 0.31, 0.37, 0.47],
    ],
    'olive_dark',
    0.02,
  ),
  ...spread([-0.34, 0, 0.34], (x) => box(x, 0, 0.38, 0.07, 0.47, 0.02, 'olive')),
  ...spread([-0.28, 0.28], (x) => [
    box(x, -0.252, 0.24, 0.07, 0.022, 0.11, 'iron'),
    box(x, -0.266, 0.26, 0.045, 0.016, 0.05, 'steel'),
    tube(x, 0.252, 0.31, 0.018, 0.1, 'iron', 'X', 6),
  ]),
  ...spread([-1, 1], (side) => [
    ...spread([-0.09, 0.09], (y) => box(side * 0.478, y, 0.17, 0.03, 0.035, 0.07, 'iron')),
    box(side * 0.492, 0, 0.165, 0.024, 0.22, 0.028, 'khaki'),
    box(side * 0.4, -0.238, 0.02, 0.035, 0.014, 0.27, 'olive_dark'),
  ]),
  box(0, -0.243, 0.13, 0.24, 0.012, 0.09, 'yellow'),
  ...spread([-0.05, 0.05], (x) => box(x, -0.25, 0.145, 0.03, 0.01, 0.06, 'charcoal')),
]
export const barrels = () => [...drum(-0.31, 0.02, 'olive'), ...drum(0.31, -0.02, 'olive')]
export const barrel = () => drum(0, 0, 'blue')
export const fuelDrums = () => [
  ...drum(-0.62, 0.31, 'red'),
  ...drum(0, 0.31, 'red'),
  ...drum(0.62, 0.31, 'olive'),
  ...drum(-0.31, -0.31, 'red'),
  ...drum(0.31, -0.31, 'red'),
]
export const sacks = () => [...sack(-0.45, 0, 'khaki', -1), ...sack(0.45, 0, 'khaki', 1), ...sack(0.02, 0.24, 'sand', 1)]
export const container = () => [
  box(0, 0, 0.1, 5.82, 2.24, 2.27, 'copper'),
  // Frame and corner castings.
  ...corners(5.86, 2.28).map(([x, y]) => box(x, y, 0.02, 0.12, 0.1, 2.4, 'iron')),
  ...corners(5.84, 2.26).flatMap(([x, y]) => [0, 2.29].map((z) => box(x, y, z, 0.18, 0.16, 0.16, 'iron'))),
  ...spread([-1, 1], (side) => [
    ...[0.04, 2.28].map((z) => box(0, side * 1.13, z, 5.7, 0.1, 0.14, 'iron')),
    ...[0.04, 2.28].map((z) => box(side * 2.88, 0, z, 0.1, 2.14, 0.138, 'iron')),
    ...[-1, 1].map((end) => box(end * 1.1, side * 1.178, 0.06, 0.36, 0.012, 0.09, 'tyre')),
    ...Array.from({ length: 13 }, (_, i) => (i - 6) * 0.42).flatMap((x) => rib(x, side * 1.115, side * 1.17)),
  ]),
  // Roof corrugation.
  ...Array.from({ length: 12 }, (_, i) => box((i - 5.5) * 0.46, 0, 2.365, 0.28, 2.06, 0.04, 'copper', [0.65, 0.98])),
  ...spread([-0.75, -0.25, 0.25, 0.75], (y) => box(-2.925, y, 0.2, 0.04, 0.26, 2.06, 'copper')),
  // Two doors with their locking bars.
  ...spread([-1, 1], (side) => [
    box(2.92, side * 0.53, 0.18, 0.04, 1.03, 2.1, 'copper'),
    ...[0.5, 1.2, 1.9].map((z) => box(2.945, side * 0.53, z, 0.012, 0.99, 0.025, 'charcoal')),
    ...[0.22, 0.75].flatMap((y) => [
      cyl(2.97, side * y, 0.14, 0.022, 2.2, 'steel', 6),
      ...[0.2, 2.2].map((z) => box(2.955, side * y, z, 0.05, 0.1, 0.07, 'iron')),
      box(2.995, side * (y + 0.09), 1.05, 0.025, 0.24, 0.04, 'steel'),
    ]),
    ...[0.35, 0.9, 1.5, 2.05].map((z) => box(2.945, side * 1.045, z, 0.05, 0.07, 0.14, 'iron')),
  ]),
]
const carton = (x: number, y: number, z: number, color: Color) => [
  box(x, y, z, 0.4, 0.4, 0.265, color),
  box(x, y, z + 0.261, 0.08, 0.404, 0.008, 'wood_light'),
  box(x, y + Math.sign(y) * 0.201, z + 0.1, 0.16, 0.008, 0.08, 'white'),
]
export const pallet = () => [
  ...spread([-0.43, 0, 0.43], (x) => [
    box(x, 0, 0, 0.12, 0.98, 0.025, 'wood'),
    ...[-0.42, 0, 0.42].map((y) => box(x, y, 0.025, 0.11, 0.13, 0.075, 'wood_dark')),
    box(x, 0, 0.098, 0.115, 0.99, 0.018, 'wood'),
  ]),
  ...spread([-0.42, -0.21, 0, 0.21, 0.42], (y) => box(0, y, 0.115, 1, 0.15, 0.027, 'wood_light')),
  ...corners(0.43, 0.43).flatMap(([x, y], i) => [
    ...carton(x, y, 0.142, i % 3 ? 'khaki' : 'sand'),
    ...carton(x * 0.97, y * 0.97, 0.408, i % 3 ? 'sand' : 'khaki'),
  ]),
  // Two straps over the load.
  ...spread([-0.3, 0.3], (x) => [
    box(x, 0, 0.673, 0.04, 0.84, 0.01, 'charcoal'),
    ...[-0.422, 0.422].map((y) => box(x, y, 0.13, 0.04, 0.01, 0.552, 'charcoal')),
  ]),
]
export const gasBottles = () => [
  box(0, 0, 0, 0.8, 0.3, 0.03, 'iron'),
  ...spread([-0.385, 0.385], (x) => box(x, 0.125, 0, 0.03, 0.03, 0.85, 'iron')),
  box(0, 0.13, 0.76, 0.8, 0.018, 0.05, 'iron'),
  // The chain that holds them.
  box(0, -0.128, 0.7, 0.76, 0.012, 0.022, 'steel'),
  ...spread([-0.385, 0.385], (x) => box(x, 0, 0.7, 0.012, 0.27, 0.022, 'steel')),
  ...spread([-0.25, 0, 0.25], (x, i) => [
    lathe([[0.1, 0.03], [0.115, 0.06], [0.115, 0.88], [0.095, 0.96]], 10, i === 1 ? 'blue' : 'green', x), // biome-ignore format: a profile
    lathe([[0.096, 0.958], [0.07, 1], [0.035, 1.025]], 10, i === 1 ? 'white' : 'khaki', x), // biome-ignore format: a profile
    cyl(x, 0, 1.02, 0.03, 0.1, 'steel', 8),
    tube(x, -0.04, 1.08, 0.018, 0.07, 'steel', 'Y', 6),
    cyl(x, 0, 1.12, 0.012, 0.06, 'iron', 6),
    cyl(x, 0, 1.175, 0.05, 0.025, 'tyre', 8),
  ]),
]
export const dustbin = () => [
  box(0, 0, 0.14, 1.08, 0.7, 0.88, 'green', [1.07, 1.07]),
  box(0, 0, 0.99, 1.2, 0.78, 0.055, 'leaf_dark'),
  // Two lids, higher at the hinges.
  ...spread([-0.298, 0.298], (x) => [
    ...shift(
      [
        hull(
          [
            [-0.4, 1.045, 1.07, 0.29, 0.27],
            [0.37, 1.045, 1.15, 0.29, 0.27],
          ],
          'leaf_dark',
          0.02,
        ),
        box(0, -0.4, 1.04, 0.22, 0.03, 0.025, 'charcoal'),
        ...[-0.14, 0.14].map((at) => strut([at, -0.33, 1.062], [at, 0.33, 1.135], 0.035, 'green')),
      ],
      x,
      0,
    ),
  ]),
  tube(0, 0.385, 1.085, 0.022, 1.16, 'iron', 'X', 6),
  ...spread([-1, 1], (side) => [
    ...[-0.3, 0, 0.3].map((x) => strut([x, side * 0.355, 0.2], [x, side * 0.377, 0.94], 0.035, 'green')),
    box(side * 0.565, 0, 0.72, 0.03, 0.42, 0.08, 'leaf_dark'),
    tube(side * 0.59, 0, 0.76, 0.03, 0.06, 'iron', 'X', 8),
  ]),
  ...corners(0.88, 0.52).flatMap(([x, y]) => [
    box(x, y, 0.12, 0.11, 0.11, 0.025, 'iron'),
    box(x, y, 0.07, 0.07, 0.04, 0.06, 'iron'),
    tube(x, y, 0.07, 0.07, 0.05, 'tyre', 'X', 8),
  ]),
]
