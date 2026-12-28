import { box, cyl, lathe, spread, tube } from '../kit.ts'
import { type Part, rotate } from '../mesh.ts'
import { halo } from '../rings.ts'
import { wheels } from '../wheels.ts'

export const dome = () => [
  cyl(0, 0, 0, 1.8, 0.3, 'stone', 16),
  lathe(
    [
      [1.72, 0.3],
      [1.6, 0.95],
      [1.26, 1.5],
      [0.72, 1.92],
      [0, 2.08],
    ],
    14,
    'glass',
  ),
  ...halo(0, 0, 0.95, 1.6, 0.07, 'white', 'Z', 14),
  ...halo(0, 0, 1.5, 1.26, 0.07, 'white', 'Z', 14),
  cyl(0, 0, 2.06, 0.16, 0.14, 'white', 8),
  box(0, -1.55, 0, 0.9, 0.5, 1.05, 'white'),
  box(0, -1.81, 0.05, 0.56, 0.02, 0.85, 'iron'),
  box(0, -1.82, 0.93, 0.56, 0.02, 0.07, 'screen'),
]

const fin = (x: number): Part => {
  const part = box(x, 2.9, 1.45, 0.1, 1.2, 0.85, 'white', [1, 0.45])
  return { ...part, vertices: part.vertices.map(([vx, vy, vz]) => [vx, vy + (vz - 1.45) * 0.45, vz]) }
}

// A lifting body, as narrow as its footprint: the engines at the back, +Y.
export const shuttle = () => [
  box(0, 0.5, 0.55, 1.5, 4.8, 0.4, 'iron', [0.95, 1]),
  box(0, 0.5, 0.95, 1.42, 4.8, 0.75, 'white', [0.6, 0.94]),
  box(0, -2.55, 0.62, 1.42, 1.3, 0.34, 'iron', [0.86, 1]),
  box(0, -2.55, 0.96, 1.3, 1.3, 0.62, 'white', [0.55, 0.6]),
  box(0, -3.45, 0.66, 0.9, 0.6, 0.55, 'black', [0.45, 0.4]),
  box(0, -2.3, 1.5, 0.66, 0.8, 0.26, 'glass', [0.55, 0.45]),
  ...spread([-0.66, 0.66], (x) => [box(x, 1.7, 0.75, 0.26, 2.6, 0.12, 'white', [0.6, 0.8]), fin(x)]),
  box(0, 0.4, 1.7, 0.4, 2.6, 0.05, 'orange'),
  ...spread([-0.36, 0.36], (x) => [tube(x, 3.2, 1.05, 0.3, 0.7, 'iron', 'Y', 10), tube(x, 3.58, 1.05, 0.22, 0.1, 'black', 'Y', 10)]),
  ...spread([-0.55, 0.55], (x) =>
    spread([-2, 1.9], (y) => [box(x, y, 0.08, 0.1, 0.1, 0.55, 'steel'), box(x, y, 0, 0.3, 0.45, 0.08, 'black')]),
  ),
]

const hoop = (y: number): Part[] => [
  ...spread([-1.92, 1.92], (x) => box(x, y, 0, 0.1, 0.1, 1.35, 'white')),
  ...spread([-1, 1], (side) => {
    const rafter = rotate(box(0, 0, -0.05, 2.12, 0.1, 0.1, 'white'), side * 22, 'Y')
    return { ...rafter, vertices: rafter.vertices.map(([x, vy, z]) => [x + side * 0.96, vy + y, z + 1.72] as const) }
  }),
]

// Low glazing and open ribs, so that the beds show from above.
export const greenhouse = () => [
  box(0, 0, 0, 3.96, 2.96, 0.14, 'stone'),
  ...spread([-1.45, 1.45], (y) => box(0, y, 0.14, 3.9, 0.06, 0.98, 'glass')),
  ...spread([-1.92, 1.92], (x) => box(x, 0, 0.14, 0.06, 2.84, 0.98, 'glass')),
  ...spread([-0.85, 0, 0.85], (y) => [
    box(0, y, 0.14, 3.4, 0.5, 0.42, 'iron'),
    box(0, y, 0.56, 3.3, 0.42, 0.04, 'wood_dark'),
    ...spread([-1.4, -0.84, -0.28, 0.28, 0.84, 1.4], (x, i) =>
      box(x, y, 0.6, 0.38, 0.36, 0.3 + (i % 3) * 0.12, i % 2 ? 'leaf' : 'leaf_dark', [0.5, 0.5]),
    ),
  ]),
  ...spread([-1.42, -0.47, 0.47, 1.42], hoop),
  box(0, 0, 2.04, 0.12, 2.96, 0.1, 'white'),
]

const COILS = 8

// A torus in its cage of coils, around a central column.
export const torusReactor = () => [
  cyl(0, 0, 0, 1.45, 0.3, 'stone_dark', 16),
  ...halo(0, 0, 0.95, 0.98, 0.5, 'steel', 'Z', 16),
  ...Array.from({ length: COILS }, (_, i) => {
    const coil = [
      box(1.4, 0, 0.3, 0.14, 0.24, 1.2, 'copper'),
      box(0.92, 0, 1.45, 1.1, 0.24, 0.14, 'copper'),
      box(0.92, 0, 0.36, 0.9, 0.24, 0.12, 'copper'),
    ]
    return coil.map((part) => rotate(part, (i * 360) / COILS, 'Z'))
  }).flat(),
  cyl(0, 0, 0.3, 0.4, 1.5, 'white', 10),
  cyl(0, 0, 1.8, 0.4, 0.12, 'iron', 10, 0.2),
  ...halo(0, 0, 1.64, 0.44, 0.08, 'screen', 'Z'),
  box(0, -1.4, 0.3, 0.5, 0.14, 0.5, 'field_grey'),
  box(0, -1.48, 0.55, 0.36, 0.02, 0.2, 'screen'),
]

export const rover = () => [
  ...wheels(0.74, [-1.05, 0, 1.05], 0.34, 0.3),
  box(0, 0, 0.42, 1.2, 2.8, 0.26, 'iron'),
  box(0, -0.75, 0.68, 1.3, 1.2, 0.72, 'white', [0.82, 0.7]),
  box(0, -1.36, 0.8, 0.9, 0.04, 0.36, 'glass'),
  ...spread([-0.62, 0.62], (x) => box(x, -0.75, 0.9, 0.06, 0.6, 0.24, 'glass')),
  box(0, 0.65, 0.68, 1.1, 1.3, 0.12, 'steel'),
  box(-0.22, 0.6, 0.8, 0.5, 0.7, 0.34, 'orange'),
  box(0.3, 1.05, 0.8, 0.36, 0.4, 0.24, 'khaki'),
  cyl(0.42, 0.15, 0.8, 0.04, 1.1, 'steel', 6),
  ...halo(0.42, 0.15, 1.95, 0.2, 0.05, 'white', 'Y'),
  box(0, -1.42, 0.5, 0.9, 0.1, 0.12, 'yellow'),
]
