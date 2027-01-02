import { hull, strut } from '../hull.ts'
import { box, type Color, corners, cyl, lathe, oval, palette, shift, spread, tube, turned } from '../kit.ts'
import { move, type Part, rotate } from '../mesh.ts'

// Places copies of a part, built around the angle zero, all around the Z axis.
const around = (count: number, make: (i: number) => Part[], offset = 0) =>
  Array.from({ length: count }, (_, i) => make(i).map((part) => rotate(part, offset + (i * 360) / count, 'Z'))).flat()

// A horizontal polygon of bars, its sides facing those of a prism of the same count.
const hoop = (count: number, r: number, z: number, thick: number, color: Color) =>
  around(count, () => [box(r * Math.cos(Math.PI / count), 0, z, thick, 2 * r * Math.sin(Math.PI / count), thick, color)], 180 / count)

const railing = (count: number, r: number, z: number, h: number, color: Color) => [
  ...around(count, () => [box(r, 0, z, 0.03, 0.03, h, color)]),
  ...hoop(count, r, z + h - 0.02, 0.035, color),
]

// A revolved profile lying along X, its heights growing towards +X.
const lying = (profile: readonly (readonly [number, number])[], segments: number, color: Color, x: number, y: number, z: number) =>
  move(rotate(lathe(profile, segments, color), 90, 'Y'), x, y, z)

// A hand wheel seen from above.
const wheel = (x: number, y: number, z: number, r: number, color: Color) => [
  ...shift(hoop(8, r, z, 0.03, color), x, y),
  box(x, y, z + 0.005, 2 * r - 0.03, 0.022, 0.02, color),
  box(x, y, z + 0.007, 0.022, 2 * r - 0.03, 0.02, color),
  box(x, y, z - 0.07, 0.035, 0.035, 0.11, 'steel'),
]

const rack = (x: number, patched: boolean) =>
  [
    hull(
      [
        [-0.42, 0.09, 1.97, 0.4],
        [0.45, 0.09, 1.97, 0.4],
      ],
      'black',
      0.035,
    ),
    box(0, 0.02, 0, 0.72, 0.8, 0.1, 'charcoal'),
    ...spread([-0.34, 0.34], (side) => box(side, -0.43, 0.15, 0.04, 0.03, 1.74, 'iron')),
    ...spread([0.2, 0.6, 1, 1.4], (z, i) => [
      box(0, -0.43, z, 0.62, 0.025, 0.34, patched && i === 2 ? 'charcoal' : 'iron'),
      box(0.1, -0.447, z + 0.08, 0.34, 0.012, 0.04, 'black'),
      box(-0.23, -0.447, z + 0.22, 0.05, 0.014, 0.05, i === (patched ? 1 : 3) ? 'alert' : 'screen'),
      box(patched && i === 2 ? 0 : 0.1, -0.447, z + 0.22, patched && i === 2 ? 0.34 : 0.3, 0.012, 0.05, patched ? 'yellow' : 'steel'),
    ]),
    ...spread([-0.22, 0, 0.22], (y) => box(0, y, 1.965, 0.56, 0.08, 0.018, 'iron')),
  ].map((part) => move(part, x, 0, 0))

export const servers = () => [
  ...rack(-0.84, false),
  ...rack(0, true),
  ...rack(0.84, false),
  ...spread([0.24, 0.4], (y) => box(0, y, 2.05, 2.5, 0.03, 0.04, 'steel')),
  ...spread([-1.1, -0.55, 0, 0.55, 1.1], (x) => box(x, 0.32, 2.02, 0.04, 0.2, 0.03, 'steel')),
  box(-0.1, 0.32, 2.06, 2.2, 0.07, 0.035, 'navy'),
]

export const fuseBox = () => [
  box(0, 0.05, 0, 0.9, 0.48, 0.12, 'stone', [0.96, 0.94]),
  hull(
    [
      [-0.14, 0.12, 1.62, 0.42],
      [0.24, 0.12, 1.62, 0.42],
    ],
    'field_grey',
    0.025,
  ),
  hull(
    [
      [-0.21, 1.6, 1.66, 0.45],
      [0.27, 1.6, 1.74, 0.45],
    ],
    'iron',
    0.015,
  ),
  ...spread([-0.195, 0.195], (x) => box(x, -0.15, 0.2, 0.37, 0.025, 1.34, 'field_grey')),
  box(0, -0.146, 0.2, 0.012, 0.015, 1.34, 'charcoal'),
  ...spread([-0.39, 0.39], (x) => [0.36, 1.3].map((z) => box(x, -0.168, z, 0.028, 0.025, 0.1, 'iron'))),
  ...spread([-0.05, 0.05], (x) => box(x, -0.176, 0.82, 0.025, 0.03, 0.14, 'steel')),
  tube(-0.2, -0.165, 1.28, 0.12, 0.012, 'yellow', 'Y', 3),
  box(-0.2, -0.176, 1.25, 0.022, 0.012, 0.08, 'black'),
  box(0.2, -0.167, 1.22, 0.2, 0.012, 0.13, 'cream'),
  ...spread([-0.195, 0.195], (x) => [0.32, 0.39, 0.46, 0.53].map((z) => box(x, -0.167, z, 0.24, 0.014, 0.028, 'charcoal'))),
  ...spread([-0.26, 0.26], (x) => [
    cyl(x, 0.08, 1.66, 0.075, 0.08, 'iron', 8),
    cyl(x, 0.08, 1.72, 0.05, 0.58, 'steel', 8),
    cyl(x, 0.08, 2.08, 0.065, 0.05, 'iron', 8),
  ]),
  tube(0, 0.08, 2.28, 0.05, 0.62, 'steel', 'X', 8),
]

export const console = () => [
  ...spread([-1.12, 0, 1.12], (x) => {
    const half = x ? 0.22 : 0.08
    const stations = [-0.24, 0.36].map((y) => [y, 0.05, 0.76, half] as const)
    return move(hull(stations, 'field_grey', 0.03), x, 0, 0)
  }),
  ...spread([-1.12, 1.12], (x) => [
    box(x, 0.06, 0, 0.38, 0.52, 0.07, 'charcoal'),
    ...[0.24, 0.48].map((z) => box(x, -0.244, z, 0.34, 0.012, 0.012, 'charcoal')),
    ...[0.16, 0.38, 0.62].map((z) => box(x, -0.252, z, 0.14, 0.025, 0.025, 'steel')),
  ]),
  box(0, 0.33, 0.28, 1.9, 0.04, 0.46, 'iron'),
  hull(
    [
      [-0.43, 0.74, 0.81, 1.35],
      [0.08, 0.74, 0.91, 1.35],
    ],
    'iron',
    0.022,
  ),
  hull(
    [
      [0.06, 0.8, 1.4, 1.33],
      [0.24, 0.8, 1.4, 1.33],
      [0.44, 0.8, 1.22, 1.33],
    ],
    'field_grey',
    0.035,
  ),
  ...spread([-0.86, 0, 0.86], (x) => [
    box(x, 0.052, 0.94, 0.72, 0.03, 0.41, 'charcoal'),
    box(x, 0.036, 0.975, 0.63, 0.012, 0.34, 'screen'),
    box(x - 0.1, 0.028, 1.2, 0.3, 0.008, 0.03, 'charcoal'),
    box(x + 0.06, 0.028, 1.06, 0.4, 0.008, 0.02, 'charcoal'),
    // Vents on the sloping back of the hood.
    box(x, 0.18, 1.395, 0.56, 0.05, 0.018, 'charcoal'),
  ]),
  ...spread([-0.66, 0.5], (x) => [
    box(x, -0.23, 0.8, 0.52, 0.2, 0.05, 'charcoal', [0.98, 0.94]),
    ...[-0.28, -0.22, -0.16].map((y) => box(x, y, 0.849 + (y + 0.22) * 0.1, 0.45, 0.035, 0.012, 'iron')),
  ]),
  ...spread([-1.18, -1.04, 1.02, 1.16], (x, i) => cyl(x, -0.16, 0.76, 0.035, 0.1, i % 2 ? 'alert' : 'yellow', 8)),
  ...spread([-0.15, -0.05, 0.05], (x) => box(x, -0.22, 0.78, 0.04, 0.09, 0.08, 'steel')),
]

export const machine = () => [
  ...spread([-0.46, 0.46], (y) => box(0, y, 0, 1.9, 0.12, 0.12, 'iron')),
  box(0, 0, 0.08, 1.82, 0.86, 0.08, 'charcoal'),
  move(
    hull(
      [
        [-0.42, 0.15, 1.34, 0.4],
        [0.42, 0.15, 1.34, 0.4],
      ],
      'green',
      0.07,
    ),
    -0.47,
    0,
    0,
  ),
  box(-0.47, 0, 1.325, 0.5, 0.6, 0.035, 'iron'),
  ...spread([-0.2, -0.07, 0.06, 0.19], (y) => box(-0.47, y, 1.352, 0.4, 0.06, 0.018, 'charcoal')),
  box(-0.47, -0.43, 0.76, 0.52, 0.03, 0.46, 'field_grey'),
  ...spread([-0.6, -0.36], (x) => [tube(x, -0.455, 1.07, 0.085, 0.025, 'iron', 'Y', 10), tube(x, -0.472, 1.07, 0.065, 0.012, 'white', 'Y', 10), box(x, -0.484, 1.06, 0.012, 0.008, 0.065, 'black')]), // biome-ignore format: gauges
  ...spread([-0.6, -0.47, -0.34], (x, i) => box(x, -0.452, 0.83, 0.07, 0.025, 0.07, i ? 'black' : 'alert')),
  ...spread([0.3, 0.38, 0.46, 0.54, 0.62], (z) => box(-0.47, -0.425, z, 0.56, 0.02, 0.03, 'charcoal')),
  ...spread([-0.26, 0.26], (y) => box(0.48, y, 0.15, 0.56, 0.12, 0.34, 'iron', [0.75, 1])),
  tube(0.48, 0, 0.72, 0.34, 0.7, 'steel', 'Y', 12),
  ...spread([-0.24, -0.08, 0.08, 0.24], (y) => tube(0.48, y, 0.72, 0.375, 0.05, 'iron', 'Y', 12)),
  tube(0.48, -0.4, 0.72, 0.25, 0.12, 'green', 'Y', 12),
  tube(0.48, -0.47, 0.72, 0.08, 0.04, 'steel', 'Y', 8),
  tube(0.48, 0.42, 0.72, 0.28, 0.14, 'charcoal', 'Y', 12),
  box(0.48, 0, 1.06, 0.24, 0.28, 0.13, 'green', [0.85, 0.85]),
  tube(0.07, 0, 1.13, 0.06, 0.62, 'copper', 'X', 8),
  ...spread([-0.04, 0.33], (x) => tube(x, 0, 1.13, 0.085, 0.05, 'iron', 'X', 8)),
  tube(0.9, 0, 0.72, 0.05, 0.08, 'steel', 'X', 8),
]

export const boiler = () => [
  lying(
    [
      [0.3, -1.22],
      [0.6, -1.12],
      [0.72, -0.98],
      [0.72, 0.98],
      [0.6, 1.12],
      [0.3, 1.22],
    ],
    14,
    'copper',
    0,
    0,
    0.96,
  ),
  ...spread([-0.97, -0.33, 0.33, 0.97], (x) => tube(x, 0, 0.96, 0.75, 0.07, 'iron', 'X', 14)),
  ...spread([-0.65, 0.65], (x) => [
    box(x, 0, 0, 0.36, 1.35, 0.14, 'stone_dark'),
    move(
      hull(
        [
          [-0.58, 0.12, 0.5, 0.14, 0.12],
          [-0.3, 0.12, 0.34, 0.14, 0.12],
          [0.3, 0.12, 0.34, 0.14, 0.12],
          [0.58, 0.12, 0.5, 0.14, 0.12],
        ],
        'stone_dark',
        0.02,
      ),
      x,
      0,
      0,
    ),
  ]),
  // The fire door on the end.
  tube(-1.24, 0, 0.88, 0.34, 0.09, 'iron', 'X', 10),
  tube(-1.3, 0, 0.88, 0.25, 0.05, 'black', 'X', 10),
  ...spread([0.76, 0.98], (z) => box(-1.32, 0.16, z, 0.025, 0.28, 0.035, 'steel')),
  box(-1.34, -0.14, 0.84, 0.03, 0.04, 0.12, 'steel'),
  box(-1.33, 0, 0.72, 0.02, 0.2, 0.05, 'alert'),
  cyl(-0.65, 0, 1.6, 0.26, 0.22, 'copper', 10),
  cyl(-0.65, 0, 1.81, 0.29, 0.05, 'iron', 10),
  cyl(-0.65, 0, 1.86, 0.24, 0.1, 'copper', 10, 0.08),
  ...wheel(-0.05, 0, 1.86, 0.17, 'red'),
  cyl(-0.05, 0, 1.64, 0.07, 0.16, 'iron', 8),
  cyl(0.65, 0, 1.62, 0.23, 0.14, 'iron', 10, 0.16),
  cyl(0.65, 0, 1.72, 0.14, 1.02, 'iron', 10),
  ...spread([2.2, 2.66], (z) => cyl(0.65, 0, z, 0.17, 0.06, 'charcoal', 10)),
  cyl(0.65, 0, 2.72, 0.13, 0.015, 'black', 10),
  tube(0.16, -0.73, 0.96, 0.15, 0.06, 'iron', 'Y', 10),
  tube(0.16, -0.765, 0.96, 0.12, 0.012, 'white', 'Y', 10),
  box(0.18, -0.776, 0.95, 0.015, 0.008, 0.11, 'black'),
  tube(0, 0.74, 0.62, 0.07, 2.1, 'steel', 'X', 8),
  ...spread([-1.02, 1.02], (x) => box(x, 0.65, 0.58, 0.09, 0.2, 0.09, 'steel')),
]

export const tankFuel = () => [
  cyl(0, 0, 0, 1.47, 0.18, 'stone', 16),
  cyl(0, 0, 0.18, 1.34, 2.22, 'white', 16),
  ...spread([0.18, 0.92, 1.66, 2.34], (z) => cyl(0, 0, z, 1.36, 0.06, 'steel', 16)),
  cyl(0, 0, 1.5, 1.352, 0.14, 'red', 16),
  cyl(0, 0, 2.4, 1.34, 0.22, 'steel', 16, 0.3),
  cyl(0, 0, 2.6, 0.32, 0.1, 'iron', 10),
  ...railing(8, 1.32, 2.4, 0.34, 'iron'),
  ...around(8, () => [strut([1.24, 0, 2.435], [0.34, 0, 2.625], 0.05, 'iron')], 22.5),
  cyl(0.62, 0.35, 2.45, 0.22, 0.14, 'iron', 10),
  cyl(0.62, 0.35, 2.58, 0.16, 0.05, 'charcoal', 10),
  cyl(-0.6, 0.4, 2.45, 0.07, 0.3, 'steel', 8),
  cyl(-0.6, 0.4, 2.73, 0.13, 0.06, 'iron', 8),
  // Ladder.
  ...spread([-0.2, 0.2], (x) => box(x, -1.44, 0.18, 0.045, 0.045, 2.6, 'iron')),
  ...spread([0.4, 0.66, 0.92, 1.18, 1.44, 1.7, 1.96, 2.22], (z) => box(0, -1.44, z, 0.38, 0.03, 0.03, 'iron')),
  ...spread([0.95, 2.36], (z) => [-0.2, 0.2].map((x) => box(x, -1.38, z, 0.03, 0.12, 0.03, 'iron'))),
  // Outlet and its valve.
  tube(0.78, -1.17, 0.46, 0.11, 0.34, 'steel', 'Y', 10),
  tube(0.78, -1.17, 0.46, 0.15, 0.06, 'iron', 'Y', 10),
  box(0.78, -1.34, 0.35, 0.24, 0.16, 0.22, 'iron'),
  box(0.78, -1.34, 0.18, 0.14, 0.14, 0.18, 'stone_dark'),
  ...wheel(0.78, -1.34, 0.66, 0.14, 'red'),
]

const flange = (x: number, y: number, z: number, r: number) => [
  ...[-0.035, 0.035].map((dx) => tube(x + dx, y, z, r + 0.045, 0.05, 'iron', 'X', 10)),
]

export const pipes = () => [
  ...spread([-1, 0, 1], (x) => [
    box(x, 0, 0, 0.3, 0.76, 0.06, 'stone_dark'),
    ...[-0.28, 0.28].map((y) => box(x, y, 0.06, 0.09, 0.09, 0.28, 'iron')),
    box(x, 0, 0.3, 0.14, 0.72, 0.08, 'iron'),
  ]),
  tube(0, -0.2, 0.52, 0.13, 2.94, 'copper', 'X', 10),
  tube(0, 0.16, 0.56, 0.17, 2.94, 'steel', 'X', 10),
  tube(0, 0.03, 0.17, 0.07, 2.94, 'olive', 'X', 8),
  ...spread([-1.43, 0.55], (x) => flange(x, -0.2, 0.52, 0.13)),
  ...spread([-0.5, 1.43], (x) => flange(x, 0.16, 0.56, 0.17)),
  ...spread([-1, 1], (x) => [box(x, -0.2, 0.635, 0.06, 0.16, 0.035, 'charcoal'), box(x, 0.16, 0.715, 0.06, 0.2, 0.035, 'charcoal')]),
  tube(-0.35, -0.2, 0.52, 0.17, 0.22, 'iron', 'X', 10),
  ...wheel(-0.35, -0.2, 0.75, 0.13, 'red'),
  cyl(0.42, 0.16, 0.7, 0.035, 0.06, 'iron', 6),
  cyl(0.42, 0.16, 0.74, 0.09, 0.04, 'iron', 10),
  cyl(0.42, 0.16, 0.775, 0.07, 0.012, 'white', 10),
  ...spread([0.18, 0.3], (x) => tube(x, -0.2, 0.52, 0.14, 0.05, 'yellow', 'X', 10)),
]

export const workbench = () => [
  ...spread([-0.25, 0.01, 0.27], (y) => box(0, y, 0.81, 1.9, 0.25, 0.08, 'wood_light')),
  ...spread([-0.88, 0.88], (x) => [
    ...[-0.31, 0.33].map((y) => box(x, y, 0, 0.08, 0.08, 0.81, 'iron')),
    box(x, 0.01, 0.16, 0.05, 0.6, 0.05, 'iron'),
  ]),
  box(0, 0.01, 0.74, 1.74, 0.6, 0.06, 'iron'),
  box(0, 0.06, 0.2, 1.72, 0.52, 0.035, 'wood_dark'),
  // Drawers.
  box(0.58, 0.01, 0.3, 0.5, 0.66, 0.44, 'wood'),
  ...spread([0.34, 0.54], (z) => [
    box(0.58, -0.325, z, 0.44, 0.018, 0.17, 'wood_light'),
    box(0.58, -0.345, z + 0.08, 0.16, 0.025, 0.025, 'steel'),
  ]),
  box(-0.4, 0.04, 0.235, 0.44, 0.34, 0.2, 'olive', [0.9, 0.9]),
  // Pegboard and its tools.
  ...spread([-0.87, 0.87], (x) => box(x, 0.38, 0.86, 0.05, 0.04, 0.66, 'iron')),
  box(0, 0.38, 1.02, 1.72, 0.025, 0.46, 'wood'),
  box(0, 0.37, 1.48, 1.82, 0.08, 0.035, 'iron'),
  box(-0.62, 0.35, 1.08, 0.035, 0.025, 0.3, 'wood_dark'),
  box(-0.62, 0.345, 1.34, 0.17, 0.05, 0.07, 'charcoal'),
  box(-0.36, 0.35, 1.1, 0.035, 0.02, 0.3, 'steel'),
  ...spread([1.08, 1.38], (z) => box(-0.36, 0.348, z, 0.09, 0.024, 0.06, 'steel')),
  box(-0.08, 0.35, 1.28, 0.1, 0.035, 0.11, 'red'),
  box(-0.08, 0.35, 1.08, 0.03, 0.02, 0.2, 'steel'),
  box(0.34, 0.355, 1.16, 0.42, 0.012, 0.14, 'steel', [0.6, 1]),
  box(0.6, 0.35, 1.17, 0.12, 0.035, 0.15, 'wood_dark'),
  // Vice.
  box(-0.68, -0.28, 0.89, 0.18, 0.18, 0.05, 'iron'),
  ...spread([-0.35, -0.25], (y) => box(-0.68, y, 0.93, 0.2, 0.06, 0.1, 'navy')),
  tube(-0.68, -0.4, 0.96, 0.02, 0.07, 'steel', 'Y', 6),
  box(-0.68, -0.43, 0.9, 0.02, 0.02, 0.14, 'steel'),
  // Toolbox.
  box(0.52, 0.1, 0.89, 0.44, 0.22, 0.13, 'red'),
  box(0.52, 0.1, 1.02, 0.45, 0.23, 0.05, 'red', [0.85, 0.6]),
  ...spread([-0.12, 0.12], (x) => box(0.52 + x, 0.1, 1.07, 0.03, 0.03, 0.05, 'charcoal')),
  box(0.52, 0.1, 1.11, 0.3, 0.035, 0.03, 'charcoal'),
  tube(-0.08, -0.14, 0.915, 0.025, 0.34, 'steel', 'X', 6),
  box(0.12, -0.14, 0.89, 0.09, 0.09, 0.04, 'steel'),
  box(-0.28, 0.08, 0.89, 0.24, 0.16, 0.025, 'iron'),
]

const bolted = (x: number, z: number, r: number) => [
  tube(x, 0, z, r, 0.1, 'navy', 'X', 14),
  ...Array.from({ length: 6 }, (_, i) => {
    const angle = (i * Math.PI) / 3
    return box(x, (r - 0.06) * Math.cos(angle), z + (r - 0.06) * Math.sin(angle) - 0.025, 0.14, 0.05, 0.05, 'steel')
  }),
]

export const turbine = () => [
  box(0, 0, 0, 2.8, 1.7, 0.16, 'stone_dark'),
  box(0, 0, 0.16, 2.66, 1.4, 0.1, 'iron', [0.98, 0.94]),
  ...spread([-1, -0.05], (x) => box(x, 0, 0.25, 0.24, 1.1, 0.4, 'iron', [1, 0.7])),
  lying(
    [
      [0.3, -1.35],
      [0.52, -1.2],
      [0.6, -0.75],
      [0.74, -0.3],
      [0.74, 0.15],
      [0.45, 0.32],
    ],
    14,
    'blue',
    0,
    0,
    1,
  ),
  ...bolted(-0.75, 1, 0.68),
  ...bolted(-0.22, 1, 0.81),
  ...bolted(0.16, 1, 0.81),
  tube(-1.37, 0, 1, 0.2, 0.06, 'steel', 'X', 10),
  tube(0.45, 0, 1, 0.16, 0.3, 'steel', 'X', 10),
  tube(0.45, 0, 1, 0.23, 0.07, 'yellow', 'X', 10),
  // Generator.
  move(
    hull(
      [
        [-0.52, 0.26, 1.46, 0.41],
        [0.52, 0.26, 1.46, 0.41],
      ],
      'field_grey',
      0.16,
    ),
    0.95,
    0,
    0,
  ),
  ...spread([0.72, 0.87, 1.02, 1.17], (x) => box(x, 0, 1.445, 0.06, 0.5, 0.032, 'charcoal')),
  ...spread([-0.525, 0.525], (y) => [0.6, 0.75, 0.9, 1.05].map((z) => box(0.95, y, z, 0.54, 0.02, 0.05, 'charcoal'))),
  // Steam inlet.
  cyl(-0.5, 0.1, 1.55, 0.19, 0.22, 'steel', 10),
  cyl(-0.5, 0.1, 1.72, 0.24, 0.07, 'iron', 10),
  tube(-0.5, 0.36, 1.88, 0.15, 0.66, 'steel', 'Y', 10),
  box(-0.5, 0.1, 1.76, 0.28, 0.28, 0.22, 'steel', [0.8, 0.8]),
  cyl(-0.5, 0.7, 0.26, 0.15, 1.72, 'steel', 10),
  ...spread([0.3, 1.2], (z) => cyl(-0.5, 0.7, z, 0.19, 0.07, 'iron', 10)),
  box(-0.9, -0.74, 0.26, 0.42, 0.14, 0.52, 'yellow', [0.92, 0.8]),
  box(-0.9, -0.815, 0.54, 0.26, 0.012, 0.14, 'screen'),
  box(-0.9, -0.815, 0.4, 0.07, 0.025, 0.07, 'alert'),
]

export const reactor = () => [
  cyl(0, 0, 0, 1.42, 0.16, 'stone_dark', 12),
  cyl(0, 0, 0.16, 1.3, 0.22, 'stone', 12),
  ...hoop(12, 1.22, 0.375, 0.05, 'yellow'),
  lathe(
    [
      [0.82, 0.36],
      [0.92, 0.55],
      [0.92, 1.72],
      [0.8, 2],
      [0.52, 2.18],
      [0.2, 2.25],
    ],
    12,
    'steel',
  ),
  cyl(0, 0, 0.55, 0.96, 0.1, 'iron', 12),
  cyl(0, 0, 1.6, 1.02, 0.14, 'iron', 12),
  cyl(0, 0, 1.08, 0.945, 0.14, 'yellow', 12),
  cyl(0, 0, 2.23, 0.24, 0.12, 'iron', 10),
  ...around(4, () => [cyl(0.4, 0, 2.15, 0.07, 0.27, 'iron', 8), cyl(0.4, 0, 2.4, 0.09, 0.07, 'alert', 8)], 45),
  cyl(0, 0, 2.34, 0.08, 0.14, 'steel', 8),
  // Inspection window.
  box(0, -0.9, 0.72, 0.4, 0.08, 0.32, 'iron'),
  box(0, -0.945, 0.77, 0.28, 0.02, 0.22, 'screen'),
  // Coolant loops: a pump on each side, bent back into the vessel.
  ...around(
    4,
    () => [
      cyl(1.18, 0, 0.36, 0.2, 0.1, 'iron', 10),
      cyl(1.18, 0, 0.44, 0.16, 0.5, 'field_grey', 10),
      cyl(1.18, 0, 1.02, 0.1, 0.92, 'copper', 8),
      tube(1.01, 0, 1.93, 0.1, 0.34, 'copper', 'X', 8),
      box(1.18, 0, 1.82, 0.24, 0.24, 0.22, 'copper', [0.7, 0.7]),
      tube(0.87, 0, 1.93, 0.14, 0.07, 'iron', 'X', 8),
    ],
    45,
  ),
]

const mast = (size: number, from: number, to: number, bays: number) => {
  const h = size / 2
  const step = (to - from) / bays
  return [
    ...corners(size, size).map(([x, y]) => box(x, y, from, 0.11, 0.11, to - from, 'yellow')),
    ...Array.from({ length: bays }, (_, i) => {
      const z = from + i * step
      const side = i % 2 ? -h : h
      return [
        ...[-h, h].flatMap((at) => [box(0, at, z + step - 0.04, size - 0.1, 0.05, 0.05, 'yellow'), box(at, 0, z + step - 0.043, 0.05, size - 0.1, 0.05, 'yellow')]), // biome-ignore format: braces
        strut([-side, -h, z], [side, -h, z + step - 0.04], 0.07, 'yellow'),
        strut([-side, h, z], [side, h, z + step - 0.04], 0.07, 'yellow'),
        strut([-h, -side, z], [-h, side, z + step - 0.04], 0.07, 'yellow'),
        strut([h, -side, z], [h, side, z + step - 0.04], 0.07, 'yellow'),
      ]
    }).flat(),
  ]
}

export const crane = () => [
  box(0, 0, 0, 1.7, 1.7, 0.24, 'stone'),
  ...spread([-0.62, 0.62], (x) => box(x, 0, 0.24, 0.36, 1.5, 0.22, 'stone_dark', [0.94, 0.98])),
  box(0, 0, 0.24, 0.84, 0.84, 0.1, 'iron'),
  ...mast(0.72, 0.34, 5.4, 6),
  cyl(0, 0, 5.4, 0.55, 0.14, 'iron', 12),
  box(0, 0.25, 5.54, 0.9, 1.5, 0.14, 'yellow'),
  // Cab, beside the jib.
  move(
    hull(
      [
        [-0.75, 5.6, 6.2, 0.22, 0.2],
        [-0.55, 5.56, 6.36, 0.24],
        [0.05, 5.56, 6.36, 0.24],
      ],
      'yellow',
      0.05,
    ),
    0.5,
    0,
    0,
  ),
  box(0.5, -0.755, 5.76, 0.34, 0.03, 0.4, 'pane'),
  box(0.745, -0.28, 5.86, 0.015, 0.52, 0.36, 'pane'),
  box(0.5, -0.25, 6.355, 0.36, 0.55, 0.035, 'iron'),
  // Jib.
  ...spread([-0.19, 0.19], (x) => box(x, -2.5, 5.68, 0.07, 4.2, 0.08, 'yellow')),
  box(0, -2.4, 6.17, 0.08, 3.9, 0.08, 'yellow'),
  ...spread([0, 1, 2, 3, 4, 5], (i) => {
    const y = -0.45 - i * 0.65
    return [-0.19, 0.19].flatMap((x) => [strut([x, y, 5.72], [0, y - 0.325, 6.21], 0.06, 'yellow'), strut([0, y - 0.325, 6.21], [x, y - 0.65, 5.72], 0.06, 'yellow')]) // biome-ignore format: braces
  }),
  ...spread([-0.45, -1.75, -3.05, -4.55], (y) => box(0, y, 5.7, 0.4, 0.06, 0.05, 'yellow')),
  // Counter-jib and its weights.
  ...spread([-0.28, 0.28], (x) => box(x, 1.45, 5.68, 0.07, 1.2, 0.09, 'yellow')),
  box(0, 1.5, 5.75, 0.5, 1, 0.025, 'iron'),
  ...spread([1.6, 1.88], (y) => box(0, y, 5.52, 0.68, 0.24, 0.58, 'stone_dark', [0.92, 0.9])),
  ...spread([-0.28, 0.28], (x) => box(x, 1.5, 5.98, 0.03, 0.03, 0.03, 'iron')),
  // Apex and ties.
  ...spread([-0.22, 0.22], (x) => [
    strut([x, -0.25, 5.66], [0, 0.1, 6.95], 0.09, 'yellow'),
    strut([x, 0.6, 5.66], [0, 0.1, 6.95], 0.09, 'yellow'),
  ]),
  box(0, 0.1, 6.92, 0.14, 0.14, 0.08, 'alert'),
  strut([0, 0.1, 6.92], [0, -3.4, 6.23], 0.04, 'iron'),
  strut([0, 0.1, 6.92], [0, 1.7, 6.08], 0.04, 'iron'),
  // Trolley, cable and hook.
  box(0, -4.1, 5.55, 0.46, 0.34, 0.13, 'iron'),
  box(0, -4.1, 4.86, 0.02, 0.02, 0.7, 'black'),
  box(0, -4.1, 4.66, 0.2, 0.14, 0.22, 'red', [0.7, 0.8]),
  box(0, -4.1, 4.5, 0.045, 0.045, 0.17, 'iron'),
  box(0, -4.14, 4.47, 0.045, 0.13, 0.045, 'iron'),
  box(0, -4.19, 4.5, 0.045, 0.045, 0.09, 'iron'),
]

export const camera = () => [
  box(0, 0, 0, 0.24, 0.24, 0.04, 'iron', [0.85, 0.85]),
  ...corners(0.17, 0.17).map(([x, y]) => box(x, y, 0.025, 0.03, 0.03, 0.035, 'steel')),
  cyl(0, 0, 0.03, 0.075, 0.3, 'iron', 10, 0.055),
  cyl(0, 0, 0.3, 0.048, 2.02, 'iron', 8),
  box(0, -0.07, 0.72, 0.16, 0.08, 0.26, 'field_grey'),
  cyl(0, 0, 2.3, 0.07, 0.05, 'charcoal', 10),
  box(0, -0.02, 2.33, 0.07, 0.1, 0.06, 'charcoal'),
  ...shift(
    [
      hull(
        [
          [-0.33, 2.38, 2.54, 0.085],
          [0.08, 2.38, 2.54, 0.085],
          [0.14, 2.4, 2.51, 0.06],
        ],
        'white',
        0.035,
      ),
      // Sun shade.
      hull(
        [
          [-0.42, 2.535, 2.565, 0.1],
          [0.04, 2.545, 2.575, 0.1],
        ],
        'cream',
        0.008,
      ),
    ],
    0,
    -0.04,
  ),
  tube(0, -0.385, 2.455, 0.065, 0.05, 'charcoal', 'Y', 10),
  tube(0, -0.413, 2.455, 0.04, 0.012, 'pane', 'Y', 10),
  box(0.055, -0.375, 2.39, 0.02, 0.012, 0.02, 'alert'),
  box(0, 0.08, 2.18, 0.022, 0.022, 0.26, 'black'),
  box(0, 0.07, 2.43, 0.022, 0.08, 0.022, 'black'),
]

export const solarPanel = () => {
  const tilted = (parts: readonly Part[]) => parts.map((part) => move(rotate(part, 28, 'X'), 0, 0, 0.66))
  return [
    ...spread([-0.65, 0.65], (x) => [
      ...[-0.34, 0.36].map((y) => box(x, y, 0, 0.22, 0.24, 0.09, 'stone', [0.85, 0.85])),
      box(x, -0.34, 0.08, 0.07, 0.07, 0.38, 'iron'),
      box(x, 0.36, 0.08, 0.07, 0.07, 0.75, 'iron'),
      strut([x, -0.32, 0.12], [x, 0.34, 0.66], 0.05, 'iron'),
    ]),
    box(0, 0.36, 0.34, 1.3, 0.04, 0.05, 'iron'),
    box(0.3, 0.39, 0.4, 0.22, 0.09, 0.18, 'field_grey'),
    ...tilted([
      box(0, 0, -0.03, 1.9, 1.16, 0.05, 'steel'),
      ...spread([-0.69, -0.23, 0.23, 0.69], (x) => [-0.275, 0.275].map((y) => box(x, y, 0.015, 0.43, 0.52, 0.018, 'navy'))),
      ...spread([-0.69, -0.23, 0.23, 0.69], (x) => [-0.06, 0.08].map((dx) => box(x + dx, 0, 0.03, 0.009, 1.06, 0.009, 'blue'))),
      ...spread([-0.36, 0.36], (y) => box(0, y, -0.08, 1.7, 0.06, 0.055, 'iron')),
    ]),
  ]
}

export const satelliteDish = () => {
  const aimed = (parts: readonly Part[]) => parts.map((part) => move(rotate(part, 58, 'X'), 0, -0.22, 1.78))
  return [
    box(0, 0, 0, 1.2, 1.2, 0.26, 'stone', [0.9, 0.9]),
    box(0, 0, 0.25, 0.66, 0.66, 0.09, 'iron'),
    ...corners(0.5, 0.5).map(([x, y]) => box(x, y, 0.33, 0.06, 0.06, 0.04, 'steel')),
    cyl(0, 0.05, 0.34, 0.2, 0.86, 'steel', 10, 0.14),
    cyl(0, 0.05, 1.18, 0.22, 0.12, 'iron', 10),
    box(0, 0.05, 1.28, 0.54, 0.24, 0.14, 'iron'),
    ...spread([-0.24, 0.24], (x) => box(x, 0.05, 1.4, 0.07, 0.2, 0.46, 'iron', [1, 0.6])),
    tube(0, 0.05, 1.78, 0.07, 0.64, 'charcoal', 'X', 8),
    box(0.38, 0.42, 0.25, 0.3, 0.22, 0.36, 'field_grey'),
    ...aimed([
      lathe(
        [
          [0.16, -0.08],
          [0.55, 0.03],
          [0.95, 0.27],
          [0.95, 0.31],
          [0.89, 0.3],
          [0.54, 0.09],
          [0, 0],
        ],
        14,
        'white',
      ),
      cyl(0, 0, -0.18, 0.24, 0.14, 'iron', 10),
      ...around(3, () => [strut([0.88, 0, 0.29], [0.04, 0, 0.72], 0.05, 'iron')], 90),
      cyl(0, 0, 0.66, 0.09, 0.14, 'iron', 8),
      cyl(0, 0, 0.62, 0.05, 0.05, 'alert', 8),
      cyl(0, 0, 0, 0.09, 0.03, 'steel', 10),
    ]),
  ]
}

export const silo = () => [
  cyl(0, 0, 0, 1.62, 0.26, 'stone', 16),
  cyl(0, 0, 0.26, 1.46, 4.1, 'steel', 16),
  ...spread([0.26, 1.1, 1.94, 2.78, 3.62], (z) => cyl(0, 0, z, 1.495, 0.06, 'iron', 16)),
  cyl(0, 0, 4.34, 1.57, 0.08, 'iron', 16),
  cyl(0, 0, 4.42, 1.52, 0.72, 'iron', 16, 0.36),
  ...around(8, () => [strut([1.5, 0, 4.47], [0.36, 0, 5.17], 0.07, 'steel')]),
  cyl(0, 0, 5.12, 0.36, 0.14, 'steel', 10),
  cyl(0, 0, 5.25, 0.26, 0.1, 'charcoal', 10, 0.08),
  box(0.6, -0.5, 4.74, 0.38, 0.38, 0.16, 'steel', [0.85, 0.85]),
  ...railing(8, 1.52, 4.42, 0.34, 'iron'),
  // Ladder with its safety cage.
  ...spread([-0.2, 0.2], (x) => box(x, -1.56, 0.26, 0.05, 0.05, 4.55, 'yellow')),
  ...spread(
    Array.from({ length: 12 }, (_, i) => 0.55 + i * 0.35),
    (z) => box(0, -1.56, z, 0.38, 0.03, 0.03, 'yellow'),
  ),
  ...spread([2.3, 3.05, 3.8, 4.55], (z) => [
    ...[-0.27, 0.27].map((x) => box(x, -1.63, z, 0.035, 0.18, 0.05, 'yellow')),
    box(0, -1.695, z + 0.002, 0.57, 0.035, 0.046, 'yellow'),
  ]),
  // Outlet.
  box(0.95, -1.2, 0.5, 0.46, 0.3, 0.6, 'field_grey'),
  box(0.95, -1.36, 0.66, 0.24, 0.04, 0.26, 'charcoal'),
  box(0.95, -1.44, 0.26, 0.3, 0.3, 0.26, 'iron', [0.7, 0.7]),
]

// A loft through octagonal sections, each given as points across (x, z) at its own `y`, ordered front to back.
const loft = (sections: readonly (readonly [y: number, ring: readonly (readonly [number, number])[]])[], color: Color): Part => {
  const sides = sections[0]![1].length
  const last = (sections.length - 1) * sides
  const round = Array.from({ length: sides }, (_, i) => i)
  return {
    vertices: sections.flatMap(([y, ring]) => ring.map(([x, z]) => [x, y, z] as const)),
    faces: [
      ...sections.slice(1).flatMap((_, k) => round.map((i) => [k * sides + i, (k + 1) * sides + i, (k + 1) * sides + ((i + 1) % sides), k * sides + ((i + 1) % sides)])), // biome-ignore format: faces
      round,
      round.map((i) => last + i).reverse(),
    ],
    color: palette.index(color),
  }
}

// A ring with a rectangular section, lying flat.
const collar = (inner: number, outer: number, h: number, color: Color, sides = 12, z = 0) =>
  lathe(
    [
      [inner, 0],
      [outer, 0],
      [outer, h],
      [inner, h],
      [inner, 0],
    ],
    sides,
    color,
    0,
    0,
    z,
  )

const ladder = (y: number, from: number, to: number, color: Color) => [
  ...spread([-0.17, 0.17], (x) => box(x, y, from, 0.04, 0.04, to - from, color)),
  ...spread(
    Array.from({ length: Math.floor((to - from) / 0.28) }, (_, i) => from + 0.18 + i * 0.28),
    (z) => box(0, y, z, 0.32, 0.025, 0.025, color),
  ),
]

// An open strip of a cone, painted just proud of a shell.
const band = (sides: number, [low, from]: readonly [number, number], [high, to]: readonly [number, number], color: Color): Part => {
  const ring = (r: number, z: number) => Array.from({ length: sides }, (_, i) => [r * Math.cos((2 * Math.PI * i) / sides), r * Math.sin((2 * Math.PI * i) / sides), z] as const) // biome-ignore format: ring
  return {
    vertices: [...ring(low, from), ...ring(high, to)],
    faces: Array.from({ length: sides }, (_, i) => [i, (i + 1) % sides, sides + ((i + 1) % sides), sides + i]),
    color: palette.index(color),
  }
}

export const coolingTower = () => [
  collar(2.72, 3, 0.18, 'stone_dark', 20),
  cyl(0, 0, 0, 2.72, 0.06, 'black', 20),
  ...around(10, () => [strut([2.84, 0, 0.12], [2.54, 0.75, 1], 0.13, 'stone'), strut([2.84, 0, 0.12], [2.54, -0.75, 1], 0.13, 'stone')]), // biome-ignore format: legs
  // The shell, out then back in, so that its mouth is open.
  lathe(
    [
      [2.55, 0.92],
      [2.74, 0.95],
      [2.7, 1.14],
      [2.33, 2.3],
      [2.05, 3.5],
      [1.91, 4.5],
      [1.93, 5.3],
      [2.03, 5.9],
      [2.14, 6.25],
      [2.22, 6.27],
      [2.22, 6.4],
      [2.02, 6.4],
      [1.84, 5.4],
      [1.79, 4.4],
    ],
    20,
    'stone',
  ),
  cyl(0, 0, 4.3, 1.8, 0.12, 'black', 20),
  band(20, [2.035, 5.68], [2.18, 6.02], 'red'),
  ...hoop(20, 2.07, 3.5, 0.04, 'stone_dark'),
  ...hoop(20, 2.36, 2.3, 0.04, 'stone_dark'),
  // Access ladder, following the waist.
  ...spread([-0.14, 0.14], (x) =>
    (
      [
        [-2.76, 1],
        [-2.36, 2.3],
        [-2.08, 3.5],
        [-1.94, 4.5],
        [-1.96, 5.3],
        [-2.17, 6.3],
      ] as const
    ).flatMap(([y, z], i, path) => (i ? [strut([x, path[i - 1]![0], path[i - 1]![1]], [x, y, z], 0.05, 'iron')] : [])),
  ),
]

const shaft = (z: number) => 0.84 - ((z - 0.95) / 6.4) * 0.3
const sleeve = (z: number, h: number, color: Color, proud = 0.025) => cyl(0, 0, z, shaft(z) + proud, h, color, 12, shaft(z + h) + proud)

export const chimney = () => [
  box(0, 0, 0, 2, 2, 0.14, 'stone_dark'),
  box(0, 0, 0.14, 1.82, 1.82, 0.68, 'stone', [0.97, 0.97]),
  box(0, 0, 0.8, 1.94, 1.94, 0.16, 'stone_dark', [0.92, 0.92]),
  box(0, -0.9, 0.14, 0.46, 0.04, 0.52, 'iron'),
  box(0.15, -0.93, 0.38, 0.03, 0.03, 0.1, 'steel'),
  box(0, -0.9, 0.66, 0.58, 0.07, 0.07, 'stone_dark'),
  sleeve(0.95, 6.35, 'copper', 0),
  ...spread([1.9, 3.1, 4.3], (z) => sleeve(z, 0.07, 'iron')),
  sleeve(5.5, 0.45, 'white', 0.012),
  sleeve(6.5, 0.45, 'white', 0.012),
  move(collar(0.4, 0.66, 0.2, 'stone_dark'), 0, 0, 7.26),
  move(collar(0.42, 0.56, 0.18, 'iron'), 0, 0, 7.44),
  cyl(0, 0, 7.28, 0.43, 0.03, 'black', 12),
  ...spread([-0.14, 0.14], (x) => strut([x, -0.88, 0.96], [x, -0.6, 7.3], 0.04, 'iron')),
  ...spread(
    Array.from({ length: 18 }, (_, i) => 1.2 + i * 0.34),
    (z) => box(0, -0.88 + ((z - 0.96) / 6.34) * 0.28, z, 0.28, 0.025, 0.025, 'iron'),
  ),
]

const crate = (x: number, y: number, z: number, w: number, h: number) => [
  box(x, y, z, w, w, h, 'wood_light'),
  ...corners(w - 0.04, w - 0.04).map(([dx, dy]) => box(x + dx, y + dy, z, 0.06, 0.06, h + 0.008, 'wood')),
  box(x, y, z + h - 0.06, w + 0.02, 0.07, 0.07, 'wood'),
]

export const conveyor = () => [
  ...spread([-2.2, -0.73, 0.73, 2.2], (x) => [
    ...[-0.46, 0.46].flatMap((y) => [box(x, y, 0.03, 0.08, 0.08, 0.68, 'iron'), box(x, y, 0, 0.18, 0.14, 0.035, 'charcoal')]),
    box(x, 0, 0.2, 0.05, 0.86, 0.05, 'iron'),
  ]),
  ...spread([-0.46, 0.46], (y) => [box(0, y, 0.225, 4.4, 0.04, 0.04, 'iron'), box(0, y, 0.68, 4.72, 0.09, 0.2, 'yellow'), box(0, y, 0.875, 4.72, 0.11, 0.025, 'steel')]), // biome-ignore format: rails
  ...spread([-2.36, 2.36], (x) => [tube(x, 0, 0.77, 0.12, 0.84, 'steel', 'Y', 10), tube(x, 0, 0.77, 0.04, 1.08, 'charcoal', 'Y', 8)]), // biome-ignore format: drums
  box(0, 0, 0.84, 4.72, 0.82, 0.045, 'tyre'),
  ...spread(
    Array.from({ length: 12 }, (_, i) => -2.2 + i * 0.4),
    (x) => box(x, 0, 0.88, 0.035, 0.8, 0.012, 'charcoal'),
  ),
  ...spread([-1.5, -0.5, 0.5, 1.5], (x) => tube(x, 0, 0.6, 0.06, 0.86, 'iron', 'Y', 8)),
  box(1.75, -0.1, 0.38, 0.4, 0.5, 0.26, 'field_grey'),
  tube(1.75, -0.4, 0.5, 0.12, 0.14, 'iron', 'Y', 10),
  box(1.75, -0.1, 0.62, 0.06, 0.9, 0.06, 'iron'),
  box(-1.75, -0.52, 0.72, 0.18, 0.06, 0.13, 'charcoal'),
  box(-1.75, -0.555, 0.755, 0.07, 0.02, 0.07, 'alert'),
  ...crate(-1.5, 0.02, 0.89, 0.56, 0.4),
  ...crate(0.15, -0.04, 0.89, 0.5, 0.34),
  ...crate(1.45, 0.03, 0.89, 0.6, 0.42),
]

export const robotArm = () => [
  cyl(0, 0, 0, 0.64, 0.08, 'charcoal', 12),
  ...around(6, () => [box(0.55, 0, 0.08, 0.07, 0.07, 0.035, 'steel')]),
  cyl(0, 0, 0.08, 0.46, 0.26, 'iron', 12, 0.4),
  cyl(0, 0, 0.34, 0.4, 0.22, 'orange', 12),
  box(0, 0.06, 0.52, 0.5, 0.46, 0.2, 'orange', [0.86, 0.8]),
  box(0, 0.36, 0.44, 0.3, 0.24, 0.3, 'charcoal'),
  // Lower arm, leaning back, then the forearm reaching over the front.
  ...spread([-0.19, 0.19], (x) => strut([x, 0, 0.6], [x, 0.24, 1.86], 0.14, 'orange')),
  strut([0, 0.05, 0.86], [0, 0.18, 1.54], 0.2, 'orange'),
  tube(0, 0, 0.7, 0.18, 0.62, 'iron', 'X', 12),
  tube(0, 0.24, 1.9, 0.22, 0.6, 'iron', 'X', 12),
  ...spread([-0.31, 0.31], (x) => [tube(x, 0.24, 1.9, 0.1, 0.04, 'steel', 'X', 8), tube(x, 0, 0.7, 0.08, 0.04, 'steel', 'X', 8)]),
  loft(
    (
      [
        [-1.12, 1.78, 2.0, 0.1],
        [-0.2, 1.74, 2.08, 0.16],
        [0.2, 1.72, 2.1, 0.17],
        [0.5, 1.76, 2.06, 0.14],
      ] as const
    ).map(([y, low, high, w]) => [y, [[0.03 - w, low], [w - 0.03, low], [w, low + 0.04], [w, high - 0.04], [w - 0.03, high], [0.03 - w, high], [-w, high - 0.04], [-w, low + 0.04]]] as const), // biome-ignore format: ring
    'orange',
  ),
  box(0, -0.55, 2.04, 0.16, 0.5, 0.05, 'charcoal', [0.8, 0.9]),
  box(0, 0.4, 2.04, 0.22, 0.24, 0.13, 'charcoal', [0.85, 0.85]),
  strut([0.14, 0.4, 2.1], [0.24, 0.16, 1.1], 0.045, 'black'),
  strut([0.24, 0.16, 1.1], [0.2, 0.3, 0.7], 0.045, 'black'),
  // Wrist and gripper.
  tube(0, -1.18, 1.89, 0.13, 0.14, 'iron', 'Y', 10),
  tube(0, -1.29, 1.89, 0.1, 0.16, 'orange', 'X', 10),
  box(0, -1.31, 1.5, 0.12, 0.12, 0.36, 'iron'),
  cyl(0, -1.31, 1.42, 0.11, 0.08, 'steel', 10),
  box(0, -1.31, 1.33, 0.34, 0.14, 0.1, 'charcoal'),
  ...spread([-1, 1], (s) => [box(s * 0.14, -1.31, 1.13, 0.05, 0.1, 0.2, 'steel'), box(s * 0.11, -1.31, 1.09, 0.08, 0.1, 0.05, 'black')]), // biome-ignore format: fingers
]

export const vat = () => [
  ...corners(1.6, 1.6).flatMap(([x, y]) => [box(x, y, 0, 0.24, 0.24, 0.06, 'charcoal'), box(x, y, 0.04, 0.13, 0.13, 1, 'iron')]),
  ...spread([-0.8, 0.8], (at) => [box(0, at, 0.24, 1.5, 0.05, 0.05, 'iron'), box(at, 0, 0.245, 0.05, 1.5, 0.05, 'iron')]),
  lathe(
    [
      [0.18, 0.32],
      [1.13, 0.86],
      [1.15, 0.9],
      [1.15, 1.98],
      [1.08, 2.14],
      [0.72, 2.38],
      [0.28, 2.52],
      [0, 2.54],
    ],
    14,
    'copper',
  ),
  ...spread([0.86, 1.4, 1.94], (z) => cyl(0, 0, z, 1.18, 0.08, 'steel', 14)),
  // Outlet and its valve.
  cyl(0, 0, 0.12, 0.13, 0.26, 'steel', 10),
  tube(0, -0.5, 0.2, 0.1, 1, 'steel', 'Y', 10),
  tube(0, -1.02, 0.2, 0.15, 0.05, 'iron', 'Y', 10),
  ...wheel(0, -0.7, 0.42, 0.14, 'red'),
  // Manhole, feed pipe and vent.
  cyl(-0.45, -0.35, 2.3, 0.3, 0.2, 'iron', 12),
  cyl(-0.45, -0.35, 2.49, 0.32, 0.05, 'steel', 12),
  ...wheel(-0.45, -0.35, 2.62, 0.16, 'charcoal'),
  cyl(0, 0, 2.5, 0.17, 0.12, 'iron', 10),
  cyl(0, 0, 2.6, 0.1, 0.48, 'steel', 8),
  tube(0.5, 0, 3.05, 0.1, 1.2, 'steel', 'X', 8),
  cyl(1.1, 0, 0.1, 0.09, 2.98, 'steel', 8),
  tube(1.1, 0, 3.05, 0.13, 0.16, 'iron', 'X', 8),
  ...spread([1.2, 1.94], (z) => box(1.13, 0, z, 0.1, 0.26, 0.06, 'iron')),
  // Sight glass and gauge.
  box(0.44, -1.14, 1.04, 0.14, 0.08, 0.82, 'iron'),
  box(0.44, -1.19, 1.1, 0.06, 0.02, 0.7, 'pane'),
  tube(-0.5, -1.08, 1.68, 0.13, 0.12, 'iron', 'Y', 10),
  tube(-0.5, -1.15, 1.68, 0.1, 0.02, 'white', 'Y', 10),
  box(-0.5, -1.164, 1.67, 0.015, 0.008, 0.09, 'black'),
  ...turned(ladder(-1.25, 0.06, 2.3, 'iron'), -90),
  ...spread([1, 1.9], (z) => [-0.17, 0.17].map((y) => box(-1.2, y, z, 0.12, 0.035, 0.035, 'iron'))),
]

const bushing = (x: number, y: number, z: number, h: number) => [
  cyl(x, y, z, 0.13, 0.07, 'iron', 8),
  cyl(x, y, z, 0.06, h, 'copper', 8),
  ...spread([0.12, 0.24, 0.36], (dz) => (dz < h - 0.1 ? [cyl(x, y, z + dz, 0.15, 0.05, 'copper', 8, 0.08)] : [])),
  cyl(x, y, z + h - 0.02, 0.05, 0.09, 'steel', 8),
]

export const transformer = () => [
  box(0, 0, 0, 2.4, 1.8, 0.14, 'stone_dark', [0.97, 0.96]),
  ...spread([-0.4, 0.4], (y) => box(0, y, 0.14, 1.9, 0.14, 0.12, 'iron')),
  hull(
    [
      [-0.52, 0.26, 1.54, 0.7],
      [0.52, 0.26, 1.54, 0.7],
    ],
    'field_grey',
    0.07,
  ),
  box(0, 0, 1.53, 1.5, 1.14, 0.07, 'iron'),
  ...corners(1.36, 1).map(([x, y]) => box(x, y, 1.6, 0.05, 0.05, 0.03, 'steel')),
  // Radiator fins on their headers.
  ...spread([-1, 1], (side) => [
    ...[-0.42, -0.25, -0.08, 0.09, 0.26, 0.43].map((y) => box(side * 0.95, y, 0.46, 0.32, 0.06, 0.92, 'iron')),
    ...[0.54, 1.3].flatMap((z) => [
      tube(side * 0.95, 0, z, 0.05, 0.96, 'field_grey', 'Y', 8),
      tube(side * 0.74, -0.25, z, 0.05, 0.14, 'field_grey', 'X', 8),
      tube(side * 0.74, 0.26, z, 0.05, 0.14, 'field_grey', 'X', 8),
    ]),
  ]),
  ...spread([-0.44, 0, 0.44], (x) => bushing(x, -0.18, 1.6, 0.56)),
  ...spread([-0.44, 0.44], (x) => box(x, 0.34, 1.58, 0.06, 0.16, 0.3, 'iron')),
  tube(0, 0.36, 2.02, 0.17, 1.24, 'field_grey', 'X', 12),
  ...spread([-0.63, 0.63], (x) => tube(x, 0.36, 2.02, 0.19, 0.05, 'iron', 'X', 12)),
  cyl(0.3, 0.36, 2.17, 0.05, 0.08, 'steel', 8),
  // Cabinet, warning sign and gauge.
  box(-0.3, -0.57, 0.42, 0.52, 0.12, 0.72, 'iron'),
  box(-0.3, -0.636, 0.46, 0.012, 0.012, 0.64, 'charcoal'),
  box(-0.22, -0.645, 0.74, 0.03, 0.025, 0.13, 'steel'),
  tube(0.34, -0.53, 1.06, 0.17, 0.02, 'yellow', 'Y', 3),
  box(0.34, -0.545, 1.02, 0.025, 0.012, 0.11, 'black'),
  box(0.34, -0.526, 0.52, 0.34, 0.012, 0.22, 'cream'),
  ...spread([0.45, 0.65, 0.85, 1.05, 1.25], (z) => box(0, 0.526, z, 1.1, 0.012, 0.04, 'charcoal')),
]

const tyreAt = (x: number, y: number, z: number, tilt: number) => move(rotate(collar(0.17, 0.36, 0.22, 'tyre', 10), tilt, 'X'), x, y, z)
const plate = (x: number, y: number, z: number, sx: number, sy: number, color: Color, tiltX: number, tiltY: number, spin: number) =>
  move(rotate(rotate(rotate(box(0, 0, 0, sx, sy, 0.06, color), tiltX, 'X'), tiltY, 'Y'), spin, 'Z'), x, y, z)

export const scrapHeap = () => [
  loft(
    (
      [
        [-1.15, 0.7, 0.18],
        [-0.6, 1.4, 0.55],
        [0.15, 1.6, 0.9],
        [0.7, 1.3, 0.62],
        [1.18, 0.65, 0.2],
      ] as const
    ).map(([y, w, h]) => [y, [[-w, 0], [w, 0], [w * 0.92, h * 0.35], [w * 0.62, h * 0.8], [w * 0.2, h], [-w * 0.15, h * 0.88], [-w * 0.58, h * 0.9], [-w * 0.9, h * 0.4]]] as const), // biome-ignore format: ring
    'charcoal',
  ),
  plate(-0.95, -0.35, 0.55, 0.95, 0.8, 'stone_dark', 24, -28, 12),
  plate(0.95, -0.4, 0.52, 1, 0.7, 'copper', 30, 22, -18),
  plate(0.35, 0.35, 0.98, 1.05, 0.65, 'blue', -12, 14, 30),
  plate(-0.55, 0.25, 0.92, 0.8, 0.75, 'red', 8, -24, -36),
  plate(-0.1, -0.7, 0.52, 0.8, 0.55, 'iron', 40, 6, 20),
  plate(1.1, 0.35, 0.45, 0.8, 0.6, 'stone_dark', -30, 30, 8),
  // A car door with its window.
  ...[
    box(0, 0, 0, 0.8, 0.06, 0.45, 'field_grey'),
    box(0, 0, 0.45, 0.06, 0.06, 0.34, 'field_grey'),
    box(-0.37, 0, 0.45, 0.06, 0.06, 0.34, 'field_grey'),
    box(-0.19, 0, 0.77, 0.43, 0.06, 0.05, 'field_grey'),
    box(0.22, -0.045, 0.34, 0.12, 0.03, 0.04, 'steel'),
  ].map((part) => move(rotate(rotate(part, -34, 'X'), 14, 'Z'), 0.25, -0.75, 0.42)),
  strut([-1.45, -0.2, 0.1], [0.1, 0.25, 1.35], 0.1, 'iron'),
  strut([1.45, 0.1, 0.12], [0.5, -0.2, 1.22], 0.08, 'copper'),
  strut([-0.3, 0.7, 0.4], [-1.05, 0.9, 1.25], 0.07, 'steel'),
  tube(0.25, -0.15, 1.08, 0.1, 1.7, 'steel', 'X', 8),
  tube(1.1, -0.15, 1.08, 0.14, 0.06, 'iron', 'X', 8),
  tyreAt(-1.15, -0.85, 0, 0),
  tyreAt(-1.08, -0.8, 0.23, 8),
  tyreAt(1.2, -0.75, 0.22, 62),
  tyreAt(-0.35, 0.65, 0.88, 20),
  tube(1.25, 0.75, 0.3, 0.3, 0.75, 'olive', 'Y', 10),
  ...spread([0.52, 0.98], (y) => tube(1.25, y, 0.3, 0.32, 0.05, 'iron', 'Y', 10)),
  // A toothed wheel sticking out.
  ...[collar(0.1, 0.27, 0.09, 'iron', 10), ...around(8, () => [box(0.31, 0, 0, 0.1, 0.08, 0.09, 'iron')])].map((part) =>
    move(rotate(part, 52, 'X'), 0.65, -0.05, 1.22),
  ),
]

export const cableReel = () => [
  ...spread([-0.43, 0.43], (y) => [
    tube(0, y, 0.72, 0.72, 0.1, 'wood', 'Y', 14),
    ...[-0.4, -0.13, 0.14, 0.41].map((x) =>
      box(x, y + Math.sign(y) * 0.053, 0.72 - Math.sqrt(0.68 ** 2 - x * x), 0.012, 0.008, 2 * Math.sqrt(0.68 ** 2 - x * x), 'wood_dark'),
    ),
    ...[0.34, 1.1].map((z) => box(0, y + Math.sign(y) * 0.062, z - 0.05, 0.8, 0.025, 0.1, 'wood_light')),
    tube(0, y + Math.sign(y) * 0.06, 0.72, 0.17, 0.03, 'iron', 'Y', 10),
    tube(0, y + Math.sign(y) * 0.08, 0.72, 0.07, 0.04, 'black', 'Y', 8),
  ]),
  tube(0, 0, 0.72, 0.46, 0.76, 'charcoal', 'Y', 14),
  ...spread([-0.31, -0.19, -0.07, 0.05, 0.17, 0.29], (y) => tube(0, y, 0.72, 0.5, 0.09, 'black', 'Y', 14)),
  strut([-0.47, 0.1, 0.72], [-0.68, 0.14, 0.03], 0.06, 'black'),
  box(-0.68, -0.05, 0, 0.06, 0.4, 0.06, 'black'),
  ...spread([-0.36, 0.36], (x) => box(x, 0, 0, 0.14, 1, 0.14, 'wood_dark', [0.5, 1])),
]

export const press = () => [
  box(0, 0, 0, 2.4, 1.9, 0.12, 'iron'),
  box(0, 0, 0.12, 2.2, 1.6, 0.52, 'green', [0.97, 0.96]),
  box(0, -0.79, 0.24, 1.2, 0.02, 0.3, 'charcoal'),
  box(0, 0, 0.64, 1.5, 1.1, 0.12, 'steel'),
  ...spread([-0.3, 0, 0.3], (y) => box(0, y, 0.76, 1.48, 0.06, 0.012, 'charcoal')),
  box(0, 0, 0.77, 0.8, 0.6, 0.08, 'copper'),
  // Side frames, deep at the bottom and the top.
  ...spread([-0.94, 0.94], (x) => [
    box(x, 0.06, 0.64, 0.36, 1.2, 0.26, 'green', [1, 0.7]),
    box(x, 0.2, 0.9, 0.34, 0.78, 0.9, 'green'),
    box(x, 0.06, 1.8, 0.36, 1.2, 0.18, 'green'),
    box(x, -0.2, 0.9, 0.18, 0.04, 0.9, 'yellow'),
  ]),
  hull(
    [
      [-0.72, 1.92, 2.46, 1.16],
      [0.72, 1.92, 2.46, 1.16],
    ],
    'green',
    0.1,
  ),
  // Ram and its guide rods.
  ...spread([-0.5, 0.5], (x) => [cyl(x, 0, 1.6, 0.09, 0.34, 'steel', 10), cyl(x, 0, 1.86, 0.13, 0.07, 'iron', 10)]),
  cyl(0, 0, 1.6, 0.22, 0.34, 'steel', 12),
  box(0, 0, 1.32, 1.46, 0.96, 0.3, 'iron', [0.92, 0.9]),
  box(0, 0, 1.24, 0.9, 0.7, 0.09, 'steel'),
  ...spread([-0.6, -0.36, -0.12, 0.12, 0.36, 0.6], (x, i) => box(x, -0.482, 1.36, 0.2, 0.014, 0.12, i % 2 ? 'black' : 'yellow')),
  box(0, -0.728, 2.06, 1.3, 0.025, 0.26, 'iron'),
  ...spread([-0.5, -0.3], (x) => tube(x, -0.748, 2.19, 0.07, 0.025, 'white', 'Y', 10)),
  box(0.35, -0.748, 2.14, 0.4, 0.02, 0.1, 'screen'),
  // Motor, flywheel and hydraulic lines on the crown.
  tube(-0.35, 0.1, 2.62, 0.19, 0.7, 'field_grey', 'X', 12),
  ...spread([-0.55, -0.4, -0.25], (x) => tube(x, 0.1, 2.62, 0.205, 0.04, 'iron', 'X', 12)),
  box(-0.35, 0.1, 2.44, 0.6, 0.34, 0.06, 'iron'),
  tube(0.55, 0.1, 2.64, 0.2, 0.12, 'iron', 'X', 14),
  tube(0.55, 0.1, 2.64, 0.06, 0.24, 'steel', 'X', 8),
  box(0.55, 0.1, 2.45, 0.34, 0.18, 0.1, 'charcoal'),
  tube(0.1, 0.1, 2.62, 0.05, 0.82, 'steel', 'X', 8),
  // Two-hand control.
  box(1.02, -0.86, 0.12, 0.12, 0.1, 0.72, 'iron'),
  box(1.02, -0.86, 0.82, 0.28, 0.18, 0.12, 'yellow', [0.9, 0.8]),
  ...spread([0.95, 1.09], (x, i) => cyl(x, -0.86, 0.94, 0.04, 0.035, i ? 'alert' : 'black', 8)),
]

export const paperRoll = () => [
  tube(0, 0, 0.72, 0.68, 1.3, 'cream', 'X', 16),
  ...spread([-1, 1], (s) => [
    tube(s * 0.652, 0, 0.72, 0.52, 0.008, 'sand', 'X', 16),
    tube(s * 0.657, 0, 0.72, 0.5, 0.01, 'cream', 'X', 16),
    tube(s * 0.663, 0, 0.72, 0.33, 0.01, 'sand', 'X', 14),
    tube(s * 0.668, 0, 0.72, 0.31, 0.012, 'cream', 'X', 14),
    tube(s * 0.675, 0, 0.72, 0.15, 0.03, 'wood', 'X', 10),
    tube(s * 0.692, 0, 0.72, 0.09, 0.008, 'black', 'X', 10),
  ]),
  ...spread([-0.42, 0.42], (x) => tube(x, 0, 0.72, 0.69, 0.16, 'khaki', 'X', 16)),
  // The loose end of the sheet.
  plate(0.02, -0.66, 0.5, 0.6, 0.3, 'cream', 76, 0, 0),
  ...spread([-0.44, 0.44], (x) => [
    box(x, 0, 0, 0.14, 1.36, 0.05, 'wood_dark'),
    ...[-0.5, 0.5].map((y) => box(x, y, 0.05, 0.14, 0.24, 0.22, 'wood', [1, 0.35])),
  ]),
]

const fan = (x: number, y: number, z: number) =>
  [
    collar(0.34, 0.4, 0.12, 'iron', 12),
    cyl(0, 0, 0, 0.35, 0.012, 'black', 12),
    ...around(5, () => [box(0.18, 0, 0.012, 0.24, 0.1, 0.012, 'steel', [1, 1.2])]),
    cyl(0, 0, 0.012, 0.07, 0.05, 'iron', 8),
    box(0, 0, 0.102, 0.7, 0.018, 0.018, 'charcoal'),
    box(0, 0, 0.105, 0.018, 0.7, 0.018, 'charcoal'),
    ...hoop(12, 0.2, 0.11, 0.015, 'charcoal'),
  ].map((part) => move(part, x, y, z))

export const hvac = () => [
  ...spread([-0.7, 0.7], (x) => box(x, 0, 0, 0.16, 1.46, 0.12, 'iron')),
  box(0, 0, 0.11, 1.84, 1.44, 0.08, 'charcoal'),
  hull(
    [
      [-0.7, 0.18, 1.18, 0.9],
      [0.7, 0.18, 1.18, 0.9],
    ],
    'white',
    0.05,
  ),
  ...spread([-0.44, 0.44], (x) => fan(x, 0.08, 1.18)),
  box(0, -0.57, 1.178, 1.6, 0.012, 0.012, 'charcoal'),
  box(0.5, -0.64, 1.18, 0.34, 0.08, 0.025, 'field_grey'),
  // Louvres, door and seams.
  box(-0.34, -0.703, 0.3, 0.98, 0.008, 0.76, 'charcoal'),
  ...spread([0.35, 0.47, 0.59, 0.71, 0.83, 0.95], (z) => box(-0.34, -0.72, z, 0.94, 0.028, 0.055, 'steel')),
  box(0.52, -0.71, 0.3, 0.62, 0.02, 0.76, 'cream'),
  box(0.72, -0.735, 0.6, 0.035, 0.03, 0.16, 'iron'),
  ...spread([0.42, 0.9], (z) => box(0.24, -0.724, z, 0.035, 0.02, 0.08, 'iron')),
  box(0.48, -0.722, 0.84, 0.2, 0.008, 0.12, 'yellow'),
  ...spread([-1, 1], (s) => [0.4, 0.52, 0.64, 0.76, 0.88].map((z) => box(s * 0.9, 0, z, 0.014, 1.08, 0.045, 'iron'))),
  ...spread([-0.5, 0, 0.5], (x) => box(x, 0.702, 0.26, 0.012, 0.008, 0.86, 'charcoal')),
  ...spread([0.42, 0.66], (x, i) => [
    tube(x, 0.74, 0.5 + i * 0.16, 0.045, 0.14, 'copper', 'Y', 8),
    cyl(x, 0.78, 0.02, 0.045, 0.52 + i * 0.16, 'copper', 8),
  ]),
]

// Half width of the derrick at a height.
const girth = (z: number) => 1.08 - ((z - 0.2) / 6.3) * 0.74

export const derrick = () => {
  const levels = [0.25, 1.7, 3, 4.15, 5.2, 6.45]
  return [
    ...corners(2.16, 2.16).map(([x, y]) => box(x, y, 0, 0.24, 0.24, 0.24, 'stone_dark', [0.85, 0.85])),
    // One face of the lattice, repeated on the four sides.
    ...around(4, () =>
      levels.slice(1).flatMap((top, i) => {
        const bottom = levels[i]!
        const [a, b] = [girth(bottom), girth(top)]
        return [
          strut([a, -a, bottom - 0.05], [b, -b, top], 0.11, 'iron'),
          box(b, 0, top - 0.05, 0.07, 2 * b, 0.07, 'iron'),
          strut([a, -a, bottom], [b, b, top - 0.04], 0.045, 'iron'),
          strut([a, a, bottom], [b, -b, top - 0.04], 0.045, 'iron'),
        ]
      }),
    ),
    // Crown block and its sheaves.
    box(0, 0, 6.42, 0.86, 0.86, 0.1, 'charcoal'),
    ...railing(4, 0.42, 6.52, 0.24, 'yellow'),
    ...spread([-0.22, 0.22], (x) => [box(x, 0, 6.52, 0.06, 0.24, 0.24, 'red')]),
    tube(0, 0, 6.76, 0.15, 0.1, 'steel', 'X', 10),
    tube(0, 0, 6.76, 0.04, 0.52, 'iron', 'X', 8),
    box(0, 0, 6.86, 0.08, 0.08, 0.07, 'alert'),
    // Travelling block, drill pipe and rotary table.
    box(0, -0.14, 3.6, 0.012, 0.012, 3.1, 'black'),
    box(0, 0.14, 3.6, 0.012, 0.012, 3.1, 'black'),
    box(0, 0, 3.3, 0.24, 0.36, 0.34, 'yellow', [0.7, 0.9]),
    box(0, 0, 3.06, 0.06, 0.06, 0.25, 'iron'),
    cyl(0, 0, 0.45, 0.07, 2.65, 'steel', 8),
    box(0, 0, 0, 1, 1, 0.3, 'field_grey'),
    cyl(0, 0, 0.3, 0.34, 0.14, 'charcoal', 12),
    cyl(0, 0, 0.44, 0.14, 0.1, 'yellow', 8),
    // Working platform.
    box(0, 0.62, 4.1, 0.9, 0.34, 0.05, 'wood_dark'),
    ...spread([-0.42, 0, 0.42], (x) => box(x, 0.77, 4.14, 0.035, 0.035, 0.36, 'yellow')),
    box(0, 0.77, 4.48, 0.9, 0.04, 0.04, 'yellow'),
    ...spread([-0.14, 0.14], (x) => strut([x, -1.16, 0.05], [x, -0.43, 6.5], 0.035, 'yellow')),
    ...spread(
      Array.from({ length: 21 }, (_, i) => 0.3 + i * 0.29),
      (z) => box(0, -1.16 + ((z - 0.05) / 6.45) * 0.73, z, 0.28, 0.022, 0.022, 'yellow'),
    ),
  ]
}

export const pumpJack = () => [
  box(0, 0, 0, 1.6, 4.4, 0.12, 'stone_dark', [0.97, 0.99]),
  ...spread([-0.45, 0.45], (x) => box(x, 0.25, 0.12, 0.12, 3.4, 0.12, 'iron')),
  // Samson post.
  ...spread([-1, 1], (s) => [
    strut([s * 0.55, -0.75, 0.15], [s * 0.18, -0.2, 2.02], 0.12, 'red'),
    strut([s * 0.55, 0.35, 0.15], [s * 0.18, -0.2, 2.02], 0.12, 'red'),
    strut([s * 0.4, -0.52, 0.93], [s * 0.4, 0.12, 0.93], 0.06, 'red'),
  ]),
  box(0, -0.2, 1.98, 0.52, 0.28, 0.1, 'charcoal'),
  tube(0, -0.2, 2.15, 0.09, 0.56, 'steel', 'X', 10),
  // Walking beam.
  hull(
    [
      [-1.75, 2.18, 2.46, 0.1],
      [-0.5, 2.14, 2.52, 0.13],
      [0.15, 2.14, 2.52, 0.13],
      [1.5, 2.2, 2.44, 0.09],
    ],
    'red',
    0.035,
  ),
  box(0, -0.2, 2.515, 0.18, 0.6, 0.025, 'charcoal'),
  // Horse head, curved about the pivot.
  hull(
    [
      [-2.12, 1.86, 2.26, 0.14],
      [-2.02, 1.74, 2.5, 0.14],
      [-1.86, 1.72, 2.64, 0.14],
      [-1.64, 2.02, 2.58, 0.14],
    ],
    'red',
    0.03,
  ),
  ...spread([-0.08, 0.08], (x) => box(x, -2.135, 1.05, 0.02, 0.02, 0.95, 'black')),
  box(0, -2.135, 1.02, 0.28, 0.08, 0.08, 'iron'),
  // Polished rod and wellhead.
  cyl(0, -2.135, 0.6, 0.025, 0.44, 'steel', 6),
  cyl(0, -2.05, 0.12, 0.14, 0.34, 'iron', 10),
  cyl(0, -2.05, 0.44, 0.17, 0.07, 'charcoal', 10),
  cyl(0, -2.11, 0.5, 0.07, 0.16, 'yellow', 8),
  tube(0.3, -2.02, 0.3, 0.07, 0.5, 'steel', 'X', 8),
  ...wheel(0.44, -2.02, 0.5, 0.11, 'red'),
  // Gearbox, cranks, counterweights and rods up to the beam.
  box(0, 1.15, 0.12, 0.6, 0.7, 0.34, 'iron'),
  hull(
    [
      [0.82, 0.44, 1.02, 0.24, 0.18],
      [1.48, 0.44, 1.02, 0.24, 0.18],
    ],
    'olive_dark',
    0.09,
  ),
  tube(0, 1.15, 0.76, 0.08, 0.96, 'steel', 'X', 10),
  ...spread([-0.45, 0.45], (x) => [
    strut([x, 1.15, 0.76], [x, 1.32, 1.22], 0.12, 'iron'),
    strut([x, 1.15, 0.76], [x, 0.96, 0.44], 0.24, 'yellow'),
    tube(x, 1.32, 1.22, 0.07, 0.14, 'steel', 'X', 8),
    strut([x * 0.9, 1.32, 1.22], [x * 0.8, 1.38, 2.22], 0.07, 'iron'),
  ]),
  tube(0, 1.38, 2.24, 0.07, 0.86, 'iron', 'X', 8),
  // Motor and belt guard.
  tube(-0.12, 1.88, 0.5, 0.2, 0.52, 'field_grey', 'X', 12),
  ...spread([-0.28, -0.14, 0], (x) => tube(x, 1.88, 0.5, 0.215, 0.035, 'iron', 'X', 12)),
  box(-0.12, 1.88, 0.12, 0.44, 0.3, 0.2, 'iron'),
  box(0.26, 1.6, 0.4, 0.08, 0.8, 0.3, 'yellow'),
]

// An open tub, its square section flaring upwards.
const tub = (h: number, color: Color) => {
  const part = lathe(
    [
      [0.68, 0],
      [1, h],
      [1.06, h],
      [1.06, h + 0.07],
      [0.93, h + 0.07],
      [0.63, 0.08],
      [0, 0.08],
    ],
    4,
    color,
  )
  return rotate(part, 45, 'Z')
}

export const mineCart = () => {
  const scaled = (part: Part, sx: number, sy: number, z: number): Part => ({
    ...part,
    vertices: part.vertices.map(([x, y, h]) => [x * sx, y * sy, h + z]),
  })
  const lumps: readonly (readonly [number, number, number, number, Color])[] = [
    [-0.24, -0.34, 0.9, 0.2, 'stone_dark'],
    [0.2, -0.2, 0.95, 0.25, 'charcoal'],
    [-0.16, 0.08, 0.98, 0.27, 'stone_dark'],
    [0.24, 0.32, 0.9, 0.22, 'stone_dark'],
    [-0.22, 0.4, 0.88, 0.19, 'charcoal'],
    [0.04, -0.46, 0.88, 0.17, 'charcoal'],
    [0.05, 0.22, 1.05, 0.15, 'copper'],
  ]
  return [
    // A stretch of track.
    ...spread([-0.62, -0.21, 0.21, 0.62], (y) => box(0, y, 0, 1.18, 0.16, 0.05, 'wood_dark')),
    ...spread([-0.43, 0.43], (x) => box(x, 0, 0.05, 0.05, 1.66, 0.06, 'iron')),
    ...spread([-0.43, 0.43], (x) =>
      [-0.42, 0.42].flatMap((y) => [
        tube(x, y, 0.27, 0.16, 0.09, 'iron', 'X', 12),
        tube(x - Math.sign(x) * 0.05, y, 0.27, 0.19, 0.025, 'charcoal', 'X', 12),
        tube(x + Math.sign(x) * 0.06, y, 0.27, 0.05, 0.04, 'steel', 'X', 8),
      ]),
    ),
    ...spread([-0.42, 0.42], (y) => tube(0, y, 0.27, 0.035, 0.86, 'charcoal', 'X', 8)),
    box(0, 0, 0.32, 0.6, 1.3, 0.12, 'wood_dark'),
    ...spread([-0.72, 0.72], (y) => [box(0, y, 0.34, 0.2, 0.16, 0.08, 'iron'), box(0, y + Math.sign(y) * 0.09, 0.32, 0.14, 0.05, 0.12, 'charcoal')]), // biome-ignore format: buffers
    scaled(tub(0.6, 'copper'), 0.74, 0.98, 0.44),
    ...spread([-1, 1], (s) => [
      ...[-0.34, 0.34].map((y) => strut([s * 0.365, y, 0.46], [s * 0.53, y, 1.04], 0.05, 'iron')),
      strut([0, s * 0.485, 0.46], [0, s * 0.7, 1.04], 0.05, 'iron'),
    ]),
    ...lumps.map(([x, y, z, r, color], i) => move(rotate(lathe([[r * 0.8, -r], [r, 0], [r * 0.35, r * 0.75], [0, r * 0.8]], 5, color), i * 37, 'Z'), x, y, z + 0.05)), // biome-ignore format: ore
  ]
}

export const furnace = () => [
  cyl(0, 0, 0, 1.5, 0.22, 'stone_dark', 12),
  cyl(0, 0, 0.22, 1.42, 0.38, 'stone', 12),
  lathe(
    [
      [1.3, 0.6],
      [1.34, 1.5],
      [1.15, 2.2],
      [0.8, 2.9],
      [0.44, 3.1],
    ],
    12,
    'iron',
  ),
  ...spread(
    [
      [0.62, 1.34],
      [1.48, 1.37],
      [2.18, 1.19],
      [2.86, 0.86],
    ] as const,
    ([z, r]) => cyl(0, 0, z, r, 0.09, 'charcoal', 12),
  ),
  // Stack.
  cyl(0, 0, 3, 0.46, 0.12, 'iron', 10),
  cyl(0, 0, 3.1, 0.36, 0.85, 'copper', 10),
  move(collar(0.28, 0.44, 0.12, 'iron', 10), 0, 0, 3.94),
  cyl(0, 0, 3.94, 0.3, 0.03, 'black', 10),
  // Charging deck.
  move(collar(0.5, 1.12, 0.05, 'charcoal', 12), 0, 0, 2.9),
  ...railing(12, 1.08, 2.93, 0.34, 'yellow'),
  // Hot blast main and its nozzles.
  ...hoop(12, 1.46, 1.75, 0.16, 'copper'),
  ...around(6, () => [box(1.34, 0, 1.69, 0.28, 0.1, 0.12, 'copper'), strut([1.42, 0, 1.7], [1.24, 0, 1.08], 0.08, 'copper')], 0),
  // Uptake pipe beside the stack.
  tube(0, 0.72, 3.5, 0.13, 0.9, 'copper', 'Y', 8),
  cyl(0, 1.2, 2, 0.15, 1.65, 'copper', 8),
  ...spread([2.3, 3.2], (z) => cyl(0, 1.2, z, 0.19, 0.07, 'iron', 8)),
  // Tap hole, spout and ladle of metal.
  box(0, -1.32, 0.6, 0.86, 0.18, 0.72, 'stone_dark', [0.85, 0.8]),
  box(0, -1.415, 0.66, 0.46, 0.04, 0.4, 'alert'),
  ...spread([-0.12, 0, 0.12], (x) => box(x, -1.44, 0.68, 0.035, 0.025, 0.36, 'charcoal')),
  box(0, -1.46, 0.6, 0.3, 0.24, 0.06, 'charcoal'),
  box(0, -1.46, 0.66, 0.14, 0.24, 0.012, 'orange'),
  ...spread([-0.14, 0.14], (x) => box(x, -1.46, 0.65, 0.04, 0.24, 0.06, 'charcoal')),
  cyl(0, -1.45, 0.22, 0.12, 0.28, 'iron', 10, 0.16),
  cyl(0, -1.45, 0.5, 0.13, 0.012, 'orange', 10),
  ...turned(ladder(-1.5, 0.22, 2.9, 'yellow'), 90),
]

export const windBlade = () => {
  // A wing section: rounded on the leading edge (-x), thin on the trailing one.
  const foil = (lead: number, trail: number, mid: number, thick: number): readonly (readonly [number, number])[] => {
    const at = (share: number) => lead + (trail - lead) * share
    const t = thick / 2
    return [
      [at(0.1), mid - t * 0.8],
      [at(0.35), mid - t],
      [at(1), mid - 0.012],
      [at(1), mid + 0.012],
      [at(0.65), mid + t * 0.65],
      [at(0.3), mid + t],
      [at(0.08), mid + t * 0.75],
      [at(0), mid],
    ]
  }
  const round = (r: number) =>
    Array.from({ length: 8 }, (_, i) => {
      const angle = ((-135 + i * 45) * Math.PI) / 180
      return [r * Math.cos(angle), 0.9 + r * Math.sin(angle)] as const
    })
  const saddle = (y: number, top: number, half: number) => [
    box(0, y, 0, 1.4, 0.5, 0.1, 'iron'),
    ...spread([-half, half], (x) => [
      box(x, y, 0.1, 0.1, 0.34, top - 0.1, 'iron'),
      box(x * 0.72, y, 0.1, 0.16, 0.3, top - 0.2, 'iron', [0.8, 0.8]),
    ]),
    box(0, y, top - 0.16, 2 * half, 0.26, 0.1, 'yellow'),
  ]
  return [
    loft(
      [
        [-5.6, round(0.44)],
        [-4.6, round(0.44)],
        [-3.2, foil(-0.55, 0.7, 0.86, 0.62)],
        [-1.6, foil(-0.52, 0.66, 0.82, 0.46)],
        [1.2, foil(-0.42, 0.44, 0.76, 0.3)],
        [3.6, foil(-0.3, 0.26, 0.72, 0.18)],
        [5.1, foil(-0.18, 0.14, 0.72, 0.11)],
      ],
      'white',
    ),
    loft(
      [
        [5.1, foil(-0.18, 0.14, 0.72, 0.11)],
        [5.5, foil(-0.11, 0.1, 0.73, 0.075)],
        [5.88, foil(-0.01, 0.06, 0.74, 0.03)],
      ],
      'red',
    ),
    // Root flange with its bolts.
    tube(0, -5.66, 0.9, 0.52, 0.14, 'iron', 'Y', 14),
    tube(0, -5.74, 0.9, 0.34, 0.03, 'charcoal', 'Y', 14),
    ...Array.from({ length: 10 }, (_, i) => {
      const angle = (i * Math.PI) / 5
      return tube(0.43 * Math.cos(angle), -5.76, 0.9 + 0.43 * Math.sin(angle), 0.035, 0.06, 'steel', 'Y', 6)
    }),
    tube(0, -4.6, 0.9, 0.455, 0.06, 'steel', 'Y', 14),
    ...saddle(-4, 0.6, 0.52),
    ...saddle(2.6, 0.72, 0.42),
  ]
}

// An open ore wagon on two bogies, heaped with copper ore.
export const oreWagon = () => [
  ...spread([-0.58, 0.58], (x) => box(x, 0, 0, 0.08, 6.8, 0.1, 'iron')),
  ...spread([-2.3, 2.3], (y) => [
    box(0, y, 0.42, 1.5, 1.5, 0.14, 'charcoal'),
    ...spread([-0.62, 0.62], (x) =>
      [-0.45, 0.45].flatMap((axle) => [
        tube(x, y + axle, 0.4, 0.3, 0.1, 'iron', 'X', 12),
        tube(x * 1.1, y + axle, 0.4, 0.1, 0.06, 'steel', 'X', 8),
      ]),
    ),
  ]),
  box(0, 0, 0.62, 2, 6.5, 0.14, 'charcoal'),
  ...spread([-1, 1], (side) => [
    box(side, 0, 0.76, 0.1, 6.4, 1.1, 'copper'),
    box(side, 0, 1.86, 0.18, 6.52, 0.1, 'iron'),
    ...spread([-2.6, -1.3, 0, 1.3, 2.6], (y) => box(side * 1.05, y, 0.72, 0.08, 0.14, 1.16, 'iron')),
  ]),
  ...spread([-3.2, 3.2], (y) => [
    box(0, y, 0.76, 1.9, 0.1, 1.1, 'copper'),
    box(0, y, 1.86, 2.1, 0.18, 0.1, 'iron'),
    box(0, y * 1.05, 0.64, 0.26, 0.16, 0.12, 'steel'),
  ]),
  ...spread([-2.4, -1.2, 0, 1.2, 2.4], (y, i) => [
    oval(i % 2 ? 0.2 : -0.18, y, 1.5, 0.78, 0.8, 0.52, i % 2 ? 'stone_dark' : 'wood_dark', 0.35, 7),
    oval(i % 2 ? -0.5 : 0.45, y + 0.55, 1.55, 0.34, 0.38, 0.3, i % 2 ? 'copper' : 'stone_dark', 0.4, 6),
  ]),
]

// The tower over a shaft: four raked legs, two sheave wheels and their cables.
export const headframe = () => [
  box(0, 0, 0, 2.2, 2.2, 0.2, 'stone_dark'),
  box(0, 0, 0.2, 1.5, 1.5, 0.08, 'black'),
  ...[-1, 1].flatMap((sx) =>
    [-1, 1].flatMap((sy) => [
      box(sx * 1.32, sy * 1.32, 0, 0.3, 0.3, 0.22, 'stone'),
      strut([sx * 1.32, sy * 1.32, 0.2], [sx * 0.6, sy * 0.6, 5.4], 0.14, 'iron'),
      strut([sx * 1.1, sy * 1.1, 1.7], [-sx * 0.88, sy * 0.88, 3.3], 0.05, 'iron'),
    ]),
  ),
  ...[
    [1.7, 1.1],
    [3.4, 0.88],
    [5.4, 0.62],
  ].flatMap(([z, half]) => [
    ...spread([-1, 1], (side) => [
      box(0, side * half!, z!, 2 * half!, 0.08, 0.08, 'iron'),
      box(side * half!, 0, z!, 0.08, 2 * half!, 0.08, 'iron'),
    ]),
  ]),
  box(0, 0, 5.48, 1.5, 1.5, 0.1, 'charcoal'),
  ...spread([-0.36, 0.36], (x) => [
    tube(x, 0, 6.12, 0.52, 0.1, 'copper', 'X', 16),
    tube(x, 0, 6.12, 0.38, 0.13, 'charcoal', 'X', 16),
    tube(x, 0, 6.12, 0.08, 0.2, 'steel', 'X', 8),
    box(x, 0, 5.58, 0.08, 0.3, 0.5, 'iron', [1, 0.4]),
    box(x, -0.5, 0.28, 0.02, 0.02, 5.84, 'black'),
  ]),
]
