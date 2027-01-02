import { hull, lifted, strut } from '../hull.ts'
import { ball, box, type Color, cyl, lathe, shift, spread, tube, turned } from '../kit.ts'
import type { Part } from '../mesh.ts'
import { roadWheels } from '../wheels.ts'

// A thin plate seen from above: a seam, a hatch or a rib.
const seam = (x: number, y: number, z: number, sx: number, sy: number) => box(x, y, z, sx, sy, 0.008, 'charcoal')

const roundLamp = (x: number, y: number, z: number, r: number, bezel: Color = 'steel') => [
  tube(x, y, z, r, 0.07, bezel, 'Y', 10),
  tube(x, y - 0.04, z, r * 0.72, 0.02, 'white', 'Y', 10),
]

const whitewalls = (x: number, ys: readonly number[], r: number) =>
  spread([-x, x], (side) => ys.map((y) => tube(side + Math.sign(side) * 0.002, y, r, r * 0.76, 0.008, 'cream', 'X', 12)))

// A three-box saloon of the 1960s: round lamps, upright cabin, small tail fins. `rear` is where the roof ends.
const saloon = (paint: Color, roof: Color, rear: number): Part[] => [
  hull(
    [
      [-1.86, 0.36, 0.72, 0.7],
      [-1.74, 0.3, 0.8, 0.82],
      ...lifted(-1.2, 0.32, 0.26, 0.82, 0.83),
      [-0.72, 0.26, 0.85, 0.83],
      [0.7, 0.26, 0.85, 0.83],
      ...lifted(1.2, 0.32, 0.26, 0.84, 0.83),
      [1.76, 0.3, 0.83, 0.82],
      [1.88, 0.36, 0.77, 0.74],
    ],
    paint,
    0.09,
  ),
  // The greenhouse.
  hull(
    [
      [-0.72, 0.83, 0.86, 0.75, 0.72],
      [-0.4, 0.83, 1.3, 0.75, 0.62],
      [rear - 0.22, 0.83, 1.3, 0.75, 0.62],
      [rear + 0.2, 0.83, 0.88, 0.75, 0.71],
    ],
    'pane',
    0.02,
  ),
  hull(
    [
      [-0.46, 1.27, 1.32, 0.63, 0.6],
      [-0.24, 1.27, 1.37, 0.66, 0.56],
      [rear - 0.38, 1.27, 1.37, 0.66, 0.56],
      [rear - 0.16, 1.27, 1.32, 0.63, 0.6],
    ],
    roof,
    0.04,
  ),
  // Raised bonnet and boot lid, with their seams.
  hull(
    [
      [-1.8, 0.77, 0.84, 0.34, 0.3],
      [-0.76, 0.82, 0.88, 0.5, 0.46],
    ],
    paint,
    0.03,
  ),
  hull(
    [
      [rear + 0.28, 0.83, 0.875, 0.56, 0.52],
      [1.78, 0.81, 0.86, 0.52, 0.48],
    ],
    paint,
    0.02,
  ),
  seam(0, -0.75, 0.876, 1.4, 0.015),
  box(0, -1.76, 0.82, 0.03, 0.12, 0.07, 'steel'),
  ...spread([-1, 1], (side) => [
    strut([side * 0.735, -0.7, 0.85], [side * 0.625, -0.4, 1.29], 0.06, paint),
    strut([side * 0.745, 0.14, 0.85], [side * 0.635, 0.14, 1.29], 0.06, paint),
    strut([side * 0.735, rear + 0.08, 0.86], [side * 0.63, rear - 0.24, 1.29], 0.13, paint),
    box(side * 0.755, (rear - 0.6) / 2, 0.845, 0.03, rear + 0.75, 0.03, 'steel'),
    // Doors, handles, the chrome waist strip and the sill.
    ...[-0.66, 0.12, 0.76].map((y) => box(side * 0.832, y, 0.36, 0.008, 0.015, 0.46, 'charcoal')),
    ...[-0.04, 0.6].map((y) => box(side * 0.84, y, 0.72, 0.02, 0.14, 0.035, 'steel')),
    box(side * 0.836, 0, 0.6, 0.014, 1.56, 0.03, 'steel'),
    box(side * 0.81, 0, 0.25, 0.06, 1.56, 0.07, 'steel'),
    box(side * 0.86, -0.64, 0.9, 0.08, 0.03, 0.03, 'steel'),
    ball(side * 0.92, -0.64, 0.93, 0.055, 'steel', 6),
    // Tail fin with its lamp.
    hull(
      [
        [0.9, 0.8, 0.85, 0.045, 0.03],
        [1.88, 0.76, 1.01, 0.06, 0.035],
      ],
      paint,
      0.015,
    ),
  ]),
]

const saloonEnds = (): Part[] => [
  ...spread([-1.2, 1.2], (y) => box(0, y, 0.3, 1.3, 0.7, 0.44, 'tyre')),
  ...[-1, 1].flatMap((end) => [
    box(0, end * 1.93, 0.33, 1.64, 0.11, 0.11, 'steel'),
    ...spread([-0.45, 0.45], (x) => box(x, end * 1.98, 0.3, 0.07, 0.06, 0.2, 'steel')),
    ...spread([-0.83, 0.83], (x) => box(x, end * 1.84, 0.33, 0.07, 0.18, 0.11, 'steel')),
    box(0, end * 1.992, 0.34, 0.34, 0.008, 0.09, 'white'),
  ]),
  ...roadWheels(0.74, [-1.2, 1.2], 0.32, 0.22, 'steel'),
]

export const carColdWar = () => [
  ...saloon('cream', 'red', 0.86),
  ...spread([-0.815, 0.815], (x) => box(x, 1.4, 0.86, 0.015, 0.8, 0.012, 'steel')),
  // Wide oval grille with a lamp at each end.
  box(0, -1.87, 0.46, 0.8, 0.03, 0.22, 'steel'),
  box(0, -1.888, 0.485, 0.72, 0.012, 0.17, 'tyre'),
  ...[0.52, 0.57, 0.62].map((z) => box(0, -1.898, z, 0.72, 0.008, 0.012, 'steel')),
  ...spread([-1, 1], (side) => [
    ...roundLamp(side * 0.56, -1.87, 0.6, 0.12),
    box(side * 0.56, -1.875, 0.43, 0.14, 0.03, 0.05, 'orange'),
    box(side * 0.6, 1.89, 0.52, 0.18, 0.03, 0.22, 'steel'),
    box(side * 0.6, 1.908, 0.54, 0.14, 0.02, 0.18, 'red'),
  ]),
  ...whitewalls(0.85, [-1.2, 1.2], 0.32),
  ...saloonEnds(),
]

// The official limousine: long roof, curtains, upright chrome grille and two pennants.
export const blackCarColdWar = () => [
  ...saloon('black', 'black', 1.04),
  box(0, -1.88, 0.4, 0.62, 0.06, 0.4, 'steel'),
  ...spread([-0.22, -0.11, 0, 0.11, 0.22], (x) => box(x, -1.915, 0.44, 0.05, 0.012, 0.32, 'tyre')),
  ball(0, -1.86, 0.86, 0.04, 'steel', 6),
  ...spread([-1, 1], (side) => [
    ...roundLamp(side * 0.47, -1.87, 0.6, 0.095),
    ...roundLamp(side * 0.68, -1.86, 0.6, 0.095),
    // Curtains behind the rear windows.
    strut([side * 0.738, 0.52, 0.88], [side * 0.65, 0.52, 1.24], 0.035, 'field_grey'),
    strut([side * 0.738, 0.62, 0.88], [side * 0.65, 0.62, 1.24], 0.035, 'field_grey'),
    cyl(side * 0.7, -1.68, 0.78, 0.012, 0.42, 'steel', 5),
    box(side * 0.7, -1.57, 1.06, 0.016, 0.2, 0.13, 'red'),
    box(side * 0.68, 1.89, 0.46, 0.14, 0.03, 0.34, 'steel'),
    box(side * 0.68, 1.908, 0.5, 0.1, 0.02, 0.26, 'red'),
  ]),
  tube(0.55, 1.9, 0.27, 0.05, 0.16, 'iron', 'Y', 8),
  ...saloonEnds(),
]

const jeepSeat = (x: number, y: number, top: number) => [
  box(x, y, 0.72, 0.44, 0.42, top - 0.72, 'wood_dark'),
  box(x, y + 0.24, top - 0.04, 0.44, 0.08, 0.36, 'wood_dark', [0.9, 1]),
]

// A slab-sided field car with an open body, its hood folded at the back.
export const jeepColdWar = () => [
  // Floor and nose.
  box(0, 0.35, 0.46, 1.44, 1.9, 0.26, 'khaki'),
  hull(
    [
      [-1.5, 0.52, 0.9, 0.46, 0.4],
      [-1.36, 0.5, 0.98, 0.52, 0.46],
      [-0.62, 0.5, 1.04, 0.56, 0.5],
    ],
    'khaki',
    0.08,
  ),
  box(0, -0.98, 0.34, 0.9, 1.1, 0.24, 'charcoal'),
  ...spread([-0.24, -0.12, 0, 0.12, 0.24], (x) => box(x, -1.51, 0.58, 0.05, 0.02, 0.28, 'charcoal')),
  ...[-1.2, -1.05, -0.9].map((y) => seam(0, y, 1.04, 0.56, 0.03)),
  box(0, -0.62, 0.46, 1.44, 0.08, 0.6, 'khaki'),
  box(0, -0.55, 0.9, 1.3, 0.08, 0.14, 'olive_dark'),
  // Steering wheel.
  strut([-0.35, -0.5, 0.92], [-0.35, -0.38, 1.08], 0.04, 'charcoal'),
  cyl(-0.35, -0.36, 1.07, 0.16, 0.03, 'tyre', 10),
  // Split windscreen in its frame.
  ...spread([-0.33, 0.33], (x) => box(x, -0.64, 1.1, 0.6, 0.02, 0.34, 'pane')),
  ...spread([-0.66, 0, 0.66], (x) => box(x, -0.64, 1.04, 0.06, 0.05, 0.44, 'olive_dark')),
  box(0, -0.64, 1.44, 1.4, 0.06, 0.05, 'olive_dark'),
  ...spread([-1, 1], (side) => [
    // Squared mudguards over the wheels.
    ...[-1.02, 0.98].flatMap((y) => [
      box(side * 0.72, y, 0.84, 0.26, 0.66, 0.06, 'olive'),
      strut([side * 0.72, y - 0.4, 0.66], [side * 0.72, y - 0.32, 0.86], 0.06, 'olive'),
      strut([side * 0.72, y + 0.4, 0.66], [side * 0.72, y + 0.32, 0.86], 0.06, 'olive'),
      box(side * 0.57, y, 0.3, 0.05, 0.6, 0.4, 'tyre'),
    ]),
    // Cut-down doors and high rear flanks.
    box(side * 0.69, -0.1, 0.62, 0.06, 0.94, 0.2, 'khaki'),
    box(side * 0.69, 0.97, 0.62, 0.07, 1.18, 0.4, 'khaki'),
    box(side * 0.69, 0.97, 1.02, 0.09, 1.18, 0.03, 'olive_dark'),
    ...[-0.52, 0.38].map((y) => box(side * 0.724, y, 0.5, 0.008, 0.016, 0.3, 'charcoal')),
    box(side * 0.726, 0.22, 0.7, 0.02, 0.12, 0.035, 'iron'),
    box(side * 0.74, -0.08, 0.4, 0.16, 0.85, 0.05, 'iron'),
    ...roundLamp(side * 0.34, -1.5, 0.74, 0.1, 'olive_dark'),
    box(side * 0.6, 1.57, 0.76, 0.12, 0.03, 0.14, 'red'),
    ...jeepSeat(side * 0.35, 0.1, 0.92),
    ...jeepSeat(side * 0.35, 1.02, 0.9),
    // Hoop of the folded hood.
    strut([side * 0.69, 1.36, 1.02], [side * 0.69, 1.48, 1.24], 0.04, 'iron'),
  ]),
  tube(0, 1.5, 1.24, 0.11, 1.44, 'olive', 'X', 8),
  ...spread([-0.4, 0.4], (x) => tube(x, 1.5, 1.24, 0.117, 0.05, 'wood_dark', 'X', 8)),
  box(0, 1.53, 0.46, 1.44, 0.07, 0.56, 'khaki'),
  box(0.2, 1.58, 0.56, 0.44, 0.06, 0.44, 'olive_dark'),
  tube(0.2, 1.62, 0.8, 0.29, 0.14, 'tyre', 'Y', 12),
  tube(0.2, 1.695, 0.8, 0.13, 0.03, 'iron', 'Y', 10),
  box(-0.48, 1.62, 0.52, 0.28, 0.12, 0.44, 'olive'),
  box(-0.48, 1.62, 0.96, 0.08, 0.06, 0.04, 'charcoal'),
  cyl(0.72, 1.48, 0.9, 0.012, 1.2, 'black', 5),
  box(0, -1.56, 0.44, 1.4, 0.1, 0.12, 'olive_dark'),
  ...roadWheels(0.7, [-1.02, 0.98], 0.4, 0.22, 'olive'),
]

// A canvas-backed army lorry: rounded bonnet, squared mudguards, six wheels.
export const truckColdWar = () => [
  box(0, 0, 0.62, 1.1, 5.4, 0.2, 'charcoal'),
  hull(
    [
      [-2.76, 0.78, 1.34, 0.4, 0.34],
      [-2.62, 0.76, 1.5, 0.5, 0.4],
      [-1.7, 0.76, 1.62, 0.66, 0.54],
    ],
    'olive_dark',
    0.18,
  ),
  box(0, -2.78, 0.84, 0.64, 0.03, 0.44, 'charcoal'),
  ...[0.9, 0.99, 1.08, 1.17].map((z) => box(0, -2.8, z, 0.6, 0.012, 0.03, 'iron')),
  ...[-2.45, -2.2, -1.95].map((y) => seam(0, y, 1.5 + (y + 2.62) * 0.13 + 0.002, 0.46, 0.04)),
  ...spread([-1, 1], (side) => [
    ...shift(
      [
        hull(
          [
            [-2.7, 0.78, 0.86, 0.22],
            [-2.42, 1.04, 1.12, 0.22],
            [-1.62, 1.04, 1.12, 0.22],
            [-1.42, 0.82, 0.9, 0.22],
          ],
          'olive',
          0.02,
        ),
      ],
      side * 0.8,
      0,
    ),
    ...roundLamp(side * 0.8, -2.6, 1.22, 0.11, 'olive'),
    // Cab doors, step, mirror and tank.
    box(side * 0.89, -1.14, 1.0, 0.04, 0.78, 0.62, 'olive'),
    box(side * 0.915, -0.84, 1.48, 0.025, 0.12, 0.04, 'steel'),
    box(side * 0.86, -1.18, 0.62, 0.22, 0.5, 0.05, 'iron'),
    strut([side * 0.9, -1.66, 1.5], [side * 1.04, -1.72, 1.76], 0.025, 'iron'),
    box(side * 1.04, -1.72, 1.72, 0.05, 0.08, 0.24, 'charcoal'),
    tube(side * 0.72, -0.2, 0.66, 0.2, 0.7, 'olive_dark', 'Y', 10),
    strut([side * 0.855, -1.66, 1.58], [side * 0.8, -1.5, 2.1], 0.07, 'olive_dark'),
    strut([side * 0.855, -1.18, 1.58], [side * 0.8, -1.18, 2.1], 0.05, 'olive_dark'),
    // Drop boards of the bed with their ribs.
    box(side * 0.95, 1.08, 1.02, 0.06, 3.46, 0.46, 'olive_dark'),
    ...[-0.55, 0.28, 1.1, 1.93, 2.72].map((y) => box(side * 0.992, y, 0.98, 0.03, 0.08, 0.52, 'olive')),
    box(side * 0.72, 2.9, 0.96, 0.2, 0.03, 0.12, 'red'),
    box(side * 0.86, 2.64, 0.42, 0.3, 0.03, 0.46, 'tyre'),
  ]),
  box(0, -2.86, 0.62, 1.84, 0.12, 0.18, 'iron'),
  // Cab.
  hull(
    [
      [-1.7, 0.85, 1.6, 0.89],
      [-0.72, 0.85, 1.6, 0.89],
    ],
    'olive_dark',
    0.1,
  ),
  hull(
    [
      [-1.68, 1.57, 1.62, 0.84, 0.82],
      [-1.5, 1.57, 2.12, 0.84, 0.77],
      [-0.8, 1.57, 2.12, 0.84, 0.77],
    ],
    'pane',
    0.02,
  ),
  box(0, -0.78, 1.56, 1.6, 0.08, 0.56, 'olive_dark'),
  strut([0, -1.685, 1.58], [0, -1.505, 2.11], 0.05, 'olive_dark'),
  hull(
    [
      [-1.56, 2.09, 2.2, 0.82, 0.74],
      [-0.72, 2.09, 2.2, 0.82, 0.74],
    ],
    'olive',
    0.06,
  ),
  cyl(0, -1.1, 2.19, 0.22, 0.05, 'olive_dark', 10),
  // Bed and canvas over its bows.
  box(0, 1.08, 0.92, 1.9, 3.46, 0.12, 'olive_dark'),
  box(0, -0.62, 1.02, 1.86, 0.06, 0.46, 'olive_dark'),
  box(0, 2.84, 1.02, 1.86, 0.07, 0.44, 'olive_dark'),
  hull(
    [
      [-0.6, 1.47, 2.4, 0.94, 0.74],
      [2.78, 1.47, 2.4, 0.94, 0.74],
    ],
    'khaki',
    0.28,
  ),
  ...[-0.5, 0.32, 1.12, 1.92, 2.68].map((y) =>
    hull(
      [
        [y - 0.035, 1.48, 2.43, 0.96, 0.76],
        [y + 0.035, 1.48, 2.43, 0.96, 0.76],
      ],
      'olive',
      0.28,
    ),
  ),
  box(0, 2.785, 1.52, 1.2, 0.02, 0.66, 'tyre'),
  ...spread([-0.62, 0.62], (x) => box(x, 2.8, 1.5, 0.14, 0.03, 0.7, 'khaki')),
  cyl(0.72, -0.62, 0.8, 0.06, 1.6, 'iron', 8),
  cyl(0.72, -0.62, 2.39, 0.085, 0.07, 'charcoal', 8),
  ...roadWheels(0.84, [-2, 1.05, 2.1], 0.5, 0.3, 'olive'),
]

// A rounded forward-control minibus, two-tone, with a roof rack.
export const vanColdWar = () => [
  hull(
    [
      [-2.24, 0.46, 1.06, 0.72],
      [-2.12, 0.34, 1.12, 0.88],
      ...lifted(-1.45, 0.37, 0.34, 1.14, 0.92),
      [-0.9, 0.34, 1.14, 0.92],
      [0.85, 0.34, 1.14, 0.92],
      ...lifted(1.4, 0.37, 0.34, 1.14, 0.92),
      [2.1, 0.34, 1.12, 0.89],
      [2.24, 0.48, 1.05, 0.76],
    ],
    'green',
    0.12,
  ),
  hull(
    [
      [-2.19, 1.12, 1.16, 0.86, 0.85],
      [-2.02, 1.12, 1.68, 0.86, 0.8],
      [2.08, 1.12, 1.68, 0.86, 0.8],
      [2.18, 1.12, 1.18, 0.86, 0.85],
    ],
    'pane',
    0.02,
  ),
  hull(
    [
      [-2.08, 1.64, 1.74, 0.82, 0.74],
      [-1.8, 1.64, 2.08, 0.84, 0.62],
      [1.85, 1.64, 2.08, 0.84, 0.62],
      [2.12, 1.64, 1.76, 0.82, 0.74],
    ],
    'cream',
    0.12,
  ),
  strut([0, -2.19, 1.14], [0, -2.035, 1.66], 0.08, 'cream'),
  ...spread([-1, 1], (side) => [
    strut([side * 0.855, -2.17, 1.14], [side * 0.81, -2.0, 1.67], 0.09, 'cream'),
    ...[-1.25, -0.35, 0.55, 1.4].map((y) => strut([side * 0.855, y, 1.13], [side * 0.805, y, 1.67], 0.1, 'cream')),
    strut([side * 0.855, 2.14, 1.14], [side * 0.81, 2.06, 1.67], 0.16, 'cream'),
    box(side * 0.922, 0, 0.98, 0.012, 1.8, 0.05, 'cream'),
    ...[-0.95, -0.35, 0.55].map((y) => box(side * 0.922, y, 0.44, 0.008, 0.016, 0.52, 'charcoal')),
    ...[-0.5, 0.4].map((y) => box(side * 0.93, y, 0.86, 0.02, 0.14, 0.035, 'steel')),
    strut([side * 0.9, -1.98, 1.14], [side * 1.02, -2.08, 1.3], 0.025, 'iron'),
    box(side * 1.03, -2.08, 1.26, 0.04, 0.09, 0.18, 'charcoal'),
    ...roundLamp(side * 0.58, -2.24, 0.78, 0.13),
    box(side * 0.58, -2.245, 0.96, 0.12, 0.03, 0.06, 'orange'),
    box(side * 0.66, 2.245, 0.66, 0.12, 0.03, 0.24, 'red'),
    // Roof rack.
    box(side * 0.52, 0.45, 2.15, 0.04, 2.1, 0.04, 'iron'),
    ...[-0.55, 0.45, 1.45].map((y) => box(side * 0.52, y, 2.07, 0.05, 0.05, 0.09, 'iron')),
    box(side * 0.74, -1.45, 0.3, 0.1, 0.8, 0.5, 'tyre'),
    box(side * 0.74, 1.4, 0.3, 0.1, 0.8, 0.5, 'tyre'),
  ]),
  ...[-0.55, -0.05, 0.45, 0.95, 1.45].map((y) => box(0, y, 2.16, 1.04, 0.05, 0.03, 'iron')),
  box(-0.1, 0.8, 2.19, 0.7, 0.8, 0.2, 'wood_dark', [0.95, 0.95]),
  ...spread([-0.3, 0.1], (x) => box(x, 0.8, 2.392, 0.06, 0.78, 0.012, 'charcoal')),
  seam(0, -1.35, 2.082, 0.7, 0.4),
  // A chrome disc and a vee on the nose.
  tube(0, -2.25, 0.86, 0.14, 0.03, 'steel', 'Y', 12),
  ...spread([-1, 1], (side) => strut([0, -2.255, 0.6], [side * 0.5, -2.235, 1.06], 0.035, 'cream')),
  ...[-2.29, 2.29].map((y) => box(0, y, 0.42, 1.66, 0.1, 0.12, 'steel')),
  ...[-2.23, 2.23].map((y) => box(0, y, 0.44, 0.9, 0.08, 0.08, 'iron')),
  ...roadWheels(0.82, [-1.45, 1.4], 0.37, 0.22, 'cream'),
]

// An eight-wheeled amphibious carrier with a boat-shaped hull and a small conical turret.
export const armouredColdWar = () => [
  hull(
    [
      [-2.3, 0.72, 0.9, 0.5],
      [-1.9, 0.42, 1.0, 0.7],
      [2.15, 0.42, 1.0, 0.7],
      [2.3, 0.6, 1.0, 0.7],
    ],
    'olive_dark',
  ),
  hull(
    [
      [-2.4, 0.9, 1.0, 0.7, 0.6],
      [-1.5, 0.98, 1.46, 1.08, 0.72],
      [1.5, 0.98, 1.46, 1.08, 0.78],
      [2.34, 0.98, 1.3, 0.92, 0.7],
    ],
    'olive',
    0.07,
  ),
  // Trim vane on the glacis and vision blocks.
  strut([0, -2.36, 1.0], [0, -1.98, 1.2], 0.1, 'olive_dark'),
  ...spread([-0.34, 0.34], (x) => [
    box(x, -1.56, 1.43, 0.46, 0.18, 0.08, 'olive_dark'),
    box(x, -1.66, 1.45, 0.36, 0.02, 0.05, 'pane'),
    cyl(x, -1.18, 1.45, 0.22, 0.04, 'olive_dark', 10),
    box(x, -1.18, 1.49, 0.04, 0.18, 0.03, 'iron'),
  ]),
  cyl(0, -0.4, 1.45, 0.56, 0.3, 'olive_dark', 10, 0.38),
  cyl(0, -0.4, 1.75, 0.22, 0.05, 'olive', 8),
  box(0, -0.85, 1.52, 0.24, 0.16, 0.18, 'olive'),
  tube(0, -1.4, 1.62, 0.04, 1.1, 'charcoal', 'Y', 8),
  tube(0, -1.98, 1.62, 0.055, 0.14, 'charcoal', 'Y', 8),
  // Troop hatches and engine deck.
  ...spread([-0.36, 0.36], (x) => [box(x, 0.5, 1.45, 0.56, 0.7, 0.04, 'olive_dark'), box(x, 0.5, 1.49, 0.04, 0.24, 0.03, 'iron')]),
  ...[1.25, 1.4, 1.55].map((y) => seam(0, y, 1.462, 1.1, 0.05)),
  ...spread([-1, 1], (side) => [
    tube(side * 0.6, 1.95, 1.47, 0.09, 0.6, 'iron', 'Y', 8),
    strut([side * 1.02, -1.4, 1.14], [side * 0.9, -1.4, 1.32], 0.08, 'olive_dark'),
    // Side door, rail and stowage on the flank.
    box(side * 0.93, -0.05, 1.18, 0.06, 0.5, 0.16, 'olive_dark'),
    strut([side * 0.99, 0.5, 1.22], [side * 0.99, 1.4, 1.22], 0.05, 'iron'),
    box(side * 0.94, 1.1, 1.12, 0.12, 0.7, 0.06, 'olive_dark'),
    ...roundLamp(side * 0.58, -2.1, 1.16, 0.09, 'olive_dark'),
    box(side * 0.68, 2.36, 1.1, 0.14, 0.03, 0.1, 'red'),
  ]),
  cyl(-0.75, 1.75, 1.3, 0.012, 0.95, 'black', 5),
  ...roadWheels(0.94, [-1.75, -0.7, 0.65, 1.7], 0.48, 0.28, 'olive'),
]

// Rounded cast turret, five road wheels, long gun and fuel drums at the back.
export const tankColdWar = () => [
  ...spread([-1, 1], (side) => [
    ...shift(
      [
        hull(
          [
            [-2.52, 0.48, 0.68, 0.26],
            [-2.0, 0.0, 0.12, 0.26],
            [1.95, 0.0, 0.12, 0.26],
            [2.52, 0.48, 0.68, 0.26],
          ],
          'tyre',
          0.02,
        ),
        hull(
          [
            [-2.5, 0.6, 0.76, 0.26],
            [-2.2, 0.78, 0.9, 0.26],
            [2.2, 0.78, 0.9, 0.26],
            [2.5, 0.6, 0.76, 0.26],
          ],
          'tyre',
          0.02,
        ),
        hull(
          [
            [-2.62, 0.74, 0.8, 0.31],
            [-2.3, 0.9, 0.97, 0.31],
            [2.4, 0.9, 0.97, 0.31],
            [2.62, 0.78, 0.84, 0.31],
          ],
          'olive_dark',
          0.015,
        ),
      ],
      side * 1.09,
      0,
    ),
    ...[-1.8, -0.9, 0, 0.9, 1.8].flatMap((y) => [
      tube(side * 1.12, y, 0.45, 0.35, 0.3, 'olive_dark', 'X', 12),
      tube(side * 1.28, y, 0.45, 0.24, 0.03, 'olive', 'X', 10),
      tube(side * 1.3, y, 0.45, 0.08, 0.04, 'iron', 'X', 8),
    ]),
    tube(side * 1.09, -2.3, 0.58, 0.18, 0.3, 'iron', 'X', 10),
    tube(side * 1.09, 2.3, 0.58, 0.22, 0.3, 'iron', 'X', 10),
    // Stowage bins and seams on the guards.
    box(side * 1.16, -0.9, 0.96, 0.34, 0.9, 0.16, 'olive'),
    box(side * 1.16, 0.55, 0.96, 0.34, 1.4, 0.2, 'olive', [0.9, 0.98]),
    ...[-1.6, 1.5, 2.1].map((y) => seam(side * 1.09, y, 0.968, 0.6, 0.02)),
    tube(side * 0.48, 2.62, 1.14, 0.23, 0.86, 'olive', 'X', 10),
    ...[0.22, 0.74].map((x) => tube(side * x, 2.62, 1.14, 0.242, 0.04, 'iron', 'X', 10)),
    ...roundLamp(side * 0.62, -2.4, 1.02, 0.08, 'olive'),
  ]),
  hull(
    [
      [-2.5, 0.7, 0.86, 0.8],
      [-1.75, 0.36, 1.22, 0.82],
      [2.25, 0.36, 1.22, 0.82],
      [2.5, 0.6, 1.1, 0.8],
    ],
    'olive_dark',
    0.06,
  ),
  ...[1.45, 1.65, 1.85, 2.05].map((y) => seam(0, y, 1.222, 1.3, 0.08)),
  strut([-0.7, -2.22, 1.0], [0, -1.9, 1.16], 0.07, 'olive'),
  strut([0.7, -2.22, 1.0], [0, -1.9, 1.16], 0.07, 'olive'),
  lathe([[0.94, 0], [1.02, 0.16], [0.92, 0.38], [0.62, 0.55], [0, 0.6]], 12, 'olive', 0, -0.05, 1.22), // biome-ignore format: a profile
  box(0, -0.98, 1.34, 0.46, 0.24, 0.34, 'olive_dark'),
  tube(0, -2.15, 1.5, 0.085, 2.3, 'olive_dark', 'Y', 10),
  tube(0, -2.6, 1.5, 0.13, 0.34, 'olive_dark', 'Y', 10),
  tube(0, -3.33, 1.5, 0.11, 0.16, 'iron', 'Y', 10),
  tube(0.44, -0.9, 1.62, 0.13, 0.22, 'iron', 'Y', 10),
  tube(0.44, -1.015, 1.62, 0.1, 0.02, 'pane', 'Y', 10),
  ...spread([-0.36, 0.36], (x) => [cyl(x, 0.12, 1.72, 0.25, 0.14, 'olive_dark', 10), cyl(x, 0.12, 1.86, 0.17, 0.04, 'olive', 10)]),
  box(-0.36, -0.2, 1.84, 0.12, 0.08, 0.1, 'iron'),
  strut([-0.36, -0.2, 1.93], [-0.36, -0.75, 1.93], 0.035, 'charcoal'),
  strut([-0.9, -0.3, 1.52], [-0.9, 0.45, 1.52], 0.05, 'iron'),
  strut([0.9, -0.3, 1.52], [0.9, 0.45, 1.52], 0.05, 'iron'),
  tube(0, 1.0, 1.44, 0.14, 1.4, 'khaki', 'X', 8),
  ...spread([-0.5, 0.5], (x) => tube(x, 1.0, 1.44, 0.148, 0.05, 'wood_dark', 'X', 8)),
  ...spread([-1, 1], (side) => box(side * 0.985, -0.3, 1.34, 0.02, 0.22, 0.14, 'red')),
  cyl(0.55, 0.55, 1.6, 0.012, 1.1, 'black', 5),
]

// A small red warehouse truck of the sixties with a single hoop guard.
export const forkliftColdWar = () =>
  shift(
    [
      hull(
        [
          [-0.3, 0.2, 0.62, 0.34],
          [0.7, 0.2, 0.62, 0.34],
        ],
        'red',
      ),
      // Rounded engine cover and counterweight.
      hull(
        [
          [0.6, 0.46, 0.98, 0.48, 0.38],
          [0.9, 0.46, 1.02, 0.5, 0.38],
          [1.12, 0.32, 0.92, 0.44, 0.3],
        ],
        'red',
        0.16,
      ),
      box(0, 1.125, 0.4, 0.5, 0.012, 0.3, 'charcoal'),
      ...[0.46, 0.54, 0.62].map((z) => box(0, 1.138, z, 0.44, 0.012, 0.025, 'iron')),
      seam(0, 0.78, 1.022, 0.6, 0.02),
      ...spread([-1, 1], (side) => [
        box(side * 0.43, -0.12, 0.58, 0.2, 0.6, 0.06, 'charcoal'),
        box(side * 0.42, 0.34, 0.28, 0.14, 0.3, 0.05, 'iron'),
        box(side * 0.34, 1.13, 0.78, 0.1, 0.03, 0.08, 'red'),
        strut([side * 0.42, 0.66, 0.96], [side * 0.42, 0.62, 1.86], 0.05, 'charcoal'),
        // Mast, rams, carriage and forks.
        box(side * 0.31, -0.45, 0.08, 0.08, 0.1, 1.8, 'iron'),
        cyl(side * 0.19, -0.42, 0.2, 0.035, 1.1, 'steel', 8),
        box(side * 0.22, -0.6, 0.06, 0.12, 0.05, 0.6, 'charcoal'),
        box(side * 0.22, -0.98, 0.06, 0.12, 0.76, 0.045, 'charcoal'),
        box(side * 0.36, -0.52, 1.66, 0.09, 0.05, 0.09, 'lamp'),
        tube(side * 0.45, -0.12, 0.25, 0.25, 0.19, 'tyre', 'X', 12),
        tube(side * 0.55, -0.12, 0.25, 0.14, 0.02, 'cream', 'X', 10),
        tube(side * 0.565, -0.12, 0.25, 0.05, 0.03, 'iron', 'X', 8),
        tube(side * 0.44, 0.82, 0.22, 0.22, 0.18, 'tyre', 'X', 12),
        tube(side * 0.535, 0.82, 0.22, 0.12, 0.02, 'cream', 'X', 10),
        tube(side * 0.55, 0.82, 0.22, 0.045, 0.03, 'iron', 'X', 8),
      ]),
      box(0, 0.62, 1.84, 0.89, 0.06, 0.05, 'charcoal'),
      ...[0.3, 1.05, 1.8].map((z) => box(0, -0.45, z, 0.54, 0.05, 0.07, 'iron')),
      ...[0.28, 0.62].map((z) => box(0, -0.54, z, 0.7, 0.04, 0.07, 'iron')),
      box(0, -0.18, 0.62, 0.6, 0.2, 0.28, 'red'),
      box(0, -0.18, 0.9, 0.5, 0.16, 0.02, 'cream'),
      strut([0, -0.08, 0.88], [0, 0.05, 1.08], 0.04, 'charcoal'),
      cyl(0, 0.07, 1.07, 0.15, 0.03, 'tyre', 10),
      ...[0.17, 0.25].map((x) => strut([x, -0.08, 0.9], [x, -0.02, 1.14], 0.022, 'iron')),
      box(0, 0.4, 0.62, 0.34, 0.34, 0.18, 'iron'),
      box(0, 0.4, 0.8, 0.46, 0.4, 0.09, 'wood_dark'),
      box(0, 0.58, 0.86, 0.44, 0.08, 0.34, 'wood_dark'),
      cyl(-0.34, 0.9, 0.98, 0.04, 0.42, 'iron', 8),
    ],
    0,
    0.15,
  )

// Rolling stock is drawn along Y, then laid along X.
const bogies = (ys: readonly number[], axles: number, r: number): Part[] =>
  ys.flatMap((y) => [
    box(0, y, r - 0.06, 1.2, axles * 2 + 0.3, 0.16, 'charcoal'),
    ...spread([-1, 1], (side) => [
      box(side * 0.86, y, r - 0.02, 0.06, axles * 2 + 0.2, 0.16, 'iron'),
      box(side * 0.9, y, r - 0.08, 0.05, 0.3, 0.28, 'charcoal'),
      ...[-axles, axles].flatMap((offset) => [
        tube(side * 0.75, y + offset, r, r, 0.13, 'iron', 'X', 12),
        tube(side * 0.9, y + offset, r, 0.11, 0.08, 'charcoal', 'X', 8),
      ]),
    ]),
  ])

const buffers = (end: number, z: number) =>
  spread([-1, 1], (side) => [
    ...spread([-0.72, 0.72], (x) => [
      tube(x, side * (end + 0.04), z, 0.06, 0.12, 'iron', 'Y', 8),
      tube(x, side * (end + 0.11), z, 0.14, 0.04, 'steel', 'Y', 10),
    ]),
    box(0, side * (end + 0.04), z - 0.06, 0.14, 0.14, 0.12, 'charcoal'),
  ])

// A steel passenger carriage of the sixties: a row of windows under a ribbed roof.
export const wagonColdWar = () =>
  turned(
    [
      box(0, 0, 0.72, 2.0, 6.8, 0.24, 'charcoal'),
      hull(
        [
          [-3.38, 0.94, 2.76, 1.02, 1.0],
          [3.38, 0.94, 2.76, 1.02, 1.0],
        ],
        'green',
        0.08,
      ),
      hull(
        [
          [-3.42, 2.72, 2.88, 0.98, 0.8],
          [-3.15, 2.74, 3.02, 1.08, 0.6],
          [3.15, 2.74, 3.02, 1.08, 0.6],
          [3.42, 2.72, 2.88, 0.98, 0.8],
        ],
        'field_grey',
        0.06,
      ),
      ...[-2.4, -1.2, 0, 1.2, 2.4].flatMap((y) => [box(0, y, 3.012, 0.42, 0.34, 0.07, 'iron'), seam(0, y + 0.6, 3.016, 1.2, 0.04)]),
      ...spread([-1, 1], (side) => [
        box(side * 1.022, 0, 1.52, 0.014, 6.72, 0.08, 'cream'),
        box(side * 1.022, 0, 2.5, 0.014, 6.72, 0.05, 'cream'),
        ...[-2.35, -1.57, -0.79, 0, 0.79, 1.57, 2.35].flatMap((y) => [
          box(side * 1.02, y, 1.72, 0.012, 0.64, 0.68, 'steel'),
          box(side * 1.032, y, 1.76, 0.008, 0.56, 0.6, 'pane'),
          box(side * 1.04, y, 2.14, 0.008, 0.56, 0.03, 'steel'),
        ]),
        // Doors at both ends, with rails and steps.
        ...[-3.03, 3.03].flatMap((y) => [
          box(side * 1.025, y, 0.96, 0.02, 0.56, 1.7, 'field_grey'),
          box(side * 1.04, y, 1.88, 0.012, 0.34, 0.52, 'pane'),
          box(side * 1.06, y - 0.34, 1.2, 0.035, 0.035, 0.9, 'steel'),
          box(side * 1.05, y, 0.6, 0.18, 0.5, 0.05, 'iron'),
          box(side * 1.06, y, 0.4, 0.14, 0.5, 0.04, 'iron'),
        ]),
        box(side * 0.8, 0, 0.42, 0.3, 1.6, 0.3, 'charcoal'),
      ]),
      ...spread([-3.4, 3.4], (y) => [box(0, y, 0.98, 0.9, 0.06, 1.72, 'charcoal'), box(0, y * 1.01, 1.0, 0.62, 0.05, 1.6, 'iron')]),
      ...bogies([-2.1, 2.1], 0.4, 0.42),
      ...buffers(3.4, 0.84),
    ],
    90,
  )

// A road diesel of the sixties, a cab at each end, red with a cream band.
export const locomotiveColdWar = () =>
  turned(
    [
      box(0, 0, 0.78, 2.18, 6.7, 0.24, 'charcoal'),
      hull(
        [
          [-3.4, 1.0, 1.86, 0.84],
          [-3.18, 1.0, 1.96, 1.04],
          [3.18, 1.0, 1.96, 1.04],
          [3.4, 1.0, 1.86, 0.84],
        ],
        'red',
        0.14,
      ),
      hull(
        [
          [-3.34, 1.84, 1.98, 0.88, 0.86],
          [-2.96, 1.9, 2.78, 1.0, 0.86],
          [2.96, 1.9, 2.78, 1.0, 0.86],
          [3.34, 1.84, 1.98, 0.88, 0.86],
        ],
        'red',
        0.1,
      ),
      hull(
        [
          [-3.0, 2.74, 2.86, 0.86, 0.72],
          [-2.7, 2.76, 3.02, 0.9, 0.62],
          [2.7, 2.76, 3.02, 0.9, 0.62],
          [3.0, 2.74, 2.86, 0.86, 0.72],
        ],
        'iron',
        0.05,
      ),
      // Roof fans and exhaust.
      ...spread([-1.3, 1.3], (y) => [
        cyl(0, y, 3.0, 0.48, 0.07, 'charcoal', 12),
        box(0, y, 3.072, 0.86, 0.05, 0.02, 'iron'),
        box(0, y, 3.094, 0.05, 0.86, 0.02, 'iron'),
      ]),
      box(0, 0, 3.0, 0.5, 0.6, 0.12, 'charcoal'),
      ...[-2.3, -0.6, 0.6, 2.3].map((y) => seam(0, y, 3.022, 1.2, 0.05)),
      ...spread([-1, 1], (side) => [
        box(side * 1.042, 0, 1.72, 0.02, 6.3, 0.18, 'cream'),
        // Louvres and portholes of the engine room.
        ...[-1.5, -0.9, -0.3, 0.3, 0.9, 1.5].map((y) => strut([side * 0.975, y, 2.08], [side * 0.9, y, 2.6], 0.07, 'charcoal')),
        ...[-2.6, 2.6].flatMap((y) => [
          strut([side * 0.965, y, 2.12], [side * 0.89, y, 2.64], 0.09, 'cream'),
          box(side * 0.955, y - Math.sign(y) * 0.28, 2.12, 0.06, 0.34, 0.42, 'pane', [0.5, 1]),
          box(side * 1.046, y, 1.08, 0.012, 0.5, 0.6, 'charcoal'),
          box(side * 1.07, y - 0.32, 1.15, 0.035, 0.035, 0.7, 'steel'),
          box(side * 1.07, y + 0.32, 1.15, 0.035, 0.035, 0.7, 'steel'),
          box(side * 1.04, y, 0.6, 0.18, 0.5, 0.05, 'iron'),
        ]),
        tube(side * 0.74, 0, 0.6, 0.24, 1.5, 'iron', 'Y', 10),
      ]),
      ...spread([-1, 1], (end) => [
        // Split windscreen, headlamp and marker lamps.
        ...spread([-0.4, 0.4], (x) => strut([x, end * 3.31, 2.1], [x, end * 3.05, 2.64], 0.07, 'cream')),
        ...spread([-0.2, 0.2], (x) => strut([x, end * 3.3, 2.14], [x, end * 3.07, 2.62], 0.28, 'pane')),
        tube(0, end * 3.1, 2.76, 0.12, 0.14, 'steel', 'Y', 10),
        tube(0, end * 3.18, 2.76, 0.08, 0.02, 'lamp', 'Y', 10),
        ...spread([-0.62, 0.62], (x) => roundLamp(x, end * 3.4, 1.4, 0.11)),
        box(0, end * 3.405, 1.68, 1.5, 0.014, 0.14, 'cream'),
        box(0, end * 3.4, 0.46, 1.9, 0.1, 0.32, 'charcoal'),
      ]),
      ...bogies([-2.15, 2.15], 0.45, 0.46),
      ...buffers(3.4, 0.9),
    ],
    90,
  )

// A grey patrol launch with a pointed bow, a glazed wheelhouse and a bow gun.
export const boatColdWar = () => [
  hull(
    [
      [-2.2, 0.3, 0.5, 0.04, 0.06],
      [-1.6, 0.04, 0.26, 0.3, 0.52],
      [-0.6, 0.0, 0.26, 0.6, 0.76],
      [2.15, 0.0, 0.26, 0.62, 0.74],
    ],
    'red',
  ),
  hull(
    [
      [-2.24, 0.48, 0.84, 0.06, 0.08],
      [-1.6, 0.24, 0.78, 0.52, 0.64],
      [-0.6, 0.24, 0.72, 0.77, 0.86],
      [2.18, 0.24, 0.72, 0.75, 0.82],
    ],
    'field_grey',
  ),
  // Deck, gunwales and rubbing strake.
  hull(
    [
      [-2.06, 0.7, 0.8, 0.1],
      [-1.6, 0.7, 0.79, 0.56],
      [-0.6, 0.7, 0.735, 0.78],
      [2.1, 0.7, 0.735, 0.74],
    ],
    'iron',
    0.01,
  ),
  ...spread([-1, 1], (side) => [
    strut([side * 0.06, -2.2, 0.82], [side * 0.62, -1.6, 0.78], 0.07, 'charcoal'),
    strut([side * 0.62, -1.6, 0.78], [side * 0.84, -0.6, 0.72], 0.07, 'charcoal'),
    strut([side * 0.84, -0.6, 0.72], [side * 0.8, 2.18, 0.72], 0.07, 'charcoal'),
    // Rails, life rings and fenders.
    ...[0.9, 1.45, 2.05].map((y) => box(side * 0.74, y, 0.73, 0.03, 0.03, 0.32, 'steel')),
    strut([side * 0.74, 0.9, 1.04], [side * 0.74, 2.05, 1.04], 0.03, 'steel'),
    tube(side * 0.57, 0.5, 1.04, 0.17, 0.06, 'orange', 'X', 10),
    tube(side * 0.605, 0.5, 1.04, 0.08, 0.012, 'charcoal', 'X', 10),
    ...[-0.2, 1.1].map((y) => tube(side * 0.87, y, 0.52, 0.09, 0.4, 'tyre', 'Y', 8)),
  ]),
  strut([-0.74, 2.05, 1.04], [0.74, 2.05, 1.04], 0.03, 'steel'),
  // Wheelhouse.
  box(0, 0.35, 0.73, 1.08, 1.3, 0.52, 'field_grey', [0.98, 0.98]),
  box(0, 0.35, 1.25, 1.0, 1.2, 0.36, 'pane', [0.94, 0.92]),
  ...spread([-1, 1], (side) => [
    ...[-0.24, 0.35, 0.95].map((y) => strut([side * 0.5, y, 1.24], [side * 0.47, 0.35 + (y - 0.35) * 0.92, 1.62], 0.07, 'field_grey')),
    box(side * 0.543, 0.75, 0.8, 0.008, 0.016, 0.42, 'charcoal'),
    box(side * 0.25, -0.39, 0.735, 0.24, 0.2, 0.03, 'charcoal'),
  ]),
  strut([0, -0.25, 1.24], [0, -0.2, 1.62], 0.05, 'field_grey'),
  box(0, 0.35, 1.6, 1.12, 1.34, 0.09, 'iron', [0.92, 0.94]),
  // Mast, radar, searchlight.
  cyl(0, 0.75, 1.68, 0.04, 0.9, 'iron', 6),
  box(0, 0.75, 2.2, 0.8, 0.05, 0.04, 'iron'),
  box(0, 0.75, 2.5, 0.62, 0.12, 0.08, 'cream'),
  cyl(0.28, -0.05, 1.68, 0.03, 0.12, 'iron', 6),
  tube(0.28, -0.08, 1.86, 0.1, 0.14, 'steel', 'Y', 10),
  tube(0.28, -0.16, 1.86, 0.075, 0.02, 'lamp', 'Y', 10),
  // Bow gun.
  cyl(0, -1.15, 0.74, 0.22, 0.1, 'charcoal', 10),
  cyl(0, -1.15, 0.84, 0.08, 0.26, 'iron', 8),
  box(0, -1.15, 1.08, 0.18, 0.34, 0.16, 'charcoal'),
  tube(0, -1.62, 1.17, 0.035, 0.62, 'charcoal', 'Y', 8),
  box(0, -1.32, 1.02, 0.52, 0.04, 0.32, 'field_grey', [0.8, 1]),
  // Stern locker, hatch and drums.
  box(0, 1.45, 0.73, 0.5, 0.6, 0.16, 'olive'),
  seam(0, 1.45, 0.892, 0.4, 0.03),
  ...spread([-0.42, 0.42], (x) => [cyl(x, 1.92, 0.73, 0.16, 0.34, 'olive_dark', 10), cyl(x, 1.92, 1.07, 0.06, 0.03, 'iron', 8)]),
]

const blade = (angle: number, z: number): Part[] =>
  turned(
    [
      box(0, 1.72, z, 0.22, 2.75, 0.035, 'charcoal'),
      box(0, 3.02, z + 0.036, 0.22, 0.16, 0.008, 'yellow'),
      box(0, 0.24, z, 0.07, 0.3, 0.04, 'iron'),
    ],
    angle,
  )

// A light liaison helicopter: rounded glazed nose, engine on the back, slim tail boom.
export const helicopterColdWar = () => [
  hull(
    [
      [-2.1, 0.66, 0.96, 0.3, 0.22],
      [-1.85, 0.52, 1.1, 0.56, 0.42],
      [-1.35, 0.4, 1.14, 0.72, 0.62],
      [0.55, 0.4, 1.14, 0.74, 0.66],
      [0.95, 0.62, 1.14, 0.46, 0.4],
    ],
    'olive',
    0.14,
  ),
  hull(
    [
      [-2.04, 0.98, 1.04, 0.28, 0.24],
      [-1.62, 1.1, 1.66, 0.6, 0.38],
      [-1.15, 1.12, 1.8, 0.69, 0.5],
    ],
    'pane',
    0.14,
  ),
  hull(
    [
      [-1.15, 1.12, 1.8, 0.69, 0.5],
      [0.35, 1.12, 1.82, 0.71, 0.52],
      [1.0, 1.12, 1.62, 0.44, 0.3],
    ],
    'khaki',
    0.14,
  ),
  strut([0, -2.05, 1.0], [0, -1.62, 1.66], 0.05, 'olive'),
  strut([0, -1.62, 1.66], [0, -1.15, 1.81], 0.05, 'olive'),
  ...spread([-1, 1], (side) => [
    strut([side * 0.68, -1.15, 1.12], [side * 0.48, -1.15, 1.78], 0.07, 'olive'),
    // Sliding door, windows and handle.
    box(side * 0.74, -0.3, 0.52, 0.02, 0.9, 0.6, 'olive'),
    ...[-0.75, 0.15].map((y) => box(side * 0.753, y, 0.52, 0.008, 0.016, 0.6, 'charcoal')),
    box(side * 0.758, -0.65, 0.92, 0.02, 0.14, 0.035, 'steel'),
    ...[-0.75, -0.25, 0.25].map((y) => box(side * 0.655, y, 1.24, 0.06, 0.34, 0.34, 'pane', [0.2, 1])),
    // Side tank, intake, undercarriage struts.
    tube(side * 0.76, 0.35, 0.56, 0.15, 0.8, 'olive_dark', 'Y', 10),
    strut([side * 0.4, 0.5, 0.65], [side * 0.72, 0.5, 0.26], 0.07, 'iron'),
    box(side * 0.44, 0.15, 1.82, 0.14, 0.16, 0.12, 'charcoal'),
    // Tailplanes and national marks.
    box(side * 0.44, 2.75, 1.34, 0.62, 0.3, 0.035, 'olive'),
    box(side * 0.76, -1.15, 0.72, 0.012, 0.22, 0.22, 'red'),
  ]),
  hull(
    [
      [-0.7, 1.76, 2.06, 0.34, 0.2],
      [-0.4, 1.76, 2.14, 0.44, 0.26],
      [0.5, 1.76, 2.14, 0.44, 0.26],
      [1.2, 1.5, 1.8, 0.26, 0.16],
    ],
    'olive_dark',
    0.08,
  ),
  ...spread([-0.22, 0.22], (x) => tube(x, -0.68, 1.93, 0.1, 0.16, 'charcoal', 'Y', 8)),
  ...spread([-0.2, 0.2], (x) => tube(x, 1.15, 1.76, 0.09, 0.4, 'iron', 'Y', 8)),
  // Tail boom, fin and tail rotor.
  hull(
    [
      [0.8, 0.95, 1.55, 0.3, 0.24],
      [3.3, 1.3, 1.56, 0.11, 0.09],
    ],
    'olive',
    0.07,
  ),
  hull(
    [
      [3.0, 1.34, 1.6, 0.05, 0.04],
      [3.5, 1.5, 2.4, 0.05, 0.03],
      [3.7, 1.6, 2.4, 0.05, 0.03],
    ],
    'olive_dark',
    0.015,
  ),
  tube(0.11, 3.45, 2.0, 0.07, 0.14, 'iron', 'X', 8),
  box(0.16, 3.45, 1.45, 0.025, 0.11, 1.1, 'charcoal'),
  box(0.16, 3.45, 1.94, 0.025, 1.1, 0.11, 'charcoal'),
  strut([0, 3.1, 1.34], [0, 3.35, 0.95], 0.04, 'iron'),
  // Rotor.
  ...shift(
    [
      cyl(0, 0, 2.12, 0.09, 0.28, 'iron', 8),
      cyl(0, 0, 2.38, 0.17, 0.09, 'charcoal', 8),
      ...[20, 140, 260].flatMap((angle) => blade(angle, 2.4)),
    ],
    0,
    -0.2,
  ),
  // Wheels.
  ...spread([-1, 1], (side) => [
    tube(side * 0.76, 0.5, 0.24, 0.24, 0.15, 'tyre', 'X', 12),
    tube(side * 0.845, 0.5, 0.24, 0.1, 0.03, 'iron', 'X', 8),
    tube(side * 0.11, -1.55, 0.18, 0.18, 0.1, 'tyre', 'X', 10),
  ]),
  strut([0, -1.55, 0.2], [0, -1.55, 0.55], 0.07, 'iron'),
  tube(0, -1.55, 0.18, 0.035, 0.18, 'iron', 'X', 6),
]
