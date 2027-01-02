import { hull, strut } from '../hull.ts'
import { ball, box, type Color, cyl, jointed, lathe, spread, tube } from '../kit.ts'
import { move, type Part, rotate } from '../mesh.ts'
import { halo } from '../rings.ts'

// What a mission places itself, not furniture: hull fittings, the air station and what litters the regolith.

// A chamfered block standing on z, `width` along X and `depth` along Y.
const block = (x: number, y: number, z: number, width: number, depth: number, height: number, color: Color, chamfer = 0.04): Part =>
  move(
    hull(
      [
        [-depth / 2, z, z + height, width / 2],
        [depth / 2, z, z + height, width / 2],
      ],
      color,
      chamfer,
    ),
    x,
    y,
    0,
  )

// The airlock runs along Y, two cells from one side of the hull to the other; the front hatch is at -Y.
const HATCH_AT = 0.7

const portal = (y: number): Part[] => [
  ...spread([-0.66, 0.66], (x) => [
    block(x, y, 0, 0.24, 0.26, 1.46, 'white'),
    box(x, y, 0.05, 0.27, 0.29, 0.16, 'iron'),
    ...spread([0.45, 0.8, 1.15], (z) => box(x, y, z, 0.255, 0.275, 0.012, 'charcoal')),
    strut([x * 0.79, y, 1.28], [x * 0.64, y, 1.47], 0.09, 'white'),
  ]),
  block(0, y, 1.45, 1.56, 0.28, 0.2, 'white', 0.06),
  box(0, y, 1.64, 0.56, 0.16, 0.025, 'iron'),
  box(0, y, 1.665, 0.46, 0.09, 0.015, 'screen'),
  ...spread([-0.44, 0.44], (x) => box(x, y, 1.64, 0.14, 0.2, 0.02, 'iron')),
]

const hatch = (name: string, y: number) =>
  jointed(
    name,
    [0, y, 0],
    [
      box(0, y, 0.05, 1.07, 0.14, 1.34, 'steel'),
      ...spread([-0.08, 0.08], (dy) => [
        ...spread([0.13, 1.23], (z) => box(0, y + dy, z, 0.94, 0.03, 0.08, 'iron')),
        ...spread([-0.43, 0.43], (x) => box(x, y + dy, 0.21, 0.08, 0.025, 1.02, 'iron')),
        ...halo(0, y + dy, 0.75, 0.22, 0.045, 'charcoal', 'Y'),
        box(0, y + dy, 0.73, 0.4, 0.035, 0.04, 'charcoal'),
        box(0, y + dy, 0.55, 0.04, 0.035, 0.4, 'charcoal'),
        tube(0, y + dy, 0.75, 0.07, 0.06, 'iron', 'Y', 8),
        box(0, y + dy, 0.31, 0.5, 0.012, 0.012, 'charcoal'),
      ]),
      box(0, y, 1.39, 1.07, 0.18, 0.05, 'navy'),
    ],
  )

// A cross over each hatch and a block on the lintel: shut for good, whatever the colours.
const bar = (y: number): Part[] => [
  ...spread([-1, 1], (side) => [
    ...spread([-0.15, 0.15], (dy) => {
      const beam = rotate(box(0, 0, -0.07, 1.5, 0.06, 0.14, 'red'), side * 46, 'Y')
      return move(beam, 0, y + dy + side * 0.006, 0.73)
    }),
  ]),
  box(0, y, 1.68, 0.34, 0.3, 0.24, 'red'),
]

const beacon = (y: number): Part[] => [
  ...spread([-0.66, 0.66], (x) => [
    cyl(x, y, 1.64, 0.09, 0.06, 'charcoal', 8),
    cyl(x, y, 1.7, 0.07, 0.15, 'iron', 8),
    cyl(x, y, 1.85, 0.2, 0.22, 'lamp', 8, 0.1),
    cyl(x, y, 2.07, 0.11, 0.04, 'charcoal', 8, 0.08),
  ]),
]

export const airlock = () => [
  box(0, 0, 0, 1.56, 1.7, 0.05, 'iron'),
  ...spread([-0.45, -0.15, 0.15, 0.45], (x) => box(x, 0, 0.045, 0.14, 1.06, 0.015, 'yellow')),
  ...spread([-0.34, 0, 0.34], (y) => box(0, y, 0.05, 1.18, 0.02, 0.018, 'charcoal')),
  ...spread([-1, 1], (side) => [
    block(side * 0.69, 0, 0.04, 0.18, 1.14, 1.08, 'field_grey'),
    block(side * 0.69, 0, 1.1, 0.23, 1.16, 0.07, 'iron', 0.02),
    ...spread([-0.34, 0, 0.34], (y) => box(side * 0.69, y, 0.05, 0.22, 0.06, 1.06, 'iron')),
    // The rail one holds on to, and the pipe behind it.
    tube(side * 0.55, 0, 0.82, 0.022, 0.9, 'steel', 'Y', 8),
    ...spread([-0.42, 0.42], (y) => box(side * 0.575, y, 0.8, 0.06, 0.03, 0.035, 'iron')),
    tube(side * 0.785, 0, 0.3, 0.035, 1.14, 'copper', 'Y', 8),
  ]),
  box(0.595, -0.17, 0.92, 0.02, 0.2, 0.15, 'charcoal'),
  box(0.583, -0.17, 0.97, 0.008, 0.13, 0.07, 'screen'),
  ...portal(-HATCH_AT),
  ...portal(HATCH_AT),
  ...hatch('hatch-front', -HATCH_AT),
  ...hatch('hatch-back', HATCH_AT),
  ...jointed('bar', [0, 0, 0], [...bar(-HATCH_AT), ...bar(HATCH_AT)]),
  ...jointed('beacon', [0, 0, 0], [...beacon(-HATCH_AT), ...beacon(HATCH_AT)]),
]

// A tall bottle under a flat ring, seen as a circle from above.
export const airStation = () => [
  block(0, 0, 0, 0.82, 0.62, 0.12, 'iron'),
  lathe(
    [
      [0.18, 0.12],
      [0.24, 0.2],
      [0.24, 1.33],
      [0.2, 1.45],
      [0.09, 1.54],
    ],
    12,
    'white',
    -0.12,
    0.04,
  ),
  ...spread([0.45, 1.05], (z) => cyl(-0.12, 0.04, z, 0.255, 0.14, 'blue', 12)),
  ...spread([0.34, 0.92], (z) => cyl(-0.12, 0.04, z, 0.262, 0.03, 'charcoal', 12)),
  cyl(-0.12, 0.04, 1.52, 0.09, 0.07, 'iron', 8),
  cyl(-0.12, 0.04, 1.59, 0.045, 0.29, 'steel', 8),
  tube(-0.12, 0.04, 1.65, 0.03, 0.22, 'iron', 'X', 8),
  ...halo(-0.12, 0.04, 1.88, 0.3, 0.09, 'screen', 'Z'),
  ...spread([0, 90], (turn) => move(rotate(box(0, 0, -0.012, 0.58, 0.03, 0.024, 'steel'), turn, 'Z'), -0.12, 0.04, 1.87)),
  block(0.26, 0.06, 0.12, 0.22, 0.4, 0.86, 'steel'),
  block(0.26, 0.06, 0.98, 0.25, 0.44, 0.05, 'iron', 0.015),
  box(0.26, -0.145, 0.64, 0.17, 0.02, 0.24, 'charcoal'),
  box(0.26, -0.157, 0.67, 0.13, 0.01, 0.17, 'screen'),
  ...spread([0.22, 0.27, 0.32], (z) => box(0.26, 0.262, z, 0.14, 0.012, 0.018, 'charcoal')),
  box(0.26, -0.145, 0.52, 0.04, 0.03, 0.04, 'alert'),
  // The hose, coiled on the front with its mask.
  ...halo(0.24, -0.19, 0.37, 0.12, 0.045, 'black', 'Y'),
  box(0.24, -0.17, 0.45, 0.05, 0.07, 0.04, 'iron'),
  box(0.13, -0.2, 0.22, 0.1, 0.07, 0.11, 'charcoal', [0.7, 0.7]),
]

// Panels run along X over two cells and stand one unit high, which the game stretches to the height of the wall.
export const hullPanel = () => [
  box(0, 0, 0, 1.96, 0.26, 0.95, 'orange'),
  ...spread([-0.94, 0, 0.94], (x) => [
    box(x, 0, 0, 0.12, 0.34, 0.96, 'iron'),
    ...spread([0.2, 0.48, 0.72], (z) => box(x, 0, z, 0.045, 0.37, 0.045, 'steel')),
  ]),
  ...spread([0.06, 0.82], (z) => box(0, 0, z, 1.98, 0.32, 0.08, 'iron')),
  // Ribbed rather than crossed, which would read as a locked airlock.
  ...spread([-0.7, -0.47, -0.24, 0.24, 0.47, 0.7], (x) => block(x, 0, 0.14, 0.08, 0.31, 0.68, 'copper', 0.02)),
  ...spread([-0.47, 0.47], (x) => box(x, 0, 0.47, 0.76, 0.275, 0.012, 'charcoal')),
  tube(0, 0, 0.9, 0.03, 1.9, 'steel', 'X', 8),
  ...spread([0, 1, 2, 3, 4, 5, 6], (i) => box(-0.84 + i * 0.28, 0, 0.95, 0.28, 0.34, 0.05, i % 2 ? 'black' : 'yellow')),
]

const shard = (x: number, y: number, width: number, height: number, lean: number, color: Color = 'orange'): Part => {
  const part = rotate(box(0, 0, 0, width, 0.08, height, color, [0.15, 1]), lean, 'X')
  return { ...part, vertices: part.vertices.map(([vx, vy, vz]) => [vx + x, vy + y, Math.max(0, vz)] as const) }
}

// Stumps at both ends, plates bent out towards +Y, the vacuum side, and a clear hole between them.
export const hullPanelBroken = () => [
  box(0, 0, 0, 1.7, 0.5, 0.015, 'black'),
  ...spread([-1, 1], (side) => [
    box(side * 0.9, 0, 0, 0.2, 0.34, 0.62, 'iron'),
    box(side * 0.88, -0.06, 0.62, 0.08, 0.14, 0.2, 'iron', [0.2, 0.6]),
    box(side * 0.846, 0.03, 0.6, 0.14, 0.24, 0.38, 'orange', [0.1, 0.6]),
    box(side * 0.74, 0, 0, 0.16, 0.26, 0.34, 'orange', [0.2, 1]),
    box(side * 0.74, 0, 0.04, 0.24, 0.3, 0.08, 'iron', [0.4, 1]),
    ...spread([0.2, 0.48], (z) => box(side * 0.9, 0, z, 0.045, 0.37, 0.045, 'steel')),
    // A rib torn off and a cable left hanging.
    strut([side * 0.56, -0.02, 0.012], [side * 0.72, 0.06, 0.4], 0.055, 'copper'),
    strut([side * 0.84, -0.14, 0.52], [side * 0.68, -0.2, 0.2], 0.025, 'black'),
    strut([side * 0.68, -0.2, 0.2], [side * 0.5, -0.34, 0.01], 0.025, 'black'),
  ]),
  shard(-0.62, 0.12, 0.34, 0.6, -52),
  shard(-0.2, 0.18, 0.28, 0.42, -70, 'iron'),
  shard(0.35, 0.14, 0.4, 0.55, -60),
  shard(0.66, 0.1, 0.24, 0.66, -40),
  shard(-0.5, -0.1, 0.2, 0.3, 24),
  shard(0.12, 0.17, 0.18, 0.28, -64),
  shard(0.46, -0.13, 0.14, 0.2, 38, 'iron'),
  ...spread(
    [
      [-0.55, -0.45, 0.2, 20],
      [0.15, 0.62, 0.26, -35],
      [0.55, -0.38, 0.14, 50],
      [-0.1, 0.8, 0.16, 10],
      [0.75, 0.6, 0.12, -15],
      [-0.6, 0.72, 0.1, 40],
    ] as const,
    ([x, y, size, turn]) => move(rotate(box(0, 0, 0, size, size * 0.7, 0.05, 'iron', [0.6, 0.8]), turn, 'Z'), x, y, 0),
  ),
]

// Pushes a ring of ground in and out by its bearing, so that a bank is not a perfect circle.
const ragged = (part: Part): Part => ({
  ...part,
  vertices: part.vertices.map(([x, y, z]) => {
    const angle = Math.atan2(y, x)
    const reach = 1 + 0.05 * Math.sin(3 * angle + 1) + 0.035 * Math.sin(7 * angle)
    return [x * reach, y * reach, z * (1 + 0.25 * Math.sin(5 * angle))] as const
  }),
})

// A low bank of the ground's own colour, steeper on the inside.
export const crater = () => [
  cyl(0, 0, 0, 0.68, 0.035, 'wood_dark', 18),
  ragged(
    lathe(
      [
        [1.17, 0],
        [0.97, 0.09],
        [0.8, 0.17],
        [0.72, 0.13],
        [0.6, 0.02],
      ],
      18,
      'copper',
    ),
  ),
  cyl(-0.08, 0.06, 0, 0.4, 0.045, 'black', 9),
  ...spread(
    [
      [1.17, 0.35, 0.1],
      [-0.4, 1.08, 0.07],
      [0.3, -1.17, 0.06],
      [0.24, 0.2, 0.08],
      [-0.34, -0.24, 0.05],
    ] as const,
    ([x, y, r]) => ball(x, y, r * 0.5, r, 'stone_dark', 6),
  ),
  box(-1.02, -0.75, 0, 0.2, 0.16, 0.13, 'stone_dark', [0.6, 0.6]),
  box(0.85, -0.82, 0, 0.14, 0.18, 0.1, 'stone', [0.5, 0.5]),
]
