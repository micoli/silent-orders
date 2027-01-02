import { hull, type Station, strut } from '../hull.ts'
import { box, type Color, cyl, lathe, shift, spread, tube } from '../kit.ts'
import { move, type Part, rotate, type Vec3 } from '../mesh.ts'

// A block with chamfered long edges, running along Y.
const slab = (x: number, y: number, z: number, w: number, d: number, h: number, color: Color, c = 0.015) =>
  move(
    hull(
      [
        [y - d / 2, z, z + h, w / 2],
        [y + d / 2, z, z + h, w / 2],
      ],
      color,
      c,
    ),
    x,
    0,
    0,
  )

// A block chamfered on every side, as a cushion or a mattress.
const pad = (x: number, y: number, z: number, w: number, d: number, h: number, color: Color, c = 0.04) => {
  const inner = (at: number): Station => [at, z, z + h, w / 2]
  const end = (at: number): Station => [at, z + c * 0.7, z + h - c * 0.7, w / 2 - c * 0.7]
  return move(hull([end(y - d / 2), inner(y - d / 2 + c), inner(y + d / 2 - c), end(y + d / 2)], color, c), x, 0, 0)
}

// Pushes a part back as it rises above `z`.
const leaned = (part: Part, z: number, slope: number): Part => ({
  ...part,
  vertices: part.vertices.map(([px, py, pz]) => [px, py + Math.max(0, pz - z) * slope, pz]),
})

const papers = (x: number, y: number, z: number, turn: number) =>
  [
    move(rotate(box(0, 0, 0, 0.24, 0.31, 0.012, 'cream'), turn, 'Z'), x, y, z),
    move(rotate(box(0, 0, 0.012, 0.23, 0.3, 0.008, 'white'), turn + 8, 'Z'), x, y, z),
  ] satisfies Part[]

const mug = (x: number, y: number, z: number, color: Color) => [
  cyl(x, y, z, 0.045, 0.1, color, 8),
  cyl(x, y, z + 0.1, 0.035, 0.008, 'charcoal', 8),
  box(x + 0.055, y, z + 0.025, 0.03, 0.016, 0.055, color),
]

const books = (x: number, y: number, z: number, w: number, seed: number) => {
  const colors = ['red', 'navy', 'green', 'cream', 'olive', 'wood_dark'] as const
  const count = Math.max(1, Math.floor(w / 0.1))
  const step = w / count
  return Array.from({ length: count }, (_, i) => {
    const n = i + seed
    const at = x - w / 2 + (i + 0.5) * step
    const high = 0.27 + ((n * 7) % 4) * 0.025
    const deep = 0.22 + ((n * 3) % 3) * 0.02
    const volume = box(at, y, z, step - 0.014, deep, high, colors[(n * 5) % 6]!)
    return n % 3 ? [volume] : [volume, box(at, y - deep / 2 - 0.002, z + high * 0.68, step - 0.03, 0.01, 0.035, 'gold')]
  }).flat()
}

// A wooden chair centred on (x, y), its back on the `side` of Y.
const chairAt = (x: number, y: number, side: 1 | -1) => {
  const back = side * 0.18
  return shift(
    [
      slab(0, 0, 0.42, 0.42, 0.42, 0.05, 'wood'),
      ...spread([-0.17, 0.17], (dx) => [
        strut([dx * 1.08, -side * 0.185, 0], [dx, -side * 0.17, 0.43], 0.045, 'wood_dark'),
        strut([dx * 1.08, side * 0.2, 0], [dx, back, 0.45], 0.05, 'wood_dark'),
        strut([dx, back, 0.45], [dx, side * 0.22, 0.94], 0.045, 'wood_dark'),
        box(dx * 1.04, 0, 0.16, 0.025, 0.36, 0.03, 'wood_dark'),
      ]),
      slab(0, side * 0.215, 0.8, 0.37, 0.035, 0.12, 'wood', 0.012),
      box(0, side * 0.2, 0.62, 0.32, 0.025, 0.05, 'wood'),
      box(0, side * 0.2, 0.66, 0.08, 0.018, 0.16, 'wood'),
    ],
    x,
    y,
  )
}

const telephone = (x: number, y: number) =>
  shift(
    [
      hull(
        [
          [-0.02, 0.765, 0.8, 0.12, 0.1],
          [0.17, 0.765, 0.86, 0.12, 0.09],
        ],
        'black',
        0.015,
      ),
      ...spread([-0.085, 0.085], (dx) => box(dx, 0.12, 0.84, 0.065, 0.08, 0.05, 'black')),
      slab(0, 0.12, 0.88, 0.22, 0.045, 0.035, 'black'),
      cyl(0, 0.04, 0.8, 0.04, 0.025, 'steel', 8),
    ],
    x,
    y,
  )

export const desk = () => [
  slab(0, 0, 0.71, 1.72, 0.82, 0.055, 'wood'),
  box(0, 0, 0.69, 1.62, 0.72, 0.025, 'wood_dark'),
  // Pedestal of drawers on the left, panel end on the right.
  box(-0.58, 0.01, 0, 0.44, 0.68, 0.06, 'charcoal'),
  box(-0.58, 0, 0.05, 0.48, 0.72, 0.65, 'wood_dark'),
  ...spread([0.08, 0.29, 0.5], (z) => [
    box(-0.58, -0.365, z, 0.42, 0.025, 0.18, 'wood'),
    box(-0.58, -0.39, z + 0.11, 0.14, 0.025, 0.025, 'gold'),
  ]),
  box(0.76, 0, 0, 0.07, 0.72, 0.7, 'wood_dark'),
  ...spread([-0.04, 0.04], (dx) => box(0.76 + dx, 0, 0.08, 0.015, 0.56, 0.54, 'wood')),
  box(0.2, 0.31, 0.25, 1.1, 0.03, 0.45, 'wood_dark'),
  box(0.2, -0.04, 0.62, 0.9, 0.62, 0.07, 'wood_dark'),
  box(0.2, -0.36, 0.635, 0.16, 0.02, 0.022, 'gold'),
  // Blotter and work on the top.
  box(0.06, -0.12, 0.765, 0.62, 0.4, 0.008, 'olive_dark'),
  ...papers(0, -0.12, 0.773, 4),
  box(0.22, -0.16, 0.775, 0.018, 0.17, 0.014, 'black'),
  ...papers(-0.62, -0.14, 0.765, -12),
  ...telephone(-0.4, 0.06),
  cyl(0.6, 0.2, 0.765, 0.09, 0.025, 'gold', 10),
  cyl(0.6, 0.2, 0.79, 0.016, 0.28, 'gold', 6),
  strut([0.6, 0.2, 1.06], [0.6, 0.13, 1.09], 0.025, 'gold'),
  tube(0.6, 0.12, 1.09, 0.075, 0.32, 'leaf_dark', 'X', 8),
  box(0.6, 0.1, 1.005, 0.26, 0.07, 0.012, 'lamp'),
  ...mug(0.52, -0.2, 0.765, 'white'),
]

const monitor = (x: number, turn: number) =>
  shift(
    [
      box(0, 0, 0.74, 0.22, 0.17, 0.018, 'charcoal'),
      box(0, 0.035, 0.755, 0.06, 0.03, 0.2, 'charcoal'),
      slab(0, 0, 0.85, 0.62, 0.04, 0.38, 'black'),
      box(0, -0.021, 0.875, 0.575, 0.008, 0.33, 'screen'),
      box(-0.11, -0.027, 1.12, 0.3, 0.008, 0.02, 'pane'),
      box(-0.16, -0.027, 1.07, 0.2, 0.008, 0.02, 'pane'),
      box(0.13, -0.027, 0.91, 0.24, 0.008, 0.13, 'pane'),
      slab(0, 0.035, 0.93, 0.34, 0.035, 0.2, 'charcoal'),
    ].map((part) => rotate(part, turn, 'Z')),
    x,
    0.17,
  )

export const computerDesk = () => [
  slab(0, 0, 0.69, 1.72, 0.82, 0.05, 'white'),
  ...spread([-0.78, 0.78], (x) => [
    box(x, -0.31, 0, 0.05, 0.05, 0.7, 'iron'),
    box(x, 0.31, 0, 0.05, 0.05, 0.7, 'iron'),
    box(x, 0, 0.02, 0.04, 0.6, 0.035, 'iron'),
    box(x, 0, 0.64, 0.04, 0.6, 0.05, 'iron'),
  ]),
  box(0, 0.31, 0.48, 1.52, 0.03, 0.12, 'iron'),
  ...monitor(-0.38, 6),
  ...monitor(0.38, -6),
  slab(-0.1, -0.18, 0.74, 0.48, 0.17, 0.022, 'charcoal'),
  ...spread([-0.225, -0.18, -0.135], (y) => box(-0.13, y, 0.76, 0.36, 0.032, 0.008, 'black')),
  box(0.095, -0.18, 0.76, 0.05, 0.12, 0.008, 'black'),
  slab(0.28, -0.19, 0.74, 0.07, 0.11, 0.032, 'black', 0.012),
  ...mug(-0.67, -0.15, 0.74, 'navy'),
  ...papers(0.6, -0.17, 0.74, -10),
  // Tower under the desk.
  slab(0.58, 0.02, 0.05, 0.22, 0.52, 0.46, 'black'),
  ...spread([0.51, 0.65], (x) => box(x, -0.15, 0, 0.03, 0.06, 0.06, 'charcoal')),
  ...spread([0.33, 0.37, 0.41], (z) => box(0.58, -0.244, z, 0.15, 0.01, 0.018, 'charcoal')),
  box(0.58, -0.245, 0.45, 0.03, 0.012, 0.022, 'screen'),
  ...spread([-0.06, 0.04, 0.14], (y) => box(0.58, y, 0.508, 0.15, 0.035, 0.008, 'charcoal')),
]

export const bigTable = () => [
  ...spread([-0.307, 0, 0.307], (y) => slab(0, y, 0.705, 1.9, 0.3, 0.055, 'wood', 0.008)),
  box(0, 0, 0.7, 1.8, 0.86, 0.012, 'wood_dark'),
  ...spread([-0.36, 0.36], (y) => box(0, y, 0.6, 1.66, 0.035, 0.11, 'wood_dark')),
  ...spread([-0.83, 0.83], (x) => [
    box(x, 0, 0.6, 0.035, 0.7, 0.11, 'wood_dark'),
    box(x, 0, 0.16, 0.05, 0.72, 0.05, 'wood_dark'),
    ...[-0.36, 0.36].map((y) => box(x, y, 0, 0.07, 0.07, 0.705, 'wood_dark', [1.35, 1.35])),
  ]),
  box(0, 0, 0.165, 1.66, 0.07, 0.04, 'wood_dark'),
  move(rotate(box(0, 0, 0, 0.56, 0.4, 0.008, 'cream'), 7, 'Z'), -0.4, 0.05, 0.76),
  move(rotate(box(0, 0, 0, 0.4, 0.012, 0.008, 'iron'), 24, 'Z'), -0.4, 0.05, 0.768),
  move(rotate(box(0, 0, 0, 0.012, 0.3, 0.008, 'iron'), 17, 'Z'), -0.48, 0.06, 0.768),
  ...papers(0.18, -0.16, 0.76, 22),
  ...mug(0.55, 0.05, 0.76, 'white'),
  ...mug(-0.76, -0.22, 0.76, 'olive'),
  cyl(0.72, -0.18, 0.76, 0.05, 0.16, 'iron', 8),
  cyl(0.72, -0.18, 0.92, 0.028, 0.07, 'iron', 8, 0.018),
]

// A patch of terrain on the map, each at its own height so that none flicker.
const patch = (x: number, y: number, z: number, rx: number, ry: number, turn: number, color: Color) => {
  const disc = cyl(0, 0, 0, 1, 0.008, color, 7)
  const oblong = { ...disc, vertices: disc.vertices.map(([px, py, pz]): Vec3 => [px * rx, py * ry, pz]) }
  return move(rotate(oblong, turn, 'Z'), x, y, z)
}

export const mapTable = () => [
  box(0, 0, 0.76, 1.82, 1.22, 0.07, 'wood_dark'),
  // Raised lip around the map.
  ...spread([-0.62, 0.62], (y) => slab(0, y, 0.8, 1.9, 0.075, 0.075, 'wood')),
  ...spread([-0.915, 0.915], (x) => slab(x, 0, 0.8, 0.07, 1.17, 0.07, 'wood')),
  ...spread([-0.82, 0.82], (x) => [-0.52, 0.52].map((y) => box(x, y, 0, 0.1, 0.1, 0.77, 'wood_dark', [1.3, 1.3]))),
  ...spread([-0.52, 0.52], (y) => box(0, y, 0.2, 1.62, 0.04, 0.06, 'wood_dark')),
  ...spread([-0.82, 0.82], (x) => box(x, 0, 0.2, 0.04, 1.02, 0.06, 'wood_dark')),
  box(0, 0, 0.21, 1.64, 0.5, 0.03, 'wood'),
  ...spread([-0.5, 0.1], (x) => tube(x, 0.02, 0.29, 0.05, 0.5, 'cream', 'X', 8)),
  box(0, 0, 0.83, 1.77, 1.17, 0.015, 'sand'),
  patch(-0.45, 0.22, 0.842, 0.34, 0.24, 20, 'leaf'),
  patch(0.62, 0.3, 0.842, 0.24, 0.17, -30, 'leaf'),
  patch(0.34, -0.3, 0.842, 0.3, 0.18, 10, 'khaki'),
  patch(0.36, -0.29, 0.848, 0.18, 0.11, 10, 'stone'),
  patch(0.37, -0.28, 0.854, 0.08, 0.05, 10, 'stone_dark'),
  ...spread(
    [
      [-0.65, -0.43, 30],
      [-0.31, -0.24, 38],
      [0.02, -0.02, 22],
      [0.31, 0.12, 40],
      [0.62, 0.38, 38],
    ] as const,
    ([x, y, turn]) => move(rotate(box(0, 0, 0, 0.42, 0.06, 0.008, 'blue'), turn, 'Z'), x, y, 0.845 + (x + 1) * 0.003),
  ),
  ...spread([-0.44, 0, 0.44], (x) => box(x, 0, 0.84, 0.008, 1.15, 0.008, 'khaki')),
  box(0, 0, 0.839, 1.75, 0.008, 0.008, 'khaki'),
  ...spread(
    [
      [-0.4, 0.2],
      [0.2, 0.3],
      [0.5, -0.3],
      [-0.1, -0.3],
    ] as const,
    ([x, y], i) => [
      cyl(x, y, 0.85, 0.04, 0.02, 'iron', 8),
      cyl(x, y, 0.86, 0.008, 0.12, 'steel', 5),
      box(x + 0.045, y, 0.93, 0.08, 0.012, 0.05, i % 2 ? 'red' : 'navy'),
    ],
  ),
  ...spread(
    [
      [-0.62, -0.1],
      [-0.52, -0.16],
      [0.62, 0.02],
    ] as const,
    ([x, y], i) => box(x, y, 0.85, 0.08, 0.055, 0.035, i === 2 ? 'red' : 'navy'),
  ),
  move(rotate(box(0, 0, 0, 0.46, 0.05, 0.01, 'steel'), -18, 'Z'), -0.05, 0.44, 0.868),
  cyl(-0.72, 0.42, 0.855, 0.065, 0.025, 'gold', 10),
  cyl(-0.72, 0.42, 0.88, 0.048, 0.008, 'white', 10),
]

export const meetingTable = () => [
  hull(
    [
      [-0.5, 0.69, 0.765, 1.18],
      [-0.4, 0.69, 0.765, 1.35],
      [0.4, 0.69, 0.765, 1.35],
      [0.5, 0.69, 0.765, 1.18],
    ],
    'wood_dark',
    0.022,
  ),
  box(0, 0, 0.765, 2.3, 0.62, 0.008, 'wood'),
  box(0, 0, 0.62, 2.1, 0.56, 0.08, 'charcoal'),
  ...spread([-0.9, 0.9], (x) => [slab(x, 0, 0, 0.18, 0.76, 0.07, 'charcoal'), box(x, 0, 0.06, 0.12, 0.46, 0.6, 'wood_dark', [1, 1.25])]),
  box(0, 0, 0.18, 1.72, 0.05, 0.09, 'wood_dark'),
  ...spread([-0.8, 0, 0.8], (x) => [
    ...chairAt(x, -0.7, -1),
    ...chairAt(x, 0.7, 1),
    box(x, -0.3, 0.773, 0.25, 0.32, 0.012, 'navy'),
    box(x, -0.3, 0.785, 0.2, 0.27, 0.008, 'white'),
    box(x, 0.3, 0.773, 0.22, 0.3, 0.008, 'white'),
  ]),
  ...spread([-0.42, 0.42], (x) => [cyl(x, 0, 0.773, 0.05, 0.16, 'steel', 8), cyl(x, 0, 0.933, 0.028, 0.02, 'charcoal', 8)]),
]

export const shelf = () => [
  box(0, 0.175, 0.02, 1.88, 0.03, 1.9, 'wood_dark'),
  ...spread([-0.93, 0, 0.93], (x) => box(x, -0.005, 0, 0.05, 0.38, 1.9, 'wood')),
  ...spread([0.06, 0.51, 0.97, 1.43], (z) => box(0, -0.005, z, 1.84, 0.37, 0.035, 'wood')),
  box(0, -0.16, 0, 1.84, 0.03, 0.06, 'wood_dark'),
  // Crown.
  slab(0, 0, 1.88, 1.94, 0.42, 0.07, 'wood_dark', 0.025),
  box(0, -0.2, 1.84, 1.86, 0.025, 0.04, 'wood'),
  box(0, 0, 1.95, 1.8, 0.32, 0.008, 'wood'),
  ...books(-0.47, 0, 0.095, 0.82, 0),
  box(0.3, -0.02, 0.095, 0.36, 0.28, 0.3, 'khaki'),
  box(0.3, -0.165, 0.22, 0.14, 0.012, 0.07, 'cream'),
  ...books(0.7, 0, 0.095, 0.38, 2),
  ...books(-0.64, 0, 0.545, 0.48, 3),
  strut([-0.17, 0, 0.545], [-0.36, 0, 0.84], 0.07, 'navy'),
  ...books(0.47, 0, 0.545, 0.82, 1),
  ...books(-0.47, 0, 1.005, 0.82, 4),
  ...books(0.28, 0, 1.005, 0.42, 2),
  ...spread([0.62, 0.74], (x) => [box(x, -0.01, 1.005, 0.1, 0.3, 0.33, 'charcoal'), box(x, -0.165, 1.1, 0.05, 0.012, 0.1, 'cream')]),
  ...books(-0.47, 0, 1.465, 0.82, 5),
  ...books(0.68, 0, 1.465, 0.42, 0),
  cyl(0.24, -0.02, 1.465, 0.09, 0.03, 'wood_dark', 8),
  lathe(
    [
      [0.02, 0],
      [0.09, 0.04],
      [0.12, 0.12],
      [0.09, 0.2],
      [0.02, 0.24],
    ],
    8,
    'copper',
    0.24,
    -0.02,
    1.49,
  ),
]

const carton = (x: number, z: number, w: number, d: number, h: number, color: Color) => [
  box(x, 0, z, w, d, h, color),
  box(x, 0, z + h, w + 0.016, d + 0.016, 0.035, color),
  box(x, 0, z + h + 0.035, 0.07, d, 0.008, 'cream'),
  box(x, -d / 2 - 0.004, z + h * 0.35, w * 0.4, 0.01, h * 0.3, 'white'),
]
const drum = (x: number, z: number, color: Color) => [
  cyl(x, 0, z, 0.15, 0.34, color, 10),
  ...[0.08, 0.24].map((up) => cyl(x, 0, z + up, 0.162, 0.025, 'iron', 10)),
  cyl(x, 0, z + 0.34, 0.135, 0.015, 'iron', 10),
  cyl(x + 0.06, -0.04, z + 0.355, 0.028, 0.018, 'charcoal', 6),
]

export const metalShelf = () => [
  ...spread([-0.93, 0.93], (x) =>
    [-0.22, 0.22].flatMap((y) => [box(x, y, 0, 0.045, 0.045, 1.9, 'iron'), box(x, y, 0, 0.08, 0.06, 0.02, 'charcoal')]),
  ),
  ...spread([0.12, 0.72, 1.32, 1.85], (z) => [
    box(0, 0, z, 1.83, 0.44, 0.025, 'steel'),
    ...[-0.225, 0.225].map((y) => box(0, y, z - 0.015, 1.83, 0.022, 0.055, 'iron')),
  ]),
  strut([-0.9, 0.235, 0.15], [0.9, 0.235, 1.83], 0.022, 'iron'),
  strut([0.9, 0.245, 0.15], [-0.9, 0.245, 1.83], 0.022, 'iron'),
  ...spread([-0.93, 0.93], (x) => [0.45, 1.6].map((z) => box(x, 0, z, 0.025, 0.42, 0.04, 'iron'))),
  ...carton(-0.55, 0.145, 0.58, 0.36, 0.34, 'khaki'),
  ...carton(0.08, 0.145, 0.42, 0.34, 0.26, 'wood_light'),
  ...drum(0.62, 0.145, 'blue'),
  ...carton(-0.6, 0.745, 0.46, 0.36, 0.3, 'olive'),
  ...carton(-0.1, 0.745, 0.4, 0.34, 0.38, 'khaki'),
  // Toolbox.
  slab(0.52, 0, 0.745, 0.54, 0.28, 0.2, 'red', 0.03),
  box(0.52, 0, 0.91, 0.555, 0.292, 0.012, 'charcoal'),
  ...spread([0.39, 0.65], (x) => box(x, 0, 0.945, 0.03, 0.04, 0.06, 'charcoal')),
  box(0.52, 0, 0.995, 0.3, 0.04, 0.03, 'charcoal'),
  ...drum(-0.64, 1.345, 'olive'),
  ...carton(-0.16, 1.345, 0.46, 0.36, 0.24, 'wood_light'),
  ...carton(0.52, 1.345, 0.6, 0.36, 0.36, 'khaki'),
]

export const cabinet = () => [
  box(0, 0.01, 0, 0.86, 0.44, 0.07, 'charcoal'),
  box(0, 0, 0.06, 0.92, 0.48, 1.26, 'field_grey'),
  slab(0, 0, 1.31, 0.95, 0.51, 0.045, 'iron'),
  ...spread([0.09, 0.39, 0.69, 0.99], (z, i) => [
    box(0, -0.25, z, 0.84, 0.028, 0.28, 'field_grey'),
    box(0, -0.238, z - 0.018, 0.86, 0.008, 0.018, 'charcoal'),
    box(0, -0.275, z + 0.21, 0.26, 0.03, 0.028, 'steel'),
    box(0, -0.266, z + 0.1, 0.17, 0.008, 0.07, 'steel'),
    box(0, -0.271, z + 0.112, 0.13, 0.008, 0.045, i === 1 ? 'yellow' : 'cream'),
  ]),
  tube(0.36, -0.268, 1.23, 0.018, 0.012, 'gold', 'Y', 8),
  // Wire tray and folders on top.
  box(-0.2, 0, 1.355, 0.36, 0.3, 0.012, 'charcoal'),
  ...spread([-0.375, -0.025], (x) => box(x, 0, 1.365, 0.012, 0.3, 0.05, 'charcoal')),
  box(-0.2, 0.145, 1.365, 0.34, 0.012, 0.05, 'charcoal'),
  ...papers(-0.2, -0.01, 1.367, 3),
  move(rotate(box(0, 0, 0, 0.24, 0.31, 0.025, 'khaki'), -14, 'Z'), 0.23, -0.01, 1.355),
  move(rotate(box(0, 0, 0, 0.22, 0.29, 0.018, 'olive'), 6, 'Z'), 0.23, -0.01, 1.38),
]

export const lockers = () => [
  box(0, 0.01, 0, 1.46, 0.46, 0.08, 'charcoal'),
  box(0, 0.01, 0.07, 1.52, 0.48, 1.7, 'navy'),
  // Sloped top, so that nothing is left on it.
  hull(
    [
      [-0.25, 1.76, 1.8, 0.775],
      [0.25, 1.76, 1.92, 0.775],
    ],
    'iron',
    0.012,
  ),
  ...spread([-0.5, 0, 0.5], (x) => [
    box(x, -0.238, 0.08, 0.48, 0.008, 1.68, 'charcoal'),
    box(x, -0.25, 0.1, 0.455, 0.024, 1.64, 'blue'),
    ...[1.45, 1.52, 1.59, 0.22, 0.29].map((z) => box(x, -0.265, z, 0.26, 0.012, 0.025, 'charcoal')),
    box(x, -0.266, 1.34, 0.12, 0.012, 0.06, 'steel'),
    ...[0.3, 1.5].map((z) => cyl(x - 0.228, -0.262, z, 0.014, 0.16, 'iron', 6)),
    box(x + 0.16, -0.272, 0.88, 0.055, 0.02, 0.2, 'iron'),
    box(x + 0.16, -0.29, 0.96, 0.028, 0.025, 0.09, 'steel'),
  ]),
  box(0.66, -0.29, 0.86, 0.05, 0.03, 0.055, 'gold'),
]

// The spoked wheel of a safe, facing -Y.
const handwheel = (x: number, y: number, z: number) => [
  tube(x, y + 0.025, z, 0.035, 0.07, 'gold', 'Y', 8),
  ...[90, 210, 330].flatMap((degrees) => {
    const angle = (degrees * Math.PI) / 180
    const tip: Vec3 = [x + 0.15 * Math.cos(angle), y, z + 0.15 * Math.sin(angle)]
    return [strut([x, y, z], tip, 0.024, 'gold'), tube(tip[0], y - 0.005, tip[2], 0.028, 0.04, 'gold', 'Y', 8)]
  }),
]

export const safe = () => [
  ...spread([-0.34, 0.34], (x) => [-0.24, 0.26].map((y) => box(x, y, 0, 0.14, 0.14, 0.08, 'black'))),
  pad(0, 0.02, 0.07, 0.88, 0.7, 0.96, 'iron', 0.05),
  // Door in a dark gap.
  box(0, -0.332, 0.14, 0.74, 0.012, 0.82, 'charcoal'),
  slab(0, -0.35, 0.16, 0.7, 0.04, 0.78, 'iron', 0.02),
  ...spread([0.25, 0.73], (z) => [
    cyl(-0.375, -0.36, z, 0.03, 0.14, 'steel', 8),
    box(-0.34, -0.372, z + 0.045, 0.07, 0.012, 0.05, 'steel'),
  ]),
  tube(-0.08, -0.38, 0.76, 0.08, 0.025, 'steel', 'Y', 12),
  tube(-0.08, -0.4, 0.76, 0.05, 0.03, 'charcoal', 'Y', 10),
  box(-0.08, -0.375, 0.855, 0.018, 0.012, 0.035, 'white'),
  ...handwheel(0.08, -0.405, 0.46),
  box(0.25, -0.375, 0.72, 0.1, 0.012, 0.16, 'charcoal'),
  box(0.25, -0.383, 0.83, 0.07, 0.008, 0.028, 'screen'),
  ...spread([0.735, 0.77, 0.805], (z) => [0.228, 0.272].map((x) => box(x, -0.383, z, 0.028, 0.008, 0.022, 'steel'))),
  box(0, 0.02, 1.03, 0.72, 0.54, 0.012, 'charcoal'),
  box(0, 0.02, 1.038, 0.68, 0.5, 0.014, 'iron'),
  ...spread([-0.29, 0.29], (x) => [-0.18, 0.22].map((y) => cyl(x, y, 1.05, 0.022, 0.012, 'steel', 6))),
]

export const board = () => [
  ...spread([-0.85, 0.85], (x) => [
    box(x, 0, 0.04, 0.055, 0.055, 1.86, 'wood_dark'),
    slab(x, 0, 0, 0.09, 0.32, 0.05, 'wood_dark'),
    strut([x, -0.12, 0.04], [x, -0.01, 0.34], 0.03, 'wood_dark'),
    strut([x, 0.12, 0.04], [x, 0.01, 0.34], 0.03, 'wood_dark'),
  ]),
  box(0, 0, 0.28, 1.66, 0.035, 0.05, 'wood_dark'),
  box(0, 0.005, 0.8, 1.66, 0.04, 1.04, 'green'),
  ...spread([0.77, 1.82], (z) => slab(0, -0.005, z, 1.76, 0.07, 0.06, 'wood')),
  ...spread([-0.82, 0.82], (x) => box(x, -0.005, 0.82, 0.05, 0.065, 1.01, 'wood')),
  box(0, -0.055, 0.76, 1.5, 0.08, 0.02, 'wood_light'),
  ...spread([-0.45, -0.32], (x) => box(x, -0.06, 0.78, 0.09, 0.022, 0.022, 'white')),
  box(0.4, -0.06, 0.78, 0.18, 0.05, 0.045, 'charcoal'),
  // A plan, photographs and the threads between them.
  box(0.04, -0.018, 1.12, 0.52, 0.01, 0.4, 'sand'),
  box(-0.02, -0.024, 1.22, 0.3, 0.008, 0.015, 'iron'),
  box(0.1, -0.025, 1.28, 0.015, 0.008, 0.18, 'iron'),
  box(0.12, -0.024, 1.4, 0.18, 0.008, 0.015, 'iron'),
  ...spread(
    [
      [-0.56, 1.46],
      [-0.6, 1.02],
      [0.56, 1.48],
      [0.58, 1.06],
    ] as const,
    ([x, z]) => [
      box(x, -0.018, z, 0.22, 0.01, 0.27, 'white'),
      box(x, -0.025, z + 0.07, 0.18, 0.008, 0.17, 'pane'),
      box(x, -0.027, z + 0.24, 0.035, 0.022, 0.035, 'red'),
      strut([x, -0.038, z + 0.255], [x < 0 ? -0.1 : 0.18, -0.038, x < 0 ? 1.34 : 1.24], 0.008, 'red'),
    ],
  ),
  ...spread([-0.17, 0.27], (x) => box(x, -0.027, 1.6, 0.17, 0.01, 0.13, 'cream')),
  box(0.06, -0.03, 1.71, 0.42, 0.01, 0.05, 'white'),
]

export const chair = () => chairAt(0, 0, 1)

// An upholstered seat of `width`, with one cushion per seat.
const couch = (width: number, seats: number, color: Color, cushion: Color) => {
  const inside = width - 0.3
  const each = inside / seats
  const centres = Array.from({ length: seats }, (_, i) => (i + 0.5) * each - inside / 2)
  return [
    ...spread([-width / 2 + 0.08, width / 2 - 0.08], (x) =>
      [-0.31, 0.31].map((y) => box(x, y, 0, 0.06, 0.06, 0.11, 'wood_dark', [1.4, 1.4])),
    ),
    slab(0, 0, 0.1, width - 0.06, 0.74, 0.2, color, 0.03),
    ...spread([-1, 1], (side) => [
      slab(side * (width / 2 - 0.085), -0.02, 0.1, 0.14, 0.72, 0.44, color, 0.03),
      pad(side * (width / 2 - 0.08), -0.025, 0.5, 0.17, 0.76, 0.14, color, 0.05),
    ]),
    leaned(pad(0, 0.24, 0.28, width - 0.08, 0.17, 0.54, color, 0.05), 0.4, 0.2),
    ...spread(centres, (x) => [
      pad(x, -0.09, 0.29, each - 0.012, 0.56, 0.15, cushion, 0.045),
      leaned(pad(x, 0.13, 0.44, each - 0.02, 0.15, 0.46, cushion, 0.055), 0.44, 0.22),
      box(x, 0.085, 0.69, 0.035, 0.03, 0.035, color),
    ]),
  ]
}

export const armchair = () => couch(0.82, 1, 'red', 'red')
export const sofa = () => couch(1.92, 3, 'green', 'leaf_dark')

// Posts and bars at the head or the foot of an iron bed.
const bedEnd = (x: number, h: number) => [
  ...spread([-0.41, 0.41], (y) => [cyl(x, y, 0, 0.028, h, 'iron', 8), cyl(x, y, h, 0.038, 0.035, 'steel', 8, 0.015)]),
  tube(x, 0, h - 0.04, 0.022, 0.82, 'iron', 'Y', 6),
  tube(x, 0, 0.34, 0.018, 0.82, 'iron', 'Y', 6),
  ...spread([-0.21, 0, 0.21], (y) => box(x, y, 0.33, 0.022, 0.022, h - 0.37, 'iron')),
]
const bedding = () => [
  ...spread([-0.4, 0.4], (y) => box(0, y, 0.24, 1.86, 0.035, 0.08, 'iron')),
  box(0, 0, 0.27, 1.84, 0.78, 0.025, 'charcoal'),
  move(rotate(pad(0, 0, 0, 0.8, 1.84, 0.16, 'white', 0.04), 90, 'Z'), 0, 0, 0.29),
  // Blanket hanging over both sides, its top edge folded back.
  move(rotate(pad(0, 0, 0, 0.86, 1.2, 0.13, 'olive', 0.035), 90, 'Z'), 0.29, 0, 0.345),
  box(-0.24, 0, 0.465, 0.17, 0.8, 0.022, 'cream'),
  ...spread([0.66, 0.74], (x) => box(x, 0, 0.47, 0.04, 0.8, 0.009, 'khaki')),
  pad(-0.65, 0, 0.44, 0.34, 0.62, 0.11, 'cream', 0.045),
]

export const bed = () => [...bedEnd(-0.94, 0.82), ...bedEnd(0.94, 0.62), ...bedding()]

export const bunk = () => [
  ...spread([-0.94, 0.94], (x) => [...bedEnd(x, 1.66), tube(x, 0, 1.25, 0.018, 0.82, 'iron', 'Y', 6)]),
  ...bedding(),
  ...shift(bedding(), 0, 0, 0.93),
  // Guard rail and ladder.
  tube(-0.19, -0.42, 1.58, 0.018, 1.5, 'iron', 'X', 6),
  box(-0.5, -0.42, 1.24, 0.028, 0.028, 0.34, 'iron'),
  box(0.5, -0.42, 1.24, 0.028, 0.028, 0.34, 'iron'),
  ...spread([0.58, 0.86], (x) => box(x, -0.46, 0, 0.035, 0.035, 1.6, 'steel')),
  ...spread([0.28, 0.54, 0.8, 1.06], (z) => tube(0.72, -0.46, z, 0.018, 0.3, 'steel', 'X', 6)),
]

export const stove = () => [
  ...spread([-0.31, 0.31], (x) => [-0.24, 0.26].map((y) => box(x, y, 0, 0.06, 0.06, 0.15, 'iron', [1.6, 1.6]))),
  slab(0, 0.02, 0.14, 0.74, 0.62, 0.65, 'black', 0.04),
  slab(0, 0.01, 0.78, 0.84, 0.74, 0.06, 'iron', 0.02),
  // Fire door with its grille.
  box(0, -0.305, 0.34, 0.52, 0.035, 0.36, 'iron'),
  box(0, -0.325, 0.4, 0.36, 0.012, 0.22, 'lamp'),
  ...spread([-0.11, -0.037, 0.037, 0.11], (x) => box(x, -0.335, 0.4, 0.022, 0.012, 0.22, 'black')),
  ...spread([0.38, 0.6], (z) => cyl(-0.28, -0.325, z, 0.018, 0.08, 'steel', 6)),
  box(0.23, -0.345, 0.46, 0.03, 0.04, 0.11, 'steel'),
  box(0, -0.3, 0.19, 0.46, 0.03, 0.1, 'iron'),
  tube(0, -0.33, 0.24, 0.022, 0.04, 'steel', 'Y', 8),
  // Flue.
  cyl(0.2, 0.18, 0.84, 0.115, 0.06, 'charcoal', 10),
  cyl(0.2, 0.18, 0.9, 0.085, 1.05, 'iron', 10),
  ...[1.25, 1.88].map((z) => cyl(0.2, 0.18, z, 0.1, 0.05, 'charcoal', 10)),
  box(0.2, 0.18, 1.5, 0.28, 0.02, 0.02, 'steel'),
  // Hot plates and kettle.
  cyl(0.18, -0.16, 0.84, 0.12, 0.012, 'charcoal', 10),
  lathe(
    [
      [0.13, 0],
      [0.16, 0.05],
      [0.14, 0.13],
      [0.07, 0.18],
    ],
    10,
    'copper',
    -0.19,
    -0.04,
    0.84,
  ),
  cyl(-0.19, -0.04, 1.02, 0.03, 0.025, 'black', 6),
  strut([-0.19, -0.15, 0.91], [-0.19, -0.27, 1.01], 0.035, 'copper'),
  ...spread([-0.12, 0.04], (y) => box(-0.19, y, 0.98, 0.022, 0.022, 0.1, 'black')),
  box(-0.19, -0.04, 1.08, 0.03, 0.19, 0.022, 'black'),
]

export const kitchen = () => [
  box(0, 0.04, 0, 2.86, 0.6, 0.1, 'charcoal'),
  box(0, 0.01, 0.09, 2.92, 0.66, 0.77, 'white'),
  slab(0, 0, 0.855, 2.98, 0.74, 0.055, 'stone_dark', 0.012),
  box(0, 0.35, 0.91, 2.98, 0.03, 0.13, 'stone'),
  // Drawers above doors, and the oven under the hob.
  ...spread([-1.17, -0.69, -0.21, 0.27], (x, i) => [
    box(x, -0.33, 0.69, 0.455, 0.024, 0.14, 'cream'),
    box(x, -0.35, 0.755, 0.14, 0.02, 0.022, 'steel'),
    box(x, -0.33, 0.13, 0.455, 0.024, 0.535, 'cream'),
    box(x + (i % 2 ? -0.16 : 0.16), -0.352, 0.47, 0.025, 0.025, 0.14, 'steel'),
  ]),
  box(0.95, -0.33, 0.13, 0.82, 0.026, 0.7, 'steel'),
  box(0.95, -0.346, 0.24, 0.6, 0.01, 0.34, 'pane'),
  tube(0.95, -0.37, 0.64, 0.016, 0.62, 'charcoal', 'X', 6),
  ...[0.68, 1.22].map((x) => box(x, -0.355, 0.625, 0.03, 0.035, 0.03, 'charcoal')),
  ...[0.66, 0.8, 1.1, 1.24].map((x) => tube(x, -0.352, 0.74, 0.028, 0.025, 'charcoal', 'Y', 8)),
  // Sink and tap.
  box(-0.9, -0.02, 0.9, 0.56, 0.4, 0.014, 'iron'),
  ...spread([-0.23, 0.19], (y) => box(-0.9, y, 0.9, 0.66, 0.04, 0.035, 'steel')),
  ...spread([-1.21, -0.59], (x) => box(x, -0.02, 0.9, 0.04, 0.38, 0.033, 'steel')),
  cyl(-0.9, -0.02, 0.91, 0.035, 0.012, 'charcoal', 8),
  cyl(-0.9, 0.26, 0.91, 0.028, 0.22, 'steel', 8),
  box(-0.9, 0.17, 1.11, 0.035, 0.22, 0.03, 'steel'),
  box(-0.9, 0.07, 1.08, 0.028, 0.028, 0.035, 'steel'),
  box(-0.8, 0.26, 0.99, 0.09, 0.022, 0.022, 'steel'),
  // Chopping board and loaf.
  slab(-0.18, -0.06, 0.91, 0.44, 0.32, 0.03, 'wood_light', 0.008),
  pad(-0.22, -0.04, 0.94, 0.2, 0.12, 0.085, 'copper', 0.035),
  box(-0.02, -0.08, 0.94, 0.025, 0.2, 0.008, 'steel'),
  box(-0.02, -0.21, 0.94, 0.03, 0.08, 0.022, 'black'),
  // Hob, a pot and a pan.
  box(0.95, -0.01, 0.908, 0.86, 0.56, 0.014, 'charcoal'),
  ...spread([0.72, 1.18], (x) => [-0.15, 0.13].map((y) => cyl(x, y, 0.92, 0.1, 0.014, 'black', 10))),
  cyl(1.18, 0.13, 0.93, 0.13, 0.17, 'steel', 10),
  cyl(1.18, 0.13, 1.1, 0.137, 0.018, 'iron', 10),
  cyl(1.18, 0.13, 1.118, 0.03, 0.03, 'black', 6),
  ...[1.03, 1.33].map((x) => box(x, 0.13, 1.05, 0.05, 0.07, 0.022, 'black')),
  cyl(0.72, -0.15, 0.93, 0.11, 0.05, 'black', 10, 0.14),
  cyl(0.72, -0.15, 0.98, 0.115, 0.008, 'iron', 10),
  box(0.52, -0.15, 0.955, 0.16, 0.032, 0.022, 'black'),
  // Jars against the wall.
  ...[0.12, 0.28].flatMap((x, i) => [
    cyl(x, 0.24, 0.91, 0.06, 0.16 + i * 0.04, 'copper', 8),
    cyl(x, 0.24, 1.07 + i * 0.04, 0.045, 0.025, 'wood_dark', 8),
  ]),
]

export const rug = () => [
  box(0, 0, 0.002, 2.76, 1.9, 0.01, 'red'),
  box(0, 0, 0.006, 2.52, 1.66, 0.01, 'cream'),
  box(0, 0, 0.01, 2.4, 1.54, 0.01, 'navy'),
  box(0, 0, 0.014, 2.18, 1.32, 0.01, 'red'),
  // Medallion.
  patch(0, 0, 0.018, 0.74, 0.52, 0, 'cream'),
  patch(0, 0, 0.022, 0.58, 0.4, 0, 'navy'),
  patch(0, 0, 0.026, 0.36, 0.25, 0, 'red'),
  patch(0, 0, 0.03, 0.14, 0.1, 0, 'gold'),
  ...spread([-0.85, 0.85], (x) => [
    ...[-0.43, 0.43].flatMap((y) => [patch(x, y, 0.018, 0.17, 0.14, 45, 'cream'), patch(x, y, 0.022, 0.08, 0.07, 45, 'navy')]),
    patch(x, 0, 0.018, 0.13, 0.17, 0, 'gold'),
  ]),
  // Fringes.
  ...spread([-1.43, 1.43], (x) => Array.from({ length: 16 }, (_, i) => box(x, -0.9 + i * 0.12, 0.002, 0.11, 0.035, 0.008, 'cream'))),
]

// A blade leaf rising from the pot and drooping at its tip, turned `degrees` around Z.
const blade = (degrees: number, reach: number, high: number, wide: number, color: Color): Part => {
  const path = [
    [0.01, 0.31, 0.012],
    [reach * 0.3, 0.31 + (high - 0.31) * 0.65, wide * 0.75],
    [reach * 0.65, high, wide],
    [reach, high - 0.09, 0.006],
  ] as const
  const rings = path.map(([y, z, w]): Vec3[] => [
    [-w, y, z + w * 0.35],
    [0, y, z - 0.008],
    [w, y, z + w * 0.35],
    [0, y, z + 0.008],
  ])
  const around = [0, 1, 2, 3]
  const faces = [0, 1, 2].flatMap((k) => around.map((i) => [k * 4 + i, k * 4 + 4 + i, k * 4 + 4 + ((i + 1) % 4), k * 4 + ((i + 1) % 4)]))
  const shape = { ...box(0, 0, 0, 1, 1, 1, color), vertices: rings.flat(), faces: [...faces, around, around.map((i) => 12 + i).reverse()] }
  return rotate(shape, degrees, 'Z')
}

export const plant = () => [
  cyl(0, 0, 0, 0.19, 0.03, 'copper', 10),
  cyl(0, 0, 0.025, 0.15, 0.27, 'copper', 10, 0.21),
  cyl(0, 0, 0.28, 0.235, 0.055, 'copper', 10),
  cyl(0, 0, 0.33, 0.195, 0.012, 'wood_dark', 10),
  ...[0, 60, 120, 180, 240, 300].map((a, i) => blade(a + 15, 0.33, 0.55 + (i % 2) * 0.07, 0.085, i % 2 ? 'leaf' : 'leaf_dark')),
  ...[0, 72, 144, 216, 288].map((a, i) => blade(a + 48, 0.25, 0.76 + (i % 3) * 0.04, 0.08, i % 2 ? 'leaf_dark' : 'leaf')),
  ...[0, 120, 240].map((a) => blade(a, 0.14, 0.97, 0.065, 'leaf')),
]
