import { ball, box, type Color, cyl, jointed, lathe, spread } from '../kit.ts'
import { type Part, rotate } from '../mesh.ts'
import { halo } from '../rings.ts'

// What a mission places itself, not furniture: hull fittings, the air station and what litters the regolith.

// The airlock runs along Y, two cells from one side of the hull to the other; the front hatch is at -Y.
const HATCH_AT = 0.7

const portal = (y: number): Part[] => [
  ...spread([-0.66, 0.66], (x) => box(x, y, 0, 0.24, 0.26, 1.45, 'white')),
  box(0, y, 1.45, 1.56, 0.28, 0.2, 'white'),
  box(0, y, 1.65, 0.5, 0.12, 0.03, 'screen'),
]

const hatch = (name: string, y: number) =>
  jointed(
    name,
    [0, y, 0],
    [
      box(0, y, 0.05, 1.08, 0.16, 1.34, 'steel'),
      ...spread([-0.095, 0.095], (dy) => [
        ...halo(0, y + dy, 0.75, 0.24, 0.05, 'iron', 'Y'),
        box(0, y + dy, 0.73, 0.44, 0.04, 0.04, 'iron'),
      ]),
      box(0, y, 1.39, 1.08, 0.2, 0.05, 'navy'),
    ],
  )

// A cross over each hatch and a block on the lintel: shut for good, whatever the colours.
const bar = (y: number): Part[] => [
  ...spread([-1, 1], (side) => [
    ...spread([-0.14, 0.14], (dy) => {
      const beam = rotate(box(0, 0, -0.07, 1.5, 0.06, 0.14, 'red'), side * 46, 'Y')
      return { ...beam, vertices: beam.vertices.map(([x, vy, z]) => [x, vy + y + dy, z + 0.73] as const) }
    }),
  ]),
  box(0, y, 1.68, 0.34, 0.3, 0.24, 'red'),
]

const beacon = (y: number): Part[] => [
  ...spread([-0.66, 0.66], (x) => [cyl(x, y, 1.65, 0.07, 0.2, 'iron', 8), cyl(x, y, 1.85, 0.2, 0.26, 'lamp', 8, 0.08)]),
]

export const airlock = () => [
  box(0, 0, 0, 1.56, 1.7, 0.05, 'iron'),
  ...spread([-0.45, -0.15, 0.15, 0.45], (x) => box(x, 0, 0.05, 0.14, 1.1, 0.01, 'yellow')),
  ...spread([-0.69, 0.69], (x) => [box(x, 0, 0.05, 0.18, 1.14, 1.05, 'field_grey'), box(x, 0, 1.1, 0.22, 1.14, 0.06, 'iron')]),
  ...portal(-HATCH_AT),
  ...portal(HATCH_AT),
  ...hatch('hatch-front', -HATCH_AT),
  ...hatch('hatch-back', HATCH_AT),
  ...jointed('bar', [0, 0, 0], [...bar(-HATCH_AT), ...bar(HATCH_AT)]),
  ...jointed('beacon', [0, 0, 0], [...beacon(-HATCH_AT), ...beacon(HATCH_AT)]),
]

// A tall bottle under a flat ring, seen as a circle from above.
export const airStation = () => [
  box(0, 0, 0, 0.8, 0.6, 0.12, 'iron'),
  cyl(-0.12, 0.04, 0.12, 0.24, 1.25, 'white', 12),
  cyl(-0.12, 0.04, 1.37, 0.24, 0.16, 'white', 12, 0.1),
  ...spread([0.45, 1.05], (z) => cyl(-0.12, 0.04, z, 0.255, 0.14, 'blue', 12)),
  cyl(-0.12, 0.04, 1.53, 0.05, 0.32, 'steel', 8),
  ...halo(-0.12, 0.04, 1.88, 0.3, 0.09, 'screen', 'Z'),
  box(0.26, 0.06, 0.12, 0.2, 0.4, 0.86, 'steel'),
  box(0.26, -0.15, 0.66, 0.15, 0.02, 0.2, 'screen'),
  ...halo(0.24, -0.2, 0.4, 0.13, 0.05, 'black', 'Y'),
]

// Panels run along X over two cells and stand one unit high, which the game stretches to the height of the wall.
export const hullPanel = () => [
  box(0, 0, 0, 1.96, 0.26, 0.95, 'orange'),
  ...spread([-0.94, 0, 0.94], (x) => box(x, 0, 0, 0.12, 0.34, 0.96, 'iron')),
  ...spread([0.06, 0.82], (z) => box(0, 0, z, 1.98, 0.32, 0.08, 'iron')),
  // Ribbed rather than crossed, which would read as a locked airlock.
  ...spread([-0.7, -0.47, -0.24, 0.24, 0.47, 0.7], (x) => box(x, 0, 0.14, 0.08, 0.3, 0.68, 'copper')),
  ...spread([0, 1, 2, 3, 4, 5, 6], (i) => box(-0.84 + i * 0.28, 0, 0.95, 0.28, 0.34, 0.05, i % 2 ? 'black' : 'yellow')),
]

const shard = (x: number, y: number, width: number, height: number, lean: number, color: Color = 'orange'): Part => {
  const part = rotate(box(0, 0, 0, width, 0.08, height, color, [0.15, 1]), lean, 'X')
  return { ...part, vertices: part.vertices.map(([vx, vy, vz]) => [vx + x, vy + y, Math.max(0, vz)] as const) }
}

// Stumps at both ends, plates bent out towards +Y, the vacuum side, and a clear hole between them.
export const hullPanelBroken = () => [
  box(0, 0, 0, 1.7, 0.5, 0.015, 'black'),
  ...spread([-0.9, 0.9], (x) => [
    box(x, 0, 0, 0.2, 0.34, 0.62, 'iron'),
    box(x * 0.94, 0, 0.62, 0.14, 0.26, 0.36, 'orange', [0.1, 0.6]),
    box(x * 0.82, 0, 0, 0.16, 0.26, 0.34, 'orange', [0.2, 1]),
  ]),
  shard(-0.62, 0.12, 0.34, 0.6, -52),
  shard(-0.2, 0.18, 0.28, 0.42, -70, 'iron'),
  shard(0.35, 0.14, 0.4, 0.55, -60),
  shard(0.66, 0.1, 0.24, 0.66, -40),
  shard(-0.5, -0.1, 0.2, 0.3, 24),
  ...spread(
    [
      [-0.55, -0.45, 0.2],
      [0.15, 0.62, 0.26],
      [0.55, -0.38, 0.14],
      [-0.1, 0.8, 0.16],
      [0.75, 0.6, 0.12],
    ] as const,
    ([x, y, size]) => box(x, y, 0, size, size * 0.7, 0.05, 'iron', [0.6, 0.8]),
  ),
]

// A low bank of the ground's own colour, steeper on the inside.
export const crater = () => [
  cyl(0, 0, 0, 0.66, 0.05, 'wood_dark', 14),
  lathe(
    [
      [1.2, 0],
      [0.95, 0.12],
      [0.8, 0.16],
      [0.62, 0.02],
    ],
    14,
    'copper',
  ),
  ball(1.15, 0.35, 0.03, 0.1, 'stone_dark', 6),
  box(-1.05, -0.75, 0, 0.2, 0.16, 0.12, 'stone_dark', [0.6, 0.6]),
]
