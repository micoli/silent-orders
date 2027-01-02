import { hull, lifted, type Station, strut } from '../hull.ts'
import { ball, box, type Color, cyl, lathe, oval, palette, shift, spread, tube, turned } from '../kit.ts'
import { move, type Part, rotate, type Vec3 } from '../mesh.ts'
import { roadWheels, wheels } from '../wheels.ts'

type Profile = Parameters<typeof lathe>[0]

// Lifted over the wheels at `y`, which leaves their arches open.
const arch = (y: number, top: number): Station[] =>
  [-0.45, -0.39, -0.24, 0, 0.24, 0.39, 0.45].map((ahead) => [
    y + ahead,
    Math.max(0.27, 0.33 + Math.sqrt(Math.max(0, 0.4 ** 2 - ahead ** 2))),
    top,
    0.85,
  ])

// A three-box saloon of the 1980s: long bonnet, upright grille, chrome all round.
const sedan = (paint: Color) => [
  hull(
    [
      [-1.9, 0.34, 0.76, 0.8],
      [-1.76, 0.3, 0.79, 0.84],
      ...arch(-1.2, 0.83),
      [-0.74, 0.27, 0.86, 0.85],
      [1.18, 0.27, 0.88, 0.85],
      ...arch(1.2, 0.89),
      [1.8, 0.3, 0.88, 0.84],
      [1.9, 0.36, 0.84, 0.8],
    ],
    paint,
  ),
  hull(
    [
      [-0.76, 0.84, 0.87, 0.77, 0.74],
      [-0.28, 0.84, 1.3, 0.77, 0.63],
      [0.76, 0.84, 1.3, 0.77, 0.63],
      [1.2, 0.84, 0.91, 0.77, 0.73],
    ],
    'pane',
    0.02,
  ),
  hull(
    [
      [-0.32, 1.27, 1.31, 0.65, 0.62],
      [-0.16, 1.27, 1.34, 0.66, 0.6],
      [0.64, 1.27, 1.34, 0.66, 0.6],
      [0.8, 1.27, 1.31, 0.65, 0.62],
    ],
    paint,
    0.025,
  ),
  // The raised middle of the bonnet.
  hull(
    [
      [-1.88, 0.75, 0.8, 0.32, 0.3],
      [-0.78, 0.84, 0.89, 0.46, 0.42],
    ],
    paint,
    0.02,
  ),
  ...spread([-1, 1], (side) => [
    // Pillars, then the chrome around the three side windows.
    strut([side * 0.755, -0.74, 0.85], [side * 0.635, -0.28, 1.29], 0.05, 'steel'),
    strut([side * 0.762, 0.14, 0.86], [side * 0.642, 0.14, 1.29], 0.07, paint),
    strut([side * 0.762, 0.7, 0.86], [side * 0.642, 0.66, 1.29], 0.04, 'steel'),
    strut([side * 0.755, 1.1, 0.88], [side * 0.645, 0.76, 1.29], 0.17, paint),
    box(side * 0.765, 0.14, 0.855, 0.03, 1.76, 0.03, 'steel'),
    box(side * 0.635, 0.24, 1.275, 0.03, 1.04, 0.025, 'steel'),
    // Door seams, handles, side moulding and sill.
    ...[-0.68, 0.14, 0.72].map((y) => box(side * 0.851, y, 0.34, 0.008, 0.016, 0.5, 'charcoal')),
    ...[-0.04, 0.54].map((y) => box(side * 0.86, y, 0.72, 0.02, 0.14, 0.035, 'steel')),
    box(side * 0.856, 0, 0.47, 0.012, 1.5, 0.035, 'steel'),
    box(side * 0.835, 0, 0.27, 0.06, 1.5, 0.08, 'steel'),
    box(side * 0.88, -0.6, 0.88, 0.09, 0.05, 0.04, 'charcoal'),
    box(side * 0.94, -0.6, 0.88, 0.1, 0.09, 0.11, paint),
    // Twin square headlamps in a chrome bezel, the indicator at the corner.
    box(side * 0.54, -1.9, 0.52, 0.42, 0.03, 0.17, 'steel'),
    ...[0.445, 0.635].map((x) => box(side * x, -1.922, 0.545, 0.17, 0.02, 0.12, 'white')),
    box(side * 0.775, -1.905, 0.52, 0.05, 0.035, 0.17, 'orange'),
    box(side * 0.68, 1.905, 0.5, 0.2, 0.03, 0.3, 'steel'),
    box(side * 0.68, 1.922, 0.52, 0.16, 0.02, 0.26, 'red'),
    ...[-1.2, 1.2].flatMap((y) => [
      tube(side * 0.905, y, 0.33, 0.21, 0.02, 'steel', 'X', 12),
      tube(side * 0.92, y, 0.33, 0.11, 0.02, 'iron', 'X', 12),
      tube(side * 0.93, y, 0.33, 0.07, 0.02, 'steel', 'X', 8),
    ]),
  ]),
  // The wheel wells, which would otherwise be seen through.
  ...[-1.2, 1.2].map((y) => box(0, y, 0.34, 1.3, 0.8, 0.44, 'tyre')),
  // The grille and its ornament.
  box(0, -1.905, 0.47, 0.66, 0.04, 0.29, 'steel'),
  box(0, -1.928, 0.5, 0.58, 0.012, 0.22, 'tyre'),
  ...[0.55, 0.605, 0.66].map((z) => box(0, -1.936, z, 0.58, 0.008, 0.01, 'iron')),
  box(0, -1.87, 0.8, 0.03, 0.03, 0.06, 'steel'),
  // Heavy bumpers, wrapped around the corners.
  ...[-1, 1].flatMap((end) => [
    box(0, end * 1.94, 0.31, 1.72, 0.14, 0.14, 'steel'),
    box(0, end * 2.012, 0.355, 1.6, 0.008, 0.04, 'charcoal'),
    ...spread([-0.86, 0.86], (x) => box(x, end * 1.85, 0.31, 0.06, 0.2, 0.14, 'steel')),
    box(0, end * 2.02, 0.32, 0.34, 0.008, 0.11, 'white'),
  ]),
  ...wheels(0.78, [-1.2, 1.2], 0.33),
]
// Canvas bed, long bonnet and separate mudguards.
const lorry = (paint: Color, cover: Color) => [
  box(0, 0, 0.55, 1.1, 5.4, 0.22, 'iron'),
  hull(
    [
      [-2.76, 0.76, 1.36, 0.46, 0.4],
      [-1.72, 0.76, 1.5, 0.64, 0.54],
    ],
    paint,
    0.1,
  ),
  box(0, -2.78, 0.82, 0.66, 0.04, 0.46, 'charcoal'),
  ...spread([-0.24, -0.12, 0, 0.12, 0.24], (x) => box(x, -2.805, 0.86, 0.035, 0.012, 0.38, 'iron')),
  ...[-2.5, -2.2, -1.9].map((y) => box(0, y, 1.41 + (y + 2.5) * 0.135, 0.5, 0.03, 0.02, 'charcoal')),
  ...spread([-0.82, 0.82], (x) =>
    shift(
      [
        hull(
          [
            [-2.66, 0.66, 0.74, 0.2],
            [-2.4, 0.95, 1.04, 0.2],
            [-1.62, 0.95, 1.04, 0.2],
            [-1.42, 0.7, 0.78, 0.2],
          ],
          paint,
          0.02,
        ),
      ],
      x,
      0,
    ),
  ),
  ...spread([-0.68, 0.68], (x) => [
    box(x, -2.6, 0.9, 0.06, 0.06, 0.16, 'iron'),
    tube(x, -2.64, 1.13, 0.11, 0.14, paint, 'Y', 10),
    tube(x, -2.72, 1.13, 0.085, 0.03, 'lamp', 'Y', 10),
  ]),
  box(0, -2.86, 0.6, 1.9, 0.1, 0.18, 'iron'),
  // Cab.
  hull(
    [
      [-1.74, 0.85, 1.62, 0.93],
      [-0.9, 0.85, 1.62, 0.93],
    ],
    paint,
    0.08,
  ),
  hull(
    [
      [-1.72, 1.6, 1.64, 0.88, 0.86],
      [-1.54, 1.6, 2.12, 0.88, 0.8],
      [-0.94, 1.6, 2.12, 0.88, 0.8],
    ],
    'pane',
    0.02,
  ),
  hull(
    [
      [-1.6, 2.09, 2.18, 0.84, 0.8],
      [-0.88, 2.09, 2.18, 0.84, 0.8],
    ],
    paint,
    0.04,
  ),
  box(0, -0.93, 1.6, 1.72, 0.09, 0.51, paint),
  strut([0, -1.725, 1.6], [0, -1.545, 2.1], 0.05, paint),
  ...spread([-1, 1], (side) => [
    strut([side * 0.875, -1.72, 1.6], [side * 0.8, -1.54, 2.1], 0.07, paint),
    strut([side * 0.885, -1.25, 1.6], [side * 0.81, -1.25, 2.1], 0.05, paint),
    ...[-1.64, -0.98].map((y) => box(side * 0.934, y, 0.92, 0.008, 0.016, 0.66, 'charcoal')),
    box(side * 0.945, -1.12, 1.42, 0.025, 0.14, 0.04, 'steel'),
    box(side * 0.9, -1.25, 0.62, 0.22, 0.5, 0.05, 'iron'),
    strut([side * 0.92, -1.68, 1.45], [side * 1.04, -1.74, 1.75], 0.025, 'iron'),
    box(side * 1.05, -1.74, 1.72, 0.04, 0.1, 0.24, 'charcoal'),
    tube(side * 0.72, -0.4, 0.66, 0.2, 0.62, side < 0 ? 'olive_dark' : 'iron', 'Y', 10),
    // Boards of the bed with their stakes.
    box(side * 0.98, 1.08, 1.04, 0.06, 3.46, 0.44, paint),
    box(side * 1.014, 1.08, 1.25, 0.008, 3.44, 0.012, 'charcoal'),
    ...[-0.55, 0.28, 1.1, 1.93, 2.72].map((y) => box(side * 1.022, y, 0.98, 0.03, 0.08, 0.54, 'olive_dark')),
    box(side * 0.86, 2.66, 0.45, 0.28, 0.03, 0.46, 'tyre'),
    box(side * 0.72, 2.9, 0.95, 0.2, 0.03, 0.12, 'red'),
  ]),
  box(0, 1.08, 0.93, 1.94, 3.46, 0.11, 'olive_dark'),
  box(0, -0.62, 1.03, 1.9, 0.06, 0.44, paint),
  box(0, 2.84, 1.04, 1.9, 0.07, 0.44, paint),
  box(0, 2.882, 1.25, 1.86, 0.012, 0.012, 'charcoal'),
  // The canvas over its bows.
  hull(
    [
      [-0.62, 1.46, 2.39, 0.97, 0.7],
      [2.78, 1.46, 2.39, 0.97, 0.7],
    ],
    cover,
    0.22,
  ),
  ...[-0.5, 0.3, 1.1, 1.9, 2.66].map((y) =>
    hull(
      [
        [y - 0.035, 1.47, 2.42, 0.99, 0.72],
        [y + 0.035, 1.47, 2.42, 0.99, 0.72],
      ],
      'olive',
      0.22,
    ),
  ),
  box(0, 2.785, 1.5, 1.4, 0.02, 0.66, 'tyre'),
  ...spread([-0.72, -0.24, 0.24, 0.72], (x) => box(x, 2.8, 1.48, 0.05, 0.012, 0.7, cover)),
  cyl(0.7, -0.76, 0.75, 0.06, 1.6, 'iron', 8),
  cyl(0.7, -0.76, 2.33, 0.08, 0.08, 'charcoal', 8),
  ...roadWheels(0.85, [-2, 1.1, 2.1], 0.45, 0.3, paint),
]
export const car = () => sedan('blue')
export const blackCar = () => sedan('black')
export const jeep = () => [
  box(0, 0, 0.32, 0.8, 2.8, 0.14, 'iron'),
  box(0, 0.37, 0.44, 1.4, 2.12, 0.09, 'olive_dark'),
  // Flat bonnet, slotted grille and flat mudguards.
  hull(
    [
      [-1.42, 0.5, 0.92, 0.4, 0.35],
      [-0.62, 0.5, 0.99, 0.52, 0.46],
    ],
    'olive',
  ),
  hull(
    [
      [-1.41, 0.91, 0.932, 0.012],
      [-0.64, 0.98, 1.002, 0.012],
    ],
    'charcoal',
    0,
  ),
  box(0, -1.43, 0.52, 0.7, 0.035, 0.38, 'olive'),
  ...spread([-0.15, -0.075, 0, 0.075, 0.15], (x) => box(x, -1.452, 0.57, 0.035, 0.012, 0.28, 'tyre')),
  box(0, -1.56, 0.42, 1.5, 0.1, 0.12, 'olive_dark'),
  ...spread([-1, 1], (side) => [
    tube(side * 0.27, -1.455, 0.76, 0.085, 0.04, 'steel', 'Y', 10),
    tube(side * 0.27, -1.48, 0.76, 0.06, 0.02, 'lamp', 'Y', 10),
    box(side * 0.66, -0.95, 0.82, 0.36, 0.8, 0.05, 'olive'),
    box(side * 0.66, -1.365, 0.7, 0.36, 0.05, 0.15, 'olive'),
    box(side * 0.44, -1.1, 0.92, 0.05, 0.1, 0.03, 'iron'),
    // Low tub, cut down where one steps in.
    box(side * 0.72, -0.42, 0.52, 0.065, 0.3, 0.52, 'olive'),
    box(side * 0.722, 0.08, 0.43, 0.06, 0.76, 0.2, 'olive'),
    box(side * 0.72, 0.96, 0.8, 0.065, 1.02, 0.24, 'olive'),
    box(side * 0.756, 0.96, 0.98, 0.008, 0.98, 0.014, 'charcoal'),
    box(side * 0.55, 0.95, 0.5, 0.05, 0.86, 0.32, 'olive_dark'),
    box(side * 0.63, -0.56, 1.02, 0.05, 0.05, 0.47, 'olive'),
    box(side * 0.73, 1.515, 0.86, 0.1, 0.03, 0.1, 'red'),
  ]),
  // Folding windscreen.
  box(0, -0.58, 0.5, 1.42, 0.14, 0.52, 'olive'),
  box(0, -0.56, 1.04, 1.22, 0.02, 0.4, 'pane'),
  ...[1.01, 1.43].map((z) => box(0, -0.56, z, 1.3, 0.056, 0.05, 'olive')),
  box(0, -0.56, 1.04, 0.035, 0.035, 0.4, 'olive'),
  box(0, -0.5, 0.86, 1.36, 0.06, 0.13, 'olive_dark'),
  strut([0.35, -0.49, 0.86], [0.35, -0.34, 1.06], 0.035, 'iron'),
  tube(0.35, -0.33, 1.08, 0.17, 0.03, 'tyre', 'Y', 10),
  tube(0.35, -0.31, 1.08, 0.05, 0.02, 'iron', 'Y', 8),
  ...spread([-0.35, 0.35], (x) => [
    box(x, 0.1, 0.52, 0.38, 0.38, 0.24, 'olive_dark'),
    box(x, 0.1, 0.76, 0.48, 0.46, 0.16, 'khaki'),
    box(x, 0.37, 0.9, 0.46, 0.09, 0.46, 'khaki'),
  ]),
  box(0, 1.08, 0.52, 1.0, 0.34, 0.2, 'olive_dark'),
  box(0, 1.08, 0.72, 1.06, 0.4, 0.18, 'khaki'),
  box(0, 1.34, 0.86, 1.06, 0.09, 0.3, 'khaki'),
  box(0, 1.46, 0.46, 1.5, 0.08, 0.56, 'olive'),
  tube(0, 1.6, 0.85, 0.33, 0.18, 'tyre', 'Y', 12),
  tube(0, 1.7, 0.85, 0.18, 0.04, 'olive', 'Y', 10),
  box(0.53, 1.57, 0.55, 0.26, 0.14, 0.34, 'olive_dark'),
  box(0.58, 1.57, 0.89, 0.07, 0.06, 0.05, 'steel'),
  // Shovel strapped along the side.
  tube(0.775, 0.1, 0.6, 0.022, 0.85, 'wood', 'Y', 6),
  box(0.775, -0.43, 0.52, 0.03, 0.22, 0.17, 'iron'),
  ...roadWheels(0.72, [-0.95, 0.95], 0.38, 0.24, 'olive'),
]
export const truck = () => lorry('olive', 'khaki')
export const van = () => [
  hull(
    [
      [-2.32, 0.45, 0.94, 0.84],
      [-2.2, 0.34, 1.04, 0.91],
      ...lifted(-1.5, 0.38, 0.33, 1.12, 0.92),
      ...lifted(1.4, 0.38, 0.33, 1.12, 0.92),
      [2.22, 0.34, 1.12, 0.92],
      [2.31, 0.42, 1.12, 0.89],
    ],
    'white',
  ),
  hull(
    [
      [-2.04, 1.1, 1.15, 0.87, 0.86],
      [-1.62, 1.1, 1.86, 0.87, 0.8],
      [-0.84, 1.1, 1.9, 0.87, 0.8],
    ],
    'pane',
    0.02,
  ),
  hull(
    [
      [-1.68, 1.83, 1.93, 0.84, 0.8],
      [-0.84, 1.85, 2.02, 0.87, 0.82],
    ],
    'white',
    0.05,
  ),
  // The closed load space with the ribs of its roof.
  hull(
    [
      [-0.86, 1.09, 2.05, 0.915, 0.85],
      [-0.72, 1.09, 2.1, 0.92, 0.86],
      [2.2, 1.09, 2.1, 0.92, 0.86],
      [2.32, 1.09, 2.06, 0.9, 0.84],
    ],
    'white',
    0.1,
  ),
  ...[-0.4, 0.15, 0.7, 1.25, 1.8].map((y) => box(0, y, 2.095, 1.4, 0.1, 0.025, 'steel')),
  strut([0, -2.045, 1.12], [0, -1.625, 1.85], 0.035, 'charcoal'),
  ...spread([-1, 1], (side) => [
    strut([side * 0.865, -2.03, 1.12], [side * 0.8, -1.62, 1.86], 0.07, 'white'),
    strut([side * 0.875, -1.3, 1.1], [side * 0.81, -1.3, 1.88], 0.04, 'charcoal'),
    box(side * 0.924, 0, 0.9, 0.012, 4.4, 0.09, 'navy'),
    ...[-2.02, -0.86].map((y) => box(side * 0.922, y, 1.0, 0.008, 0.016, 0.12, 'charcoal')),
    box(side * 0.922, -0.86, 0.42, 0.008, 0.016, 0.46, 'charcoal'),
    box(side * 0.93, -1.02, 1.02, 0.025, 0.14, 0.035, 'charcoal'),
    box(side * 0.98, -1.95, 1.2, 0.12, 0.04, 0.03, 'charcoal'),
    box(side * 1.05, -1.95, 1.12, 0.06, 0.1, 0.24, 'charcoal'),
    box(side * 0.6, -2.325, 0.68, 0.3, 0.03, 0.16, 'lamp'),
    box(side * 0.82, -2.31, 0.68, 0.09, 0.04, 0.16, 'orange'),
    box(side * 0.78, 2.325, 0.66, 0.14, 0.03, 0.36, 'red'),
    box(side * 0.42, 2.328, 1.35, 0.52, 0.02, 0.45, 'pane'),
    ...[0.75, 1.75].map((z) => box(side * 0.86, 2.33, z, 0.05, 0.025, 0.14, 'iron')),
    box(side * 0.09, 2.34, 1.05, 0.04, 0.03, 0.14, 'charcoal'),
  ]),
  // Sliding door on the kerb side.
  ...[-0.6, 0.55].map((y) => box(-0.923, y, 1.12, 0.008, 0.016, 0.78, 'charcoal')),
  box(-0.927, 0.55, 1.5, 0.016, 1.7, 0.035, 'iron'),
  box(-0.93, -0.46, 1.25, 0.025, 0.06, 0.16, 'charcoal'),
  box(0, 2.322, 0.5, 0.012, 0.008, 1.45, 'charcoal'),
  box(0, -2.325, 0.62, 0.78, 0.03, 0.26, 'charcoal'),
  ...[0.67, 0.74, 0.81].map((z) => box(0, -2.345, z, 0.72, 0.01, 0.025, 'iron')),
  ...[-2.33, 2.33].map((y) => box(0, y, 0.38, 1.84, 0.1, 0.18, 'charcoal')),
  ...[-1.5, 1.4].map((y) => box(0, y, 0.36, 1.36, 0.88, 0.5, 'tyre')),
  ...roadWheels(0.82, [-1.5, 1.4], 0.38, 0.24, 'steel'),
]
export const armoured = () => [
  hull(
    [
      [-2.36, 0.74, 0.98, 0.68],
      [-1.9, 0.46, 1.0, 0.82],
      [2.2, 0.46, 1.0, 0.82],
      [2.36, 0.72, 1.0, 0.78],
    ],
    'field_grey',
    0.08,
  ),
  hull(
    [
      [-2.4, 0.95, 1.02, 0.8, 0.76],
      [-1.2, 0.95, 1.58, 1.1, 0.86],
      [2.1, 0.95, 1.58, 1.1, 0.86],
      [2.38, 0.95, 1.48, 1.05, 0.84],
    ],
    'field_grey',
    0.07,
  ),
  // Turret with its gun, hatch and sights.
  cyl(0, 0.35, 1.57, 0.68, 0.07, 'iron', 10),
  cyl(0, 0.35, 1.63, 0.62, 0.32, 'field_grey', 8, 0.46),
  box(0, -0.18, 1.67, 0.34, 0.2, 0.2, 'iron'),
  tube(0, -0.9, 1.77, 0.045, 1.3, 'charcoal', 'Y', 8),
  tube(0, -1.55, 1.77, 0.07, 0.18, 'charcoal', 'Y', 8),
  cyl(0.18, 0.5, 1.94, 0.2, 0.06, 'iron', 10),
  box(-0.22, 0.18, 1.93, 0.14, 0.18, 0.11, 'charcoal'),
  box(-0.22, 0.084, 1.96, 0.1, 0.012, 0.05, 'pane'),
  cyl(-0.28, 0.62, 1.9, 0.012, 0.7, 'charcoal', 6),
  ...spread([-1, 1], (side) => [
    // Vision blocks, lamps and their guards on the glacis.
    box(side * 0.36, -1.32, 1.5, 0.32, 0.12, 0.09, 'iron'),
    box(side * 0.36, -1.385, 1.52, 0.26, 0.012, 0.045, 'pane'),
    box(side * 0.58, -2.24, 1.02, 0.16, 0.08, 0.13, 'iron'),
    box(side * 0.58, -2.29, 1.045, 0.11, 0.025, 0.08, 'lamp'),
    box(side * 0.45, -0.75, 1.575, 0.46, 0.5, 0.045, 'field_grey'),
    box(side * 0.45, -0.52, 1.61, 0.2, 0.05, 0.03, 'charcoal'),
    // Stowage, side doors and handles.
    box(side * 0.74, 1.55, 1.56, 0.2, 0.86, 0.14, 'olive_dark'),
    ...[1.28, 1.82].map((y) => box(side * 0.74, y, 1.7, 0.22, 0.04, 0.016, 'charcoal')),
    ...[-1.15, 0, 1.15].map((y) => box(side * 0.985, y, 1.08, 0.04, 0.016, 0.34, 'charcoal')),
    box(side * 1.105, 0, 1.015, 0.02, 3.4, 0.035, 'iron'),
    ...[0, 1, 2].map((i) => tube(side * (0.62 - i * 0.02), -0.02 + i * 0.16, 1.84, 0.045, 0.16, 'charcoal', 'Y', 6)),
    box(side * 0.62, 2.39, 1.2, 0.18, 0.03, 0.12, 'red'),
  ]),
  ...[1.25, 1.4, 1.55, 1.7, 1.85].map((y) => box(0, y, 1.575, 0.86, 0.07, 0.025, 'charcoal')),
  box(0, 2.375, 1.0, 0.8, 0.03, 0.42, 'iron'),
  box(0.22, 2.4, 1.16, 0.06, 0.025, 0.12, 'steel'),
  ...roadWheels(0.98, [-1.7, -0.6, 0.6, 1.7], 0.46, 0.3, 'field_grey'),
]
export const tank = () => [
  ...spread([-1, 1], (side) => [
    ...shift(
      [
        hull(
          [
            [-2.55, 0.42, 0.64, 0.27],
            [-2.1, 0.02, 0.84, 0.27],
            [2.1, 0.02, 0.84, 0.27],
            [2.55, 0.42, 0.68, 0.27],
          ],
          'tyre',
        ),
      ],
      side * 1.1,
      0,
    ),
    ...[-1.75, -0.9, 0, 0.9, 1.75].flatMap((y) => [
      tube(side * 1.385, y, 0.37, 0.33, 0.04, 'iron', 'X', 12),
      tube(side * 1.41, y, 0.37, 0.1, 0.04, 'olive_dark', 'X', 8),
    ]),
    ...[-2.24, 2.24].map((y) => tube(side * 1.383, y, 0.5, 0.2, 0.04, 'iron', 'X', 8)),
    // Mudguards, skirt plates and stowage bins.
    box(side * 1.12, 0, 0.86, 0.54, 5.0, 0.05, 'olive'),
    ...[-1.72, -0.57, 0.58, 1.73].map((y) => box(side * 1.41, y, 0.62, 0.035, 1.12, 0.28, 'olive')),
    box(side * 1.1, -1.5, 0.9, 0.36, 0.7, 0.14, 'olive_dark'),
    box(side * 1.1, 1.75, 0.9, 0.36, 0.9, 0.2, 'olive_dark'),
    box(side * 0.62, -2.12, 0.96, 0.14, 0.1, 0.12, 'olive_dark'),
    box(side * 0.62, -2.18, 0.99, 0.09, 0.025, 0.07, 'lamp'),
    box(side * 0.6, 2.51, 0.85, 0.16, 0.03, 0.1, 'red'),
    ...[0, 1, 2].map((i) => tube(side * (0.92 + i * 0.015), -0.05 + i * 0.18, 1.66, 0.05, 0.18, 'charcoal', 'Y', 6)),
  ]),
  hull(
    [
      [-2.5, 0.55, 0.74, 0.84],
      [-1.65, 0.38, 1.22, 0.84],
      [2.3, 0.38, 1.22, 0.84],
      [2.5, 0.6, 1.14, 0.84],
    ],
    'olive',
    0.08,
  ),
  box(0, -1.78, 1.13, 0.5, 0.16, 0.08, 'olive_dark'),
  box(0, -1.875, 1.12, 0.36, 0.03, 0.05, 'pane'),
  // Engine deck and exhausts.
  ...[1.75, 1.89, 2.03, 2.17].map((y) => box(0, y, 1.215, 1.3, 0.07, 0.025, 'charcoal')),
  ...spread([-0.5, 0.5], (x) => tube(x, 2.52, 0.9, 0.1, 0.14, 'charcoal', 'Y', 8)),
  // A low faceted turret with its long gun.
  cyl(0, 0.35, 1.2, 0.86, 0.08, 'olive_dark', 12),
  hull(
    [
      [-0.75, 1.27, 1.66, 0.5, 0.38],
      [-0.15, 1.27, 1.88, 1.02, 0.74],
      [1.15, 1.27, 1.88, 0.96, 0.72],
      [1.65, 1.38, 1.82, 0.72, 0.58],
    ],
    'olive',
    0.1,
  ),
  box(0, -0.8, 1.35, 0.56, 0.22, 0.3, 'olive_dark'),
  tube(0, -2.05, 1.52, 0.08, 2.5, 'olive', 'Y', 8),
  tube(0, -2.0, 1.52, 0.115, 0.5, 'olive_dark', 'Y', 8),
  tube(0, -3.3, 1.52, 0.11, 0.24, 'olive_dark', 'Y', 8),
  cyl(0.38, 0.55, 1.86, 0.29, 0.13, 'olive_dark', 10),
  cyl(0.38, 0.55, 1.98, 0.22, 0.05, 'olive', 10),
  box(0.38, 0.55, 2.02, 0.16, 0.035, 0.03, 'charcoal'),
  box(-0.4, 0.55, 1.87, 0.46, 0.5, 0.045, 'olive_dark'),
  box(-0.36, -0.02, 1.86, 0.18, 0.2, 0.12, 'charcoal'),
  box(-0.36, -0.126, 1.9, 0.13, 0.012, 0.05, 'pane'),
  // Rack on the back of the turret.
  ...[1.66, 1.93].map((y) => box(0, y, 1.6, 1.3, 0.035, 0.035, 'iron')),
  ...spread([-0.63, -0.21, 0.21, 0.63], (x) => box(x, 1.8, 1.565, 0.035, 0.3, 0.035, 'iron')),
  tube(0.2, 1.8, 1.69, 0.1, 0.8, 'khaki', 'X', 8),
  cyl(-0.65, 1.3, 1.8, 0.012, 0.8, 'charcoal', 6),
]
export const forklift = () =>
  shift(
    [
      hull(
        [
          [-0.3, 0.2, 0.72, 0.34],
          [0.76, 0.2, 0.72, 0.34],
        ],
        'yellow',
      ),
      // Counterweight.
      hull(
        [
          [0.68, 0.53, 1.06, 0.5, 0.46],
          [1.02, 0.5, 1.1, 0.52, 0.46],
          [1.15, 0.28, 0.98, 0.46, 0.4],
        ],
        'yellow',
        0.1,
      ),
      box(0, 1.09, 0.22, 0.66, 0.1, 0.32, 'charcoal'),
      ...[0.66, 0.74, 0.82].map((z) => box(0, 1.15, z, 0.46, 0.012, 0.03, 'charcoal')),
      ...spread([-1, 1], (side) => [
        box(side * 0.45, -0.15, 0.6, 0.24, 0.66, 0.06, 'charcoal'),
        box(side * 0.41, 0.35, 0.3, 0.14, 0.32, 0.05, 'iron'),
        box(side * 0.36, 1.14, 0.88, 0.1, 0.03, 0.08, 'red'),
        // Overhead guard.
        strut([side * 0.43, -0.25, 0.65], [side * 0.43, -0.18, 1.94], 0.055, 'charcoal'),
        strut([side * 0.43, 0.8, 1.05], [side * 0.43, 0.72, 1.94], 0.055, 'charcoal'),
        box(side * 0.43, 0.27, 1.93, 0.065, 1.02, 0.055, 'charcoal'),
        box(side * 0.36, -0.235, 1.72, 0.09, 0.05, 0.08, 'lamp'),
        // Mast, lift cylinders and forks.
        box(side * 0.31, -0.46, 0.08, 0.08, 0.1, 1.87, 'iron'),
        cyl(side * 0.2, -0.43, 0.2, 0.035, 1.2, 'steel', 8),
        box(side * 0.22, -0.6, 0.06, 0.12, 0.05, 0.66, 'charcoal'),
        box(side * 0.22, -0.98, 0.06, 0.12, 0.76, 0.045, 'charcoal'),
      ]),
      ...[-0.22, 0.02, 0.26, 0.5, 0.74].map((y) => box(0, y, 1.945, 0.84, 0.05, 0.03, 'charcoal')),
      ...[0.3, 1.1, 1.86].map((z) => box(0, -0.47, z, 0.56, 0.05, 0.07, 'iron')),
      ...[0.3, 0.68].map((z) => box(0, -0.55, z, 0.72, 0.04, 0.07, 'iron')),
      ...spread([-0.34, -0.11, 0.11, 0.34], (x) => box(x, -0.55, 0.7, 0.035, 0.03, 0.5, 'iron')),
      box(0, -0.55, 1.2, 0.72, 0.04, 0.05, 'iron'),
      // Dashboard, wheel, levers and seat.
      box(0, -0.18, 0.7, 0.62, 0.2, 0.28, 'yellow'),
      box(0, -0.075, 0.9, 0.3, 0.012, 0.06, 'charcoal'),
      strut([0, -0.08, 0.92], [0, 0.04, 1.14], 0.04, 'charcoal'),
      cyl(0, 0.05, 1.13, 0.15, 0.03, 'tyre', 10),
      ...[0.18, 0.26].map((x) => strut([x, -0.06, 0.96], [x, 0, 1.18], 0.022, 'iron')),
      box(0, 0.44, 0.72, 0.4, 0.4, 0.14, 'iron'),
      box(0, 0.44, 0.86, 0.46, 0.42, 0.1, 'tyre'),
      box(0, 0.65, 0.94, 0.44, 0.09, 0.4, 'tyre'),
      cyl(0.3, 0.68, 1.975, 0.07, 0.09, 'orange', 8),
      ...spread([-1, 1], (side) => [
        tube(side * 0.45, -0.15, 0.27, 0.27, 0.19, 'tyre', 'X', 12),
        tube(side * 0.55, -0.15, 0.27, 0.15, 0.02, 'yellow', 'X', 10),
        tube(side * 0.565, -0.15, 0.27, 0.06, 0.03, 'iron', 'X', 8),
        tube(side * 0.45, 0.85, 0.22, 0.22, 0.18, 'tyre', 'X', 12),
        tube(side * 0.545, 0.85, 0.22, 0.12, 0.02, 'yellow', 'X', 10),
        tube(side * 0.56, 0.85, 0.22, 0.05, 0.03, 'iron', 'X', 8),
      ]),
    ],
    0,
    0.15,
  )
// A flat plate cut to an outline seen from above, such as a wing.
const slab = (points: readonly (readonly [number, number])[], z: number, thick: number, color: Color): Part => {
  const area = points.reduce((sum, [x, y], i) => {
    const [nx, ny] = points[(i + 1) % points.length]!
    return sum + x * ny - nx * y
  }, 0)
  const outline = area > 0 ? points : [...points].reverse()
  const n = outline.length
  const around = Array.from({ length: n }, (_, i) => i)
  return {
    vertices: [z, z + thick].flatMap((height) => outline.map(([x, y]): Vec3 => [x, y, height])),
    faces: [...around.map((i) => [i, (i + 1) % n, n + ((i + 1) % n), n + i]), [...around].reverse(), around.map((i) => n + i)],
    color: palette.index(color),
  }
}

// The same standing upright, its outline given as (y, z).
const fin = (points: readonly (readonly [number, number])[], x: number, thick: number, color: Color): Part => {
  const flat = slab(points, x - thick / 2, thick, color)
  return { ...flat, vertices: flat.vertices.map(([y, z, across]): Vec3 => [across, y, z]) }
}

// A level bar through points ordered front to back, such as a gunwale.
const sweep = (points: readonly Vec3[], width: number, height: number, color: Color): Part => {
  const vertices = points.flatMap(([x, y, z]): Vec3[] => [
    [x - width / 2, y, z],
    [x + width / 2, y, z],
    [x + width / 2, y, z + height],
    [x - width / 2, y, z + height],
  ])
  const around = [0, 1, 2, 3]
  const last = (points.length - 1) * 4
  const sides = points
    .slice(1)
    .flatMap((_, k) => around.map((i) => [k * 4 + i, k * 4 + 4 + i, k * 4 + 4 + ((i + 1) % 4), k * 4 + ((i + 1) % 4)]))
  return { vertices, faces: [...sides, around, around.map((i) => last + i).reverse()], color: palette.index(color) }
}

// Steel wheels on a track along Y.
const railWheels = (x: number, ys: readonly number[], r: number) =>
  spread([-1, 1], (side) =>
    ys.flatMap((y) => [
      tube(side * x, y, r, r, 0.12, 'iron', 'X', 10),
      tube(side * (x + 0.067), y, r, r * 0.72, 0.02, 'charcoal', 'X', 8),
      tube(side * (x + 0.085), y, r, r * 0.24, 0.05, 'steel', 'X', 6),
    ]),
  )

// Buffers and coupling at the end of a carriage, `end` being the way they stick out.
const buffers = (y: number, z: number, end: number): Part[] => [
  ...spread([-0.65, 0.65], (x) => [
    tube(x, y + end * 0.08, z, 0.05, 0.16, 'iron', 'Y', 6),
    tube(x, y + end * 0.17, z, 0.13, 0.04, 'steel', 'Y', 8),
  ]),
  box(0, y + end * 0.08, z - 0.06, 0.12, 0.18, 0.09, 'charcoal'),
]

// A covered goods wagon of `length` centred on `at`, its sliding doors on both sides.
const goodsWagon = (at: number, length: number, paint: Color, roof: Color, isLight = false): Part[] => {
  const half = length / 2
  const r = 0.4
  const battens = (isLight ? [-1, -0.65, 0.65, 1] : [-1, -0.8, -0.6, 0.6, 0.8, 1]).map((share) => share * (half - 0.08))
  const axles = [-1, 1].flatMap((end) => (isLight ? [end * (half - 0.75)] : [end * (half - 1.4 * r - 0.9), end * (half - 0.4)]))
  return shift(
    [
      box(0, 0, 0.74, 1.9, length, 0.2, 'iron'),
      box(0, 0, 0.94, 1.98, length - 0.06, 1.64, paint),
      hull(
        [
          [-half + 0.01, 2.56, 2.86, 1.07, 0.62],
          [half - 0.01, 2.56, 2.86, 1.07, 0.62],
        ],
        roof,
        0.1,
      ),
      box(0, 0, 2.85, 0.5, length - 0.3, 0.05, 'charcoal'),
      ...(isLight ? [-0.5, 0, 0.5] : [-0.75, -0.45, -0.15, 0.15, 0.45, 0.75]).map((share) =>
        box(0, share * half, 2.847, 1.24, 0.06, 0.03, 'iron'),
      ),
      ...spread([-1, 1], (side) => [
        ...battens.map((y) => box(side * 1.005, y, 0.94, 0.04, 0.09, 1.62, 'iron')),
        ...(isLight ? [1.74] : [1.34, 1.74, 2.14]).map((z) => box(side * 0.994, 0, z, 0.008, length - 0.1, 0.014, 'charcoal')),
        // The door on its rail, braced, with its hasp.
        box(side * 1.02, 0, 0.98, 0.05, 1.7, 1.5, paint),
        ...[-0.82, 0, 0.82].map((y) => box(side * 1.05, y, 0.98, 0.025, 0.08, 1.5, 'iron')),
        ...[-1, 1].map((way) => strut([side * 1.055, way * 0.76, 1.02], [side * 1.055, way * 0.08, 2.42], 0.035, 'iron')),
        box(side * 1.05, 0.25, 2.5, 0.06, 2.4, 0.06, 'charcoal'),
        box(side * 1.07, 0.13, 1.6, 0.03, 0.08, 0.2, 'steel'),
        ...[-0.62, 0.62].map((share) => box(side * 0.93, share * half, 0.5, 0.08, 1.15, 0.2, 'charcoal')),
        // Steps under the door.
        box(side * 1.04, 0, 0.55, 0.16, 0.8, 0.04, 'iron'),
        ...(isLight ? [] : [-0.34, 0.34].map((y) => box(side * 0.99, y, 0.56, 0.03, 0.04, 0.2, 'iron'))),
      ]),
      ...[-1, 1].flatMap((end) => [
        ...buffers(end * half, 0.84, end),
        ...spread([-0.55, 0, 0.55], (x) => box(x, end * (half - 0.015), 0.96, 0.08, 0.04, 1.6, 'iron')),
      ]),
      ...railWheels(0.75, axles, r),
    ],
    0,
    at,
  )
}

export const wagon = () => turned(goodsWagon(0, 6.72, 'wood_dark', 'iron'), 90)

// A diesel shunter: long hood, walkways with their railings, full-width cab at the back.
export const locomotive = () =>
  turned(
    [
      box(0, 0, 0.74, 2.1, 6.7, 0.26, 'charcoal'),
      ...[-1, 1].flatMap((end) => [box(0, end * 3.37, 0.68, 2.2, 0.1, 0.36, 'red'), ...buffers(end * 3.4, 0.86, end)]),
      // Hood with its doors, louvres and roof fans.
      hull(
        [
          [-3.05, 1.0, 2.38, 0.68, 0.66],
          [-2.94, 1.0, 2.5, 0.75, 0.72],
          [1.5, 1.0, 2.5, 0.75, 0.72],
        ],
        'green',
        0.14,
      ),
      ...spread([-1, 1], (side) => [
        ...[-2.35, -1.6, -0.85, -0.1, 0.65].map((y) => box(side * 0.75, y, 1.08, 0.012, 0.02, 1.18, 'charcoal')),
        ...[-1.98, -1.23].flatMap((y) => [1.75, 1.87, 1.99, 2.11].map((z) => box(side * 0.755, y, z, 0.016, 0.52, 0.04, 'charcoal'))),
        ...[-2.1, -0.65, 0.05, 0.8].map((y) => box(side * 0.765, y, 1.55, 0.025, 0.05, 0.14, 'steel')),
        // Railings of the walkway.
        ...[-3.22, -2.1, -0.9, 0.3, 1.4].map((y) => box(side * 1.01, y, 1.0, 0.04, 0.04, 0.82, 'cream')),
        box(side * 1.01, -0.91, 1.8, 0.045, 4.68, 0.045, 'cream'),
        // Fuel tank, steps and grab rails.
        box(side * 0.98, 2.95, 0.4, 0.22, 0.4, 0.04, 'iron'),
        box(side * 0.98, -2.95, 0.4, 0.22, 0.4, 0.04, 'iron'),
        ...[-2.95, 2.95].map((y) => box(side * 0.92, y, 0.42, 0.04, 0.36, 0.34, 'charcoal')),
      ]),
      ...[-2.25, -1.35].flatMap((y) => [cyl(0, y, 2.49, 0.4, 0.06, 'iron', 12), cyl(0, y, 2.54, 0.3, 0.025, 'tyre', 10)]),
      cyl(0, -0.4, 2.49, 0.17, 0.4, 'iron', 8),
      cyl(0, -0.4, 2.88, 0.2, 0.06, 'charcoal', 8),
      box(0, 0.55, 2.49, 0.9, 0.9, 0.06, 'iron'),
      tube(0, 1.1, 2.6, 0.09, 0.5, 'steel', 'X', 8),
      box(0, -3.06, 1.06, 1.2, 0.03, 1.0, 'red'),
      ...[1.2, 1.34, 1.48].map((z) => box(0, -3.08, z, 0.8, 0.02, 0.06, 'charcoal')),
      ...spread([-0.42, 0.42], (x) => [
        tube(x, -3.08, 1.82, 0.13, 0.05, 'steel', 'Y', 10),
        tube(x, -3.11, 1.82, 0.09, 0.03, 'lamp', 'Y', 10),
      ]),
      // Cab.
      box(0, 2.4, 1.0, 2.06, 1.86, 1.1, 'green'),
      box(0, 2.4, 2.1, 1.96, 1.76, 0.7, 'pane'),
      ...spread([-1, 1], (side) => [
        ...[1.54, 2.4, 3.26].map((y) => box(side * 0.99, y, 2.08, 0.08, 0.1, 0.74, 'green')),
        box(side * 1.036, 2.85, 1.02, 0.008, 0.016, 1.06, 'charcoal'),
        box(side * 1.036, 1.98, 1.02, 0.008, 0.016, 1.06, 'charcoal'),
        box(side * 1.05, 2.15, 1.6, 0.03, 0.14, 0.04, 'steel'),
        box(side * 1.035, 2.4, 1.28, 0.012, 1.84, 0.1, 'cream'),
        ...[-1, 1].map((end) => box(side * 0.35, 2.4 + end * 0.89, 2.08, 0.08, 0.06, 0.74, 'green')),
        box(side * 0.65, 3.35, 1.3, 0.14, 0.04, 0.12, 'red'),
      ]),
      hull(
        [
          [1.34, 2.78, 3.0, 1.1, 0.8],
          [3.45, 2.78, 3.0, 1.1, 0.8],
        ],
        'charcoal',
        0.08,
      ),
      box(0, 2.4, 2.99, 0.8, 1.0, 0.06, 'iron'),
      tube(0.35, 1.5, 3.04, 0.07, 0.3, 'steel', 'Y', 8),
      // Bogies and the tank between them.
      box(0, 0, 0.3, 1.5, 1.4, 0.45, 'iron'),
      ...[-0.4, 0.4].map((y) => box(0, y, 0.28, 1.54, 0.07, 0.48, 'charcoal')),
      ...spread([-1, 1], (side) =>
        [-2.1, 2.1].flatMap((y) => [
          box(side * 0.92, y, 0.42, 0.08, 1.9, 0.18, 'charcoal'),
          ...[-0.6, 0.6].map((ahead) => box(side * 0.975, y + ahead, 0.36, 0.05, 0.22, 0.22, 'iron')),
        ]),
      ),
      ...railWheels(0.75, [-2.7, -1.5, 1.5, 2.7], 0.42),
    ],
    90,
  )

// An open launch: pointed bow, gunwales all round, a wheelhouse aft.
export const boat = () => [
  hull(
    [
      [-2.2, 0.42, 0.66, 0.04, 0.05],
      [-1.7, 0.12, 0.62, 0.26, 0.48],
      [-0.9, 0, 0.58, 0.5, 0.74],
      [0.9, 0, 0.56, 0.58, 0.84],
      [2.16, 0.12, 0.58, 0.46, 0.72],
    ],
    'wood',
    0.14,
  ),
  ...spread([-1, 1], (side) => [
    sweep(
      [
        [side * 0.04, -2.2, 0.64],
        [side * 0.44, -1.7, 0.6],
        [side * 0.69, -0.9, 0.56],
        [side * 0.79, 0.9, 0.54],
        [side * 0.67, 2.16, 0.56],
      ],
      0.08,
      0.14,
      'wood_dark',
    ),
    sweep(
      [
        [side * 0.4, -1.5, 0.34],
        [side * 0.64, -0.9, 0.32],
        [side * 0.73, 0.9, 0.31],
        [side * 0.63, 2.1, 0.33],
      ],
      0.04,
      0.06,
      'cream',
    ),
    // Fenders hung over the side.
    ...[-0.5, 1.6].map((y) => tube(side * 0.82, y, 0.4, 0.08, 0.4, 'tyre', 'Y', 8)),
  ]),
  box(0, 2.16, 0.56, 1.34, 0.08, 0.14, 'wood_dark'),
  // Planked foredeck with its cleat, and the floor boards.
  slab([[0, -2.12], [0.46, -1.58], [0.58, -1.25], [-0.58, -1.25], [-0.46, -1.58]], 0.56, 0.11, 'wood_light'), // biome-ignore format: outline
  ...[-0.2, 0, 0.2].map((x) => box(x, -1.52, 0.668, 0.012, 0.5, 0.008, 'charcoal')),
  box(0, -1.75, 0.66, 0.06, 0.16, 0.06, 'iron'),
  ...[-0.4, -0.2, 0, 0.2, 0.4].map((x) => box(x, 0.45, 0.556, 0.012, 3.1, 0.02, 'wood_dark')),
  ...[-0.9, -0.3].flatMap((y) => [
    box(0, y, 0.72, 1.38, 0.24, 0.07, 'wood_light'),
    ...spread([-0.5, 0.5], (x) => box(x, y, 0.55, 0.08, 0.16, 0.18, 'wood_dark')),
  ]),
  // Wheelhouse, glazed on all sides.
  box(0, 0.8, 0.56, 1.14, 1.2, 0.52, 'white'),
  box(0, 0.8, 1.08, 1.04, 1.1, 0.44, 'pane'),
  ...spread([-0.52, 0.52], (x) => [0.27, 0.8, 1.33].map((y) => box(x, y, 1.06, 0.07, 0.07, 0.48, 'white'))),
  box(0, 0.25, 1.06, 0.05, 0.05, 0.48, 'white'),
  hull(
    [
      [0.1, 1.51, 1.62, 0.64, 0.54],
      [1.46, 1.51, 1.62, 0.64, 0.54],
    ],
    'white',
    0.04,
  ),
  box(0, 0.9, 1.61, 0.5, 0.6, 0.04, 'steel'),
  cyl(0.3, 0.4, 1.61, 0.04, 0.12, 'lamp', 8),
  cyl(-0.35, 1.25, 1.6, 0.012, 0.55, 'charcoal', 6),
  box(0, 1.41, 0.58, 0.44, 0.02, 0.46, 'wood_dark'),
  // Engine hatch and the outboard.
  box(0, 1.76, 0.56, 0.7, 0.44, 0.18, 'wood_dark'),
  ...[1.68, 1.84].map((y) => box(0, y, 0.74, 0.5, 0.05, 0.02, 'iron')),
  box(0, 2.18, 0.55, 0.28, 0.2, 0.34, 'charcoal', [0.8, 0.8]),
  box(0, 2.21, 0.12, 0.09, 0.09, 0.44, 'iron'),
]

// A light utility helicopter: glazed nose, tapered boom, skids and four blades.
export const helicopter = () => [
  hull(
    [
      [-1.95, 0.78, 1.06, 0.22],
      [-1.62, 0.56, 1.18, 0.56],
      [-0.9, 0.44, 1.22, 0.76],
      [0.4, 0.44, 1.22, 0.76],
      [0.9, 0.74, 1.22, 0.5],
    ],
    'navy',
    0.18,
  ),
  hull(
    [
      [-1.9, 1.02, 1.1, 0.2, 0.16],
      [-1.2, 1.17, 1.74, 0.64, 0.44],
      [-0.55, 1.18, 1.82, 0.68, 0.48],
    ],
    'pane',
    0.08,
  ),
  hull(
    [
      [-0.6, 1.16, 1.86, 0.74, 0.52],
      [0.4, 1.16, 1.86, 0.74, 0.52],
      [1.0, 1.08, 1.6, 0.36, 0.26],
    ],
    'navy',
    0.12,
  ),
  strut([0, -1.9, 1.08], [0, -1.22, 1.72], 0.045, 'navy'),
  ...spread([-1, 1], (side) => [
    strut([side * 0.2, -1.9, 1.08], [side * 0.46, -1.2, 1.74], 0.05, 'navy'),
    // Sliding door: window, seams, handle and the stripe below.
    strut([side * 0.69, 0.05, 1.28], [side * 0.53, 0.05, 1.74], 0.34, 'pane'),
    ...[-0.55, 0.5].map((y) => box(side * 0.762, y, 0.62, 0.008, 0.016, 0.58, 'charcoal')),
    box(side * 0.77, -0.4, 0.98, 0.025, 0.14, 0.035, 'steel'),
    box(side * 0.765, -0.25, 0.76, 0.012, 1.3, 0.08, 'white'),
    // Skids and their struts.
    tube(side * 0.75, -0.5, 0.06, 0.05, 2.5, 'steel', 'Y', 8),
    strut([side * 0.75, -1.75, 0.06], [side * 0.75, -1.98, 0.22], 0.06, 'steel'),
    ...[-1.2, 0.2].map((y) => strut([side * 0.75, y, 0.07], [side * 0.5, y, 0.5], 0.07, 'iron')),
    box(side * 0.76, -0.9, 0.3, 0.16, 0.5, 0.04, 'iron'),
    // Engine intakes and stabilisers.
    box(side * 0.34, -0.3, 1.86, 0.1, 0.32, 0.12, 'tyre'),
    slab([[side * 0.1, 2.35], [side * 0.7, 2.5], [side * 0.7, 2.72], [side * 0.1, 2.75]], 1.32, 0.04, 'navy'), // biome-ignore format: outline
    fin([[2.44, 1.18], [2.72, 1.18], [2.8, 1.52], [2.6, 1.52]], side * 0.71, 0.03, 'white'), // biome-ignore format: outline
  ]),
  // Engine cowling and exhaust.
  hull(
    [
      [-0.5, 1.83, 1.98, 0.3, 0.22],
      [0.2, 1.83, 2.02, 0.36, 0.26],
      [0.85, 1.6, 1.86, 0.24, 0.16],
    ],
    'iron',
    0.06,
  ),
  tube(0, 0.9, 1.74, 0.12, 0.2, 'charcoal', 'Y', 8),
  // Tail boom, fin and tail rotor.
  hull(
    [
      [0.8, 1.06, 1.52, 0.25],
      [3.35, 1.3, 1.52, 0.08],
    ],
    'navy',
    0.08,
  ),
  ...[1.6, 2.1].map((y) => box(0, y, 1.5, 0.1, 0.016, 0.03, 'charcoal')),
  fin([[3.0, 1.38], [3.35, 1.34], [3.62, 2.25], [3.38, 2.27]], 0, 0.07, 'navy'), // biome-ignore format: outline
  fin([[3.15, 1.32], [3.38, 1.32], [3.48, 0.92], [3.34, 0.92]], 0, 0.06, 'navy'), // biome-ignore format: outline
  tube(0.11, 3.3, 1.48, 0.07, 0.14, 'iron', 'X', 8),
  box(0.17, 3.3, 0.98, 0.025, 0.08, 1.0, 'charcoal'),
  box(0.17, 3.3, 1.44, 0.025, 1.0, 0.08, 'charcoal'),
  // Mast and main rotor.
  cyl(0, -0.15, 1.98, 0.08, 0.2, 'iron', 8),
  cyl(0, -0.15, 2.15, 0.19, 0.09, 'charcoal', 8),
  cyl(0, -0.15, 2.23, 0.07, 0.07, 'steel', 8),
  ...[25, 115, 205, 295].flatMap((degrees) =>
    [
      box(0, 0.42, 0, 0.08, 0.6, 0.04, 'iron'),
      box(0, 1.75, 0.01, 0.22, 2.4, 0.025, 'charcoal'),
      box(0, 3.02, 0.01, 0.22, 0.16, 0.025, 'yellow'),
    ].map((part) => move(rotate(part, degrees, 'Z'), 0, -0.15, 2.17)),
  ),
]

// An unmanned reconnaissance plane: long thin wings, sensor ball under the nose, propeller at the back.
export const drone = () => [
  hull(
    [
      [-1.6, 0.68, 0.84, 0.06],
      [-1.35, 0.56, 0.98, 0.24, 0.16],
      [-0.85, 0.5, 1.06, 0.31, 0.2],
      [-0.25, 0.5, 0.96, 0.26, 0.18],
      [1.1, 0.56, 0.9, 0.2, 0.14],
      [1.5, 0.64, 0.84, 0.1],
    ],
    'steel',
    0.12,
  ),
  box(0, -0.85, 1.055, 0.16, 0.36, 0.012, 'iron'),
  ...[0.35, 0.47, 0.59].map((y) => box(0, y, 0.912, 0.22, 0.05, 0.02, 'charcoal')),
  cyl(0, -0.5, 0.96, 0.012, 0.16, 'charcoal', 6),
  ...spread([-1, 1], (side) => [
    slab([[side * 0.15, -0.46], [side * 2.75, -0.24], [side * 2.8, 0.08], [side * 0.15, 0.22]], 0.78, 0.06, 'steel'), // biome-ignore format: outline
    slab([[side * 0.7, 0.04], [side * 2.5, 0.0], [side * 2.5, 0.015], [side * 0.7, 0.055]], 0.839, 0.008, 'charcoal'), // biome-ignore format: outline
    fin([[-0.22, 0.81], [0.06, 0.81], [0.14, 1.02], [0.02, 1.02]], side * 2.79, 0.03, 'iron'), // biome-ignore format: outline
    // A missile on its pylon under each wing.
    box(side * 0.95, -0.14, 0.64, 0.05, 0.22, 0.15, 'iron'),
    tube(side * 0.95, -0.18, 0.6, 0.06, 0.7, 'olive', 'Y', 8),
    tube(side * 0.95, -0.57, 0.6, 0.035, 0.08, 'white', 'Y', 8),
    box(side * 0.95, 0.1, 0.595, 0.22, 0.1, 0.014, 'olive_dark'),
    // Inverted V of the tail booms and the gear.
    slab([[side * 0.08, 1.14], [side * 0.9, 1.38], [side * 0.9, 1.58], [side * 0.08, 1.45]], 0.8, 0.04, 'steel'), // biome-ignore format: outline
    fin([[1.34, 0.82], [1.58, 0.82], [1.7, 1.2], [1.54, 1.2]], side * 0.9, 0.04, 'iron'), // biome-ignore format: outline
    strut([side * 0.52, 0.2, 0.14], [side * 0.18, 0.15, 0.6], 0.045, 'iron'),
    tube(side * 0.55, 0.2, 0.13, 0.13, 0.08, 'tyre', 'X', 10),
    tube(side * 0.6, 0.2, 0.13, 0.05, 0.02, 'steel', 'X', 6),
  ]),
  cyl(0, -1.15, 0.44, 0.08, 0.1, 'iron', 8),
  ball(0, -1.15, 0.36, 0.16, 'white', 10),
  tube(0, -1.3, 0.34, 0.07, 0.05, 'pane', 'Y', 8),
  strut([0, -1.42, 0.1], [0, -1.35, 0.62], 0.04, 'iron'),
  tube(0, -1.42, 0.09, 0.09, 0.07, 'tyre', 'X', 10),
  tube(0, 1.55, 0.74, 0.07, 0.14, 'charcoal', 'Y', 8),
  box(0, 1.64, 0.36, 0.08, 0.025, 0.76, 'charcoal'),
]

// Wheeled at the front, tracked at the back: a closed cab, then an open bed with benches.
export const halfTrack = () => [
  box(0, 0.15, 0.55, 1.1, 4.7, 0.2, 'iron'),
  // Long bonnet and radiator.
  hull(
    [
      [-2.45, 0.7, 1.22, 0.46, 0.34],
      [-1.2, 0.7, 1.36, 0.66, 0.5],
    ],
    'field_grey',
    0.1,
  ),
  box(0, -2.46, 0.76, 0.6, 0.04, 0.38, 'charcoal'),
  ...spread([-0.2, -0.1, 0, 0.1, 0.2], (x) => box(x, -2.485, 0.8, 0.03, 0.012, 0.3, 'iron')),
  box(0, -1.83, 1.28, 0.025, 1.1, 0.06, 'charcoal'),
  box(0, -2.62, 0.56, 1.8, 0.1, 0.14, 'iron'),
  ...spread([-1, 1], (side) => [
    ...[-2.1, -1.95, -1.8, -1.65].map((y) => strut([side * 0.61, y, 0.86], [side * 0.54, y, 1.12], 0.04, 'charcoal')),
    // Mudguards over the front wheels, each with its lamp.
    ...shift(
      [
        hull(
          [
            [-2.5, 0.72, 0.8, 0.18],
            [-2.24, 0.9, 0.99, 0.18],
            [-1.6, 0.9, 0.99, 0.18],
            [-1.3, 0.62, 0.7, 0.18],
          ],
          'field_grey',
          0.02,
        ),
      ],
      side * 0.86,
      0,
    ),
    box(side * 0.76, -2.3, 0.96, 0.05, 0.05, 0.16, 'iron'),
    tube(side * 0.76, -2.32, 1.17, 0.11, 0.14, 'field_grey', 'Y', 10),
    tube(side * 0.76, -2.4, 1.17, 0.08, 0.03, 'lamp', 'Y', 10),
    box(side * 0.8, -1.3, 0.55, 0.3, 0.4, 0.05, 'iron'),
    // Track with overlapping road wheels, under a long guard.
    ...shift(
      [
        hull(
          [
            [-0.4, 0.3, 0.62, 0.17],
            [-0.05, 0, 0.78, 0.17],
            [2.2, 0, 0.72, 0.17],
            [2.6, 0.24, 0.6, 0.17],
          ],
          'tyre',
        ),
      ],
      side * 0.84,
      0,
    ),
    tube(side * 1.03, -0.05, 0.47, 0.26, 0.05, 'field_grey', 'X', 10),
    tube(side * 1.065, -0.05, 0.47, 0.08, 0.04, 'iron', 'X', 8),
    ...[0.5, 1.1, 1.7].flatMap((y) => [
      tube(side * 1.035, y, 0.33, 0.29, 0.04, 'field_grey', 'X', 10),
      tube(side * 1.065, y, 0.33, 0.09, 0.03, 'iron', 'X', 8),
    ]),
    ...[0.8, 1.4].map((y) => tube(side * 1.02, y, 0.33, 0.27, 0.02, 'iron', 'X', 10)),
    tube(side * 1.03, 2.25, 0.36, 0.22, 0.05, 'field_grey', 'X', 8),
    box(side * 0.9, 1.15, 0.8, 0.36, 3.0, 0.06, 'field_grey'),
    box(side * 1.06, 1.15, 0.79, 0.04, 3.0, 0.05, 'charcoal'),
    // Doors of the cab.
    ...[-1.05, -0.3].map((y) => box(side * 0.945, y, 0.9, 0.008, 0.016, 0.44, 'charcoal')),
    box(side * 0.955, -0.42, 1.2, 0.025, 0.14, 0.035, 'steel'),
    strut([side * 0.91, -1.17, 1.38], [side * 0.86, -1.02, 1.8], 0.06, 'field_grey'),
    strut([side * 0.92, -0.6, 1.38], [side * 0.87, -0.6, 1.8], 0.05, 'field_grey'),
    strut([side * 0.92, -0.2, 1.38], [side * 0.87, -0.2, 1.8], 0.12, 'field_grey'),
    strut([side * 0.92, -1.15, 1.3], [side * 1.04, -1.22, 1.56], 0.025, 'iron'),
    box(side * 1.04, -1.22, 1.52, 0.035, 0.08, 0.2, 'charcoal'),
    // Walls of the bed, ribbed and railed, with a locker on the guard.
    box(side * 0.9, 1.22, 0.86, 0.07, 2.74, 0.56, 'field_grey'),
    box(side * 0.9, 1.22, 1.42, 0.1, 2.76, 0.05, 'iron'),
    ...[-0.08, 0.6, 1.3, 2.0, 2.56].map((y) => box(side * 0.945, y, 0.86, 0.03, 0.07, 0.56, 'olive_dark')),
    box(side * 0.99, 0.95, 0.86, 0.14, 0.56, 0.24, 'olive_dark'),
    box(side * 1.064, 0.95, 1.01, 0.012, 0.12, 0.04, 'steel'),
    box(side * 0.74, 2.62, 0.86, 0.14, 0.03, 0.09, 'red'),
  ]),
  box(0, 1.22, 0.75, 1.86, 2.74, 0.1, 'olive_dark'),
  box(0, 2.56, 0.85, 1.74, 0.07, 0.57, 'field_grey'),
  ...spread([-0.55, 0.55], (x) => [box(x, 2.6, 0.9, 0.05, 0.02, 0.5, 'iron'), box(x, 2.61, 1.34, 0.09, 0.03, 0.08, 'charcoal')]),
  box(0, -0.12, 0.85, 1.74, 0.07, 0.57, 'field_grey'),
  // Benches, where the riders sit.
  ...[0.4, 1.2, 2].flatMap((y) => [
    box(0, y, 0.97, 1.73, 0.3, 0.08, 'wood'),
    box(0, y, 0.98, 1.6, 0.012, 0.075, 'wood_dark'),
    ...spread([-0.7, 0, 0.7], (x) => box(x, y, 0.84, 0.06, 0.24, 0.14, 'iron')),
  ]),
  // Cab with its windscreen, roof hatch and gun.
  box(0, -0.67, 0.75, 1.88, 1.06, 0.63, 'field_grey'),
  hull(
    [
      [-1.18, 1.36, 1.42, 0.9, 0.89],
      [-1.0, 1.36, 1.8, 0.89, 0.84],
      [-0.18, 1.36, 1.8, 0.89, 0.84],
    ],
    'pane',
    0.02,
  ),
  strut([0, -1.185, 1.38], [0, -1.01, 1.79], 0.06, 'field_grey'),
  box(0, -0.18, 1.36, 1.72, 0.08, 0.45, 'field_grey'),
  hull(
    [
      [-1.07, 1.77, 1.89, 0.9, 0.82],
      [-0.1, 1.77, 1.89, 0.9, 0.82],
    ],
    'field_grey',
    0.04,
  ),
  cyl(0, -0.6, 1.88, 0.34, 0.06, 'iron', 12),
  cyl(0, -0.6, 1.93, 0.27, 0.025, 'olive_dark', 10),
  box(0, -0.72, 1.94, 0.08, 0.08, 0.2, 'iron'),
  box(0, -0.72, 2.1, 0.14, 0.4, 0.13, 'charcoal'),
  tube(0, -1.25, 2.17, 0.035, 0.8, 'charcoal', 'Y', 8),
  box(0.14, -0.7, 2.09, 0.14, 0.18, 0.12, 'olive_dark'),
  // Rolled canvas behind the cab and the spare can.
  tube(0, 0.0, 1.5, 0.11, 1.7, 'khaki', 'X', 8),
  ...spread([-0.5, 0.5], (x) => box(x, 0.0, 1.385, 0.05, 0.24, 0.235, 'wood_dark')),
  box(0.6, 2.68, 0.9, 0.26, 0.14, 0.38, 'olive_dark'),
  ...roadWheels(0.86, [-1.9], 0.42, 0.26, 'field_grey'),
]

// A wartime convoy: a steam engine and two covered wagons.
export const supplyTrain = () => [
  box(0, -5.4, 0.62, 1.7, 3.0, 0.24, 'iron'),
  box(0, -6.93, 0.66, 2.0, 0.08, 0.26, 'red'),
  ...buffers(-6.91, 0.8, -1),
  // Boiler with its bands, smokebox, chimney and domes.
  tube(0, -5.75, 1.55, 0.68, 1.9, 'charcoal', 'Y', 10),
  tube(0, -6.76, 1.55, 0.72, 0.16, 'tyre', 'Y', 10),
  tube(0, -6.86, 1.55, 0.5, 0.06, 'iron', 'Y', 10),
  tube(0, -6.9, 1.55, 0.09, 0.05, 'steel', 'Y', 8),
  box(0, -6.9, 1.53, 0.7, 0.025, 0.04, 'steel'),
  ...[-6.55, -5.8, -5.05].map((y) => tube(0, y, 1.55, 0.705, 0.07, 'iron', 'Y', 10)),
  box(0, -6.4, 0.86, 0.8, 0.5, 0.3, 'charcoal'),
  box(0, -5.5, 0.86, 0.7, 1.2, 0.2, 'charcoal'),
  cyl(0, -6.45, 2.18, 0.17, 0.62, 'charcoal', 10, 0.2),
  cyl(0, -6.45, 2.78, 0.26, 0.12, 'iron', 10),
  cyl(0, -6.45, 2.88, 0.18, 0.025, 'tyre', 10),
  lathe([[0.27, 0], [0.27, 0.22], [0.18, 0.34], [0, 0.38]], 10, 'iron', 0, -5.65, 2.14), // biome-ignore format: profile
  lathe([[0.18, 0], [0.18, 0.16], [0, 0.26]], 8, 'copper', 0, -5.05, 2.17), // biome-ignore format: profile
  ...spread([-1, 1], (side) => [
    // Running boards, handrails, cylinders and rods.
    box(side * 0.86, -5.75, 1.08, 0.34, 2.2, 0.05, 'iron'),
    box(side * 0.76, -5.8, 1.72, 0.04, 2.0, 0.04, 'steel'),
    tube(side * 0.94, -6.72, 0.66, 0.2, 0.46, 'charcoal', 'Y', 10),
    box(side * 1.07, -5.35, 0.47, 0.035, 2.25, 0.08, 'steel'),
    box(side * 1.06, -6.1, 0.62, 0.035, 0.8, 0.05, 'steel'),
    // Lamps, windows of the cab, grab rails.
    box(side * 0.6, -6.96, 0.92, 0.1, 0.06, 0.08, 'iron'),
    tube(side * 0.6, -6.99, 1.06, 0.1, 0.1, 'charcoal', 'Y', 8),
    tube(side * 0.6, -7.05, 1.06, 0.07, 0.025, 'lamp', 'Y', 8),
    box(side * 1.03, -4.4, 1.95, 0.02, 0.62, 0.5, 'pane'),
    box(side * 1.04, -4.4, 1.95, 0.016, 0.05, 0.5, 'iron'),
    box(side * 1.045, -4.4, 1.9, 0.05, 0.74, 0.05, 'iron'),
    box(side * 1.05, -3.93, 0.95, 0.035, 0.035, 1.3, 'steel'),
    box(side * 0.44, -4.915, 2.28, 0.34, 0.02, 0.3, 'pane'),
    box(side * 0.98, -4.4, 0.42, 0.2, 0.6, 0.04, 'iron'),
  ]),
  box(0, -4.4, 0.86, 2.04, 1.0, 1.8, 'charcoal'),
  box(0, -4.4, 1.62, 2.08, 1.02, 0.07, 'iron'),
  hull(
    [
      [-5.0, 2.62, 2.84, 1.1, 0.75],
      [-3.8, 2.62, 2.84, 1.1, 0.75],
    ],
    'iron',
    0.08,
  ),
  box(0, -4.4, 2.83, 0.6, 0.5, 0.05, 'charcoal'),
  box(0, -3.89, 1.7, 1.5, 0.02, 0.8, 'tyre'),
  ...railWheels(0.85, [-6.35, -5.3, -4.3], 0.47),
  ...goodsWagon(-1.55, 4.3, 'wood', 'field_grey', true),
  ...goodsWagon(3.35, 4.5, 'wood', 'field_grey', true),
]

// A propeller fighter: tapered wings, framed canopy, three blades.
export const fighter = () => [
  hull(
    [
      [-2.75, 0.82, 1.46, 0.3],
      [-2.2, 0.68, 1.62, 0.46],
      [-0.9, 0.65, 1.66, 0.48],
      [0.6, 0.72, 1.6, 0.4],
      [2.2, 0.98, 1.44, 0.18],
      [3.0, 1.1, 1.36, 0.06],
    ],
    'sand',
    0.24,
  ),
  box(0, -2.2, 0.56, 0.4, 0.8, 0.16, 'olive_dark', [1, 0.9]),
  hull(
    [
      [-1.15, 1.6, 1.66, 0.28, 0.24],
      [-0.65, 1.58, 2.03, 0.33, 0.2],
      [-0.05, 1.56, 2.03, 0.33, 0.2],
      [0.75, 1.48, 1.62, 0.22, 0.14],
    ],
    'pane',
    0.06,
  ),
  ...[-0.65, -0.05].map((y) => box(0, y, 2.028, 0.4, 0.05, 0.025, 'sand')),
  ...spread([-1, 1], (side) => [
    ...[-0.65, -0.05].map((y) => strut([side * 0.335, y, 1.6], [side * 0.2, y, 2.03], 0.045, 'sand')),
    // Wing with its aileron seams, roundel and guns.
    slab([[side * 0.35, -1.45], [side * 3.4, -1.05], [side * 3.8, -0.75], [side * 3.75, -0.4], [side * 3.4, -0.25], [side * 0.35, 0.05]], 0.84, 0.13, 'khaki'), // biome-ignore format: outline
    slab([[side * 1.9, -0.6], [side * 3.4, -0.56], [side * 3.4, -0.535], [side * 1.9, -0.575]], 0.969, 0.008, 'charcoal'), // biome-ignore format: outline
    slab([[side * 0.5, -0.4], [side * 1.86, -0.44], [side * 1.86, -0.415], [side * 0.5, -0.375]], 0.969, 0.008, 'charcoal'), // biome-ignore format: outline
    box(side * 1.9, -0.4, 0.969, 0.018, 0.4, 0.008, 'charcoal'),
    cyl(side * 2.7, -0.82, 0.965, 0.32, 0.01, 'white', 12),
    cyl(side * 2.7, -0.82, 0.972, 0.18, 0.009, 'navy', 10),
    ...[1.35, 1.65].map((x) => tube(side * x, -1.45, 0.9, 0.03, 0.4, 'charcoal', 'Y', 6)),
    // Exhaust stubs.
    ...[-2.2, -2.0, -1.8, -1.6].map((y) => box(side * 0.48, y, 1.26, 0.07, 0.11, 0.09, 'charcoal')),
    // Tail plane.
    slab([[side * 0.08, 2.4], [side * 1.3, 2.68], [side * 1.32, 2.95], [side * 0.08, 3.02]], 1.22, 0.07, 'khaki'), // biome-ignore format: outline
    // Main gear with its doors.
    strut([side * 0.8, -1.05, 0.3], [side * 0.7, -1.05, 0.9], 0.08, 'iron'),
    box(side * 0.86, -1.05, 0.46, 0.03, 0.3, 0.42, 'sand'),
    tube(side * 0.68, -1.05, 0.27, 0.27, 0.15, 'tyre', 'X', 12),
    tube(side * 0.76, -1.05, 0.27, 0.11, 0.03, 'steel', 'X', 8),
  ]),
  fin([[2.15, 1.35], [3.0, 1.28], [3.12, 2.05], [2.9, 2.2], [2.72, 2.15]], 0, 0.08, 'sand'), // biome-ignore format: outline
  box(0, 2.93, 1.45, 0.095, 0.016, 0.62, 'charcoal'),
  strut([0, 2.55, 0.15], [0, 2.4, 1.1], 0.05, 'iron'),
  tube(0, 2.56, 0.12, 0.12, 0.08, 'tyre', 'X', 10),
  tube(0, -2.8, 1.14, 0.3, 0.12, 'iron', 'Y', 12),
  tube(0, -2.9, 1.14, 0.22, 0.14, 'red', 'Y', 10),
  tube(0, -3.01, 1.14, 0.11, 0.1, 'red', 'Y', 8),
  ...[0, 120, 240].flatMap((degrees) =>
    [box(0, 0, 0.18, 0.14, 0.035, 0.66, 'charcoal'), box(0, 0, 0.84, 0.12, 0.035, 0.1, 'yellow')].map((part) =>
      move(rotate(part, degrees, 'Y'), 0, -2.9, 1.14),
    ),
  ),
]

// A swept-wing jet fighter: pointed nose, side intakes, drop tanks.
export const jet = () => [
  hull(
    [
      [-3.5, 1.06, 1.38, 0.16],
      [-2.6, 0.82, 1.6, 0.38],
      [-1.4, 0.7, 1.7, 0.46],
      [0.4, 0.68, 1.72, 0.6],
      [2.2, 0.72, 1.72, 0.54],
      [3.4, 0.84, 1.6, 0.4],
    ],
    'steel',
    0.24,
  ),
  move(rotate(lathe([[0.17, 0], [0.09, 0.24], [0, 0.42]], 8, 'iron'), 90, 'X'), 0, -3.48, 1.22), // biome-ignore format: profile
  tube(0, 3.52, 1.22, 0.36, 0.26, 'iron', 'Y', 12),
  tube(0, 3.66, 1.22, 0.28, 0.04, 'tyre', 'Y', 12),
  hull(
    [
      [-2.4, 1.52, 1.58, 0.22, 0.18],
      [-1.75, 1.55, 2.04, 0.31, 0.18],
      [-1.0, 1.6, 2.05, 0.31, 0.18],
      [-0.2, 1.64, 1.74, 0.2, 0.14],
    ],
    'pane',
    0.06,
  ),
  ...[-1.75, -1.0].map((y) => box(0, y, 2.04, 0.37, 0.06, 0.025, 'steel')),
  // Spine and its air brake.
  hull(
    [
      [-0.3, 1.66, 1.8, 0.2, 0.14],
      [2.4, 1.66, 1.82, 0.16, 0.1],
    ],
    'iron',
    0.04,
  ),
  ...spread([-1, 1], (side) => [
    ...[-1.75, -1.0].map((y) => strut([side * 0.315, y, 1.62], [side * 0.18, y, 2.045], 0.045, 'steel')),
    // Intake.
    ...shift(
      [
        hull(
          [
            [-1.25, 0.9, 1.44, 0.16],
            [0.2, 0.86, 1.44, 0.18],
          ],
          'steel',
          0.08,
        ),
        box(0, -1.26, 0.97, 0.22, 0.03, 0.4, 'tyre'),
      ],
      side * 0.6,
      0,
    ),
    // Wing, its flap seam, fence and tank.
    slab([[side * 0.45, -0.9], [side * 3.4, 1.05], [side * 3.45, 1.6], [side * 0.45, 1.05]], 1.08, 0.1, 'steel'), // biome-ignore format: outline
    slab([[side * 0.7, 0.72], [side * 3.1, 1.34], [side * 3.1, 1.365], [side * 0.7, 0.745]], 1.179, 0.008, 'charcoal'), // biome-ignore format: outline
    fin([[0.3, 1.17], [1.25, 1.17], [1.25, 1.27], [0.55, 1.27]], side * 2.1, 0.03, 'iron'), // biome-ignore format: outline
    box(side * 3.43, 1.3, 1.1, 0.07, 0.6, 0.08, 'red'),
    box(side * 1.5, 0.5, 0.9, 0.08, 0.4, 0.2, 'iron'),
    tube(side * 1.5, 0.42, 0.78, 0.16, 1.3, 'iron', 'Y', 8),
    tube(side * 1.5, -0.33, 0.78, 0.09, 0.2, 'iron', 'Y', 8),
    tube(side * 1.5, 1.16, 0.78, 0.09, 0.18, 'iron', 'Y', 8),
    // Tail plane.
    slab([[side * 0.4, 2.35], [side * 1.6, 3.35], [side * 1.62, 3.68], [side * 0.4, 3.25]], 1.28, 0.07, 'steel'), // biome-ignore format: outline
    // Main gear.
    strut([side * 0.8, 0.6, 0.28], [side * 0.62, 0.6, 1.0], 0.08, 'iron'),
    box(side * 0.92, 0.6, 0.5, 0.03, 0.44, 0.44, 'steel'),
    tube(side * 0.8, 0.6, 0.28, 0.28, 0.16, 'tyre', 'X', 12),
    tube(side * 0.88, 0.6, 0.28, 0.11, 0.03, 'steel', 'X', 8),
  ]),
  fin([[1.9, 1.75], [3.2, 1.6], [3.7, 2.95], [3.15, 3.0]], 0, 0.09, 'steel'), // biome-ignore format: outline
  fin([[3.32, 2.4], [3.49, 2.4], [3.66, 2.85], [3.44, 2.85]], 0, 0.11, 'red'), // biome-ignore format: outline
  strut([0, -2.3, 0.24], [0, -2.3, 0.86], 0.07, 'iron'),
  box(0, -2.5, 0.46, 0.22, 0.03, 0.36, 'steel'),
  tube(0, -2.3, 0.22, 0.22, 0.13, 'tyre', 'X', 10),
  tube(0, -2.3, 0.22, 0.08, 0.15, 'steel', 'X', 8),
]
// A propeller of four blades, facing the front.
const propeller = (x: number, y: number, z: number): Part[] => [
  ...[45, 135].map((angle, i) => move(rotate(box(0, i * 0.012, -0.8, 0.13, 0.025, 1.6, 'charcoal'), angle, 'Y'), x, y, z)),
  move(rotate(lathe([[0.17, 0], [0.12, 0.18], [0, 0.32]], 8, 'iron'), 90, 'X'), x, y + 0.08, z), // biome-ignore format: profile
]

// A high-wing military freighter with two turboprops, its gear in side fairings.
export const cargoPlane = () => [
  hull(
    [
      [-5.3, 1.25, 1.75, 0.3],
      [-4.9, 0.8, 2.15, 0.75],
      [-4.2, 0.6, 2.75, 1.05],
      [-3.2, 0.55, 2.85, 1.15],
      [2, 0.55, 2.85, 1.15],
      [3.6, 1.35, 2.85, 0.8],
      [5.3, 2.35, 2.8, 0.22],
    ],
    'steel',
    0.4,
  ),
  // Cockpit glazing and its posts.
  hull(
    [
      [-4.9, 2, 2.2, 0.55, 0.4],
      [-4.3, 2.4, 2.72, 0.85, 0.66],
    ],
    'pane',
    0.15,
  ),
  ...[-0.22, 0.22].map((x) => strut([x, -4.9, 2.18], [x, -4.3, 2.7], 0.05, 'steel')),
  tube(0, -5.31, 1.5, 0.2, 0.08, 'charcoal', 'Y', 8),
  // Frames around the barrel.
  ...[-3.2, -1.7, 0.5, 2].map((y) =>
    hull(
      [
        [y - 0.012, 0.542, 2.858, 1.158],
        [y + 0.012, 0.542, 2.858, 1.158],
      ],
      'iron',
      0.4,
    ),
  ),
  // The wing on the back, its fairing and control surfaces.
  slab([[-6.5, -0.75], [-1.2, -1.5], [1.2, -1.5], [6.5, -0.75], [6.5, 0.1], [1.2, 0.55], [-1.2, 0.55], [-6.5, 0.1]], 2.78, 0.18, 'steel'), // biome-ignore format: outline
  hull(
    [
      [-1.75, 2.75, 2.92, 0.5],
      [-1.2, 2.75, 3.08, 0.7, 0.55],
      [0.4, 2.75, 3.08, 0.7, 0.55],
      [1.2, 2.7, 2.9, 0.45],
    ],
    'steel',
    0.08,
  ),
  ...spread([-1, 1], (side) => [
    slab([[side * 1.4, 0.12], [side * 6.35, -0.3], [side * 6.35, -0.27], [side * 1.4, 0.15]], 2.96, 0.008, 'charcoal'), // biome-ignore format: outline
    ...[2, 4.4].map((x) => box(side * x, -0.45, 2.96, 0.025, 1.1, 0.008, 'iron')),
    box(side * 6.47, -0.33, 2.8, 0.1, 0.5, 0.14, side < 0 ? 'red' : 'green'),
    // Engines under the wing, their intakes and exhausts.
    ...shift(
      [
        hull(
          [
            [-2.35, 2.34, 2.84, 0.26],
            [-1.6, 2.26, 2.88, 0.34],
            [-0.5, 2.3, 2.86, 0.3],
            [0.5, 2.62, 2.82, 0.16],
          ],
          'field_grey',
          0.16,
        ),
        box(0, -2.1, 2.22, 0.24, 0.35, 0.14, 'charcoal'),
        box(0, -1.2, 2.876, 0.4, 0.5, 0.02, 'iron'),
      ],
      side * 2.8,
      0,
    ),
    tube(side * 3.08, -0.3, 2.45, 0.08, 0.5, 'charcoal', 'Y', 8),
    ...propeller(side * 2.8, -2.45, 2.57),
    // Fairings of the gear, and the wheels under them.
    ...shift([hull([[-1.4, 0.7, 1.15, 0.12], ...lifted(-0.7, 0.4, 0.5, 1.3, 0.28), ...lifted(0.35, 0.4, 0.5, 1.3, 0.28), [1.2, 0.7, 1.15, 0.12]], 'field_grey', 0.12)], side * 1.14, 0), // biome-ignore format: stations
    box(side * 1.08, -0.18, 0.5, 0.1, 1.5, 0.35, 'tyre'),
    // Portholes, paratroop door.
    ...[-2.9, -2.3, -1.7, 1.2].map((y) => tube(side * 1.152, y, 2.05, 0.12, 0.02, 'pane', 'X', 8)),
    box(side * 1.155, 2, 1.05, 0.012, 0.62, 1.25, 'iron'),
    box(side * 1.165, 2, 1.85, 0.012, 0.24, 0.28, 'pane'),
    box(side * 1.17, 1.76, 1.6, 0.025, 0.06, 0.14, 'charcoal'),
    // Flight deck side windows.
    strut([side * 1.055, -4.1, 2.02], [side * 1.055, -4.1, 2.34], 0.06, 'pane'),
    // Tailplane.
    slab(
      [
        [0, 4.05],
        [side * 2.5, 4.65],
        [side * 2.5, 5.2],
        [0, 5.25],
      ],
      2.74,
      0.1,
      'steel',
    ),
    slab([[side * 0.3, 4.9], [side * 2.4, 4.98], [side * 2.4, 5.01], [side * 0.3, 4.93]], 2.84, 0.008, 'charcoal'), // biome-ignore format: outline
  ]),
  ...roadWheels(1.2, [-0.7, 0.35], 0.4, 0.22, 'steel'),
  // Nose gear.
  box(0, -3.9, 0.3, 0.1, 0.1, 0.6, 'iron'),
  ...roadWheels(0.16, [-3.9], 0.3, 0.14, 'steel'),
  // Fin, rudder and the seam of the ramp.
  fin([[3.4, 2.7], [5.15, 2.65], [5.45, 4.35], [4.75, 4.4]], 0, 0.14, 'steel'), // biome-ignore format: outline
  fin([[4.95, 2.85], [5.2, 2.85], [5.4, 4.15], [5.15, 4.15]], 0, 0.16, 'field_grey'), // biome-ignore format: outline
  box(0, -2.4, 2.84, 0.5, 0.6, 0.04, 'iron'),
  cyl(0, -3.1, 2.84, 0.012, 0.35, 'charcoal', 6),
  box(0, 2.6, 2.84, 0.06, 0.3, 0.22, 'charcoal', [1, 0.4]),
]
export const motorcycle = () => [
  ...spread([-0.72, 0.72], (y) => [
    tube(0, y, 0.32, 0.32, 0.13, 'tyre', 'X', 14),
    tube(0, y, 0.32, 0.22, 0.15, 'steel', 'X', 12),
    tube(0, y, 0.32, 0.18, 0.165, 'charcoal', 'X', 12),
    tube(0, y, 0.32, 0.06, 0.22, 'iron', 'X', 8),
  ]),
  hull(
    [
      [-0.96, 0.52, 0.57, 0.09],
      [-0.84, 0.66, 0.71, 0.09],
      [-0.6, 0.66, 0.71, 0.09],
      [-0.46, 0.54, 0.59, 0.09],
    ],
    'olive',
    0.015,
  ),
  hull(
    [
      [0.4, 0.58, 0.63, 0.1],
      [0.6, 0.66, 0.72, 0.11],
      [0.84, 0.65, 0.71, 0.11],
      [1.0, 0.48, 0.54, 0.09],
    ],
    'olive',
    0.015,
  ),
  // Tank and saddle for two.
  hull(
    [
      [-0.44, 0.7, 0.85, 0.07],
      [-0.28, 0.62, 0.93, 0.16, 0.11],
      [0.04, 0.64, 0.8, 0.1],
    ],
    'olive',
    0.05,
  ),
  cyl(0, -0.24, 0.92, 0.045, 0.03, 'steel', 8),
  hull(
    [
      [0.02, 0.68, 0.76, 0.11],
      [0.2, 0.68, 0.78, 0.15],
      [0.44, 0.7, 0.78, 0.12],
      [0.66, 0.71, 0.81, 0.14],
      [0.86, 0.73, 0.8, 0.1],
    ],
    'tyre',
    0.03,
  ),
  // Engine with its cooling fins.
  box(0, -0.04, 0.24, 0.24, 0.42, 0.22, 'iron'),
  ...[0.47, 0.52, 0.57].map((z) => box(0, -0.12, z, 0.27, 0.2, 0.028, 'steel')),
  box(0, -0.12, 0.45, 0.16, 0.12, 0.2, 'charcoal'),
  ...spread([-0.14, 0.14], (x) => tube(x, 0.04, 0.35, 0.11, 0.05, 'steel', 'X', 10)),
  ...spread([-1, 1], (side) => [
    strut([side * 0.105, -0.72, 0.32], [side * 0.105, -0.52, 1.0], 0.045, 'steel'),
    strut([side * 0.08, -0.46, 0.84], [side * 0.08, -0.2, 0.28], 0.035, 'charcoal'),
    strut([side * 0.105, 0.72, 0.32], [side * 0.105, 0.34, 0.7], 0.045, 'charcoal'),
    box(side * 0.1, 0.42, 0.31, 0.035, 0.6, 0.045, 'charcoal'),
    box(side * 0.31, -0.5, 0.995, 0.12, 0.06, 0.055, 'tyre'),
    box(side * 0.2, -0.06, 0.25, 0.16, 0.08, 0.03, 'charcoal'),
    box(side * 0.22, 0.7, 0.4, 0.13, 0.36, 0.25, 'wood_dark'),
    box(side * 0.22, 0.7, 0.65, 0.15, 0.38, 0.04, 'wood'),
    box(side * 0.291, 0.7, 0.44, 0.012, 0.04, 0.24, 'charcoal'),
  ]),
  box(0, -0.5, 1.0, 0.52, 0.04, 0.04, 'steel'),
  tube(0, -0.61, 0.89, 0.11, 0.14, 'olive', 'Y', 10),
  tube(0, -0.69, 0.89, 0.085, 0.025, 'lamp', 'Y', 10),
  tube(0.19, 0.44, 0.28, 0.045, 0.8, 'steel', 'Y', 8),
  tube(0.19, 0.86, 0.28, 0.06, 0.16, 'iron', 'Y', 8),
  box(0, 1.005, 0.5, 0.08, 0.03, 0.07, 'red'),
  strut([-0.24, 0.16, 0.0], [-0.1, 0.1, 0.34], 0.03, 'iron'),
]
export const scooter = () => [
  ...spread([-0.58, 0.58], (y) => [
    tube(0, y, 0.22, 0.22, 0.12, 'tyre', 'X', 12),
    tube(0, y, 0.22, 0.12, 0.135, 'steel', 'X', 10),
    tube(0, y, 0.22, 0.05, 0.16, 'iron', 'X', 8),
  ]),
  // Rounded rear cowl under the saddle.
  hull(
    [
      [0.08, 0.24, 0.62, 0.13, 0.1],
      [0.24, 0.24, 0.7, 0.23, 0.15],
      [0.62, 0.32, 0.72, 0.25, 0.16],
      [0.84, 0.44, 0.62, 0.13, 0.08],
    ],
    'red',
    0.09,
  ),
  hull(
    [
      [0.12, 0.69, 0.76, 0.1],
      [0.24, 0.69, 0.79, 0.14],
      [0.5, 0.71, 0.77, 0.11],
      [0.68, 0.71, 0.76, 0.09],
    ],
    'tyre',
    0.025,
  ),
  ...spread([-1, 1], (side) => [
    box(side * 0.247, 0.44, 0.46, 0.012, 0.36, 0.025, 'steel'),
    ...[0.38, 0.43].map((z) => box(side * 0.246, 0.52, z, 0.008, 0.2, 0.014, 'charcoal')),
  ]),
  // Floor board and leg shield.
  box(0, -0.16, 0.2, 0.36, 0.52, 0.07, 'red'),
  ...spread([-0.1, 0, 0.1], (x) => box(x, -0.16, 0.268, 0.035, 0.46, 0.012, 'tyre')),
  hull(
    [
      [-0.48, 0.22, 0.86, 0.22, 0.13],
      [-0.41, 0.2, 0.84, 0.23, 0.14],
    ],
    'red',
    0.06,
  ),
  box(0, -0.5, 0.35, 0.035, 0.02, 0.4, 'steel'),
  hull(
    [
      [-0.82, 0.3, 0.36, 0.08],
      [-0.7, 0.44, 0.52, 0.11],
      [-0.52, 0.44, 0.54, 0.11],
      [-0.44, 0.34, 0.42, 0.09],
    ],
    'red',
    0.03,
  ),
  strut([0, -0.58, 0.22], [0, -0.52, 0.5], 0.05, 'iron'),
  strut([0, -0.52, 0.5], [0, -0.48, 0.94], 0.065, 'red'),
  box(0, -0.48, 0.92, 0.2, 0.1, 0.09, 'red'),
  box(0, -0.48, 0.955, 0.48, 0.035, 0.035, 'steel'),
  ...spread([-1, 1], (side) => [
    box(side * 0.24, -0.48, 0.95, 0.09, 0.05, 0.048, 'tyre'),
    strut([side * 0.2, -0.48, 0.98], [side * 0.25, -0.46, 1.08], 0.016, 'iron'),
    box(side * 0.26, -0.46, 1.07, 0.07, 0.02, 0.05, 'steel'),
  ]),
  tube(0, -0.545, 0.965, 0.06, 0.04, 'lamp', 'Y', 8),
  box(0, 0.845, 0.52, 0.07, 0.025, 0.07, 'red'),
  ...spread([-0.09, 0.09], (x) => box(x, 0.76, 0.7, 0.022, 0.24, 0.022, 'steel')),
  box(0, 0.87, 0.698, 0.22, 0.022, 0.024, 'steel'),
]
export const bus = () => [
  hull(
    [
      [-3.9, 0.48, 1.34, 1.02],
      [-3.76, 0.38, 1.36, 1.1],
      ...lifted(-2.5, 0.46, 0.38, 1.36, 1.1),
      ...lifted(2.3, 0.46, 0.38, 1.36, 1.1),
      [3.76, 0.38, 1.36, 1.1],
      [3.9, 0.48, 1.36, 1.04],
    ],
    'blue',
    0.08,
  ),
  hull(
    [
      [-3.86, 1.34, 2.18, 1.04, 1.0],
      [3.84, 1.34, 2.18, 1.04, 1.0],
    ],
    'pane',
    0.02,
  ),
  hull(
    [
      [-3.92, 2.15, 2.3, 1.08, 0.96],
      [-3.68, 2.15, 2.47, 1.1, 0.9],
      [3.68, 2.15, 2.47, 1.1, 0.9],
      [3.9, 2.15, 2.34, 1.07, 0.94],
    ],
    'cream',
    0.1,
  ),
  // Hatches and vents of the roof.
  ...[-2.4, 0, 2.4].map((y) => box(0, y, 2.46, 0.8, 0.7, 0.07, 'steel')),
  ...[-1.35, -1.2, -1.05, 1.05, 1.2, 1.35].map((y) => box(0, y, 2.465, 1.0, 0.07, 0.035, 'iron')),
  ...spread([-1, 1], (side) => [
    ...[-3.82, -2.7, -1.6, -0.5, 0.6, 1.7, 2.8, 3.8].map((y) => strut([side * 1.055, y, 1.34], [side * 1.015, y, 2.17], 0.09, 'blue')),
    box(side * 1.043, 0, 1.88, 0.016, 7.6, 0.03, 'steel'),
    box(side * 1.104, 0, 1.15, 0.012, 7.5, 0.16, 'cream'),
    box(side * 1.108, 0, 0.92, 0.02, 3.4, 0.05, 'steel'),
    ...[-1.2, 0, 1.2, 3.2].map((y) => box(side * 1.103, y, 0.46, 0.008, 0.016, 0.6, 'charcoal')),
    box(side * 1.16, -3.75, 1.95, 0.14, 0.04, 0.04, 'charcoal'),
    box(side * 1.22, -3.75, 1.7, 0.06, 0.1, 0.34, 'charcoal'),
    box(side * 0.72, -3.905, 0.74, 0.3, 0.03, 0.18, 'lamp'),
    box(side * 0.94, -3.9, 0.74, 0.1, 0.03, 0.18, 'orange'),
    box(side * 0.82, 3.9, 0.7, 0.18, 0.04, 0.34, 'red'),
  ]),
  // Two doors on the kerb side.
  ...[-3.2, 0.05].flatMap((y) => [
    box(-1.11, y, 0.42, 0.016, 0.92, 1.68, 'iron'),
    ...[-0.22, 0.22].map((ahead) => box(-1.124, y + ahead, 0.62, 0.012, 0.36, 1.38, 'pane')),
    box(-1.132, y, 1.1, 0.012, 0.035, 0.4, 'steel'),
  ]),
  strut([0, -3.875, 1.34], [0, -3.875, 2.16], 0.05, 'charcoal'),
  box(0, -3.93, 2.18, 1.3, 0.05, 0.18, 'tyre'),
  box(0, -3.91, 0.62, 0.86, 0.04, 0.38, 'charcoal'),
  ...[0.68, 0.78, 0.88].map((z) => box(0, -3.935, z, 0.8, 0.012, 0.035, 'steel')),
  ...[0.55, 0.68, 0.81, 0.94].map((z) => box(0, 3.905, z, 1.0, 0.02, 0.045, 'charcoal')),
  ...[-3.92, 3.92].map((y) => box(0, y, 0.38, 2.16, 0.1, 0.18, 'iron')),
  ...[-2.5, 2.3].map((y) => box(0, y, 0.42, 1.6, 1.04, 0.62, 'tyre')),
  ...roadWheels(0.98, [-2.5, 2.3], 0.46, 0.28, 'steel'),
]
// A single-ended city tram on two bogies, its pantograph raised.
export const tram = () => [
  hull(
    [
      [-4.95, 0.55, 1.34, 0.86],
      [-4.65, 0.46, 1.36, 1.08],
      [-4.2, 0.46, 1.36, 1.14],
      [4.2, 0.46, 1.36, 1.14],
      [4.65, 0.46, 1.36, 1.08],
      [4.95, 0.55, 1.34, 0.86],
    ],
    'green',
    0.08,
  ),
  hull(
    [
      [-4.9, 1.34, 2.2, 0.84, 0.8],
      [-4.62, 1.34, 2.2, 1.06, 1.0],
      [-4.2, 1.34, 2.2, 1.09, 1.04],
      [4.2, 1.34, 2.2, 1.09, 1.04],
      [4.62, 1.34, 2.2, 1.06, 1.0],
      [4.9, 1.34, 2.2, 0.84, 0.8],
    ],
    'pane',
    0.02,
  ),
  hull(
    [
      [-4.96, 2.17, 2.3, 0.88, 0.8],
      [-4.62, 2.17, 2.46, 1.12, 0.88],
      [4.62, 2.17, 2.46, 1.12, 0.88],
      [4.96, 2.17, 2.3, 0.88, 0.8],
    ],
    'cream',
    0.1,
  ),
  // Resistor boxes, vents and hatches on the roof.
  box(0, -2.7, 2.45, 1.1, 1.4, 0.16, 'iron', [0.9, 0.95]),
  ...[-3.2, -2.95, -2.7, -2.45, -2.2].map((y) => box(0, y, 2.605, 0.9, 0.09, 0.02, 'charcoal')),
  box(0, 2.6, 2.45, 1.0, 1.7, 0.13, 'steel', [0.9, 0.95]),
  ...[2.15, 3.05].map((y) => box(0, y, 2.575, 0.6, 0.5, 0.025, 'charcoal')),
  box(0, -0.9, 2.455, 0.7, 0.8, 0.05, 'steel'),
  // Pantograph: base, two arms each side, the bow.
  box(0, 0.7, 2.45, 0.9, 0.9, 0.07, 'charcoal'),
  ...spread([-0.34, 0.34], (x) => [
    strut([x, 0.4, 2.5], [x, 1.1, 2.86], 0.045, 'iron'),
    strut([x, 1.1, 2.86], [x * 0.6, 0.7, 3.2], 0.035, 'iron'),
  ]),
  box(0, 1.1, 2.84, 0.74, 0.04, 0.04, 'iron'),
  box(0, 0.7, 3.2, 1.3, 0.05, 0.045, 'charcoal'),
  box(0, 0.82, 3.19, 1.1, 0.04, 0.035, 'steel'),
  ...spread([-1, 1], (side) => [
    ...[-4.2, -2.75, -1.6, -0.55, 0.55, 1.6, 2.75, 4.2].map((y) => strut([side * 1.105, y, 1.34], [side * 1.055, y, 2.2], 0.09, 'cream')),
    box(side * 1.085, 0, 1.9, 0.016, 8.4, 0.03, 'steel'),
    box(side * 1.143, 0, 1.14, 0.012, 8.3, 0.18, 'cream'),
    box(side * 1.146, 0, 0.72, 0.014, 8.3, 0.035, 'charcoal'),
    ...[-2.2, -1.1, 0, 1.1, 2.2].map((y) => box(side * 1.142, y, 0.52, 0.008, 0.016, 0.56, 'charcoal')),
    // Two sliding doors, their leaves and handrails, over a step.
    ...[-3.45, 3.45].flatMap((y) => [
      box(side * 1.145, y, 0.5, 0.018, 1.14, 1.7, 'iron'),
      ...[-0.27, 0.27].map((ahead) => box(side * 1.16, y + ahead, 0.72, 0.012, 0.44, 1.36, 'pane')),
      box(side * 1.17, y, 1.05, 0.012, 0.035, 0.5, 'steel'),
      box(side * 1.17, y, 0.46, 0.1, 1.14, 0.05, 'steel'),
    ]),
    // Bogies: frame, axle boxes and springs.
    ...[-2.6, 2.6].flatMap((y) => [
      box(side * 0.84, y, 0.3, 0.08, 1.6, 0.14, 'charcoal'),
      ...[-0.55, 0.55].map((ahead) => box(side * 0.86, y + ahead, 0.22, 0.08, 0.2, 0.2, 'iron')),
      box(side * 0.9, y, 0.36, 0.06, 0.34, 0.14, 'iron'),
    ]),
    box(side * 1.02, -4.6, 1.75, 0.14, 0.04, 0.04, 'charcoal'),
    box(side * 1.14, -4.62, 1.55, 0.06, 0.1, 0.32, 'charcoal'),
    box(side * 0.62, -4.95, 0.76, 0.2, 0.04, 0.16, 'lamp'),
    box(side * 0.62, 4.95, 0.76, 0.16, 0.04, 0.24, 'red'),
  ]),
  ...railWheels(0.7, [-3.15, -2.05, 2.05, 3.15], 0.3),
  ...[-2.6, 2.6].map((y) => box(0, y, 0.24, 1.3, 1.4, 0.24, 'tyre')),
  box(0, 0, 0.26, 1.7, 2.6, 0.22, 'iron'),
  // Route box, windscreen posts, wiper, fenders.
  box(0, -4.94, 2.2, 1.0, 0.05, 0.2, 'tyre'),
  box(0, -4.968, 2.26, 0.6, 0.01, 0.07, 'lamp'),
  strut([0, -4.91, 1.34], [0, -4.91, 2.18], 0.05, 'charcoal'),
  strut([0.35, -4.93, 1.38], [0.15, -4.93, 1.7], 0.022, 'charcoal'),
  strut([0, 4.91, 1.34], [0, 4.91, 2.18], 0.08, 'green'),
  ...[-4.94, 4.94].map((y) => box(0, y, 0.36, 1.66, 0.12, 0.14, 'charcoal')),
  box(0, -4.96, 0.76, 0.7, 0.02, 0.2, 'cream'),
]
export const taxi = () => [
  ...sedan('yellow'),
  box(0, 0.1, 1.34, 0.5, 0.2, 0.16, 'lamp'),
  ...spread([-0.86, 0.86], (x) => [-0.48, -0.24, 0, 0.24, 0.48].map((y, i) => box(x, y, 0.56, 0.03, 0.24, 0.1, i % 2 ? 'white' : 'black'))),
]
export const policeCar = () => [
  ...sedan('white'),
  box(0, 0, 0.5, 1.72, 1.44, 0.16, 'blue'),
  box(-0.25, 0.1, 1.34, 0.4, 0.2, 0.13, 'alert'),
  box(0.25, 0.1, 1.34, 0.4, 0.2, 0.13, 'blue'),
]
export const pickup = () => [
  box(0, 0, 0.42, 1.1, 4.4, 0.2, 'iron'),
  hull([[-2.36, 0.5, 0.94, 0.84], [-2.24, 0.4, 0.99, 0.89], ...lifted(-1.55, 0.4, 0.4, 1.04, 0.9), [0.2, 0.4, 1.08, 0.9]], 'cream'),
  hull(
    [
      [-2.3, 0.97, 1.02, 0.4, 0.36],
      [-1.08, 1.02, 1.09, 0.5, 0.46],
    ],
    'cream',
    0.02,
  ),
  hull(
    [
      [-1.06, 1.06, 1.1, 0.83, 0.81],
      [-0.66, 1.06, 1.64, 0.83, 0.71],
      [0.14, 1.06, 1.64, 0.83, 0.71],
    ],
    'pane',
    0.02,
  ),
  hull(
    [
      [-0.72, 1.6, 1.69, 0.73, 0.68],
      [0.2, 1.6, 1.69, 0.73, 0.68],
    ],
    'cream',
    0.035,
  ),
  box(0, 0.16, 1.05, 1.62, 0.07, 0.22, 'cream'),
  ...spread([-1, 1], (side) => [
    strut([side * 0.815, -1.04, 1.07], [side * 0.705, -0.66, 1.62], 0.07, 'cream'),
    strut([side * 0.815, 0.12, 1.07], [side * 0.705, 0.12, 1.62], 0.1, 'cream'),
    ...[-0.98, 0.1].map((y) => box(side * 0.901, y, 0.48, 0.008, 0.016, 0.54, 'charcoal')),
    box(side * 0.91, -0.06, 0.92, 0.022, 0.15, 0.035, 'steel'),
    box(side * 0.906, -0.44, 0.7, 0.012, 1.12, 0.06, 'charcoal'),
    box(side * 0.86, -0.45, 0.36, 0.2, 1.0, 0.06, 'iron'),
    box(side * 0.93, -0.98, 1.12, 0.12, 0.04, 0.035, 'charcoal'),
    box(side * 0.99, -0.98, 1.08, 0.07, 0.1, 0.16, 'charcoal'),
    // Walls of the bed, open over the wheels.
    ...shift(
      [hull([[0.24, 0.48, 1.18, 0.055], ...lifted(1.45, 0.4, 0.48, 1.18, 0.055), [2.34, 0.48, 1.18, 0.055]], 'cream', 0.02)],
      side * 0.845,
      0,
    ),
    box(side * 0.845, 1.29, 1.17, 0.13, 2.12, 0.04, 'charcoal'),
    box(side * 0.904, 1.29, 0.98, 0.008, 2.0, 0.014, 'charcoal'),
    // Roll bar behind the cab.
    strut([side * 0.76, 0.34, 1.2], [side * 0.62, 0.3, 1.66], 0.065, 'iron'),
    box(side * 0.62, -2.37, 0.66, 0.34, 0.03, 0.18, 'steel'),
    box(side * 0.62, -2.39, 0.69, 0.26, 0.02, 0.12, 'white'),
    box(side * 0.84, -2.36, 0.66, 0.07, 0.04, 0.18, 'orange'),
    box(side * 0.82, 2.39, 0.82, 0.12, 0.03, 0.3, 'red'),
  ]),
  box(0, 0.3, 1.64, 1.3, 0.065, 0.065, 'iron'),
  // Ribbed floor of the bed and tailgate.
  box(0, 1.28, 0.8, 1.58, 2.1, 0.04, 'iron'),
  ...spread([-0.5, -0.25, 0, 0.25, 0.5], (x) => box(x, 1.28, 0.835, 0.07, 2.04, 0.016, 'charcoal')),
  box(0, 2.34, 0.6, 1.6, 0.07, 0.58, 'cream'),
  box(0, 2.382, 1.02, 0.28, 0.02, 0.05, 'charcoal'),
  box(0, 2.38, 0.74, 1.4, 0.012, 0.014, 'charcoal'),
  box(0, -2.37, 0.62, 0.74, 0.03, 0.28, 'charcoal'),
  ...[0.67, 0.74, 0.81].map((z) => box(0, -2.39, z, 0.68, 0.012, 0.025, 'steel')),
  box(0, -2.4, 0.42, 1.82, 0.12, 0.14, 'steel'),
  box(0, 2.42, 0.42, 1.82, 0.1, 0.12, 'steel'),
  box(0, -1.55, 0.44, 1.36, 0.92, 0.5, 'tyre'),
  ...roadWheels(0.82, [-1.55, 1.45], 0.4, 0.24, 'steel'),
]
// A forward-control tanker: cab over the front axle, the barrel on saddles behind.
export const tankerTruck = () => [
  box(0, 0, 0.55, 1.1, 6.3, 0.2, 'charcoal'),
  hull([[-3.24, 0.66, 1.5, 0.92], [-3.14, 0.55, 1.52, 1], ...lifted(-2.4, 0.45, 0.55, 1.52, 1), [-1.72, 0.55, 1.52, 1]], 'red', 0.08),
  hull(
    [
      [-3.2, 1.5, 1.56, 0.96, 0.94],
      [-3.02, 1.5, 2.18, 0.96, 0.89],
      [-1.76, 1.5, 2.18, 0.96, 0.89],
    ],
    'pane',
    0.02,
  ),
  hull(
    [
      [-3.08, 2.15, 2.27, 0.93, 0.88],
      [-2.9, 2.15, 2.36, 0.94, 0.84],
      [-1.72, 2.15, 2.36, 0.94, 0.84],
    ],
    'red',
    0.06,
  ),
  box(0, -1.79, 1.5, 1.88, 0.1, 0.68, 'red'),
  box(0, -2.2, 2.35, 0.6, 0.55, 0.05, 'iron'),
  ...[-0.7, -0.35, 0, 0.35, 0.7].map((x) => box(x, -2.9, 2.355, 0.1, 0.06, 0.04, 'orange')),
  strut([0, -3.2, 1.52], [0, -3.02, 2.18], 0.05, 'red'),
  box(0, -3.25, 0.86, 1.1, 0.03, 0.46, 'charcoal'),
  ...[0.94, 1.04, 1.14, 1.24].map((z) => box(0, -3.27, z, 1.0, 0.012, 0.035, 'steel')),
  box(0, -3.22, 0.5, 2.04, 0.18, 0.2, 'iron'),
  box(0, -2.4, 0.55, 1.4, 1.04, 0.5, 'tyre'),
  ...spread([-1, 1], (side) => [
    strut([side * 0.945, -3.18, 1.52], [side * 0.885, -3.01, 2.18], 0.07, 'red'),
    strut([side * 0.945, -2.32, 1.52], [side * 0.895, -2.32, 2.18], 0.07, 'red'),
    ...[-2.9, -1.94].map((y) => box(side * 1.001, y, 0.98, 0.008, 0.016, 0.52, 'charcoal')),
    box(side * 1.012, -2.06, 1.34, 0.025, 0.14, 0.04, 'steel'),
    box(side * 0.96, -1.86, 0.5, 0.2, 0.26, 0.05, 'iron'),
    box(side * 1.04, -3.04, 1.66, 0.16, 0.04, 0.035, 'charcoal'),
    box(side * 1.11, -3.04, 1.46, 0.06, 0.1, 0.3, 'charcoal'),
    box(side * 0.72, -3.31, 0.54, 0.26, 0.04, 0.13, 'lamp'),
    box(side * 0.93, -3.31, 0.54, 0.09, 0.04, 0.13, 'orange'),
    // Mudguards over the rear wheels, fuel tank and hose trays.
    ...shift([hull([...lifted(1.3, 0.45, 0.76, 1.04, 0.17), ...lifted(2.4, 0.45, 0.76, 1.04, 0.17)], 'charcoal', 0.03)], side * 0.9, 0), // biome-ignore format: stations
    box(side * 0.88, 3.04, 0.42, 0.32, 0.03, 0.4, 'tyre'),
    tube(side * 0.78, -1.05, 0.62, 0.24, 0.9, 'iron', 'Y', 10),
    ...[-1.3, -0.8].map((y) => tube(side * 0.78, y, 0.62, 0.252, 0.05, 'charcoal', 'Y', 10)),
    box(side * 0.84, 0.05, 0.62, 0.24, 1.1, 0.16, 'iron'),
    tube(side * 0.93, 0.05, 0.84, 0.07, 1.2, 'charcoal', 'Y', 8),
    box(side * 0.74, 3.14, 0.72, 0.28, 0.04, 0.12, 'red'),
    // Handrail along the walkway.
    ...[-1.2, 0.1, 1.6, 2.9].map((y) => box(side * 0.36, y, 2.5, 0.03, 0.03, 0.34, 'iron')),
    box(side * 0.36, 0.85, 2.82, 0.035, 4.16, 0.035, 'steel'),
  ]),
  // The barrel, its dished ends, bands and saddles.
  tube(0, 0.85, 1.66, 0.88, 4.5, 'steel', 'Y', 14),
  tube(0, -1.46, 1.66, 0.72, 0.12, 'steel', 'Y', 14),
  tube(0, 3.16, 1.66, 0.72, 0.12, 'steel', 'Y', 14),
  ...[-0.9, 0.25, 1.45, 2.6].map((y) => tube(0, y, 1.66, 0.895, 0.07, 'iron', 'Y', 14)),
  tube(0, 0.85, 1.66, 0.888, 0.3, 'red', 'Y', 14),
  ...[-0.9, 0.85, 2.6].map((y) => box(0, y, 0.7, 1.2, 0.3, 0.3, 'iron', [0.85, 1])),
  // Walkway with its manholes and vents.
  box(0, 0.85, 2.52, 0.6, 4.3, 0.04, 'iron'),
  ...spread([-0.5, 0.85, 2.2], (y) => [
    cyl(0, y, 2.55, 0.23, 0.08, 'steel', 10),
    cyl(0, y, 2.63, 0.17, 0.03, 'charcoal', 10),
    box(0, y - 0.22, 2.56, 0.1, 0.06, 0.06, 'charcoal'),
  ]),
  ...[0.17, 1.52].map((y) => cyl(0, y, 2.55, 0.06, 0.14, 'red', 8)),
  // Ladder at the back, outlet valve and bumper.
  ...spread([0.25, 0.55], (x) => [box(x, 3.28, 0.6, 0.04, 0.04, 2.15, 'iron'), box(x, 3.2, 2.5, 0.04, 0.16, 0.04, 'iron')]),
  ...[0.85, 1.15, 1.45, 1.75, 2.05, 2.35].map((z) => box(0.4, 3.28, z, 0.3, 0.03, 0.03, 'steel')),
  tube(-0.25, 3.24, 1.05, 0.1, 0.16, 'charcoal', 'Y', 8),
  tube(-0.25, 3.33, 1.05, 0.13, 0.03, 'red', 'Y', 8),
  box(0, 3.16, 0.55, 1.9, 0.08, 0.16, 'iron'),
  box(0, 3.205, 0.58, 0.4, 0.012, 0.1, 'white'),
  ...roadWheels(0.89, [-2.4, 1.3, 2.4], 0.45, 0.3, 'steel'),
]
// A ring standing across the X axis, such as the rim of a spoked wheel.
const hoop = (x: number, y: number, z: number, r: number, thick: number, width: number, color: Color, sides = 16): Part => {
  const vertices = [-width / 2, width / 2].flatMap((across) =>
    [r, r - thick].flatMap((radius) =>
      Array.from({ length: sides }, (_, i): Vec3 => {
        const angle = (2 * Math.PI * i) / sides
        return [x + across, y + radius * Math.cos(angle), z + radius * Math.sin(angle)]
      }),
    ),
  )
  const [a, b, c, d] = [0, sides, 2 * sides, 3 * sides]
  const faces = Array.from({ length: sides }, (_, i) => {
    const j = (i + 1) % sides
    return [
      [a + i, a + j, c + j, c + i],
      [b + i, d + i, d + j, b + j],
      [c + i, c + j, d + j, d + i],
      [a + i, b + i, b + j, a + j],
    ]
  }).flat()
  return { vertices, faces, color: palette.index(color) }
}

// A hand-pulled rickshaw: spoked wheels, padded seat, folding hood and two long shafts.
export const rickshaw = () => [
  ...spread([-1, 1], (side) => [
    hoop(side * 0.49, 0.45, 0.45, 0.45, 0.05, 0.06, 'tyre'),
    hoop(side * 0.49, 0.45, 0.45, 0.4, 0.03, 0.04, 'wood_dark'),
    ...[0, 30, 60, 90, 120, 150].map((angle) =>
      move(rotate(box(0, 0, -0.38, 0.018, 0.024, 0.76, 'wood'), angle, 'X'), side * 0.49, 0.45, 0.45),
    ),
    tube(side * 0.5, 0.45, 0.45, 0.07, 0.12, 'gold', 'X', 8),
    // Mudguard over the wheel.
    ...[
      [
        [0.02, 0.8],
        [0.18, 0.93],
        [0.18, 0.96],
        [0.02, 0.83],
      ],
      [
        [0.18, 0.93],
        [0.72, 0.93],
        [0.72, 0.96],
        [0.18, 0.96],
      ],
      [
        [0.72, 0.93],
        [0.9, 0.78],
        [0.9, 0.81],
        [0.72, 0.96],
      ],
    ].map((outline) => fin(outline as [number, number][], side * 0.49, 0.1, 'black')),
    // Sides of the body, armrests and lamp.
    fin([[0.08, 0.56], [0.86, 0.56], [0.9, 0.98], [0.6, 0.94], [0.12, 0.76]], side * 0.37, 0.05, 'red'), // biome-ignore format: outline
    box(side * 0.37, 0.42, 0.88, 0.07, 0.52, 0.04, 'wood_dark'),
    box(side * 0.4, 0.14, 0.84, 0.05, 0.06, 0.09, 'gold'),
    box(side * 0.4, 0.105, 0.86, 0.035, 0.012, 0.05, 'lamp'),
    // Shafts, their brass collars and grips.
    box(side * 0.34, -0.4, 0.54, 0.05, 1.3, 0.05, 'wood_dark'),
    strut([side * 0.34, -0.86, 0], [side * 0.34, -0.8, 0.55], 0.035, 'iron'),
    box(side * 0.34, -1.12, 0.61, 0.06, 0.1, 0.05, 'black'),
    box(side * 0.34, -0.75, 0.535, 0.062, 0.05, 0.062, 'gold'),
    // Springs under the body.
    strut([side * 0.34, 0.25, 0.44], [side * 0.34, 0.45, 0.58], 0.04, 'iron'),
    strut([side * 0.34, 0.65, 0.44], [side * 0.34, 0.45, 0.58], 0.04, 'iron'),
  ]),
  tube(0, 0.45, 0.45, 0.025, 0.96, 'iron', 'X', 6),
  box(0, -1.09, 0.55, 0.63, 0.04, 0.035, 'wood'),
  // Footboard, seat and buttoned back.
  box(0, 0.08, 0.52, 0.68, 0.36, 0.04, 'wood'),
  ...[-0.08, 0.04, 0.16].map((y) => box(0, y + 0.04, 0.558, 0.62, 0.03, 0.012, 'wood_dark')),
  box(0, 0.5, 0.56, 0.68, 0.64, 0.14, 'wood_dark'),
  box(0, 0.48, 0.7, 0.66, 0.54, 0.09, 'cream', [0.96, 0.95]),
  fin([[0.74, 0.68], [0.86, 0.66], [0.94, 1.16], [0.82, 1.18]], 0, 0.7, 'wood_dark'), // biome-ignore format: outline
  fin([[0.69, 0.79], [0.75, 0.79], [0.825, 1.13], [0.765, 1.14]], 0, 0.6, 'cream'), // biome-ignore format: outline
  ...[-0.15, 0.15].map((x) => strut([x, 0.705, 0.8], [x, 0.775, 1.13], 0.018, 'khaki')),
  // The hood: canvas panels over their darker bows.
  ...spread(
    [
      [
        [0.93, 0.98],
        [0.98, 1.3],
        [0.94, 1.31],
        [0.89, 1.0],
      ],
      [
        [0.98, 1.3],
        [0.82, 1.54],
        [0.8, 1.5],
        [0.94, 1.31],
      ],
      [
        [0.82, 1.54],
        [0.54, 1.65],
        [0.54, 1.61],
        [0.8, 1.5],
      ],
      [
        [0.54, 1.65],
        [0.26, 1.6],
        [0.27, 1.56],
        [0.54, 1.61],
      ],
    ] as [number, number][][],
    (outline) => [fin(outline, 0, 0.78, 'charcoal'), ...[-0.4, 0.4].map((x) => fin(outline, x, 0.035, 'black'))],
  ),
  ...spread([-0.4, 0.4], (x) => [
    strut([x, 0.72, 0.9], [x, 0.94, 1.3], 0.025, 'iron'),
    strut([x, 0.72, 0.9], [x, 0.3, 1.58], 0.022, 'iron'),
  ]),
]
// A flat river boat with a woven mat shelter and a sculling oar at the stern.
export const sampan = () => [
  hull(
    [
      [-2.5, 0.5, 0.74, 0.16, 0.24],
      [-1.9, 0.14, 0.6, 0.34, 0.54],
      [-1, 0, 0.48, 0.46, 0.68],
      [1.2, 0, 0.48, 0.48, 0.7],
      [2, 0.1, 0.58, 0.4, 0.62],
      [2.45, 0.34, 0.72, 0.3, 0.46],
    ],
    'wood_dark',
    0.06,
  ),
  // Deck planks and their seams.
  slab([[-0.2, -2.38], [0.2, -2.38], [0.46, -1.88], [-0.46, -1.88]], 0.6, 0.145, 'wood'), // biome-ignore format: outline
  box(0, -0.4, 0.47, 1.2, 2.9, 0.025, 'wood'),
  box(0, 1.9, 0.5, 1.04, 0.7, 0.1, 'wood'),
  ...[-0.36, -0.12, 0.12, 0.36].map((x) => box(x, -0.4, 0.494, 0.012, 2.86, 0.008, 'wood_dark')),
  ...[-1.86, -1.05, 1.28].map((y) => box(0, y, 0.47, 1.3, 0.09, 0.09, 'wood_light')),
  ...spread([-1, 1], (side) => [
    sweep([[side * 0.23, -2.47, 0.72], [side * 0.53, -1.9, 0.59], [side * 0.66, -1, 0.47], [side * 0.68, 1.2, 0.47], [side * 0.59, 2, 0.57], [side * 0.43, 2.43, 0.71]], 0.07, 0.075, 'wood_light'), // biome-ignore format: gunwale
    box(side * 0.665, 0.1, 0.26, 0.04, 2.3, 0.05, 'wood'),
    // Posts at the ends of the shelter.
    ...[-0.5, 1.5].map((y) => box(side * 0.57, y, 0.48, 0.06, 0.06, 0.18, 'wood_light')),
  ]),
  // The arched shelter, open at both ends, and its bamboo hoops.
  ...spread([0, 1, 2, 3, 4, 5], (i) => {
    const at = (k: number, reach: number): [number, number] => {
      const angle = (k * Math.PI) / 6
      return [-Math.cos(angle) * 0.62 * reach, 0.5 + Math.sin(angle) * 0.68 * reach]
    }
    const panel = [at(i, 1), at(i + 1, 1), at(i + 1, 0.93), at(i, 0.93)]
    const hoopPart = [at(i, 1.035), at(i + 1, 1.035), at(i + 1, 0.9), at(i, 0.9)]
    return [
      turned([fin(panel, 0, 2, 'khaki')], 90)[0]!,
      ...[-0.98, -0.33, 0.33, 0.98].map((y) => shift([turned([fin(hoopPart, 0, 0.06, 'wood')], 90)[0]!], 0, y)[0]!),
    ].map((part) => move(part, 0, 0.5, 0))
  }),
  ...[-0.31, 0.31].map((x) => box(x, 0.5, 1.085, 0.03, 2.02, 0.02, 'wood')),
  // Cargo forward: a crate, baskets, a coil of rope and a pole.
  box(-0.18, -1.35, 0.49, 0.42, 0.42, 0.28, 'wood_light'),
  ...[-1.51, -1.19].map((y) => box(-0.18, y, 0.49, 0.44, 0.05, 0.3, 'wood')),
  cyl(0.28, -0.82, 0.49, 0.14, 0.24, 'khaki', 8, 0.19),
  cyl(0.28, -0.82, 0.73, 0.2, 0.03, 'wood_dark', 8),
  cyl(-0.28, -0.8, 0.49, 0.12, 0.2, 'khaki', 8, 0.15),
  cyl(-0.28, -0.8, 0.69, 0.11, 0.02, 'leaf_dark', 8),
  cyl(0.05, -1.95, 0.74, 0.14, 0.05, 'sand', 10),
  cyl(0.05, -1.95, 0.79, 0.07, 0.02, 'wood_dark', 8),
  box(0.46, -0.9, 0.56, 0.04, 2.2, 0.04, 'wood_light'),
  // The oar on its pin, and a lantern.
  box(0.2, 1.95, 0.6, 0.06, 0.08, 0.22, 'wood'),
  strut([0.05, 1.5, 0.92], [0.34, 2.45, 0.66], 0.045, 'wood_light'),
  strut([0.34, 2.45, 0.66], [0.4, 2.57, 0.25], 0.08, 'wood'),
  box(-0.35, 2.25, 0.6, 0.035, 0.035, 0.42, 'wood_dark'),
  box(-0.35, 2.25, 0.98, 0.11, 0.11, 0.13, 'lamp'),
  box(-0.35, 2.25, 1.11, 0.15, 0.15, 0.03, 'charcoal'),
]
// A rail on posts along points of a same side.
const railing = (x: number, from: number, to: number, z: number, step = 1): Part[] => {
  const count = Math.max(1, Math.round((to - from) / step))
  return [
    ...Array.from({ length: count + 1 }, (_, i) => box(x, from + ((to - from) * i) / count, z, 0.05, 0.05, 0.5, 'iron')),
    box(x, (from + to) / 2, z + 0.5, 0.06, to - from, 0.05, 'steel'),
  ]
}

// A small coaster: two holds with their derricks forward, the house and funnel aft.
export const freighter = () => [
  ...(
    [
      [0, 0.45, 'red', 0.9],
      [0.45, 1.5, 'black', 1],
    ] as const
  ).map(([bottom, top, color, share]) =>
    hull(
      [
        [-8.8, bottom + (1 - share) * 2, top, 0.08, color === 'red' ? 0.1 : 0.2],
        [-7.4, bottom, top, 1.25 * share, color === 'red' ? 1.28 : 1.5],
        [-5.2, bottom, top, 2.14 * share + (color === 'red' ? 0.05 : 0), color === 'red' ? 2.1 : 2.4],
        [6.6, bottom, top, color === 'red' ? 2.1 : 2.25, color === 'red' ? 2.15 : 2.4],
        [8.6, bottom, top, color === 'red' ? 1.5 : 1.7, color === 'red' ? 1.65 : 1.95],
      ],
      color,
      0.04,
    ),
  ),
  slab([[-0.12, -8.72], [0.12, -8.72], [1.42, -7.4], [2.3, -5.2], [2.3, 6.6], [1.86, 8.52], [-1.86, 8.52], [-2.3, 6.6], [-2.3, -5.2], [-1.42, -7.4]], 1.5, 0.08, 'wood'), // biome-ignore format: deck
  ...spread([-1, 1], (side) => [
    sweep([[side * 0.16, -8.74, 1.5], [side * 1.45, -7.4, 1.5], [side * 2.34, -5.2, 1.5], [side * 2.34, 6.6, 1.5], [side * 1.9, 8.55, 1.5]], 0.12, 0.4, 'black'), // biome-ignore format: bulwark
    sweep([[side * 0.16, -8.74, 1.9], [side * 1.45, -7.4, 1.9], [side * 2.34, -5.2, 1.9], [side * 2.34, 6.6, 1.9], [side * 1.9, 8.55, 1.9]], 0.16, 0.06, 'wood_dark'), // biome-ignore format: rail
    // Anchors, portholes and rubbing strake.
    box(side * 1.14, -7.38, 0.66, 0.08, 0.1, 0.66, 'iron'),
    box(side * 1.15, -7.38, 0.62, 0.1, 0.5, 0.1, 'iron'),
    box(side * 2.41, 0.7, 0.95, 0.05, 11.6, 0.1, 'iron'),
    ...[4, 4.8, 5.6].map((y) => tube(side * 2.35, y, 1.22, 0.14, 0.03, 'pane', 'X', 8)),
    // Bollards and mooring winches.
    ...[-6.4, -0.9, 7.6].flatMap((y) =>
      [-0.2, 0.2].map((ahead) => cyl(side * (y < -6 ? 1.35 : 1.75), y + ahead, 1.58, 0.1, 0.34, 'iron', 8)),
    ),
  ]),
  box(0, 8.57, 1.5, 3.8, 0.1, 0.4, 'black'),
  // Forecastle: windlass, chains, jackstaff.
  tube(0, -6.9, 1.85, 0.22, 1.2, 'iron', 'X', 8),
  ...spread([-0.4, 0.4], (x) => [box(x, -6.9, 1.58, 0.14, 0.4, 0.3, 'charcoal'), box(x, -7.4, 1.58, 0.1, 0.8, 0.06, 'charcoal')]),
  cyl(0, -8.4, 1.55, 0.05, 1.5, 'iron', 6),
  // The two holds: coaming, ribbed covers and cleats.
  ...spread([-4, 0.4], (y) => [
    box(0, y, 1.58, 3, 3, 0.34, 'iron'),
    box(0, y, 1.92, 2.86, 2.86, 0.1, 'olive_dark'),
    ...[-1.1, -0.55, 0, 0.55, 1.1].map((ahead) => box(0, y + ahead, 2.02, 2.8, 0.14, 0.05, 'olive')),
    ...spread([-1.52, 1.52], (x) => [-1, 0, 1].map((ahead) => box(x, y + ahead, 1.76, 0.06, 0.14, 0.18, 'charcoal'))),
  ]),
  // Masts with their derricks, winches and stays.
  ...spread([-6, -1.8], (y) => [
    cyl(0, y, 1.58, 0.17, 3.5, 'sand', 8, 0.11),
    box(0, y, 4.5, 1.3, 0.09, 0.09, 'sand'),
    box(0, y, 5.08, 0.12, 0.12, 0.1, 'lamp'),
    box(0, y + 0.06, 1.58, 0.7, 0.35, 0.3, 'iron'),
    strut([0, y + 0.15, 2.1], [0.2, y + 2.6, 3.35], 0.11, 'sand'),
    strut([0.2, y + 2.6, 3.35], [0, y + 0.05, 4.9], 0.03, 'charcoal'),
    strut([0.2, y + 2.58, 2.35], [0.2, y + 2.58, 3.35], 0.025, 'charcoal'),
    box(0.2, y + 2.58, 2.22, 0.12, 0.08, 0.16, 'iron'),
  ]),
  // Cargo left on deck.
  box(-1.75, -2.1, 1.58, 0.6, 0.6, 0.5, 'wood_light'),
  box(-1.75, -2.1, 2.08, 0.66, 0.08, 0.04, 'wood_dark'),
  ...[2.5, 2.9].map((y) => cyl(1.8, y, 1.58, 0.18, 0.5, 'field_grey', 8)),
  // Deck house, its doors and rows of windows.
  box(0, 5.3, 1.58, 3.6, 3.8, 1.5, 'white'),
  box(0, 5.3, 3.08, 3.9, 4, 0.09, 'iron'),
  ...spread([-1, 1], (side) => [
    ...[3.9, 4.6, 5.3, 6.7].map((y) => box(side * 1.805, y, 2.3, 0.02, 0.38, 0.4, 'pane')),
    box(side * 1.806, 6, 1.6, 0.025, 0.55, 1.2, 'charcoal'),
    ...railing(side * 1.9, 3.35, 7.25, 3.17),
    // Lifeboats in their davits.
    ...shift(
      [
        hull(
          [
            [-0.85, 0.22, 0.42, 0.06, 0.1],
            [-0.5, 0, 0.42, 0.18, 0.32],
            [0.5, 0, 0.42, 0.18, 0.32],
            [0.85, 0.22, 0.42, 0.06, 0.1],
          ],
          'orange',
        ),
        slab([[-0.1, -0.8], [0.1, -0.8], [0.28, -0.45], [0.28, 0.45], [0.1, 0.8], [-0.1, 0.8], [-0.28, 0.45], [-0.28, -0.45]], 0.42, 0.06, 'khaki'), // biome-ignore format: cover
        ...[-0.55, 0.55].map((y) => box(0, y, -0.14, 0.4, 0.1, 0.18, 'iron')),
      ],
      side * 1.55,
      6,
      3.34,
    ),
  ]),
  ...[-1.2, -0.4, 0.4, 1.2].map((x) => box(x, 3.395, 2.3, 0.42, 0.02, 0.4, 'pane')),
  // The bridge with its wings.
  box(0, 4.35, 3.17, 2.6, 1.7, 1, 'white'),
  box(0, 4.35, 3.6, 2.64, 1.74, 0.4, 'pane'),
  ...[-1.31, -0.65, 0, 0.65, 1.31].map((x) => box(x, 3.49, 3.6, 0.08, 0.05, 0.4, 'white')),
  box(0, 4.35, 4.17, 2.85, 1.95, 0.1, 'white'),
  box(0, 3.75, 3.1, 4.6, 0.7, 0.08, 'wood'),
  ...spread([-2.27, 2.27], (x) => [box(x, 3.75, 3.18, 0.06, 0.7, 0.45, 'white'), box(x * 0.79, 3.43, 3.18, 0.96, 0.06, 0.45, 'white')]),
  cyl(0.6, 4, 4.27, 0.03, 0.9, 'iron', 6),
  box(0.6, 4, 4.9, 0.9, 0.08, 0.1, 'steel'),
  ...spread([-0.7, 0], (x) => [cyl(x, 4.6, 4.27, 0.14, 0.14, 'iron', 8), cyl(x, 4.6, 4.41, 0.18, 0.05, 'charcoal', 8)]),
  // Funnel with its band, vents and the ensign staff.
  oval(0, 6, 3.17, 0.6, 0.75, 1.75, 'red', 0.92, 12),
  oval(0, 6, 4.5, 0.575, 0.72, 0.2, 'white', 1, 12),
  oval(0, 6, 4.92, 0.57, 0.71, 0.24, 'black', 1, 12),
  oval(0, 6, 5.16, 0.4, 0.5, 0.02, 'tyre', 1, 10),
  ...spread([-1.2, 1.2], (x) => [
    cyl(x, 7.1, 3.17, 0.12, 0.6, 'white', 8),
    tube(x, 7.03, 3.8, 0.19, 0.26, 'white', 'Y', 8),
    tube(x, 6.89, 3.8, 0.13, 0.03, 'red', 'Y', 8),
  ]),
  strut([0, 8.4, 1.58], [0, 8.75, 3.1], 0.05, 'iron'),
  ...railing(0, 7.5, 8.3, 1.58, 0.4),
]
// A surfaced patrol submarine, half under water: casing, conning tower, deck gun.
export const submarine = () => [
  hull(
    [
      [-7.9, 0.9, 1.45, 0.2],
      [-7, 0.3, 1.55, 0.6, 0.45],
      [-5, 0, 1.55, 1.25, 0.75],
      [-2, 0, 1.55, 1.38, 0.8],
      [2.5, 0, 1.55, 1.38, 0.8],
      [5.5, 0.05, 1.45, 0.9, 0.55],
      [7.9, 0.55, 1.05, 0.18],
    ],
    'iron',
    0.55,
  ),
  // The flat casing, plated, with its flood slots.
  hull(
    [
      [-7.85, 1.4, 1.67, 0.1],
      [-5.6, 1.45, 1.67, 0.6],
      [3.5, 1.45, 1.67, 0.64],
      [6.4, 1.15, 1.67, 0.3],
    ],
    'charcoal',
    0.04,
  ),
  ...[-5.6, -4.4, -1.9, 2.4, 3.6, 4.8].map((y) => box(0, y, 1.668, 0.9, 0.025, 0.008, 'tyre')),
  ...spread([-1, 1], (side) => [
    ...[-4.4, -3.9, -3.4, -2.9, -2.4, -1.9, 2, 2.5, 3, 3.5].map((y) => box(side * 0.63, y, 1.53, 0.02, 0.28, 0.08, 'tyre')),
    // Rubbing strake along the saddle tanks.
    box(side * 1.375, 0.25, 0.82, 0.05, 4.5, 0.07, 'charcoal'),
    // Railing abreast the tower.
    ...[-4.2, -3, -1.8, 2, 3.2, 4.4].map((y) => box(side * 0.56, y, 1.66, 0.04, 0.04, 0.46, 'steel')),
    box(side * 0.56, -3, 2.1, 0.03, 2.4, 0.03, 'steel'),
    box(side * 0.56, 3.2, 2.1, 0.03, 2.4, 0.03, 'steel'),
    // Dive planes and bow torpedo tubes.
    slab(
      [
        [side * 0.5, -6.3],
        [side * 1.32, -5.95],
        [side * 1.32, -5.55],
        [side * 0.9, -5.4],
      ],
      0.72,
      0.09,
      'charcoal',
    ),
    slab(
      [
        [side * 0.4, 6.1],
        [side * 1.2, 6.55],
        [side * 1.2, 6.95],
        [side * 0.3, 7],
      ],
      0.72,
      0.09,
      'charcoal',
    ),
    tube(side * 0.7, -6.75, 0.98, 0.14, 0.4, 'charcoal', 'Y', 8),
  ]),
  // Hatches.
  ...spread([-5, 3], (y) => [
    cyl(0, y, 1.66, 0.34, 0.07, 'iron', 10),
    cyl(0, y, 1.73, 0.25, 0.04, 'steel', 10),
    box(0, y, 1.77, 0.3, 0.05, 0.03, 'charcoal'),
  ]),
  // Conning tower, its open bridge and fittings.
  hull(
    [
      [-1.15, 1.6, 2.85, 0.28],
      [-0.55, 1.6, 2.92, 0.62, 0.58],
      [1, 1.6, 2.92, 0.6, 0.56],
      [1.85, 1.6, 2.72, 0.24, 0.2],
    ],
    'iron',
    0.06,
  ),
  box(0, 0.25, 2.922, 0.8, 1.3, 0.008, 'tyre'),
  ...spread([-1, 1], (side) => [
    strut([side * 0.25, -1.08, 2.85], [side * 0.5, -0.57, 3.15], 0.07, 'iron'),
    box(side * 0.52, 0.2, 2.92, 0.08, 1.6, 0.24, 'iron'),
    box(side * 0.61, 0.25, 2.5, 0.02, 1.2, 0.04, 'charcoal'),
    ...[-0.2, 0.3, 0.8].map((y) => tube(side * 0.615, y, 2.3, 0.09, 0.02, 'pane', 'X', 8)),
  ]),
  box(0, -0.57, 2.92, 1.06, 0.08, 0.24, 'iron'),
  ...[1.9, 2.15, 2.4, 2.65].map((z) => box(0, 1.9 - (z - 1.9) * 0.02, z, 0.34, 0.06, 0.035, 'steel')),
  cyl(0, 0, 2.92, 0.16, 0.36, 'charcoal', 8),
  cyl(0, 0, 3.28, 0.05, 1.15, 'steel', 6),
  box(0, -0.04, 4.4, 0.11, 0.18, 0.1, 'charcoal'),
  cyl(0, 0.5, 2.92, 0.09, 0.4, 'charcoal', 8),
  cyl(0, 0.5, 3.32, 0.035, 0.75, 'steel', 6),
  cyl(-0.3, 0.9, 2.92, 0.025, 0.9, 'iron', 6),
  box(0, 1.5, 2.8, 0.14, 0.14, 0.14, 'red'),
  // The deck gun on its pedestal.
  cyl(0, -2.9, 1.66, 0.34, 0.1, 'charcoal', 10),
  cyl(0, -2.9, 1.76, 0.18, 0.36, 'iron', 8),
  box(0, -2.85, 2.06, 0.3, 0.55, 0.24, 'charcoal'),
  tube(0, -3.55, 2.2, 0.065, 1.4, 'iron', 'Y', 8),
  tube(0, -4.22, 2.2, 0.085, 0.16, 'charcoal', 'Y', 8),
  box(0, -3.02, 1.98, 0.9, 0.06, 0.06, 'iron'),
  ...[-0.45, 0.45].map((x) => box(x, -3.02, 1.94, 0.12, 0.12, 0.14, 'steel')),
  // Bow cleats, jumping wire stays and rudder.
  box(0, -7.5, 1.66, 0.1, 0.4, 0.1, 'steel'),
  strut([0, -7.6, 1.66], [0, -0.75, 3.15], 0.022, 'charcoal'),
  strut([0, 6.2, 1.66], [0, 1.6, 2.86], 0.022, 'charcoal'),
  fin(
    [
      [6.9, 0.9],
      [7.75, 0.9],
      [7.9, 1.75],
      [7.35, 1.75],
    ],
    0,
    0.1,
    'charcoal',
  ),
]
// A crawler: the belt with its cleats, idlers, rollers and frame.
const crawler = (x: number): Part[] => [
  fin([[-1.7, 0.22], [-1.44, 0], [1.44, 0], [1.7, 0.22], [1.7, 0.42], [1.44, 0.64], [-1.44, 0.64], [-1.7, 0.42]], x, 0.44, 'tyre'), // biome-ignore format: belt
  ...Array.from({ length: 12 }, (_, i) => box(x, -1.37 + i * 0.249, 0.636, 0.5, 0.09, 0.035, 'charcoal')),
  ...[-1, 1].flatMap((side) => {
    const face = x + side * 0.225
    return [
      box(face, 0, 0.18, 0.03, 2.5, 0.28, 'iron'),
      ...[-1.36, 1.36].flatMap((y) => [
        tube(face + side * 0.01, y, 0.32, 0.25, 0.03, 'iron', 'X', 12),
        tube(face + side * 0.03, y, 0.32, 0.09, 0.03, 'steel', 'X', 8),
      ]),
      ...[-0.72, -0.24, 0.24, 0.72].map((y) => tube(face + side * 0.015, y, 0.17, 0.13, 0.03, 'charcoal', 'X', 8)),
    ]
  }),
]

// A tracked digger: rounded counterweight, glazed cab, gooseneck boom and toothed bucket.
export const excavator = () => [
  ...spread([-0.9, 0.9], crawler),
  box(0, 0, 0.3, 1.5, 1.6, 0.34, 'charcoal'),
  cyl(0, 0.1, 0.64, 0.66, 0.2, 'iron', 12),
  // Deck, engine cover and counterweight.
  box(0, 0.25, 0.84, 2, 1.9, 0.14, 'charcoal'),
  hull(
    [
      [1.05, 0.9, 1.72, 1],
      [1.5, 0.9, 1.7, 0.98],
      [1.78, 1.02, 1.6, 0.76],
    ],
    'charcoal',
    0.18,
  ),
  hull(
    [
      [0.62, 0.96, 1.62, 0.98],
      [1.08, 0.96, 1.62, 0.98],
    ],
    'yellow',
    0.08,
  ),
  box(0.69, -0.02, 0.96, 0.6, 1.3, 0.58, 'yellow', [0.94, 0.96]),
  ...[-0.4, -0.22, -0.04, 0.14].map((y) => box(0.994, y, 1.1, 0.012, 0.09, 0.3, 'charcoal')),
  box(0.69, -0.2, 1.538, 0.4, 0.5, 0.02, 'iron'),
  ...[0.75, 0.95].map((y) => box(-0.2, y, 1.6, 1.1, 0.07, 0.04, 'charcoal')),
  box(0.45, 0.85, 1.6, 0.6, 0.4, 0.05, 'iron'),
  cyl(0.7, 0.62, 1.54, 0.08, 0.6, 'iron', 8),
  cyl(0.7, 0.62, 2.12, 0.1, 0.1, 'charcoal', 8),
  ...[0.04, 1.12].map((y) => box(0.96, y, 1.6, 0.03, 0.03, 0.36, 'steel')),
  box(0.96, 0.58, 1.95, 0.035, 1.12, 0.035, 'steel'),
  ...spread([-1, 1], (side) => [box(side * 0.82, 1.765, 1.18, 0.14, 0.05, 0.16, 'red')]),
  // The cab, glazed all round.
  ...shift(
    [
      box(0, 0, 0.96, 0.9, 1.2, 0.5, 'yellow'),
      hull(
        [
          [-0.6, 1.45, 2.4, 0.43, 0.39],
          [0.56, 1.45, 2.4, 0.43, 0.39],
        ],
        'pane',
        0.02,
      ),
      box(0, -0.02, 2.39, 0.88, 1.26, 0.1, 'yellow', [0.9, 0.92]),
      box(0, 0.1, 2.49, 0.4, 0.4, 0.03, 'iron'),
      box(0.24, -0.5, 2.49, 0.14, 0.1, 0.09, 'orange'),
      box(0, 0.56, 1.45, 0.82, 0.08, 0.5, 'yellow'),
      ...[-1, 1].flatMap((side) => [
        ...[-0.59, 0.55].map((y) => strut([side * 0.43, y, 1.45], [side * 0.39, y, 2.4], 0.07, 'yellow')),
        strut([side * 0.433, 0.05, 1.45], [side * 0.395, 0.05, 2.4], 0.05, 'yellow'),
        box(side * 0.456, 0.2, 1.22, 0.012, 0.14, 0.035, 'charcoal'),
        box(side * 0.452, -0.1, 1.0, 0.008, 0.016, 0.42, 'charcoal'),
      ]),
    ],
    -0.52,
    0,
  ),
  // Gooseneck boom, stick and their rams.
  box(0.24, -0.55, 0.9, 0.5, 0.5, 0.2, 'iron'),
  fin([[-0.75, 0.98], [-0.3, 1.02], [-0.98, 2.38], [-1.22, 2.16]], 0.24, 0.24, 'yellow'), // biome-ignore format: outline
  fin([[-1.22, 2.16], [-0.98, 2.38], [-1.55, 2.5], [-1.6, 2.24]], 0.24, 0.24, 'yellow'), // biome-ignore format: outline
  fin([[-1.42, 2.46], [-1.66, 2.34], [-2.18, 0.72], [-1.98, 0.66]], 0.24, 0.18, 'yellow'), // biome-ignore format: outline
  ...spread(
    [
      [-0.75, 0.98],
      [-1.52, 2.34],
      [-2.08, 0.7],
    ] as const,
    ([y, z]) => tube(0.24, y, z, 0.08, 0.34, 'charcoal', 'X', 8),
  ),
  ...[0.06, 0.42].flatMap((x) => [
    strut([x, -0.82, 0.86], [x, -0.92, 1.42], 0.09, 'iron'),
    strut([x, -0.92, 1.42], [x, -1.04, 2.14], 0.055, 'steel'),
  ]),
  strut([0.24, -0.82, 2.26], [0.24, -1.16, 2.56], 0.09, 'iron'),
  strut([0.24, -1.16, 2.56], [0.24, -1.5, 2.6], 0.055, 'steel'),
  // The bucket, open upwards and to the back, with its teeth.
  fin([[-1.72, 0.22], [-1.8, 0.2], [-2.08, 0.72], [-2.0, 0.74]], 0.24, 0.72, 'iron'), // biome-ignore format: outline
  fin([[-1.72, 0.22], [-2.02, 0.02], [-2.04, 0.1], [-1.8, 0.26]], 0.24, 0.72, 'iron'), // biome-ignore format: outline
  fin([[-2.02, 0.02], [-2.46, 0.04], [-2.46, 0.09], [-2.04, 0.1]], 0.24, 0.72, 'iron'), // biome-ignore format: outline
  ...[-0.14, 0.62].map((x) => fin([[-1.74, 0.22], [-2.04, 0.04], [-2.46, 0.06], [-2.24, 0.52], [-2.04, 0.72]], x, 0.05, 'charcoal')), // biome-ignore format: outline
  ...[-0.03, 0.15, 0.33, 0.51].map((x) =>
    fin(
      [
        [-2.42, 0.03],
        [-2.62, 0],
        [-2.42, 0.11],
      ],
      x,
      0.07,
      'steel',
    ),
  ),
]
// A dozer on the excavator's crawlers: curved blade, push arms, rear ripper.
export const bulldozer = () => [
  ...shift(spread([-0.98, 0.98], crawler), 0, 0.2),
  box(0, 0.2, 0.3, 1.5, 2.7, 0.4, 'charcoal'),
  // Engine hood, its grille and side louvres.
  hull(
    [
      [-1.42, 0.68, 1.34, 0.52, 0.42],
      [-1.26, 0.68, 1.46, 0.56, 0.46],
      [0, 0.68, 1.52, 0.6, 0.5],
    ],
    'yellow',
    0.1,
  ),
  box(0, -1.43, 0.76, 0.74, 0.04, 0.5, 'charcoal'),
  ...[0.82, 0.94, 1.06, 1.18].map((z) => box(0, -1.456, z, 0.66, 0.012, 0.035, 'iron')),
  ...spread([-1, 1], (side) => [
    ...[-1.0, -0.8, -0.6, -0.4].map((y) => box(side * 0.592, y, 0.86, 0.02, 0.09, 0.34, 'charcoal')),
    box(side * 0.4, -1.4, 1.28, 0.14, 0.08, 0.1, 'lamp'),
  ]),
  cyl(0.28, -0.7, 1.48, 0.075, 0.62, 'iron', 8),
  cyl(0.28, -0.7, 2.08, 0.095, 0.08, 'charcoal', 8),
  cyl(-0.24, -0.4, 1.48, 0.12, 0.12, 'charcoal', 8),
  // Deck over the tracks, tank and toolbox.
  box(0, 0.72, 0.7, 1.4, 1.5, 0.22, 'yellow'),
  ...spread([-1, 1], (side) => [
    box(side * 0.96, 0.65, 0.7, 0.52, 1.6, 0.06, 'charcoal'),
    box(side * 0.94, 1.12, 0.76, 0.4, 0.6, 0.34, 'yellow', [0.94, 0.94]),
    box(side * 0.94, 1.12, 1.102, 0.16, 0.1, 0.035, 'charcoal'),
    box(side * 0.82, 1.62, 0.76, 0.14, 0.05, 0.14, 'red'),
  ]),
  // Open cab with its protective roof.
  box(0, 0.14, 0.92, 1.24, 0.12, 0.66, 'yellow'),
  box(0, 0.76, 0.92, 0.5, 0.5, 0.2, 'iron'),
  box(0, 0.76, 1.12, 0.56, 0.52, 0.12, 'charcoal'),
  box(0, 1.08, 1.2, 0.56, 0.12, 0.56, 'charcoal'),
  ...spread([-0.22, 0.22], (x) => [
    strut([x, 0.24, 1.55], [x, 0.4, 1.74], 0.035, 'iron'),
    box(x, 0.41, 1.74, 0.07, 0.07, 0.09, 'charcoal'),
  ]),
  ...spread([-0.64, 0.64], (x) => [
    strut([x, 0.14, 0.9], [x * 0.94, 0.24, 2.2], 0.09, 'charcoal'),
    strut([x, 1.34, 0.9], [x * 0.94, 1.26, 2.2], 0.09, 'charcoal'),
  ]),
  hull(
    [
      [0.08, 2.18, 2.27, 0.7, 0.66],
      [0.24, 2.18, 2.34, 0.72, 0.64],
      [1.28, 2.18, 2.34, 0.72, 0.64],
      [1.42, 2.18, 2.27, 0.7, 0.66],
    ],
    'yellow',
    0.04,
  ),
  ...[0.45, 0.75, 1.05].map((y) => box(0, y, 2.338, 1.04, 0.09, 0.025, 'charcoal')),
  cyl(0.45, 0.22, 2.33, 0.07, 0.1, 'orange', 8),
  // The curved blade with its cutting edge and end plates.
  ...spread([0], () => {
    const curve = [
      [-1.86, 0.12],
      [-1.74, 0.45],
      [-1.74, 0.8],
      [-1.9, 1.14],
    ] as const
    return [
      ...curve.slice(1).map(([y, z], i) => {
        const [fy, fz] = curve[i]!
        return fin([[fy, fz], [fy + 0.08, fz], [y + 0.08, z], [y, z]], 0, 2.5, 'yellow') // biome-ignore format: outline
      }),
      fin([[-1.95, 0.02], [-1.8, 0.02], [-1.78, 0.14], [-1.88, 0.14]], 0, 2.54, 'steel'), // biome-ignore format: outline
      ...[-1.27, 1.27].map((x) => fin([[-1.94, 0.1], [-1.64, 0.1], [-1.64, 0.9], [-1.93, 1.16]], x, 0.06, 'charcoal')), // biome-ignore format: outline
    ]
  }),
  ...spread([-0.62, 0.62], (x) => [
    strut([x, -1.7, 0.46], [x * 1.1, -1.1, 0.4], 0.14, 'iron'),
    strut([x * 0.75, -1.68, 0.86], [x * 0.9, -1.44, 1.0], 0.1, 'charcoal'),
    strut([x * 0.9, -1.44, 1.0], [x, -1.1, 1.22], 0.06, 'steel'),
    box(x, -1.07, 0.92, 0.14, 0.12, 0.34, 'yellow'),
  ]),
  // Ripper at the back.
  box(0, 1.7, 0.5, 1.5, 0.16, 0.18, 'iron'),
  ...spread([-0.5, 0, 0.5], (x) => [
    strut([x, 1.8, 0.52], [x, 1.86, 0.08], 0.09, 'charcoal'),
    strut([x, 1.86, 0.1], [x, 1.78, 0], 0.07, 'steel'),
  ]),
]

// A forward-control lorry cab, its nose at `front` and its axle under the doors.
const cab = (front: number, axle: number, r: number, half: number, paint: Color): Part[] => [
  hull(
    [[front, 0.68, 1.46, half - 0.08], [front + 0.1, 0.6, 1.5, half], ...lifted(axle, r, 0.6, 1.5, half), [front + 1.5, 0.6, 1.5, half]],
    paint,
    0.08,
  ),
  hull(
    [
      [front + 0.04, 1.48, 1.54, half - 0.04, half - 0.06],
      [front + 0.22, 1.48, 2.16, half - 0.04, half - 0.11],
      [front + 1.44, 1.48, 2.16, half - 0.04, half - 0.11],
    ],
    'pane',
    0.02,
  ),
  hull(
    [
      [front + 0.16, 2.13, 2.25, half - 0.07, half - 0.12],
      [front + 0.34, 2.13, 2.34, half - 0.06, half - 0.16],
      [front + 1.48, 2.13, 2.34, half - 0.06, half - 0.16],
    ],
    paint,
    0.06,
  ),
  box(0, front + 1.43, 1.48, half * 2 - 0.12, 0.1, 0.68, paint),
  strut([0, front + 0.04, 1.5], [0, front + 0.22, 2.16], 0.05, paint),
  box(0, front + 0.95, 2.34, 0.6, 0.55, 0.03, 'iron'),
  box(0, front - 0.005, 0.86, 1.1, 0.03, 0.44, 'charcoal'),
  ...[0.94, 1.04, 1.14, 1.22].map((z) => box(0, front - 0.025, z, 1.0, 0.012, 0.035, 'steel')),
  box(0, front + 0.06, 0.52, half * 2 + 0.04, 0.18, 0.2, 'iron'),
  box(0, axle, 0.6, 1.4, r * 2 + 0.14, 0.5, 'tyre'),
  ...spread([-1, 1], (side) => [
    strut([side * (half - 0.055), front + 0.06, 1.5], [side * (half - 0.115), front + 0.23, 2.15], 0.07, paint),
    strut([side * (half - 0.055), front + 0.9, 1.5], [side * (half - 0.105), front + 0.9, 2.15], 0.07, paint),
    ...[0.32, 1.28].map((back) => box(side * (half + 0.001), front + back, 1.08, 0.008, 0.016, 0.4, 'charcoal')),
    box(side * (half + 0.012), front + 1.12, 1.34, 0.025, 0.14, 0.04, 'steel'),
    box(side * (half + 0.04), front + 0.2, 1.68, 0.16, 0.04, 0.035, 'charcoal'),
    box(side * (half + 0.08), front + 0.2, 1.48, 0.06, 0.1, 0.3, 'charcoal'),
    box(side * (half - 0.25), front - 0.04, 0.56, 0.24, 0.04, 0.13, 'lamp'),
    box(side * (half - 0.04), front - 0.04, 0.56, 0.09, 0.04, 0.13, 'orange'),
  ]),
]

// An open tipper heaped with gravel, on two rear axles.
export const dumpTruck = () => [
  box(0, 0.05, 0.6, 1.1, 5.7, 0.3, 'charcoal'),
  ...cab(-2.95, -2.15, 0.55, 1.05, 'orange'),
  // The tipping body: floor, ribbed walls, headboard with its guard and tailgate.
  box(0, 0.8, 1.16, 2.36, 4.1, 0.14, 'iron'),
  ...spread([-1, 1], (side) => [
    box(side * 1.15, 0.8, 1.28, 0.1, 4.06, 0.94, 'orange'),
    box(side * 1.15, 0.8, 2.2, 0.16, 4.14, 0.09, 'charcoal'),
    ...[-1.1, -0.34, 0.42, 1.18, 1.94, 2.7].map((y) => box(side * 1.22, y, 1.22, 0.07, 0.1, 0.99, 'orange')),
    box(side * 1.17, 2.88, 2.06, 0.14, 0.1, 0.22, 'charcoal'),
    // Mudguards over the paired rear wheels, fuel tank and rear lamps.
    ...shift([hull([...lifted(1, 0.55, 0.92, 1.16, 0.2), ...lifted(2.28, 0.55, 0.92, 1.16, 0.2)], 'charcoal', 0.03)], side * 1.02, 0), // biome-ignore format: stations
    tube(side * 0.86, -0.55, 0.78, 0.26, 0.9, 'iron', 'Y', 10),
    ...[-0.8, -0.3].map((y) => tube(side * 0.86, y, 0.78, 0.272, 0.05, 'charcoal', 'Y', 10)),
    box(side * 0.75, 2.94, 0.72, 0.28, 0.05, 0.14, 'red'),
  ]),
  box(0, -1.22, 1.28, 2.24, 0.1, 1.08, 'orange'),
  box(0, -1.5, 2.4, 2.1, 0.66, 0.07, 'orange'),
  ...spread([-0.7, 0, 0.7], (x) => box(x, -1.5, 2.468, 0.12, 0.6, 0.025, 'charcoal')),
  box(0, 2.84, 1.28, 2.2, 0.09, 0.9, 'orange'),
  ...[1.42, 1.98].map((z) => box(0, 2.9, z, 2.1, 0.04, 0.08, 'charcoal')),
  hull(
    [
      [-1.18, 1.28, 1.9, 1.11, 1.08],
      [-0.4, 1.28, 2.38, 1.11, 0.5],
      [0.7, 1.28, 2.24, 1.11, 0.6],
      [1.7, 1.28, 2.44, 1.11, 0.4],
      [2.8, 1.28, 1.86, 1.11, 1.06],
    ],
    'stone_dark',
    0.2,
  ),
  ...[
    [-0.5, -0.15, 2.22],
    [0.35, 0.9, 2.19],
    [-0.2, 1.75, 2.38],
    [0.6, -0.5, 2.06],
  ].map(([x, y, z]) => box(x!, y!, z!, 0.22, 0.2, 0.1, 'stone', [0.5, 0.6])),
  box(0, -0.9, 0.9, 0.2, 0.2, 0.27, 'steel'),
  box(0, 2.9, 0.55, 1.9, 0.08, 0.16, 'iron'),
  cyl(-0.9, -1.36, 0.9, 0.09, 1.72, 'iron', 8),
  cyl(-0.9, -1.36, 2.6, 0.11, 0.08, 'charcoal', 8),
  ...roadWheels(1, [-2.15, 1, 2.28], 0.55, 0.42, 'steel'),
]

// The mixer drum along +Y from its front end, tilted up towards the mouth.
const drum = (): Part[] => {
  const profile = [
    [0, 0.5],
    [0.5, 0.86],
    [1.45, 1],
    [2.2, 0.96],
    [3.35, 0.56],
    [3.65, 0.52],
  ] as const
  const radius = (at: number) => {
    const next = profile.findIndex(([along]) => along >= at)
    const [[a, ra], [b, rb]] = [profile[next - 1]!, profile[next]!]
    return ra + ((rb - ra) * (at - a)) / (b - a)
  }
  const shell = (points: Profile, color: Color) => rotate(rotate(lathe(points, 14, color), -90, 'X'), 8, 'X')
  const band = (at: number, width: number, color: Color) =>
    shell(
      [
        [radius(at) + 0.018, at],
        [radius(at + width) + 0.018, at + width],
      ],
      color,
    )
  return shift(
    [
      shell(
        profile.map(([along, r]) => [r, along] as const),
        'orange',
      ),
      band(0.75, 0.3, 'white'),
      band(2.35, 0.3, 'white'),
      band(1.55, 0.1, 'charcoal'),
      band(3.5, 0.15, 'iron'),
      shell(
        [
          [0.4, 3.62],
          [0.4, 3.665],
        ],
        'tyre',
      ),
    ],
    0,
    -1.45,
    1.88,
  )
}

export const cementMixer = () => [
  box(0, 0.05, 0.6, 1.1, 6.6, 0.25, 'charcoal'),
  ...cab(-3.38, -2.6, 0.48, 1, 'white'),
  ...drum(),
  // Pedestal of the drum's gearbox, then the frame and rollers at the back.
  box(0, -1.55, 0.84, 1.2, 0.45, 0.6, 'iron', [0.7, 0.8]),
  box(0, -1.52, 1.44, 0.46, 0.22, 0.4, 'charcoal'),
  ...spread([-1, 1], (side) => [
    strut([side * 0.72, 1.05, 0.84], [side * 0.72, 1.3, 1.4], 0.12, 'iron'),
    strut([side * 0.72, 1.85, 0.84], [side * 0.72, 1.45, 1.4], 0.12, 'iron'),
    tube(side * 0.7, 1.4, 1.47, 0.13, 0.16, 'charcoal', 'Y', 10),
    strut([side * 0.55, 2.55, 0.84], [side * 0.6, 2.4, 2.9], 0.09, 'iron'),
    ...shift([hull([...lifted(1.2, 0.48, 0.82, 1.08, 0.18), ...lifted(2.4, 0.48, 0.82, 1.08, 0.18)], 'charcoal', 0.03)], side * 0.94, 0), // biome-ignore format: stations
    box(side * 0.75, 3.34, 0.62, 0.28, 0.05, 0.13, 'red'),
    box(side * 0.88, 3.08, 0.5, 0.32, 0.03, 0.38, 'tyre'),
  ]),
  box(0, 2.4, 2.86, 1.34, 0.12, 0.1, 'iron'),
  // Charging hopper, discharge chute and its ribs.
  box(0, 2.62, 2.74, 0.5, 0.42, 0.4, 'iron', [1.5, 1.3]),
  box(0, 2.62, 3.125, 0.62, 0.44, 0.02, 'tyre'),
  strut([0, 2.5, 1.86], [0, 3.38, 1.24], 0.14, 'iron'),
  ...spread([-0.22, 0.22], (x) => strut([x, 2.4, 2.0], [x * 0.9, 3.4, 1.32], 0.09, 'steel')),
  strut([0, 2.6, 0.84], [0, 2.95, 1.5], 0.08, 'steel'),
  // Water tank, ladder and rear bumper.
  tube(0.72, -0.5, 1.02, 0.24, 0.9, 'steel', 'Y', 10),
  ...[-0.76, -0.24].map((y) => tube(0.72, y, 1.02, 0.253, 0.05, 'charcoal', 'Y', 10)),
  tube(-0.74, -0.45, 0.72, 0.22, 0.8, 'iron', 'Y', 10),
  ...spread([2.9, 3.18], (y) => box(-0.72, y, 0.84, 0.04, 0.04, 1.4, 'iron')),
  ...[1.1, 1.4, 1.7, 2.0].map((z) => box(-0.72, 3.04, z, 0.03, 0.3, 0.03, 'steel')),
  box(0, 3.3, 0.55, 1.9, 0.08, 0.16, 'iron'),
  ...roadWheels(0.92, [-2.6, 1.2, 2.4], 0.48, 0.34, 'steel'),
]

// An old open farm tractor: narrow hood, huge lugged rear wheels, sprung seat.
export const tractor = () => [
  hull(
    [
      [-1.44, 0.7, 1.08, 0.23, 0.18],
      [-1.32, 0.68, 1.16, 0.27, 0.21],
      [0.02, 0.68, 1.24, 0.3, 0.24],
    ],
    'red',
    0.07,
  ),
  box(0, -1.455, 0.74, 0.34, 0.03, 0.3, 'charcoal'),
  ...[0.79, 0.86, 0.93, 1.0].map((z) => box(0, -1.475, z, 0.3, 0.012, 0.025, 'steel')),
  cyl(0, -1.15, 1.16, 0.06, 0.05, 'steel', 8),
  // Engine, gearbox and axles, bare below the hood.
  box(0, -0.7, 0.4, 0.34, 1.1, 0.3, 'iron'),
  box(0, 0.25, 0.44, 0.5, 1.0, 0.5, 'iron'),
  ...spread([-1, 1], (side) => [
    ...[-0.95, -0.72, -0.49].map((y) => box(side * 0.2, y, 0.46, 0.08, 0.14, 0.18, 'charcoal')),
    ...[-0.9, -0.74, -0.58, -0.42].map((y) => box(side * 0.292, y, 0.82, 0.015, 0.07, 0.22, 'charcoal')),
    tube(side * 0.34, -1.22, 1.02, 0.085, 0.1, 'charcoal', 'Y', 8),
    tube(side * 0.34, -1.28, 1.02, 0.065, 0.03, 'lamp', 'Y', 8),
    // Footboard and the mudguard arched over the rear wheel.
    box(side * 0.4, 0.1, 0.46, 0.3, 0.6, 0.04, 'charcoal'),
    ...(
      [
        [[-0.06, 1.0], [0.08, 0.96], [0.5, 1.42], [0.42, 1.5]],
        [[0.42, 1.5], [0.5, 1.42], [1.02, 1.42], [1.1, 1.5]],
        [[1.1, 1.5], [1.02, 1.42], [1.4, 1.05], [1.5, 1.1]],
      ] as const
    ).map((piece) => fin(piece, side * 0.7, 0.36, 'red')), // biome-ignore format: outline
    box(side * 0.5, 0.76, 0.9, 0.05, 0.56, 0.54, 'red'),
    box(side * 0.74, 1.4, 1.1, 0.14, 0.06, 0.1, 'orange'),
    // Tread lugs around the rear tyre.
    ...Array.from({ length: 14 }, (_, i) =>
      move(rotate(box(0, 0, 0.633, 0.34, 0.09, 0.044, 'charcoal'), (i * 360) / 14, 'X'), side * 0.7, 0.75, 0.68),
    ),
    // Rear lifting arms.
    strut([side * 0.22, 0.75, 0.55], [side * 0.34, 1.48, 0.44], 0.06, 'iron'),
  ]),
  box(0, 1.46, 0.42, 0.74, 0.07, 0.07, 'iron'),
  box(0, 1.3, 0.5, 0.12, 0.4, 0.07, 'charcoal'),
  tube(0, -1.2, 0.36, 0.06, 1.08, 'charcoal', 'X', 8),
  box(0, -1.2, 0.36, 0.14, 0.14, 0.34, 'iron'),
  tube(0, 0.75, 0.68, 0.1, 1.16, 'charcoal', 'X', 8),
  // Exhaust stack, steering column and wheel, seat on its spring.
  cyl(0.18, -0.55, 1.18, 0.045, 0.62, 'iron', 8),
  cyl(0.18, -0.55, 1.78, 0.065, 0.14, 'charcoal', 8),
  box(0, 0.08, 0.9, 0.4, 0.2, 0.36, 'red'),
  strut([0, 0.14, 1.2], [0, 0.34, 1.45], 0.045, 'charcoal'),
  move(rotate(rotate(hoop(0, 0, 0, 0.2, 0.035, 0.035, 'charcoal', 12), 90, 'Z'), -40, 'X'), 0, 0.35, 1.46),
  box(0, 0.35, 1.445, 0.36, 0.025, 0.025, 'iron'),
  strut([0, 0.6, 0.92], [0, 0.88, 1.08], 0.06, 'iron'),
  box(0, 0.94, 1.08, 0.46, 0.36, 0.07, 'charcoal', [1.06, 1.06]),
  strut([0, 1.08, 1.12], [0, 1.18, 1.46], 0.04, 'iron'),
  box(0, 1.17, 1.3, 0.44, 0.08, 0.24, 'charcoal'),
  ...roadWheels(0.7, [0.75], 0.64, 0.32, 'cream'),
  ...roadWheels(0.58, [-1.2], 0.36, 0.18, 'cream'),
]

// A van cab in front of a square care body, red striped.
export const ambulance = () => [
  hull(
    [[-2.34, 0.5, 0.96, 0.84], [-2.24, 0.42, 1.02, 0.92], ...lifted(-1.55, 0.38, 0.42, 1.14, 0.93), [-0.75, 0.42, 1.16, 0.93]],
    'white',
    0.08,
  ),
  hull(
    [
      [-1.88, 1.12, 1.18, 0.89, 0.87],
      [-1.42, 1.12, 1.82, 0.89, 0.8],
      [-0.76, 1.12, 1.82, 0.89, 0.8],
    ],
    'pane',
    0.02,
  ),
  hull(
    [
      [-1.48, 1.78, 1.9, 0.83, 0.79],
      [-0.74, 1.78, 1.94, 0.85, 0.77],
    ],
    'white',
    0.05,
  ),
  hull([[-0.76, 0.42, 2.18, 0.97], [-0.68, 0.42, 2.22, 0.99], ...lifted(1.5, 0.38, 0.42, 2.22, 0.99), [2.34, 0.42, 2.18, 0.97]], 'white', 0.09), // biome-ignore format: stations
  ...[-1.55, 1.5].map((y) => box(0, y, 0.42, 1.36, 0.88, 0.46, 'tyre')),
  ...spread([-1, 1], (side) => [
    strut([side * 0.88, -1.86, 1.15], [side * 0.8, -1.43, 1.81], 0.07, 'white'),
    strut([side * 0.887, -0.98, 1.15], [side * 0.805, -0.98, 1.81], 0.08, 'white'),
    ...[-1.72, -0.86].map((y) => box(side * 0.931, y, 0.84, 0.008, 0.016, 0.28, 'charcoal')),
    box(side * 0.942, -1.02, 1.0, 0.022, 0.14, 0.035, 'charcoal'),
    box(side * 0.95, -1.76, 1.24, 0.1, 0.04, 0.035, 'charcoal'),
    box(side * 1.0, -1.76, 1.18, 0.06, 0.09, 0.2, 'charcoal'),
    // Stripe, cross, side window and locker seams.
    box(side * 0.994, 0.8, 0.92, 0.012, 2.96, 0.16, 'red'),
    box(side * 0.934, -1.53, 0.92, 0.012, 1.42, 0.12, 'red'),
    box(side * 0.995, 0.12, 1.4, 0.016, 0.6, 0.18, 'red'),
    box(side * 0.996, 0.12, 1.19, 0.016, 0.18, 0.6, 'red'),
    box(side * 0.994, 1.4, 1.5, 0.012, 0.74, 0.38, 'iron'),
    box(side * 1.002, 1.4, 1.54, 0.012, 0.66, 0.3, 'pane'),
    ...[-0.46, 0.7, 2.12].map((y) => box(side * 0.991, y, 1.1, 0.008, 0.016, 0.94, 'charcoal')),
    box(side * 0.86, 2.36, 0.95, 0.12, 0.04, 0.26, 'red'),
    box(side * 0.84, 2.36, 1.98, 0.12, 0.04, 0.1, 'orange'),
    box(side * 0.6, -2.35, 0.7, 0.3, 0.03, 0.16, 'steel'),
    box(side * 0.6, -2.366, 0.72, 0.24, 0.02, 0.12, 'lamp'),
    box(side * 0.82, -2.35, 0.7, 0.08, 0.035, 0.16, 'orange'),
    // Rear doors: windows and handles.
    box(side * 0.36, 2.345, 1.5, 0.44, 0.02, 0.4, 'pane'),
    box(side * 0.1, 2.355, 1.15, 0.035, 0.035, 0.18, 'charcoal'),
  ]),
  box(0, 2.345, 0.56, 0.016, 0.012, 1.5, 'charcoal'),
  box(0, 2.38, 0.38, 1.7, 0.16, 0.09, 'iron'),
  box(0, -2.35, 0.58, 0.7, 0.03, 0.28, 'charcoal'),
  ...[0.64, 0.72, 0.8].map((z) => box(0, -2.37, z, 0.64, 0.012, 0.022, 'steel')),
  box(0, -2.33, 0.4, 1.86, 0.14, 0.15, 'iron'),
  // Light bar on the cab, beacons and vents on the body.
  box(0, -1.1, 1.92, 1.2, 0.24, 0.05, 'charcoal'),
  ...spread([-0.38, 0.38], (x) => box(x, -1.1, 1.965, 0.4, 0.2, 0.12, 'blue', [0.9, 0.8])),
  box(0, -1.1, 1.965, 0.3, 0.18, 0.09, 'white'),
  ...spread([-0.72, 0.72], (x) => [cyl(x, 2.08, 2.21, 0.09, 0.1, 'blue', 8, 0.06)]),
  box(0, 0.25, 2.215, 0.9, 0.9, 0.06, 'steel', [0.94, 0.94]),
  ...[0, 0.25, 0.5].map((y) => box(0, y, 2.27, 0.74, 0.07, 0.025, 'iron')),
  box(0, 1.35, 2.215, 0.5, 0.5, 0.05, 'iron'),
  ...roadWheels(0.84, [-1.55, 1.5], 0.38, 0.24, 'steel'),
]

// A fire engine: crew cab, shuttered lockers, turntable ladder and hose reel.
export const fireTruck = () => [
  box(0, 0.05, 0.55, 1.1, 6.6, 0.25, 'charcoal'),
  ...cab(-3.38, -2.3, 0.5, 1.04, 'red'),
  box(0, -2.75, 2.34, 1.5, 0.24, 0.05, 'charcoal'),
  ...spread([-0.5, 0.5], (x) => box(x, -2.75, 2.385, 0.42, 0.2, 0.12, 'blue', [0.9, 0.8])),
  box(0, -2.75, 2.385, 0.4, 0.18, 0.09, 'white'),
  hull([[-1.8, 0.6, 1.95, 1.07], [-0.2, 0.6, 1.95, 1.07], ...lifted(2, 0.5, 0.6, 1.95, 1.07), [3.3, 0.6, 1.95, 1.07]], 'red', 0.07),
  box(0, 2, 0.6, 1.5, 1.12, 0.5, 'tyre'),
  ...spread([-1, 1], (side) => [
    // Roller shutters with their slats and handles.
    ...[
      [-1.1, 1.2, 0.7, 1.1],
      [0.22, 1.2, 0.7, 1.1],
      [2.0, 1.3, 1.24, 0.56],
    ].flatMap(([y, length, z, height]) => [
      box(side * 1.075, y!, z!, 0.016, length!, height!, 'steel'),
      ...Array.from({ length: Math.floor(height! / 0.15) }, (_, i) =>
        box(side * 1.087, y!, z! + 0.14 + i * 0.15, 0.008, length! - 0.04, 0.012, 'iron'),
      ),
      box(side * 1.095, y!, z! + 0.05, 0.025, 0.24, 0.04, 'charcoal'),
    ]),
    box(side * 1.08, 0.75, 1.86, 0.015, 5.0, 0.07, 'white'),
    box(side * 0.98, -0.44, 0.44, 0.22, 2.5, 0.07, 'iron'),
    box(side * 0.99, 3.33, 0.75, 0.14, 0.05, 0.2, 'red'),
    box(side * 0.99, 3.34, 0.98, 0.14, 0.05, 0.1, 'orange'),
    box(side * 1.0, 0.75, 1.945, 0.04, 5.0, 0.08, 'steel'),
  ]),
  // Turntable, then the ladder in two sections.
  cyl(0, 2.25, 1.94, 0.5, 0.14, 'iron', 12),
  box(0, 2.3, 2.07, 0.7, 0.6, 0.2, 'charcoal'),
  box(0, -0.9, 1.94, 0.9, 0.12, 0.3, 'iron'),
  ...spread([-0.4, 0.4], (x) => [
    box(x, 0.4, 2.24, 0.07, 5.0, 0.07, 'steel'),
    box(x, 0.4, 2.48, 0.05, 5.0, 0.04, 'steel'),
    ...[-2.05, -1.2, -0.35, 0.5, 1.35, 2.2, 2.85].map((y) => box(x, y, 2.3, 0.035, 0.035, 0.19, 'steel')),
    box(x * 0.72, -0.15, 2.32, 0.05, 3.9, 0.05, 'iron'),
  ]),
  ...Array.from({ length: 15 }, (_, i) => box(0, -1.95 + i * 0.34, 2.25, 0.78, 0.05, 0.035, 'iron')),
  ...spread([-0.62, 0.62], (x) => [box(x, 0.3, 1.94, 0.22, 1.9, 0.06, 'charcoal')]),
  // Rear: pump panel, hose reel and step.
  box(0, 3.31, 0.75, 1.5, 0.02, 1.0, 'steel'),
  tube(0, 3.34, 1.45, 0.27, 0.07, 'charcoal', 'Y', 12),
  tube(0, 3.37, 1.45, 0.2, 0.04, 'khaki', 'Y', 12),
  tube(0, 3.4, 1.45, 0.07, 0.04, 'red', 'Y', 8),
  ...spread([-0.5, -0.18, 0.18, 0.5], (x) => [
    tube(x, 3.34, 0.95, 0.09, 0.05, 'iron', 'Y', 8),
    tube(x, 3.375, 0.95, 0.045, 0.03, 'red', 'Y', 8),
  ]),
  box(0, 3.34, 0.46, 2.05, 0.18, 0.1, 'iron'),
  ...roadWheels(0.94, [-2.3, 2], 0.5, 0.3, 'steel'),
]

// A bonneted police van, its rear doors swung open along the sides.
export const prisonVan = () => [
  box(0, 0.1, 0.55, 1.1, 4.5, 0.2, 'charcoal'),
  hull(
    [
      [-2.42, 0.72, 1.16, 0.5, 0.42],
      [-1.62, 0.72, 1.32, 0.66, 0.56],
    ],
    'field_grey',
    0.09,
  ),
  box(0, -2.43, 0.76, 0.66, 0.04, 0.34, 'charcoal'),
  ...spread([-0.22, -0.11, 0, 0.11, 0.22], (x) => box(x, -2.455, 0.79, 0.03, 0.012, 0.28, 'steel')),
  box(0, -1.98, 1.24, 0.025, 0.7, 0.07, 'charcoal'),
  box(0, -2.45, 0.52, 1.9, 0.1, 0.16, 'iron'),
  ...spread([-1, 1], (side) => [
    ...shift(
      [hull([[-2.44, 0.72, 0.82, 0.2], ...lifted(-1.7, 0.45, 0.72, 1.08, 0.2), [-1.08, 0.6, 0.7, 0.2]], 'iron', 0.03)],
      side * 0.84,
      0,
    ),
    tube(side * 0.72, -2.28, 1.17, 0.11, 0.18, 'field_grey', 'Y', 10),
    tube(side * 0.72, -2.38, 1.17, 0.08, 0.03, 'lamp', 'Y', 10),
    box(side * 0.72, -2.28, 0.9, 0.05, 0.05, 0.18, 'iron'),
  ]),
  // Cab.
  box(0, -1.4, 0.75, 1.86, 0.52, 0.62, 'field_grey'),
  hull(
    [
      [-1.64, 1.34, 1.4, 0.9, 0.89],
      [-1.46, 1.34, 1.86, 0.9, 0.83],
      [-1.14, 1.34, 1.86, 0.9, 0.83],
    ],
    'pane',
    0.02,
  ),
  hull(
    [
      [-1.54, 1.83, 1.95, 0.86, 0.79],
      [-1.12, 1.83, 1.97, 0.88, 0.79],
    ],
    'field_grey',
    0.04,
  ),
  strut([0, -1.645, 1.36], [0, -1.465, 1.86], 0.06, 'field_grey'),
  ...spread([-1, 1], (side) => [
    strut([side * 0.89, -1.62, 1.36], [side * 0.825, -1.46, 1.86], 0.07, 'field_grey'),
    box(side * 0.934, -1.32, 1.14, 0.012, 0.13, 0.035, 'steel'),
    box(side * 0.931, -1.52, 0.84, 0.008, 0.016, 0.48, 'charcoal'),
    strut([side * 0.92, -1.58, 1.4], [side * 1.02, -1.64, 1.62], 0.025, 'iron'),
    box(side * 1.03, -1.64, 1.56, 0.04, 0.09, 0.22, 'charcoal'),
    box(side * 0.94, -1.12, 0.52, 0.18, 0.4, 0.05, 'iron'),
  ]),
  // The strong box, riveted, with its barred vents.
  hull([[-1.14, 0.6, 2.24, 0.98], ...lifted(1.5, 0.45, 0.6, 2.24, 0.98), [2.34, 0.6, 2.24, 0.98]], 'field_grey', 0.07),
  box(0, 1.5, 0.55, 1.4, 1.02, 0.5, 'tyre'),
  hull(
    [
      [-1.18, 2.22, 2.28, 1.01, 0.96],
      [2.38, 2.22, 2.28, 1.01, 0.96],
    ],
    'iron',
    0.02,
  ),
  ...spread([-1, 1], (side) => [
    ...[-1.04, -0.18, 0.68].map((y) => box(side * 0.987, y, 0.68, 0.02, 0.07, 1.48, 'iron')),
    ...[-1.04, -0.18, 0.68].flatMap((y) => [0.76, 1.2, 1.64, 2.06].map((z) => box(side * 1.0, y, z, 0.012, 0.035, 0.035, 'steel'))),
    ...[-0.61, 0.25].flatMap((y) => [
      box(side * 0.984, y, 1.66, 0.014, 0.52, 0.32, 'tyre'),
      ...[-0.15, 0, 0.15].map((bar) => box(side * 0.998, y + bar, 1.64, 0.02, 0.035, 0.36, 'steel')),
      box(side * 0.995, y, 2.0, 0.04, 0.62, 0.05, 'iron'),
    ]),
    // The open door, its window, strap hinges and latch.
    box(side * 1.045, 1.9, 1.0, 0.05, 0.86, 1.18, 'field_grey'),
    box(side * 1.076, 1.82, 1.72, 0.012, 0.36, 0.26, 'tyre'),
    ...[1.73, 1.82, 1.91].map((y) => box(side * 1.084, y, 1.7, 0.016, 0.028, 0.3, 'steel')),
    ...[1.18, 1.98].map((z) => box(side * 1.076, 2.14, z, 0.014, 0.42, 0.07, 'charcoal')),
    box(side * 1.082, 1.56, 1.35, 0.025, 0.07, 0.18, 'charcoal'),
    ...[1.15, 1.95].map((z) => cyl(side * 1.01, 2.35, z, 0.04, 0.16, 'charcoal', 6)),
    box(side * 0.74, 2.38, 0.76, 0.22, 0.05, 0.13, 'red'),
  ]),
  // The open doorway: the dark hold behind a barred inner gate, and the step.
  box(0, 2.345, 0.9, 1.6, 0.02, 1.24, 'tyre'),
  ...spread([-0.62, -0.31, 0, 0.31, 0.62], (x) => box(x, 2.375, 0.94, 0.035, 0.035, 1.16, 'iron')),
  ...[1.3, 1.75].map((z) => box(0, 2.38, z, 1.56, 0.02, 0.05, 'iron')),
  box(0, 2.42, 0.62, 1.2, 0.16, 0.05, 'iron'),
  box(0, -0.2, 2.26, 0.5, 0.5, 0.08, 'charcoal', [0.85, 0.85]),
  ...[0.8, 1.6].map((y) => box(0, y, 2.27, 1.7, 0.08, 0.03, 'charcoal')),
  cyl(0, -1.3, 1.95, 0.1, 0.16, 'blue', 8, 0.07),
  ...roadWheels(0.9, [-1.7, 1.5], 0.45, 0.28, 'field_grey'),
]
export const gazogeneCar = () => [
  ...sedan('navy'),
  cyl(0.55, 1.75, 0.55, 0.24, 1.1, 'iron', 10),
  cyl(0.55, 1.75, 1.65, 0.27, 0.08, 'black', 10),
  tube(0, 1.75, 1.45, 0.05, 1.1, 'black', 'X', 6),
]
// The end of a goods wagon drawn as a room, its axle across the track.
export const wagonBogie = () => [
  ...spread([-1, 1], (side) => [
    tube(side * 0.72, 0, 0.3, 0.27, 0.14, 'iron', 'X', 14),
    tube(side * 0.64, 0, 0.3, 0.3, 0.035, 'charcoal', 'X', 14),
    tube(side * 0.795, 0, 0.3, 0.2, 0.02, 'charcoal', 'X', 12),
    // Axle box, its lid and the leaf spring over it.
    box(side * 0.88, 0, 0.2, 0.18, 0.24, 0.22, 'iron'),
    tube(side * 0.98, 0, 0.3, 0.07, 0.04, 'steel', 'X', 8),
    ...[0.42, 0.455, 0.49].map((z, i) => box(side * 0.9, 0, z, 0.1, 0.4 + i * 0.16, 0.028, 'charcoal')),
    box(side * 0.9, 0, 0.42, 0.13, 0.08, 0.13, 'iron'),
    ...[-0.36, 0.36].map((y) => box(side * 0.9, y, 0.49, 0.08, 0.05, 0.12, 'iron')),
    // Frame end, bolts and buffer behind.
    box(side * 0.9, 0, 0.58, 0.14, 0.9, 0.1, 'charcoal'),
    ...[-0.38, 0.38].map((y) => box(side * 0.9, y, 0.685, 0.05, 0.05, 0.02, 'steel')),
    tube(side * 0.75, 0.43, 0.56, 0.06, 0.16, 'steel', 'Y', 8),
    tube(side * 0.75, 0.5, 0.56, 0.15, 0.04, 'iron', 'Y', 10),
    box(side * 0.52, -0.31, 0.16, 0.14, 0.05, 0.24, 'charcoal'),
    strut([side * 0.52, -0.32, 0.38], [side * 0.52, -0.2, 0.52], 0.04, 'iron'),
  ]),
  tube(0, 0, 0.3, 0.06, 1.62, 'iron', 'X', 8),
  box(0, -0.33, 0.24, 1.04, 0.035, 0.035, 'iron'),
  box(0, 0.3, 0.5, 1.9, 0.14, 0.18, 'charcoal'),
  box(0, -0.2, 0.5, 1.9, 0.1, 0.12, 'charcoal'),
  box(0, 0.05, 0.54, 0.16, 0.5, 0.08, 'iron'),
  box(0, 0.4, 0.46, 0.1, 0.14, 0.1, 'iron'),
  box(0, 0.46, 0.34, 0.05, 0.05, 0.2, 'steel'),
  box(0, 0.46, 0.32, 0.05, 0.12, 0.04, 'steel'),
]
// A coach of the escort on two bogies, its windows lit behind bars, built along Y.
export const escortCarriage = () =>
  turned(
    [
      box(0, 0, 0.62, 1.86, 6.4, 0.2, 'charcoal'),
      box(0, 0, 0.8, 2.1, 6.4, 1.84, 'olive_dark'),
      hull(
        [
          [-3.32, 2.62, 2.74, 1.1, 0.96],
          [-3.1, 2.62, 2.8, 1.14, 0.84],
          [3.1, 2.62, 2.8, 1.14, 0.84],
          [3.32, 2.62, 2.74, 1.1, 0.96],
        ],
        'iron',
        0.06,
      ),
      // Raised clerestory with its vents.
      hull(
        [
          [-2.9, 2.78, 2.9, 0.5, 0.4],
          [2.9, 2.78, 2.9, 0.5, 0.4],
        ],
        'iron',
        0.04,
      ),
      ...[-2.3, -1.15, 0, 1.15, 2.3].map((y) => box(0, y, 2.89, 0.4, 0.34, 0.05, 'charcoal', [0.8, 0.8])),
      ...spread([-1, 1], (side) => [
        ...[-2.4, -1.44, -0.48, 0.48, 1.44, 2.4].map((y) => box(side * 0.502, y, 2.81, 0.012, 0.5, 0.05, 'lamp')),
        // Waist and eaves mouldings, panel seams.
        ...[0.86, 1.52, 2.46].map((z) => box(side * 1.062, 0, z, 0.025, 6.36, 0.05, 'iron')),
        ...[-2.52, -1.52, -0.5, 0.5, 1.52, 2.52].map((y) => box(side * 1.052, y, 0.9, 0.008, 0.016, 0.62, 'charcoal')),
        // Barred windows in their frames.
        ...[-2.02, -1.01, 0, 1.01, 2.02].flatMap((y) => [
          box(side * 1.056, y, 1.66, 0.02, 0.76, 0.7, 'iron'),
          box(side * 1.064, y, 1.72, 0.018, 0.64, 0.58, 'lamp'),
          ...[-0.16, 0, 0.16].map((bar) => box(side * 1.08, y + bar, 1.68, 0.02, 0.025, 0.66, 'charcoal')),
        ]),
        // Doors at both ends with their windows, rails and steps.
        ...[-2.86, 2.86].flatMap((y) => [
          box(side * 1.062, y, 0.86, 0.03, 0.46, 1.6, 'wood_dark'),
          box(side * 1.082, y, 1.72, 0.016, 0.3, 0.52, 'pane'),
          box(side * 1.09, y - 0.14, 1.42, 0.03, 0.08, 0.04, 'steel'),
          ...[-0.29, 0.29].map((beside) => box(side * 1.1, y + beside, 1.0, 0.03, 0.03, 1.2, 'steel')),
          box(side * 1.04, y, 0.5, 0.2, 0.56, 0.04, 'iron'),
          box(side * 0.96, y, 0.5, 0.05, 0.05, 0.14, 'iron'),
        ]),
        // Battery boxes between the bogies, and the bogie frames.
        box(side * 0.74, 0, 0.34, 0.3, 1.5, 0.3, 'charcoal'),
        ...[-2.2, 2.2].flatMap((y) => [
          box(side * 0.92, y, 0.36, 0.07, 1.3, 0.14, 'charcoal'),
          box(side * 0.96, y, 0.44, 0.05, 0.4, 0.1, 'iron'),
          box(side * 0.86, y, 0.48, 0.14, 0.2, 0.16, 'charcoal'),
        ]),
      ]),
      ...[-1, 1].flatMap((end) => [
        ...buffers(end * 3.2, 0.72, end),
        box(0, end * 3.215, 0.84, 0.74, 0.03, 1.66, 'charcoal'),
        box(0, end * 3.235, 0.88, 0.54, 0.02, 1.52, 'wood_dark'),
        box(0, end * 3.25, 1.75, 0.3, 0.012, 0.42, 'pane'),
        ...spread([-0.86, 0.86], (x) => box(x, end * 3.215, 1.72, 0.22, 0.03, 0.5, 'pane')),
        box(end * 0.7, end * 3.23, 1.0, 0.14, 0.05, 0.12, 'red'),
      ]),
      ...railWheels(0.76, [-2.6, -1.8, 1.8, 2.6], 0.34),
    ],
    90,
  )
