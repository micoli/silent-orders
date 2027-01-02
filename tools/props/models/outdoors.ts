import { hull, strut } from '../hull.ts'
import { box, type Color, corners, cyl, lathe, legs, palette, shift, spread, tube, turned } from '../kit.ts'
import { move, type Part, rotate, type Vec3 } from '../mesh.ts'
import { bareTree, broadleaf, fir, palmTree, shrub, trimmedHedge } from '../plants.ts'
import { boulderOf, driftOf, rockOf } from '../stones.ts'

type Outline = readonly (readonly [number, number])[]

// An outline in (x, z), counterclockwise seen from the front, extruded from `y0` back to `y1`.
const extrude = (outline: Outline, y0: number, y1: number, color: Color): Part => {
  const n = outline.length
  const around = Array.from({ length: n }, (_, i) => i)
  return {
    vertices: [y0, y1].flatMap((y) => outline.map(([x, z]): Vec3 => [x, y, z])),
    faces: [around, around.map((i) => n + i).reverse(), ...around.map((i) => [i, n + i, n + ((i + 1) % n), (i + 1) % n])],
    color: palette.index(color),
  }
}

// A hollow solid of revolution: a closed (radius, z) profile, going up on the outside and down on the inside.
const annulus = (profile: Outline, sides: number, color: Color, x = 0, y = 0, z = 0): Part => {
  const part = lathe([...profile, profile[0]!], sides, color, x, y, z)
  return { ...part, faces: part.faces.slice(0, -2) }
}

// A board sloping from the edge (y0, z0) to the edge (y1, z1), its underside through both.
const slope = (
  x: number,
  width: number,
  [y0, z0]: readonly [number, number],
  [y1, z1]: readonly [number, number],
  thick: number,
  color: Color,
) => {
  const board = box(0, 0, 0, width, Math.hypot(y1 - y0, z1 - z0), thick, color)
  return move(rotate(board, (Math.atan2(z1 - z0, y1 - y0) * 180) / Math.PI, 'X'), x, (y0 + y1) / 2, (z0 + z1) / 2)
}

// A framed window facing -y, its wall at `y`.
const windowPane = (x: number, y: number, z: number, w: number, h: number, glass: Color, frame: Color): Part[] => [
  box(x, y - 0.012, z, w, 0.024, h, glass),
  ...spread([-w / 2, w / 2], (dx) => box(x + dx, y - 0.025, z - 0.02, 0.06, 0.05, h + 0.04, frame)),
  box(x, y - 0.03, z + h, w + 0.14, 0.06, 0.07, frame),
  box(x, y - 0.045, z - 0.06, w + 0.16, 0.09, 0.06, frame),
  box(x, y - 0.03, z, 0.035, 0.02, h, frame),
  box(x, y - 0.029, z + h * 0.55, w, 0.018, 0.035, frame),
]

// A plank door facing -y, its wall at `y`.
const door = (x: number, y: number, z: number, w: number, h: number): Part[] => [
  box(x, y - 0.012, z, w, 0.024, h, 'wood_dark'),
  ...[-1, 0, 1].map((i) => box(x + (i * w) / 4, y - 0.027, z + 0.02, 0.012, 0.008, h - 0.04, 'charcoal')),
  ...spread([-w / 2 - 0.035, w / 2 + 0.035], (dx) => box(x + dx, y - 0.03, z, 0.07, 0.06, h, 'wood_light')),
  box(x, y - 0.035, z + h, w + 0.18, 0.07, 0.08, 'wood_light'),
  ...[0.22, h - 0.32].map((up) => box(x - w * 0.22, y - 0.034, z + up, w * 0.52, 0.014, 0.05, 'iron')),
  box(x + w * 0.33, y - 0.05, z + h * 0.52, 0.04, 0.05, 0.12, 'steel'),
  box(x, y - 0.08, 0, w + 0.24, 0.17, z + 0.02, 'stone_dark'),
]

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
  ...(
    [
      [-0.46, 0.24, 0.05],
      [0, 0.24, -0.06],
      [0.46, 0.24, 0.02],
      [-0.23, 0.64, -0.03],
      [0.23, 0.64, 0.06],
    ] as const
  ).flatMap(([y, z, x]) => [
    tube(x, y, z, 0.235, 1.8, 'wood_dark', 'X', 9),
    ...[-1, 1].flatMap((end) => [
      tube(x + end * 0.906, y, z, 0.2, 0.014, 'wood_light', 'X', 9),
      tube(x + end * 0.916, y, z, 0.1, 0.01, 'wood', 'X', 7),
    ]),
  ]),
  // Stakes that keep the pile from rolling.
  ...spread([-0.6, 0.6], (x) => [
    ...spread([-0.73, 0.73], (y) => cyl(x, y, 0, 0.045, 0.62, 'wood', 6, 0.035)),
    box(x, 0, 0, 0.1, 1.46, 0.04, 'wood'),
  ]),
]
// A round bale lying on its side.
export const hay = () => [
  move(
    rotate(
      lathe(
        [
          [0.44, -0.55],
          [0.55, -0.5],
          [0.6, -0.34],
          [0.575, 0],
          [0.6, 0.34],
          [0.55, 0.5],
          [0.44, 0.55],
        ],
        14,
        'sand',
      ),
      90,
      'Y',
    ),
    0,
    0,
    0.6,
  ),
  ...spread([-1, 1], (end) =>
    (
      [
        [0.4, 'khaki'],
        [0.31, 'sand'],
        [0.21, 'khaki'],
        [0.11, 'wood_light'],
      ] as const
    ).map(([r, color], i) => tube(end * (0.556 + i * 0.008), 0, 0.6, r, 0.012, color, 'X', 12)),
  ),
  ...spread([-0.36, 0, 0.36], (x) => tube(x, 0, 0.6, x ? 0.607 : 0.59, 0.025, 'wood', 'X', 14)),
  ...spread(
    [
      [-0.35, -0.52, 20],
      [0.15, -0.55, -35],
      [0.42, 0.52, 50],
      [-0.1, 0.55, -15],
    ] as const,
    ([x, y, degrees]) => move(rotate(box(0, 0, 0, 0.3, 0.04, 0.012, 'sand'), degrees, 'Z'), x, y, 0),
  ),
]
export const lamppost = () => [
  cyl(0, 0, 0, 0.16, 0.08, 'charcoal', 8),
  cyl(0, 0, 0.08, 0.12, 0.62, 'iron', 8, 0.09),
  box(0, -0.105, 0.22, 0.09, 0.02, 0.3, 'charcoal'),
  cyl(0, 0, 0.7, 0.11, 0.07, 'charcoal', 8),
  cyl(0, 0, 0.77, 0.065, 2.23, 'iron', 8, 0.045),
  cyl(0, 0, 2.5, 0.075, 0.05, 'charcoal', 8),
  cyl(0, 0, 3, 0.065, 0.08, 'charcoal', 8),
  // The swan neck, and the scroll brace under it.
  ...(
    [
      [0, 3.06, -0.12, 3.28],
      [-0.12, 3.28, -0.34, 3.4],
      [-0.34, 3.4, -0.52, 3.36],
    ] as const
  ).map(([y0, z0, y1, z1]) => strut([0, y0, z0], [0, y1, z1], 0.06, 'iron')),
  strut([0, -0.03, 2.72], [0, -0.3, 3.36], 0.03, 'iron'),
  box(0, -0.54, 3.28, 0.04, 0.04, 0.09, 'iron'),
  // The lantern.
  cyl(0, -0.54, 3.23, 0.24, 0.07, 'charcoal', 8, 0.08),
  cyl(0, -0.54, 3.2, 0.25, 0.03, 'iron', 8),
  cyl(0, -0.54, 2.93, 0.11, 0.27, 'lamp', 8, 0.18),
  ...corners(0.24, 0.24).map(([x, y]) => strut([x * 0.68, -0.54 + y * 0.68, 2.93], [x * 1.07, -0.54 + y * 1.07, 3.21], 0.018, 'iron')),
  cyl(0, -0.54, 2.89, 0.09, 0.045, 'iron', 8, 0.125),
]
export const well = () => [
  annulus(
    [
      [0.62, 0],
      [0.59, 0.75],
      [0.45, 0.75],
      [0.45, 0],
    ],
    12,
    'stone',
  ),
  annulus(
    [
      [0.65, 0.75],
      [0.65, 0.85],
      [0.43, 0.85],
      [0.43, 0.75],
    ],
    12,
    'stone_dark',
  ),
  cyl(0, 0, 0, 0.455, 0.3, 'tyre', 12),
  // Odd stones standing proud of the courses.
  ...spread([10, 70, 140, 200, 250, 320], (degrees, i) =>
    turned([box(0.595, 0, 0.1 + (i % 3) * 0.22, 0.06, 0.22, 0.14, 'stone_dark')], degrees),
  ),
  ...spread([-0.5, 0.5], (x) => [
    box(x, 0, 0.7, 0.1, 0.1, 1.3, 'wood_dark'),
    strut([x, -0.3, 1.66], [x, -0.04, 1.96], 0.05, 'wood_dark'),
    strut([x, 0.3, 1.66], [x, 0.04, 1.96], 0.05, 'wood_dark'),
  ]),
  // Windlass, crank, rope and bucket.
  tube(0, 0, 1.42, 0.07, 0.9, 'wood', 'X', 8),
  tube(0, 0, 1.42, 0.09, 0.22, 'wood_light', 'X', 8),
  tube(0.59, 0, 1.42, 0.02, 0.12, 'iron', 'X', 6),
  box(0.63, 0, 1.24, 0.03, 0.04, 0.2, 'iron'),
  tube(0.655, 0, 1.25, 0.025, 0.08, 'wood', 'X', 6),
  box(0, -0.085, 1.16, 0.018, 0.018, 0.27, 'khaki'),
  annulus(
    [
      [0.1, 0],
      [0.14, 0.22],
      [0.11, 0.22],
      [0.08, 0.04],
    ],
    8,
    'wood',
    0,
    -0.085,
    0.92,
  ),
  cyl(0, -0.085, 0.98, 0.125, 0.025, 'iron', 8),
  box(0, -0.085, 1.135, 0.27, 0.018, 0.025, 'iron'),
  ...spread([-0.125, 0.125], (x) => box(x, -0.085, 1.06, 0.018, 0.018, 0.09, 'iron')),
  // Pitched roof.
  box(0, 0, 1.94, 1.2, 0.08, 0.08, 'wood_dark'),
  ...spread([-1, 1], (side) => [
    slope(0, 1.32, [side * 0.52, 1.82], [0, 2.18], 0.06, 'red'),
    ...[0.33, 0.66].map((t) =>
      slope(
        0,
        1.32,
        [side * 0.52 * (1 - t + 0.03), 1.887 + 0.36 * (t - 0.03)],
        [side * 0.52 * (1 - t - 0.03), 1.887 + 0.36 * (t + 0.03)],
        0.012,
        'wood_dark',
      ),
    ),
  ]),
  box(0, 0, 2.21, 1.36, 0.1, 0.05, 'wood_dark'),
]
export const bench = () => [
  ...spread([-0.18, -0.06, 0.06], (y) => box(0, y, 0.43, 1.68, 0.095, 0.035, 'wood')),
  ...spread([0.58, 0.71, 0.84], (z, i) => box(0, 0.17 + i * 0.028, z, 1.68, 0.035, 0.1, 'wood')),
  // Cast iron ends with armrests.
  ...spread([-0.72, 0.72], (x) => [
    strut([x, -0.22, 0], [x, -0.18, 0.43], 0.055, 'iron'),
    strut([x, 0.23, 0], [x, 0.15, 0.43], 0.055, 'iron'),
    strut([x, 0.15, 0.4], [x, 0.255, 0.95], 0.05, 'iron'),
    box(x, -0.02, 0.38, 0.06, 0.4, 0.05, 'iron'),
    box(x, -0.17, 0.43, 0.045, 0.045, 0.21, 'iron'),
    box(x, -0.01, 0.64, 0.075, 0.42, 0.035, 'wood_dark'),
    box(x, -0.21, 0, 0.1, 0.09, 0.025, 'charcoal'),
    box(x, 0.22, 0, 0.1, 0.09, 0.025, 'charcoal'),
  ]),
  box(0, 0.02, 0.2, 1.44, 0.035, 0.035, 'iron'),
]
export const fountain = () => [
  cyl(0, 0, 0, 1.38, 0.1, 'stone_dark', 12),
  annulus(
    [
      [1.28, 0.1],
      [1.28, 0.42],
      [1.1, 0.42],
      [1.1, 0.1],
    ],
    12,
    'stone',
  ),
  annulus(
    [
      [1.34, 0.42],
      [1.34, 0.52],
      [1.08, 0.52],
      [1.08, 0.42],
    ],
    12,
    'stone_dark',
  ),
  // Panels on the outside of the basin.
  ...spread([15, 45, 75, 105, 135, 165, 195, 225, 255, 285, 315, 345], (degrees) =>
    turned([box(1.245, 0, 0.17, 0.035, 0.46, 0.18, 'stone_dark')], degrees),
  ),
  cyl(0, 0, 0.1, 1.11, 0.28, 'glass', 12),
  lathe(
    [
      [0.34, 0.1],
      [0.34, 0.46],
      [0.2, 0.56],
      [0.15, 0.95],
      [0.24, 1.08],
    ],
    8,
    'stone',
  ),
  annulus(
    [
      [0.24, 1.08],
      [0.62, 1.26],
      [0.64, 1.34],
      [0.54, 1.34],
      [0.44, 1.24],
    ],
    12,
    'stone',
  ),
  cyl(0, 0, 1.15, 0.5, 0.15, 'glass', 12),
  lathe(
    [
      [0.14, 1.28],
      [0.08, 1.55],
      [0.17, 1.64],
      [0.06, 1.72],
      [0.09, 1.8],
      [0, 1.9],
    ],
    8,
    'stone_dark',
  ),
  // Water falling from the bowl, and its rings.
  ...spread([0, 90, 180, 270], (degrees) =>
    turned(
      [
        strut([0.74, 0, 0.6], [0.68, 0, 1.05], 0.035, 'glass'),
        strut([0.68, 0, 1.05], [0.6, 0, 1.29], 0.04, 'glass'),
        strut([0.76, 0, 0.38], [0.74, 0, 0.6], 0.03, 'glass'),
        annulus(
          [
            [0.15, 0],
            [0.15, 0.012],
            [0.1, 0.012],
            [0.1, 0],
          ],
          8,
          'white',
          0.76,
          0,
          0.378,
        ),
      ],
      degrees + 20,
    ),
  ),
]
export const statue = () => [
  // Stepped plinth with a plaque.
  box(0, 0, 0, 1.1, 1.1, 0.14, 'stone_dark'),
  box(0, 0, 0.14, 0.92, 0.92, 0.12, 'stone'),
  box(0, 0, 0.26, 0.72, 0.72, 0.72, 'stone', [0.9, 0.9]),
  box(0, 0, 0.98, 0.78, 0.78, 0.06, 'stone_dark'),
  box(0, 0, 1.04, 0.88, 0.88, 0.1, 'stone', [0.9, 0.9]),
  box(0, -0.35, 0.44, 0.42, 0.04, 0.34, 'olive_dark'),
  ...[0.52, 0.6, 0.68].map((z) => box(0, -0.372, z, 0.3, 0.008, 0.025, 'gold')),
  box(0, 0, 1.14, 0.6, 0.5, 0.06, 'olive_dark'),
  // A bronze figure in a long coat, pointing ahead.
  ...spread([-1, 1], (side) => [
    box(side * 0.13, -0.05 - side * 0.04, 1.2, 0.14, 0.24, 0.1, 'olive_dark'),
    strut([side * 0.13, -side * 0.05, 1.28], [side * 0.09, 0, 1.68], 0.12, 'olive'),
  ]),
  hull(
    [
      [-0.14, 1.52, 2.14, 0.22, 0.25],
      [0.02, 1.5, 2.18, 0.24, 0.27],
      [0.15, 1.46, 2.12, 0.25, 0.24],
    ],
    'olive',
    0.08,
  ),
  box(0, -0.005, 1.74, 0.5, 0.33, 0.06, 'olive_dark'),
  box(0, -0.148, 1.54, 0.02, 0.012, 0.52, 'olive_dark'),
  box(0, 0.01, 2.14, 0.6, 0.23, 0.09, 'olive', [0.75, 0.8]),
  cyl(0, -0.01, 2.22, 0.06, 0.07, 'olive_dark', 8),
  lathe(
    [
      [0.06, 2.27],
      [0.11, 2.34],
      [0.11, 2.44],
      [0.05, 2.5],
    ],
    8,
    'olive',
    0,
    -0.02,
  ),
  cyl(0, -0.01, 2.43, 0.13, 0.04, 'olive_dark', 8),
  strut([0.28, 0, 2.12], [0.37, -0.2, 1.98], 0.11, 'olive'),
  strut([0.37, -0.2, 1.98], [0.34, -0.5, 2.15], 0.09, 'olive'),
  box(0.34, -0.54, 2.11, 0.07, 0.1, 0.07, 'olive_dark'),
  strut([-0.31, 0.02, 1.76], [-0.27, 0.01, 2.17], 0.1, 'olive'),
  box(-0.31, 0.02, 1.68, 0.07, 0.08, 0.09, 'olive_dark'),
]
export const market = () => [
  box(0, 0.02, 0.06, 1.7, 0.7, 0.68, 'wood'),
  ...[-0.57, -0.28, 0, 0.28, 0.57].map((x) => box(x, -0.334, 0.08, 0.012, 0.008, 0.64, 'charcoal')),
  ...[0.16, 0.6].map((z) => box(0, -0.345, z, 1.74, 0.025, 0.07, 'wood_dark')),
  ...legs(1.74, 0.76, 0.08, 'wood_dark', 0.08),
  box(0, 0, 0.74, 1.8, 0.86, 0.05, 'wood_light'),
  ...corners(1.76, 0.92).map(([x, y]) => box(x, y, 0, 0.06, 0.06, y < 0 ? 1.86 : 2.12, 'wood_dark')),
  ...spread([-0.88, 0.88], (x) => strut([x, -0.46, 1.82], [x, 0.46, 2.08], 0.045, 'wood_dark')),
  // Striped awning with its valance.
  ...spread([-0.75, -0.45, -0.15, 0.15, 0.45, 0.75], (x, i) => {
    const color = i % 2 ? 'cream' : 'red'
    return [
      slope(x, 0.3, [-0.62, 1.84], [0.56, 2.17], 0.035, color),
      extrude(
        [
          [x - 0.15, 1.75],
          [x, 1.69],
          [x + 0.15, 1.75],
          [x + 0.15, 1.87],
          [x - 0.15, 1.87],
        ],
        -0.645,
        -0.62,
        color,
      ),
    ]
  }),
  // Crates of produce, tilted to the buyer.
  ...spread(['orange', 'leaf', 'red'] as const, (color, i) => {
    const x = (i - 1) * 0.56
    return [
      box(x, -0.08, 0.79, 0.48, 0.56, 0.03, 'wood_dark'),
      ...spread([-0.23, 0.23], (dx) => box(x + dx, -0.08, 0.79, 0.025, 0.58, 0.12, 'wood')),
      ...spread([-0.28, 0.28], (dy) => box(x, -0.08 + dy, 0.79, 0.48, 0.025, dy < 0 ? 0.1 : 0.16, 'wood')),
      ...[-0.15, 0, 0.15].flatMap((dx, j) =>
        [-0.18, -0.02, 0.14].map((dy, k) =>
          cyl(x + dx, -0.08 + dy + (j % 2) * 0.03, 0.82, 0.075, 0.1 + ((j + k) % 2) * 0.025 + k * 0.012, color, 6, 0.04),
        ),
      ),
    ]
  }),
]
export const signpost = () => [
  cyl(0, 0, 0, 0.17, 0.1, 'stone_dark', 7, 0.13),
  cyl(0, 0, 0.1, 0.065, 1.96, 'wood_dark', 8, 0.055),
  cyl(0, 0, 2.06, 0.085, 0.04, 'iron', 8),
  cyl(0, 0, 2.1, 0.07, 0.08, 'wood_dark', 8, 0.01),
  ...spread(
    [
      [1, -0.075, 1.66, 8],
      [-1, 0.075, 1.34, -12],
    ] as const,
    ([way, y, z, degrees]) => {
      const points: Outline = [
        [-0.17, z],
        [0.62, z],
        [0.76, z + 0.12],
        [0.62, z + 0.24],
        [-0.17, z + 0.24],
      ]
      const flipped: Outline = way > 0 ? points : points.map(([x, up]) => [-x, up] as const).reverse()
      return turned(
        [
          extrude(flipped, y - 0.022, y + 0.022, 'cream'),
          // Painted lines standing for the place names, and the bolt.
          ...[-1, 1].flatMap((face) => [
            box(way * 0.34, y + face * 0.025, z + 0.14, 0.44, 0.008, 0.032, 'charcoal'),
            box(way * 0.28, y + face * 0.025, z + 0.065, 0.32, 0.008, 0.026, 'charcoal'),
            box(0, y + face * 0.028, z + 0.1, 0.04, 0.012, 0.04, 'iron'),
          ]),
          box(way * 0.26, y, z + 0.24, 0.86, 0.06, 0.022, 'wood'),
        ],
        degrees,
      )
    },
  ),
]
export const hut = () => [
  ...corners(1.76, 1.76).map(([x, y]) => box(x, y, 0, 0.22, 0.22, 0.14, 'stone_dark')),
  box(0, 0, 0.12, 1.84, 1.84, 1.8, 'wood'),
  // Gable ends.
  ...[-0.92, 0.86].map((y) =>
    extrude(
      [
        [-0.92, 1.92],
        [0.92, 1.92],
        [0, 2.52],
      ],
      y,
      y + 0.06,
      'wood',
    ),
  ),
  // Battens and corner posts.
  ...spread([-1, 1], (side) => [
    ...[-0.68, 0.68].map((x) => box(x, side * 0.925, 0.16, 0.05, 0.02, 1.75, 'wood_dark')),
    ...[-0.6, 0.6].map((y) => box(side * 0.925, y, 0.16, 0.02, 0.05, 1.75, 'wood_dark')),
  ]),
  box(0, 0.925, 0.16, 0.05, 0.02, 1.75, 'wood_dark'),
  ...corners(1.84, 1.84).map(([x, y]) => box(x, y, 0.1, 0.09, 0.09, 1.84, 'wood_dark')),
  box(0, -0.93, 1.9, 1.84, 0.03, 0.06, 'wood_dark'),
  ...door(0, -0.92, 0.14, 0.72, 1.6),
  ...spread([-90, 90], (degrees) => turned(windowPane(0, -0.92, 1, 0.66, 0.56, 'pane', 'wood_light'), degrees)),
  // Roof of boards on a ridge running front to back.
  ...spread([-90, 90], (degrees) =>
    turned(
      [
        slope(0, 2.1, [-1.08, 1.83], [0, 2.54], 0.07, 'olive_dark'),
        ...[-0.8, -0.4, 0, 0.4, 0.8].map((x) => slope(x, 0.05, [-1.08, 1.915], [0, 2.625], 0.025, 'olive')),
      ],
      degrees,
    ),
  ),
  box(0, 0, 2.6, 0.14, 2.14, 0.06, 'charcoal'),
  cyl(0.5, 0.45, 2.15, 0.08, 0.55, 'iron', 8),
  cyl(0.5, 0.45, 2.7, 0.13, 0.07, 'charcoal', 8, 0.03),
]
export const cottage = () => [
  box(0, 0, 0, 3.82, 2.82, 0.28, 'stone_dark'),
  box(0, 0, 0.28, 3.7, 2.7, 1.9, 'cream'),
  // Gable ends.
  ...spread([-90, 90], (degrees) =>
    turned(
      [
        extrude(
          [
            [-1.35, 2.18],
            [1.35, 2.18],
            [0, 3.22],
          ],
          -1.85,
          -1.77,
          'cream',
        ),
        ...windowPane(0, -1.85, 2.3, 0.34, 0.34, 'pane', 'wood_dark'),
      ],
      degrees,
    ),
  ),
  ...corners(3.7, 2.7).flatMap(([x, y]) =>
    [0.28, 0.66, 1.04, 1.42, 1.8].map((z, i) => box(x, y, z, i % 2 ? 0.16 : 0.24, i % 2 ? 0.24 : 0.16, 0.34, 'stone')),
  ),
  ...door(-0.8, -1.35, 0.14, 0.86, 1.66),
  ...spread([0.4, 1.3], (x) => [
    ...windowPane(x, -1.35, 0.95, 0.5, 0.74, 'pane', 'wood_light'),
    ...spread([-0.37, 0.37], (dx) => [
      box(x + dx, -1.37, 0.93, 0.18, 0.035, 0.78, 'green'),
      ...[1.08, 1.5].map((z) => box(x + dx, -1.392, z, 0.17, 0.012, 0.04, 'charcoal')),
    ]),
  ]),
  ...spread([-90, 90], (degrees) => turned(windowPane(0, -1.85, 0.95, 0.6, 0.7, 'pane', 'wood_light'), degrees)),
  ...turned(
    spread([-0.8, 0.8], (x) => windowPane(x, -1.35, 0.95, 0.56, 0.7, 'pane', 'wood_light')),
    180,
  ),
  // Tiled roof: two slopes with their courses, the ridge and the gutters.
  ...spread([-1, 1], (side) => [
    slope(0, 4.06, [side * 1.58, 2], [0, 3.22], 0.1, 'red'),
    ...[0.2, 0.4, 0.6, 0.8].map((t) =>
      slope(
        0,
        4.07,
        [side * 1.58 * (1 - t + 0.015), 2.127 + 1.22 * (t - 0.015)],
        [side * 1.58 * (1 - t - 0.015), 2.127 + 1.22 * (t + 0.015)],
        0.02,
        'wood_dark',
      ),
    ),
    tube(0, side * 1.6, 2.01, 0.05, 4.06, 'iron', 'X', 6),
    box(side * 1.8, -1.4, 0.28, 0.06, 0.06, 1.72, 'iron'),
  ]),
  box(0, 0, 3.28, 4.1, 0.18, 0.1, 'wood_dark'),
  // Chimney.
  box(1.2, 0.55, 2.4, 0.44, 0.44, 1.14, 'stone'),
  box(1.2, 0.55, 3.54, 0.54, 0.54, 0.09, 'stone_dark'),
  ...spread([-0.1, 0.1], (dx) => cyl(1.2 + dx, 0.55, 3.63, 0.07, 0.16, 'copper', 8, 0.055)),
]
export const graves = () =>
  spread([-0.6, 0.6], (x, i) => {
    const stone = i ? 'stone' : 'stone_dark'
    const trim = i ? 'stone_dark' : 'stone'
    const head: Outline = [
      [-0.27, 0.08],
      [0.27, 0.08],
      [0.27, 0.68],
      [0.2, 0.82],
      [0.08, 0.89],
      [-0.08, 0.89],
      [-0.2, 0.82],
      [-0.27, 0.68],
    ]
    return shift(
      [
        box(0, 0, 0, 0.66, 0.24, 0.1, trim),
        extrude(head, -0.075, 0.075, stone),
        // A carved cross on one, lines of text on the other.
        ...(i
          ? [box(0, -0.08, 0.5, 0.05, 0.012, 0.28, trim), box(0, -0.083, 0.66, 0.18, 0.012, 0.05, trim)]
          : [
              box(0, -0.08, 0.64, 0.3, 0.012, 0.035, trim),
              box(0, -0.08, 0.55, 0.36, 0.012, 0.025, trim),
              box(0, -0.08, 0.47, 0.24, 0.012, 0.025, trim),
            ]),
        // Kerbed plot with its mound.
        ...spread([-0.3, 0.3], (side) => box(side, -0.53, 0, 0.07, 0.82, 0.09, trim)),
        box(0, -0.97, 0, 0.67, 0.07, 0.09, trim),
        box(0, -0.53, 0, 0.55, 0.82, 0.025, 'leaf_dark'),
        hull(
          [
            [-0.86, 0.02, 0.07, 0.17, 0.08],
            [-0.7, 0.02, 0.13, 0.22, 0.11],
            [-0.3, 0.02, 0.11, 0.2, 0.1],
            [-0.18, 0.02, 0.06, 0.15, 0.08],
          ],
          'wood_dark',
          0.03,
        ),
        // A jar of flowers.
        cyl(i ? -0.16 : 0.16, -0.17, 0.02, 0.045, 0.13, 'iron', 6, 0.055),
        ...(
          [
            [-0.03, 0, 0.2],
            [0.03, -0.02, 0.18],
            [0, 0.03, 0.23],
          ] as const
        ).map(([dx, dy, z]) => cyl((i ? -0.16 : 0.16) + dx, -0.17 + dy, z - 0.07, 0.01, 0.08, i ? 'white' : 'red', 5, 0.04)),
      ],
      x,
      0.3,
    )
  })
export const snowdrift = () => driftOf(0)
// Two stacks of worn tyres, one more leaning against them.
export const tyres = () => {
  const tyre = (color: Color) =>
    annulus(
      [
        [0.32, 0],
        [0.37, 0.05],
        [0.37, 0.18],
        [0.32, 0.23],
        [0.21, 0.23],
        [0.19, 0.115],
        [0.21, 0],
      ],
      12,
      color,
    )
  const stacks = (
    [
      [-0.39, 0, 3],
      [0.39, 0.04, 2],
    ] as const
  ).flatMap(([x, y, n]) =>
    Array.from({ length: n }, (_, i) => [
      move(rotate(tyre(i % 2 ? 'black' : 'tyre'), i * 11, 'Z'), x + (i % 2) * 0.015, y, i * 0.235),
      // Tread groove.
      annulus(
        [
          [0.374, 0.105],
          [0.374, 0.125],
          [0.36, 0.125],
          [0.36, 0.105],
        ],
        12,
        'charcoal',
        x + (i % 2) * 0.015,
        y,
        i * 0.235,
      ),
    ]).flat(),
  )
  // A rim still in the top tyre of the low stack.
  return [
    ...stacks,
    cyl(0.405, 0.04, 0.3, 0.215, 0.11, 'iron', 10),
    cyl(0.405, 0.04, 0.41, 0.15, 0.015, 'steel', 10),
    cyl(0.405, 0.04, 0.425, 0.06, 0.03, 'charcoal', 8),
  ]
}
export const rails = () => [
  // Ballast bed under the sleepers.
  box(0, 0, 0, 4, 2.2, 0.024, 'stone_dark', [1, 0.96]),
  ...spread([-1.75, -1.25, -0.75, -0.25, 0.25, 0.75, 1.25, 1.75], (x, i) => [
    box(x, (i % 3) * 0.02 - 0.02, 0.01, 0.22, 2.08, 0.052, 'wood_dark'),
    ...spread([-0.72, 0.72], (y) => [
      box(x, y, 0.062, 0.14, 0.24, 0.012, 'charcoal'),
      ...[-0.085, 0.085].map((dy) => box(x, y + dy, 0.074, 0.035, 0.035, 0.018, 'iron')),
    ]),
  ]),
  ...spread([-0.72, 0.72], (y) => [
    box(0, y, 0.074, 4, 0.12, 0.018, 'iron'),
    box(0, y, 0.092, 4, 0.032, 0.035, 'iron'),
    box(0, y, 0.127, 4, 0.072, 0.032, 'steel'),
    box(0.5, y, 0.094, 0.36, 0.056, 0.03, 'charcoal'),
  ]),
  ...spread(
    [
      [-1.5, -0.35],
      [-0.95, 0.4],
      [-0.55, -0.95],
      [0.05, 0.15],
      [0.5, -0.4],
      [1.0, 0.95],
      [1.45, 0.3],
    ] as const,
    ([x, y]) => cyl(x, y, 0.015, 0.07, 0.035, 'stone', 5, 0.03),
  ),
]
export const felledTree = () => {
  const along = (profile: Outline, color: Color, segments = 10) => move(rotate(lathe(profile, segments, color), 90, 'Y'), 0, 0, 0.42)
  const leaves = (x: number, y: number, z: number, r: number, color: Color) =>
    lathe(
      [
        [r * 0.65, -r * 0.6],
        [r, 0],
        [r * 0.65, r * 0.65],
        [0, r],
      ],
      7,
      color,
      x,
      y,
      z,
    )
  return [
    // Trunk, flaring at the foot and thinning to the crown.
    along(
      [
        [0.42, -2.25],
        [0.37, -1.9],
        [0.34, -0.2],
        [0.28, 1],
        [0.2, 1.9],
      ],
      'wood_dark',
    ),
    tube(-2.256, 0, 0.42, 0.34, 0.016, 'wood_light', 'X', 10),
    tube(-2.266, 0, 0.42, 0.2, 0.012, 'wood', 'X', 10),
    tube(-2.274, 0, 0.42, 0.08, 0.012, 'wood_light', 'X', 8),
    // Splinters left on the broken foot.
    ...spread(
      [
        [0.25, 0.62],
        [-0.22, 0.55],
        [0.05, 0.72],
      ] as const,
      ([y, z]) => strut([-2.22, y, z - 0.12], [-2.44, y * 1.2, z + 0.06], 0.07, 'wood_light'),
    ),
    // Bark ridges and stubs.
    ...spread(
      [
        [-1.7, -0.15, 0.735],
        [-0.9, 0.14, 0.725],
        [0.1, -0.05, 0.72],
        [-0.4, -0.3, 0.53],
        [0.7, 0.18, 0.62],
        [-1.4, 0.31, 0.55],
      ] as const,
      ([x, y, z]) => box(x, y, z, 0.55, 0.06, 0.04, 'wood'),
    ),
    strut([-1.4, 0.15, 0.65], [-1.55, 0.38, 1.12], 0.12, 'wood_dark'),
    cyl(-1.55, 0.38, 1.12, 0.07, 0.02, 'wood_light', 7),
    strut([0.3, -0.15, 0.6], [0.55, -0.45, 1.02], 0.1, 'wood_dark'),
    // Boughs of the crown.
    strut([1.2, 0.05, 0.4], [2.1, 0.46, 0.75], 0.11, 'wood_dark'),
    strut([1.5, -0.05, 0.35], [2.25, -0.45, 0.62], 0.1, 'wood_dark'),
    strut([1.8, 0, 0.42], [2.35, 0.05, 0.9], 0.09, 'wood_dark'),
    strut([0.9, 0.05, 0.5], [1.2, 0.4, 0.95], 0.07, 'wood_dark'),
    leaves(2.07, 0.34, 0.5, 0.36, 'leaf_dark'),
    leaves(2.15, -0.34, 0.4, 0.34, 'leaf'),
    leaves(2.2, 0.04, 0.75, 0.3, 'leaf'),
    leaves(1.72, 0.14, 0.25, 0.3, 'leaf_dark'),
    leaves(1.25, 0.4, 0.85, 0.2, 'leaf'),
    leaves(1.75, -0.35, 0.18, 0.22, 'leaf_dark'),
  ]
}
export const redLantern = () => [
  cyl(0, 0, 0, 0.17, 0.035, 'charcoal', 10),
  cyl(0, 0, 0.035, 0.15, 0.06, 'iron', 10, 0.12),
  cyl(0, 0, 0.095, 0.08, 0.02, 'steel', 10),
  lathe(
    [
      [0.085, 0.115],
      [0.125, 0.19],
      [0.12, 0.28],
      [0.08, 0.34],
    ],
    10,
    'alert',
  ),
  cyl(0, 0, 0.34, 0.125, 0.035, 'iron', 10),
  cyl(0, 0, 0.375, 0.1, 0.07, 'charcoal', 10, 0.05),
  cyl(0, 0, 0.445, 0.07, 0.025, 'iron', 10),
  // Guard bars and the carrying handle.
  ...corners(0.2, 0.2).map(([x, y]) => box(x, y, 0.08, 0.016, 0.016, 0.28, 'steel')),
  annulus(
    [
      [0.15, 0.22],
      [0.15, 0.236],
      [0.132, 0.236],
      [0.132, 0.22],
    ],
    10,
    'steel',
  ),
  ...spread([-1, 1], (side) => [
    strut([side * 0.165, 0, 0.08], [side * 0.165, 0, 0.42], 0.018, 'steel'),
    strut([side * 0.165, 0, 0.42], [side * 0.07, 0, 0.52], 0.018, 'steel'),
  ]),
  box(0, 0, 0.511, 0.16, 0.024, 0.024, 'wood_dark'),
]
export const levelCrossingHut = () => [
  box(0, 0, 0, 1.96, 1.96, 0.16, 'stone_dark'),
  box(0, 0, 0.16, 1.84, 1.84, 1.9, 'copper'),
  // Brick courses and corner stones.
  ...[0.45, 0.76, 1.07, 1.38, 1.69].map((z) => box(0, 0, z, 1.848, 1.848, 0.012, 'cream')),
  ...corners(1.84, 1.84).map(([x, y]) => box(x, y, 0.16, 0.1, 0.1, 1.9, 'cream')),
  box(0, 0, 2.02, 1.94, 1.94, 0.09, 'cream'),
  // Hipped slate roof.
  box(0, 0, 2.11, 2.14, 2.14, 0.06, 'charcoal'),
  box(0, 0, 2.17, 2.06, 2.06, 0.62, 'stone_dark', [0.4, 0.06]),
  ...corners(2.04, 2.04).map(([x, y]) => strut([x, y, 2.16], [x * 0.4, y * 0.06, 2.785], 0.07, 'charcoal')),
  box(0, 0, 2.775, 0.86, 0.14, 0.06, 'charcoal'),
  box(0.5, 0.4, 2.3, 0.22, 0.22, 0.5, 'copper'),
  box(0.5, 0.4, 2.8, 0.28, 0.28, 0.06, 'charcoal'),
  ...door(-0.42, -0.92, 0.16, 0.6, 1.5),
  ...windowPane(0.44, -0.92, 1.05, 0.52, 0.56, 'lamp', 'cream'),
  ...spread([-90, 90], (degrees) => turned(windowPane(0, -0.92, 1.05, 0.6, 0.56, 'pane', 'cream'), degrees)),
  // Crank box of the barrier, its lever and wheel, and the bell.
  box(0.48, -0.98, 0.16, 0.3, 0.13, 0.52, 'charcoal'),
  box(0.48, -0.98, 0.68, 0.34, 0.16, 0.04, 'iron'),
  tube(0.48, -1.055, 0.46, 0.11, 0.03, 'iron', 'Y', 10),
  tube(0.48, -1.075, 0.46, 0.03, 0.03, 'steel', 'Y', 8),
  strut([0.56, -0.98, 0.72], [0.66, -1.02, 1], 0.03, 'steel'),
  box(0.66, -1.02, 0.99, 0.05, 0.05, 0.1, 'red'),
  tube(0.84, -0.95, 1.82, 0.09, 0.07, 'gold', 'Y', 10),
  tube(0.84, -0.995, 1.82, 0.025, 0.03, 'iron', 'Y', 6),
]
export const crossingBarrier = () => [
  // The pivot post with its counterweight, and the rest post.
  ...spread([-1.85, 1.85], (x) => [
    box(x, 0, 0, 0.3, 0.3, 0.08, 'stone_dark'),
    box(x, 0, 0.08, 0.18, 0.18, 0.72, 'iron', [0.85, 0.85]),
    ...[-0.085, 0.085].map((y) => box(x, y, 0.76, 0.14, 0.03, 0.28, 'iron')),
  ]),
  tube(-1.85, 0, 0.9, 0.035, 0.24, 'steel', 'Y', 8),
  box(-1.91, 0, 0.42, 0.14, 0.26, 0.34, 'charcoal'),
  box(-1.89, 0, 0.74, 0.05, 0.08, 0.14, 'iron'),
  // Boom in red and white.
  ...spread([0, 1, 2, 3, 4, 5, 6], (i) => box(-1.5 + i * 0.5, 0, 0.84 + i * 0, 0.5, 0.07, 0.13, i % 2 ? 'white' : 'red')),
  box(-1.83, 0, 0.85, 0.16, 0.09, 0.11, 'iron'),
  // Hanging skirt.
  ...spread([-1.4, -1.05, -0.7, -0.35, 0, 0.35, 0.7, 1.05, 1.4], (x) => box(x, 0, 0.42, 0.022, 0.022, 0.42, 'steel')),
  box(0, 0, 0.42, 2.9, 0.03, 0.035, 'steel'),
  // Warning lamp at the middle.
  box(0, 0, 0.97, 0.06, 0.06, 0.04, 'charcoal'),
  tube(0, 0, 1.07, 0.07, 0.08, 'charcoal', 'Y', 10),
  ...[-0.045, 0.045].map((y) => tube(0, y, 1.07, 0.05, 0.014, 'alert', 'Y', 10)),
]
