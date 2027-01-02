import { hull, lifted, strut } from '../hull.ts'
import { box, type Color, cyl, lathe, spread, tube } from '../kit.ts'
import { move, type Part, rotate } from '../mesh.ts'
import { halo } from '../rings.ts'
import { roadWheels } from '../wheels.ts'

// A rib of the dome at one bearing, following the glazing from its foot to the crown.
const meridian = (degrees: number): Part =>
  rotate(
    hull(
      (
        [
          [1.72, 0.3],
          [1.6, 0.95],
          [1.26, 1.5],
          [0.72, 1.92],
          [0.14, 2.06],
        ] as const
      ).map(([r, z]) => [-r, z - 0.06, z + 0.045, 0.028] as const),
      'white',
      0.012,
    ),
    degrees,
    'Z',
  )

// A flat ledge around the dome; its caps are hidden inside.
const collar = (r: number, z: number, height: number, color: Color) =>
  lathe(
    [
      [r, z],
      [r, z + height],
    ],
    16,
    color,
  )

export const dome = () => [
  cyl(0, 0, 0, 1.8, 0.22, 'stone', 16),
  collar(1.76, 0.2, 0.12, 'stone_dark'),
  lathe(
    [
      [1.7, 0.3],
      [1.59, 0.95],
      [1.25, 1.5],
      [0.71, 1.92],
      [0, 2.08],
    ],
    16,
    'pane',
  ),
  ...[0, 45, 90, 135, 180, 225, 270, 315].map((turn) => meridian(turn)),
  collar(1.63, 0.91, 0.07, 'white'),
  collar(1.29, 1.47, 0.065, 'white'),
  collar(0.75, 1.89, 0.055, 'white'),
  cyl(0, 0, 2.02, 0.26, 0.12, 'white', 10, 0.2),
  cyl(0, 0, 2.14, 0.1, 0.07, 'iron', 8),
  // The porch and its door.
  hull(
    [
      [-1.82, 0, 1.02, 0.46, 0.4],
      [-1.2, 0, 1.08, 0.46, 0.4],
    ],
    'white',
    0.09,
  ),
  box(0, -1.825, 0.05, 0.6, 0.03, 0.87, 'charcoal'),
  box(0, -1.845, 0.08, 0.5, 0.02, 0.8, 'iron'),
  box(0, -1.856, 0.08, 0.012, 0.008, 0.8, 'charcoal'),
  box(0, -1.86, 0.62, 0.24, 0.012, 0.14, 'pane'),
  ...spread([-0.07, 0.07], (x) => box(x, -1.865, 0.44, 0.025, 0.02, 0.14, 'steel')),
  box(0, -1.83, 0.94, 0.4, 0.035, 0.045, 'screen'),
  box(0, -1.85, 0, 0.7, 0.12, 0.05, 'iron'),
  ...spread([-0.22, 0, 0.22], (x) => box(x, -1.5, 1.04, 0.1, 0.44, 0.07, 'iron')),
  // Air handlers around the plinth.
  ...[70, 180, 290].flatMap((turn) =>
    [
      box(0, 1.65, 0.2, 0.4, 0.26, 0.3, 'field_grey', [0.9, 0.8]),
      box(0, 1.65, 0.5, 0.26, 0.14, 0.03, 'charcoal'),
      ...spread([0.28, 0.36], (z) => box(0, 1.782, z, 0.3, 0.012, 0.025, 'charcoal')),
    ].map((part) => rotate(part, turn, 'Z')),
  ),
]

// A tail fin raked back, its foot buried in the shoulder of the body.
const fin = (x: number, z: number, height: number, width: number, color: Color): Part => {
  const part = box(x, 2.6, z, width, 1.2 - (z - 1.2) * 0.55, height, color, [1, 1 - (height * 0.55) / (1.2 - (z - 1.2) * 0.55)])
  return { ...part, vertices: part.vertices.map(([vx, vy, vz]) => [vx, vy + (vz - 1.2) * 0.5, vz]) }
}

const nozzle = (x: number): Part[] => [
  tube(x, 2.98, 1.08, 0.25, 0.2, 'charcoal', 'Y', 10),
  move(rotate(cyl(0, 0, 0, 0.2, 0.5, 'iron', 10, 0.31), -90, 'X'), x, 3.05, 1.08),
  tube(x, 3.555, 1.08, 0.25, 0.012, 'black', 'Y', 10),
  tube(x, 3.565, 1.08, 0.07, 0.03, 'steel', 'Y', 8),
]

// A lifting body, as narrow as its footprint: the engines at the back, +Y.
export const shuttle = () => [
  hull(
    [
      [-3.72, 0.84, 0.98, 0.18],
      [-3.15, 0.67, 1.0, 0.5],
      [-1.9, 0.55, 1.0, 0.71],
      [2.7, 0.55, 1.0, 0.75],
      [2.98, 0.65, 1.0, 0.72],
    ],
    'iron',
    0.12,
  ),
  hull(
    [
      [-3.7, 0.94, 1.04, 0.19, 0.14],
      [-3.15, 0.95, 1.28, 0.49, 0.3],
      [-2.2, 0.95, 1.6, 0.68, 0.38],
      [-1.4, 0.95, 1.72, 0.7, 0.46],
      [2.3, 0.95, 1.72, 0.72, 0.48],
      [2.95, 0.95, 1.6, 0.69, 0.46],
    ],
    'white',
    0.09,
  ),
  hull(
    [
      [-3.8, 0.86, 1.0, 0.13],
      [-3.7, 0.8, 1.08, 0.25, 0.18],
      [-3.48, 0.74, 1.16, 0.4, 0.28],
    ],
    'charcoal',
    0.06,
  ),
  // Cockpit glazing under its roof.
  hull(
    [
      [-2.86, 1.25, 1.41, 0.32, 0.26],
      [-2.22, 1.45, 1.75, 0.44, 0.3],
      [-1.7, 1.55, 1.79, 0.43, 0.3],
      [-1.4, 1.6, 1.715, 0.38, 0.28],
    ],
    'pane',
    0.04,
  ),
  hull(
    [
      [-2.26, 1.73, 1.78, 0.32, 0.28],
      [-1.68, 1.76, 1.82, 0.32, 0.28],
      [-1.38, 1.69, 1.74, 0.3, 0.26],
    ],
    'white',
    0.015,
  ),
  strut([0, -2.86, 1.38], [0, -2.22, 1.73], 0.045, 'white'),
  ...spread([-1, 1], (side) => [
    strut([side * 0.25, -2.86, 1.37], [side * 0.3, -2.24, 1.72], 0.045, 'white'),
    // Thrusters on the nose and an orange flash along the shoulder.
    box(side * 0.27, -3.0, 1.29, 0.09, 0.14, 0.06, 'charcoal'),
    strut([side * 0.662, -1.3, 1.3], [side * 0.672, 1.5, 1.3], 0.07, 'orange'),
  ]),
  // Stub wings with their elevons.
  hull(
    [
      [0.2, 0.74, 0.86, 0.72],
      [1.9, 0.72, 0.86, 0.88],
      [3.08, 0.72, 0.84, 0.88],
    ],
    'white',
    0.04,
  ),
  ...spread([-0.81, 0.81], (x) => [box(x, 2.7, 0.853, 0.13, 0.015, 0.012, 'charcoal'), box(x, 1.95, 0.855, 0.07, 0.3, 0.014, 'iron')]),
  ...spread([-0.57, 0.57], (x) => [
    fin(x, 1.2, 1.1, 0.1, 'white'),
    fin(x, 2.02, 0.16, 0.115, 'orange'),
    box(x * 1.096, 3.06, 1.55, 0.008, 0.016, 0.45, 'charcoal'),
  ]),
  // Cargo doors, their seams and a docking hatch.
  box(0, 0.75, 1.714, 0.03, 2.9, 0.018, 'charcoal'),
  ...spread([-0.7, 0.25, 1.2, 2.2], (y) => box(0, y, 1.715, 0.8, 0.025, 0.014, 'charcoal')),
  ...spread([-0.34, 0.34], (x) => box(x, 0.75, 1.715, 0.045, 2.9, 0.02, 'iron')),
  cyl(0, -1.05, 1.7, 0.24, 0.05, 'iron', 10),
  cyl(0, -1.05, 1.75, 0.16, 0.025, 'steel', 10),
  box(0, 2.55, 1.66, 0.5, 0.3, 0.07, 'field_grey', [0.85, 0.75]),
  box(0, 2.96, 0.72, 1.16, 0.1, 0.72, 'iron', [0.92, 1]),
  ...spread([-0.34, 0.34], nozzle),
  ...spread([-0.55, 0.55], (x) =>
    spread([-2, 1.9], (y) => [
      box(x, y, 0.08, 0.1, 0.1, 0.52, 'steel'),
      strut([x, y + 0.3, 0.57], [x, y + 0.04, 0.2], 0.05, 'iron'),
      box(x, y, 0.38, 0.14, 0.14, 0.24, 'iron'),
      box(x, y, 0, 0.3, 0.45, 0.08, 'black', [0.8, 0.85]),
    ]),
  ),
]

const hoop = (y: number): Part[] => [
  ...spread([-1.92, 1.92], (x) => [box(x, y, 0, 0.1, 0.1, 1.35, 'white'), box(x, y, 0.1, 0.13, 0.15, 0.12, 'iron')]),
  ...spread([-1, 1], (side) => {
    const rafter = rotate(box(0, 0, -0.05, 2.12, 0.08, 0.1, 'white'), side * 22, 'Y')
    return move(rafter, side * 0.96, y, 1.72)
  }),
]

const plant = (x: number, y: number, i: number): Part[] => {
  const height = 0.22 + (i % 3) * 0.1
  const leaf = i % 2 ? 'leaf' : 'leaf_dark'
  return [
    cyl(x, y, 0.59, 0.11, height * 0.6, leaf, 6, 0.21 - (i % 3) * 0.015),
    cyl(x, y, 0.59 + height * 0.6, 0.21 - (i % 3) * 0.015, height * 0.5, leaf, 6, 0.04),
  ]
}

// Low glazing and open ribs, so that the beds show from above.
export const greenhouse = () => [
  box(0, 0, 0, 3.96, 2.96, 0.14, 'stone'),
  ...spread([-1.45, 1.45], (y) => [
    box(0, y, 0.14, 3.9, 0.04, 0.94, 'pane'),
    box(0, y, 0.14, 3.92, 0.075, 0.16, 'field_grey'),
    box(0, y, 1.08, 3.92, 0.085, 0.06, 'white'),
    ...spread([-0.94, 0, 0.94], (x) => box(x, y, 0.3, 0.05, 0.07, 0.79, 'white')),
  ]),
  ...spread([-1.92, 1.92], (x) => [
    box(x, 0, 0.14, 0.04, 2.86, 0.94, 'pane'),
    box(x, 0, 0.14, 0.075, 2.88, 0.16, 'field_grey'),
    box(x, 0, 1.08, 0.085, 2.88, 0.065, 'white'),
    ...spread([-0.95, 0, 0.95], (y) => box(x, y, 0.3, 0.07, 0.05, 0.79, 'white')),
  ]),
  // The door, on the front.
  ...spread([-0.34, 0.34], (x) => box(x, -1.49, 0.14, 0.07, 0.05, 1.03, 'iron')),
  box(0, -1.49, 1.13, 0.75, 0.06, 0.07, 'iron'),
  box(0, -1.485, 0.16, 0.62, 0.02, 0.4, 'field_grey'),
  box(0.22, -1.51, 0.64, 0.04, 0.03, 0.14, 'steel'),
  ...spread([-0.85, 0, 0.85], (y) => [
    box(0, y, 0.14, 3.4, 0.5, 0.42, 'iron'),
    box(0, y, 0.52, 3.46, 0.56, 0.05, 'steel'),
    box(0, y, 0.56, 3.3, 0.42, 0.04, 'wood_dark'),
    ...spread([-1.4, -0.84, -0.28, 0.28, 0.84, 1.4], (x, i) => plant(x, y, i + (y > 0 ? 1 : 0))),
    tube(0, y + 0.17, 0.66, 0.018, 3.4, 'copper', 'X', 6),
  ]),
  ...spread([-1.42, -0.47, 0.47, 1.42], hoop),
  ...spread([-0.96, 0.96], (x) => box(x, 0, 1.75, 0.05, 2.94, 0.05, 'steel')),
  box(0, 0, 2.06, 0.12, 2.96, 0.1, 'white'),
]

const COILS = 8

// A torus revolved from its cross-section, without the caps a lathe would put across the hole.
const torus = (r: number, z: number, thick: number, color: Color, segments = 16): Part => {
  const corner = (i: number) => {
    const angle = ((i + 0.5) * Math.PI) / 4 - (3 * Math.PI) / 4
    return [r + thick * Math.cos(angle), z + thick * Math.sin(angle)] as const
  }
  const ring = lathe(
    Array.from({ length: 9 }, (_, i) => corner(i)),
    segments,
    color,
  )
  return { ...ring, faces: ring.faces.filter((face) => face.length === 4) }
}

// A torus in its cage of coils, around a central column.
export const torusReactor = () => [
  cyl(0, 0, 0, 1.46, 0.18, 'stone_dark', 16),
  cyl(0, 0, 0.18, 1.34, 0.12, 'iron', 16, 1.28),
  torus(0.98, 0.9, 0.27, 'steel'),
  ...Array.from({ length: COILS }, (_, i) => {
    const coil = [
      box(1.34, 0, 0.3, 0.16, 0.24, 0.94, 'copper'),
      strut([1.34, 0, 1.22], [1.12, 0, 1.4], 0.15, 'copper'),
      box(0.86, 0, 1.33, 0.56, 0.22, 0.14, 'copper'),
      box(0.92, 0, 0.44, 0.8, 0.22, 0.14, 'copper'),
      box(0.6, 0, 0.5, 0.12, 0.2, 0.86, 'copper'),
      box(1.34, 0, 0.26, 0.28, 0.34, 0.12, 'charcoal'),
      ...spread([0.55, 0.9], (z) => box(1.425, 0, z, 0.02, 0.28, 0.07, 'charcoal')),
    ]
    return coil.map((part) => rotate(part, (i * 360) / COILS, 'Z'))
  }).flat(),
  // Struts holding the ring between the coils, and their feed pipes.
  ...Array.from({ length: COILS }, (_, i) =>
    [box(0.98, 0, 0.3, 0.16, 0.14, 0.36, 'iron'), tube(0.62, 0, 0.34, 0.045, 0.62, 'white', 'X', 6)].map((part) =>
      rotate(part, ((i + 0.5) * 360) / COILS, 'Z'),
    ),
  ).flat(),
  cyl(0, 0, 0.3, 0.4, 1.46, 'white', 12),
  ...spread([0.62, 1.16], (z) => cyl(0, 0, z, 0.43, 0.08, 'iron', 12)),
  cyl(0, 0, 1.76, 0.44, 0.12, 'iron', 12, 0.24),
  ...halo(0, 0, 1.66, 0.43, 0.07, 'screen', 'Z'),
  cyl(0, 0, 1.88, 0.1, 0.1, 'steel', 8),
  box(0, -1.36, 0.18, 0.54, 0.18, 0.5, 'field_grey'),
  box(0, -1.37, 0.68, 0.58, 0.22, 0.05, 'iron'),
  box(0, -1.455, 0.46, 0.4, 0.014, 0.17, 'screen'),
  ...spread([-0.15, 0, 0.15], (x) => box(x, -1.455, 0.32, 0.08, 0.02, 0.05, x ? 'charcoal' : 'alert')),
]

// A six-wheeled surveyor: glazed cab in front, open bed with its cases behind.
export const rover = () => [
  ...roadWheels(0.72, [-1.05, 0, 1.05], 0.34, 0.28),
  box(0, 0, 0.3, 0.86, 2.74, 0.4, 'charcoal'),
  hull(
    [
      [-1.5, 0.52, 0.82, 0.8],
      ...lifted(-1.05, 0.34, 0.44, 0.82, 0.86),
      ...lifted(0, 0.34, 0.44, 0.82, 0.86),
      ...lifted(1.05, 0.34, 0.44, 0.82, 0.86),
      [1.49, 0.52, 0.82, 0.82],
    ],
    'iron',
    0.04,
  ),
  // The cab: white lower shell, glazing, roof.
  hull(
    [
      [-1.46, 0.8, 0.98, 0.7, 0.68],
      [-1.2, 0.8, 1.02, 0.72, 0.7],
      [-0.08, 0.8, 1.02, 0.72, 0.7],
    ],
    'white',
    0.05,
  ),
  hull(
    [
      [-1.36, 0.98, 1.04, 0.64, 0.62],
      [-1.08, 0.98, 1.44, 0.66, 0.54],
      [-0.14, 0.98, 1.44, 0.66, 0.54],
    ],
    'pane',
    0.02,
  ),
  hull(
    [
      [-1.16, 1.4, 1.46, 0.57, 0.54],
      [-1.02, 1.4, 1.52, 0.58, 0.5],
      [-0.06, 1.4, 1.52, 0.58, 0.5],
    ],
    'white',
    0.04,
  ),
  ...spread([-1, 1], (side) => [
    strut([side * 0.635, -1.35, 1.0], [side * 0.545, -1.09, 1.43], 0.05, 'white'),
    strut([side * 0.65, -0.62, 1.0], [side * 0.55, -0.62, 1.43], 0.055, 'white'),
    strut([side * 0.65, -0.14, 1.0], [side * 0.55, -0.14, 1.43], 0.09, 'white'),
    box(side * 0.722, -0.62, 0.82, 0.008, 0.016, 0.18, 'charcoal'),
    box(side * 0.726, -0.38, 0.93, 0.02, 0.13, 0.03, 'steel'),
    box(side * 0.862, -0.52, 0.66, 0.012, 0.016, 0.14, 'charcoal'),
    box(side * 0.862, 0.52, 0.66, 0.012, 0.016, 0.14, 'charcoal'),
    // Bed rails.
    tube(side * 0.74, 0.7, 1.04, 0.025, 1.44, 'steel', 'Y', 8),
    ...spread([0.04, 0.72, 1.4], (y) => box(side * 0.74, y, 0.8, 0.04, 0.04, 0.24, 'steel')),
    box(side * 0.52, -1.5, 0.64, 0.2, 0.05, 0.1, 'lamp'),
    box(side * 0.62, 1.49, 0.64, 0.14, 0.05, 0.08, 'red'),
  ]),
  tube(0, 1.41, 1.04, 0.025, 1.48, 'steel', 'X', 8),
  box(0, 0.7, 0.81, 1.36, 1.44, 0.025, 'charcoal'),
  box(-0.24, 0.5, 0.83, 0.52, 0.68, 0.3, 'orange', [0.94, 0.94]),
  box(-0.24, 0.5, 1.13, 0.54, 0.7, 0.04, 'orange', [0.9, 0.9]),
  ...spread([0.3, 0.7], (y) => box(-0.24, y, 0.83, 0.55, 0.05, 0.35, 'charcoal')),
  box(0.3, 1.08, 0.83, 0.42, 0.42, 0.25, 'khaki'),
  box(0.3, 1.08, 1.08, 0.45, 0.45, 0.035, 'olive'),
  ...spread([-0.3, -0.1], (x) => [tube(x, 1.15, 0.94, 0.09, 0.4, 'white', 'Y', 8), tube(x, 1.15, 0.94, 0.096, 0.05, 'blue', 'Y', 8)]),
  // Mast and dish, and the instruments on the roof.
  box(0.42, 0.12, 0.82, 0.14, 0.14, 0.14, 'charcoal'),
  cyl(0.42, 0.12, 0.96, 0.035, 0.96, 'steel', 6),
  move(rotate(cyl(0, 0, 0, 0.08, 0.08, 'white', 10, 0.23), 55, 'X'), 0.42, 0.12, 1.9),
  strut([0.42, 0.08, 1.93], [0.42, -0.06, 2.03], 0.022, 'iron'),
  box(-0.2, -0.46, 1.515, 0.5, 0.4, 0.06, 'field_grey', [0.85, 0.85]),
  box(-0.2, -0.46, 1.575, 0.34, 0.03, 0.012, 'charcoal'),
  box(0, -1.0, 1.51, 0.7, 0.07, 0.07, 'charcoal'),
  ...spread([-0.24, 0, 0.24], (x) => box(x, -1.04, 1.525, 0.14, 0.02, 0.045, 'lamp')),
  box(0, -1.46, 0.52, 1.44, 0.1, 0.12, 'yellow'),
  ...spread([-0.4, 0, 0.4], (x) => box(x, -1.515, 0.52, 0.12, 0.012, 0.12, 'black')),
]
