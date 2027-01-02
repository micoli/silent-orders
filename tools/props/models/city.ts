import { hull, strut } from '../hull.ts'
import { ball, box, type Color, corners, cyl, lathe, palette, shift, spread, tube, turned } from '../kit.ts'
import { move, type Part, rotate, type Vec3 } from '../mesh.ts'

// An outline in the XZ plane, counterclockwise seen from the front, pushed from `from` to `to` along y.
const slab = (outline: readonly (readonly [number, number])[], from: number, to: number, color: Color): Part => {
  const count = outline.length
  const around = outline.map((_, i) => i)
  return {
    vertices: [from, to].flatMap((y) => outline.map(([x, z]): Vec3 => [x, y, z])),
    faces: [
      around,
      around.map((i) => count + i).reverse(),
      ...around.map((i) => [i, count + i, count + ((i + 1) % count), (i + 1) % count]),
    ],
    color: palette.index(color),
  }
}

// One side of the booth, facing -y.
const boothSide = (): Part[] => [
  box(0, -0.4, 0.14, 0.76, 0.05, 0.46, 'red'),
  ...spread([0.23, 0.49], (z) => box(0, -0.428, z, 0.62, 0.012, 0.018, 'charcoal')),
  ...spread([-0.3, 0.3], (x) => box(x, -0.428, 0.248, 0.018, 0.012, 0.242, 'charcoal')),
  box(0, -0.39, 0.58, 0.74, 0.03, 1.34, 'pane'),
  ...spread([0.91, 1.25, 1.59], (z) => box(0, -0.41, z, 0.76, 0.025, 0.028, 'red')),
  ...spread([-0.21, 0.21], (x) => box(x, -0.408, 0.58, 0.025, 0.018, 1.34, 'red')),
  box(0, -0.41, 1.9, 0.78, 0.05, 0.16, 'red'),
  box(0, -0.468, 2.115, 0.62, 0.016, 0.09, 'lamp'),
]
export const phoneBooth = () => [
  box(0, 0, 0, 0.99, 0.99, 0.08, 'stone_dark'),
  box(0, 0, 0.08, 0.94, 0.94, 0.07, 'red'),
  ...corners(0.85, 0.85).map(([x, y]) => box(x, y, 0.12, 0.09, 0.09, 1.96, 'red')),
  ...[0, 90, 180, 270].flatMap((degrees) => turned(boothSide(), degrees)),
  // The door: handle and hinges.
  box(0.28, -0.46, 1.02, 0.035, 0.03, 0.26, 'steel'),
  ...spread([0.45, 1.1, 1.75], (z) => box(-0.375, -0.445, z, 0.035, 0.03, 0.1, 'iron')),
  box(0, 0, 2.06, 0.92, 0.92, 0.2, 'red'),
  box(0, 0, 2.26, 0.99, 0.99, 0.05, 'red'),
  box(0, 0, 2.31, 0.86, 0.86, 0.09, 'red', [0.78, 0.78]),
  box(0, 0, 2.4, 0.62, 0.62, 0.06, 'red', [0.6, 0.6]),
  ...corners(0.6, 0.6).map(([x, y]) => strut([x * 1.1, y * 1.1, 2.31], [x * 0.6, y * 0.6, 2.466], 0.03, 'charcoal')),
  cyl(0, 0, 2.44, 0.06, 0.07, 'iron', 8, 0.03),
]

export const busShelter = () => [
  ...spread([-1.72, 1.72], (x) =>
    [-0.52, 0.55].flatMap((y) => [box(x, y, 0, 0.14, 0.14, 0.04, 'charcoal'), box(x, y, 0.04, 0.08, 0.08, 2.28, 'iron')]),
  ),
  // The glazed back, clear of the ground.
  ...spread([-1.13, 0, 1.13], (x) => [
    box(x, 0.55, 0.32, 1.04, 0.025, 1.72, 'pane'),
    ...spread([0.28, 2.04], (z) => box(x, 0.55, z, 1.1, 0.05, 0.05, 'steel')),
    ...spread([-0.53, 0.53], (dx) => box(x + dx, 0.55, 0.3, 0.04, 0.045, 1.78, 'steel')),
    box(x, 0.53, 1.35, 1.02, 0.012, 0.05, 'cream'),
  ]),
  // One glazed end, and a framed poster at the other.
  box(-1.72, 0.08, 0.4, 0.025, 0.8, 1.6, 'pane'),
  ...spread([0.36, 2], (z) => box(-1.72, 0.06, z, 0.05, 1, 0.05, 'steel')),
  box(1.72, 0.08, 0.45, 0.08, 0.82, 1.55, 'charcoal'),
  box(1.72, 0.08, 0.55, 0.1, 0.68, 1.35, 'cream'),
  box(1.72, 0.08, 1.15, 0.112, 0.48, 0.5, 'orange'),
  box(1.72, 0.08, 0.75, 0.112, 0.5, 0.09, 'navy'),
  // Roof: a frame, a gutter and three panels between ribs.
  box(0, 0.02, 2.32, 3.66, 1.24, 0.06, 'charcoal'),
  ...spread([-0.61, 0.63], (y) => box(0, y, 2.3, 3.74, 0.07, 0.13, 'iron')),
  ...spread([-1.835, -0.61, 0.61, 1.835], (x) => box(x, 0.01, 2.34, 0.07, 1.17, 0.08, 'iron')),
  ...spread([-1.22, 0, 1.22], (x) => box(x, 0.01, 2.37, 1.08, 1.05, 0.03, 'stone_dark', [0.96, 0.94])),
  box(-0.9, -0.652, 2.325, 1, 0.012, 0.075, 'screen'),
  // Bench of three slats with arm rests.
  ...spread([0.18, 0.31, 0.44], (y) => box(-0.35, y, 0.44, 2, 0.1, 0.04, 'wood')),
  ...spread([-1.25, -0.35, 0.55], (x) => [
    box(x, 0.31, 0.4, 0.06, 0.38, 0.04, 'iron'),
    box(x, 0.36, 0, 0.06, 0.07, 0.4, 'iron'),
    strut([x, 0.15, 0.4], [x, 0.34, 0.16], 0.04, 'iron'),
    box(x, 0.31, 0.62, 0.05, 0.3, 0.035, 'steel'),
    box(x, 0.42, 0.47, 0.035, 0.035, 0.16, 'steel'),
  ]),
  // Timetable and the flag of the stop.
  box(1.15, 0.515, 0.95, 0.52, 0.05, 0.75, 'iron'),
  box(1.15, 0.483, 1, 0.44, 0.02, 0.65, 'white'),
  ...spread([1.12, 1.26, 1.4, 1.54], (z) => box(1.15, 0.47, z, 0.36, 0.01, 0.025, 'charcoal')),
  box(1.58, -0.56, 1.85, 0.26, 0.04, 0.32, 'navy'),
  box(1.58, -0.585, 1.93, 0.16, 0.012, 0.16, 'white'),
]

// A lens under its hood.
const signal = (z: number, color: Color): Part[] => [
  tube(0, -0.168, z, 0.092, 0.025, 'charcoal', 'Y', 10),
  tube(0, -0.185, z, 0.07, 0.028, color, 'Y', 10),
  box(0, -0.195, z + 0.082, 0.18, 0.06, 0.018, 'black'),
  ...spread([-0.092, 0.092], (x) => box(x, -0.182, z + 0.035, 0.016, 0.034, 0.047, 'black')),
]
export const trafficLight = () => [
  cyl(0, 0, 0, 0.14, 0.05, 'charcoal', 8),
  cyl(0, 0, 0.05, 0.1, 0.22, 'iron', 8, 0.08),
  cyl(0, 0, 0.27, 0.055, 1.9, 'iron', 8, 0.048),
  box(0, -0.06, 0.4, 0.07, 0.02, 0.3, 'charcoal'),
  box(0, -0.075, 1.05, 0.11, 0.07, 0.16, 'yellow'),
  tube(0, -0.115, 1.11, 0.025, 0.016, 'steel', 'Y', 8),
  box(0, 0.01, 2.08, 0.4, 0.025, 0.86, 'charcoal'),
  hull(
    [
      [-0.16, 2.12, 2.9, 0.135],
      [0.07, 2.12, 2.9, 0.135],
    ],
    'black',
    0.04,
  ),
  ...signal(2.72, 'alert'),
  ...signal(2.48, 'yellow'),
  ...signal(2.24, 'screen'),
  ...spread([2.36, 2.6], (z) => box(0, -0.166, z, 0.22, 0.01, 0.01, 'iron')),
  box(0, -0.03, 2.9, 0.22, 0.18, 0.035, 'charcoal'),
  cyl(0, 0, 2.93, 0.03, 0.06, 'iron', 6),
]

export const billboard = () => [
  ...spread([-1.3, 1.3], (x) => [
    box(x, 0.06, 0, 0.34, 0.34, 0.1, 'stone_dark', [0.85, 0.85]),
    box(x, 0.06, 0.1, 0.05, 0.14, 2.1, 'iron'),
    ...spread([-0.01, 0.13], (y) => box(x, y, 0.1, 0.14, 0.025, 2.1, 'iron')),
    strut([x, 0.28, 0.06], [x, 0.14, 1.5], 0.06, 'iron'),
  ]),
  strut([-1.24, 0.08, 0.5], [1.24, 0.08, 1.9], 0.04, 'charcoal'),
  strut([1.24, 0.06, 0.5], [-1.24, 0.06, 1.9], 0.04, 'charcoal'),
  box(0, 0.03, 2.02, 3.5, 0.16, 1.66, 'iron'),
  ...spread([2.35, 2.85, 3.35], (z) => box(0, 0.125, z, 3.4, 0.04, 0.07, 'charcoal')),
  ...spread([2, 3.6], (z) => box(0, -0.05, z, 3.6, 0.22, 0.1, 'steel')),
  ...spread([-1.75, 1.75], (x) => box(x, -0.052, 2.1, 0.1, 0.2, 1.5, 'steel')),
  // The poster: a low sun over hills, and bars for the words.
  box(0, -0.08, 2.1, 3.4, 0.08, 1.5, 'orange'),
  tube(-0.85, -0.124, 2.95, 0.4, 0.016, 'cream', 'Y', 16),
  slab(
    [
      [-1.7, 2.1],
      [0.1, 2.1],
      [-0.75, 2.75],
    ],
    -0.142,
    -0.115,
    'navy',
  ),
  slab(
    [
      [-0.75, 2.1],
      [0.7, 2.1],
      [0.05, 2.55],
    ],
    -0.136,
    -0.115,
    'red',
  ),
  box(0.85, -0.125, 3.1, 1.3, 0.016, 0.24, 'white'),
  box(0.65, -0.125, 2.75, 0.9, 0.016, 0.16, 'navy'),
  box(0.9, -0.125, 2.4, 1.4, 0.016, 0.07, 'navy'),
  ...spread([-0.57, 0.57], (x) => box(x, -0.124, 2.1, 0.01, 0.012, 1.5, 'charcoal')),
  // Walkway under the poster and lamps above it.
  box(0, -0.19, 1.92, 3.5, 0.24, 0.035, 'charcoal'),
  ...spread([-1.6, -0.55, 0.55, 1.6], (x) => box(x, -0.17, 1.955, 0.035, 0.24, 0.045, 'iron')),
  ...spread([-1.15, 0, 1.15], (x) => [
    strut([x, -0.06, 3.69], [x, -0.24, 3.84], 0.03, 'charcoal'),
    box(x, -0.255, 3.79, 0.3, 0.12, 0.07, 'charcoal', [0.8, 0.6]),
    box(x, -0.255, 3.775, 0.24, 0.08, 0.015, 'lamp'),
  ]),
]

const magazines = (y: number, z: number): Part[] =>
  spread([-0.55, -0.185, 0.185, 0.55], (x, i) => [
    box(x, y, z, 0.28, 0.025, 0.3, (['cream', 'red', 'yellow', 'white'] as const)[i]!),
    box(x, y - 0.016, z + 0.19, 0.22, 0.012, 0.06, (['navy', 'cream', 'charcoal', 'red'] as const)[i]!),
  ])
export const kiosk = () => [
  box(0, 0, 0, 1.86, 1.86, 0.1, 'stone_dark'),
  box(0, 0, 0.1, 1.76, 1.76, 0.86, 'green'),
  ...corners(1.76, 1.76).map(([x, y]) => box(x, y, 0.1, 0.12, 0.12, 1.94, 'green')),
  // Walls above the counter, open at the front onto a shadowed inside.
  box(0, 0.82, 0.96, 1.66, 0.1, 1.08, 'green'),
  ...spread([-0.82, 0.82], (x) => [
    box(x, 0, 0.96, 0.1, 1.66, 1.08, 'green'),
    box(x * 1.07, 0, 1.08, 0.025, 1.3, 0.76, 'pane'),
    ...spread([-0.65, 0, 0.65], (y) => box(x * 1.085, y, 1.08, 0.025, 0.04, 0.76, 'cream')),
    ...spread([1.04, 1.84], (z) => box(x * 1.085, 0, z, 0.04, 1.36, 0.045, 'cream')),
    // Posters on the base.
    box(x * 1.075, -0.35, 0.28, 0.02, 0.5, 0.56, 'cream'),
    box(x * 1.075, 0.35, 0.28, 0.02, 0.5, 0.56, 'yellow'),
  ]),
  box(0, 0.72, 0.96, 1.54, 0.08, 0.9, 'tyre'),
  ...spread([1.25, 1.55], (z) => [
    box(0, 0.62, z, 1.52, 0.14, 0.025, 'wood_dark'),
    ...spread([-0.58, -0.36, -0.1, 0.16, 0.34, 0.6], (x, i) =>
      box(x, 0.61, z + 0.025, 0.14, 0.09, 0.17, (['red', 'cream', 'blue', 'yellow', 'white', 'orange'] as const)[i]!),
    ),
  ]),
  box(0, -0.9, 0.96, 1.72, 0.34, 0.06, 'wood'),
  ...spread([-0.62, -0.2], (x) => [box(x, -0.9, 1.02, 0.34, 0.24, 0.05, 'white'), box(x, -0.9, 1.07, 0.26, 0.16, 0.012, 'charcoal')]),
  box(0.45, -0.9, 1.02, 0.4, 0.2, 0.08, 'wood_dark'),
  // Racks on the front of the base, the rolled shutter above.
  ...spread([0.2, 0.58], (z) => [...magazines(-0.9, z), box(0, -0.93, z - 0.025, 1.56, 0.08, 0.03, 'steel')]),
  tube(0, -0.88, 1.93, 0.08, 1.64, 'iron', 'X', 8),
  box(0, 0, 2.04, 2.04, 2.04, 0.18, 'green'),
  box(0, -1.03, 2.08, 1.3, 0.02, 0.11, 'cream'),
  box(0, 0, 2.22, 2.14, 2.14, 0.05, 'charcoal'),
  box(0, 0, 2.27, 1.98, 1.98, 0.36, 'green', [0.42, 0.42]),
  ...corners(1.98, 1.98).map(([x, y]) => strut([x * 0.985, y * 0.985, 2.28], [x * 0.43, y * 0.43, 2.64], 0.05, 'charcoal')),
  box(0, 0, 2.63, 0.92, 0.92, 0.05, 'charcoal'),
  cyl(0, 0, 2.68, 0.3, 0.12, 'green', 8, 0.22),
  cyl(0, 0, 2.8, 0.28, 0.1, 'charcoal', 8, 0.04),
]

export const cashMachine = () => [
  box(0, 0.04, 0, 0.88, 0.72, 0.08, 'charcoal'),
  box(0, 0.08, 0.08, 0.84, 0.6, 1.58, 'navy'),
  // Lower front, side wings around the fascia and the hood.
  box(0, -0.26, 0.08, 0.84, 0.1, 0.7, 'navy'),
  box(0, -0.315, 0.16, 0.66, 0.012, 0.52, 'charcoal'),
  box(0, -0.324, 0.175, 0.63, 0.012, 0.49, 'navy'),
  box(0.22, -0.335, 0.42, 0.05, 0.02, 0.1, 'steel'),
  ...spread([-0.39, 0.39], (x) => box(x, -0.29, 0.78, 0.06, 0.18, 0.74, 'navy')),
  box(0, -0.23, 0.78, 0.72, 0.05, 0.74, 'iron'),
  box(0, -0.265, 1.08, 0.5, 0.025, 0.36, 'charcoal'),
  box(0, -0.282, 1.11, 0.43, 0.012, 0.3, 'screen'),
  ...spread([1.16, 1.24, 1.32], (z) => box(-0.06, -0.292, z, 0.26, 0.01, 0.022, 'charcoal')),
  ...spread([-0.29, 0.29], (x) => [1.14, 1.23, 1.32].map((z) => box(x, -0.265, z, 0.045, 0.025, 0.04, 'steel'))),
  // Sloped shelf with its keys.
  hull(
    [
      [-0.43, 0.82, 0.88, 0.365],
      [-0.25, 0.82, 0.98, 0.365],
    ],
    'steel',
    0.015,
  ),
  ...spread([-0.085, -0.02, 0.045], (x) =>
    [0, 1, 2].map((row) => box(x - 0.07, -0.39 + row * 0.045, 0.887 + row * 0.025, 0.045, 0.032, 0.024, 'charcoal')),
  ),
  ...(['alert', 'yellow', 'screen'] as const).map((color, row) =>
    box(0.08, -0.39 + row * 0.045, 0.887 + row * 0.025, 0.06, 0.032, 0.024, color),
  ),
  box(0.23, -0.262, 1, 0.14, 0.03, 0.035, 'charcoal'),
  box(-0.08, -0.262, 0.795, 0.34, 0.03, 0.03, 'tyre'),
  box(0.23, -0.262, 1.46, 0.12, 0.025, 0.02, 'lamp'),
  box(0, -0.23, 1.52, 0.86, 0.3, 0.16, 'navy'),
  box(0, -0.388, 1.55, 0.7, 0.016, 0.1, 'lamp'),
  box(0, -0.02, 1.66, 0.9, 0.8, 0.05, 'charcoal'),
  ...spread([-0.24, -0.12, 0, 0.12, 0.24], (x) => box(x, 0.16, 1.71, 0.05, 0.3, 0.015, 'iron')),
  // Service door at the back.
  box(0, 0.384, 0.2, 0.66, 0.012, 1.3, 'charcoal'),
  box(0, 0.393, 0.215, 0.63, 0.012, 1.27, 'navy'),
  ...spread([0.4, 1.3], (z) => box(-0.3, 0.405, z, 0.04, 0.02, 0.12, 'steel')),
  box(0.24, 0.405, 0.85, 0.05, 0.02, 0.05, 'steel'),
]

export const vendingMachine = () => [
  ...corners(0.9, 0.66).map(([x, y]) => box(x, y + 0.02, 0, 0.08, 0.08, 0.06, 'tyre')),
  box(0, 0.08, 0.06, 1, 0.6, 1.82, 'red'),
  // Front frame around the window and the delivery flap.
  box(0, -0.29, 0.06, 1, 0.14, 0.52, 'red'),
  box(0, -0.29, 1.74, 1, 0.14, 0.14, 'red'),
  box(-0.47, -0.29, 0.58, 0.06, 0.14, 1.16, 'red'),
  box(0.35, -0.29, 0.58, 0.3, 0.14, 1.16, 'red'),
  box(-0.12, -0.23, 0.58, 0.64, 0.03, 1.16, 'tyre'),
  ...spread([0.62, 0.9, 1.18, 1.46], (z, k) => [
    box(-0.12, -0.29, z, 0.64, 0.11, 0.022, 'steel'),
    ...spread([-0.35, -0.2, -0.05, 0.1], (x, i) => {
      const color = (['yellow', 'screen', 'orange', 'white', 'blue'] as const)[(i + k * 2) % 5]!
      return cyl(x, -0.295, z + 0.022, 0.048, 0.17, color, 6)
    }),
  ]),
  ...spread([-0.45, 0.21], (x) => box(x, -0.366, 0.56, 0.025, 0.02, 1.2, 'steel')),
  ...spread([0.555, 1.74], (z) => box(-0.12, -0.368, z, 0.685, 0.022, 0.025, 'steel')),
  box(-0.12, -0.366, 1.775, 0.66, 0.012, 0.075, 'lamp'),
  // Money column.
  box(0.35, -0.365, 0.72, 0.22, 0.012, 0.9, 'charcoal'),
  box(0.35, -0.376, 1.44, 0.16, 0.012, 0.1, 'screen'),
  ...spread([0.305, 0.35, 0.395], (x) => [1.18, 1.24, 1.3].map((z) => box(x, -0.377, z, 0.032, 0.014, 0.038, 'steel'))),
  box(0.35, -0.378, 1.04, 0.035, 0.016, 0.08, 'steel'),
  box(0.35, -0.378, 0.94, 0.13, 0.016, 0.025, 'tyre'),
  box(0.35, -0.38, 0.77, 0.12, 0.022, 0.08, 'iron'),
  box(-0.1, -0.366, 0.18, 0.66, 0.012, 0.26, 'charcoal'),
  box(-0.1, -0.376, 0.21, 0.58, 0.012, 0.18, 'tyre'),
  box(-0.1, -0.388, 0.355, 0.5, 0.02, 0.03, 'steel'),
  // Top and sides.
  box(0, 0.02, 1.88, 0.96, 0.7, 0.04, 'charcoal'),
  ...spread([-0.3, -0.15, 0, 0.15, 0.3], (x) => box(x, 0.18, 1.92, 0.06, 0.26, 0.015, 'iron')),
  ...spread([-0.502, 0.502], (x) => [0.24, 0.32, 0.4].map((z) => box(x, 0.12, z, 0.012, 0.36, 0.03, 'charcoal'))),
  ...spread([-0.502, 0.502], (x) => box(x, -0.06, 0.6, 0.012, 0.16, 1.14, 'cream')),
]

export const planter = () => [
  ...spread([-0.75, 0.75], (x) => box(x, 0, 0, 0.26, 0.66, 0.07, 'stone_dark')),
  box(0, 0, 0.07, 1.9, 0.72, 0.42, 'stone'),
  ...spread([-0.366, 0.366], (y) => [-0.62, 0, 0.62].map((x) => box(x, y, 0.15, 0.5, 0.016, 0.26, 'stone_dark'))),
  ...spread([-0.956, 0.956], (x) => box(x, 0, 0.15, 0.016, 0.46, 0.26, 'stone_dark')),
  ...spread([-0.345, 0.345], (y) => box(0, y, 0.49, 2, 0.11, 0.1, 'stone')),
  ...spread([-0.945, 0.945], (x) => box(x, 0, 0.49, 0.11, 0.58, 0.1, 'stone')),
  box(0, 0, 0.49, 1.8, 0.6, 0.06, 'wood_dark'),
  // A clipped row of shrubs, dense enough to hide behind.
  ...spread([-0.68, -0.34, 0, 0.34, 0.68], (x, i) =>
    lathe(
      [
        [0.2, 0],
        [0.3, 0.2],
        [0.25, 0.43],
        [0.08, i % 2 ? 0.54 : 0.6],
      ],
      7,
      i % 2 ? 'leaf_dark' : 'leaf',
      x,
      i % 2 ? 0.03 : -0.02,
      0.53,
    ),
  ),
  ...spread([-0.82, -0.5, -0.17, 0.17, 0.5, 0.82], (x, i) =>
    ball(x, i % 2 ? 0.17 : -0.19, 0.69 + (i % 3) * 0.03, 0.17, i % 2 ? 'leaf' : 'leaf_dark', 6),
  ),
  ...spread([-0.72, -0.36, 0.06, 0.4, 0.74], (x, i) => [
    ball(x, -0.25, 0.9 + (i % 2) * 0.06, 0.045, i % 2 ? 'yellow' : 'red', 5),
    ball(x + 0.13, 0.22, 0.93 - (i % 2) * 0.04, 0.04, i % 2 ? 'red' : 'cream', 5),
  ]),
]

const deck = (z: number): Part[] => [
  ...spread([-0.34, 0, 0.34], (y) => box(0, y, z, 3.56, 0.31, 0.06, y ? 'wood' : 'wood_light')),
  ...spread([-1.75, 0, 1.75], (x) => box(x, 0, z - 0.06, 0.06, 1.1, 0.06, 'iron')),
  ...spread([-0.53, 0.53], (y) => [
    box(0, y, z + 0.06, 3.5, 0.03, 0.14, 'wood_dark'),
    ...spread([0.55, 1.05], (h) => tube(0, y, z + h, 0.025, 3.6, 'steel', 'X', 6)),
  ]),
  ...spread([-1.75, 1.75], (x) => [0.55, 1.05].map((h) => tube(x, 0, z + h, 0.025, 1.1, 'steel', 'Y', 6))),
]
export const scaffold = () => [
  ...spread([-1.75, 0, 1.75], (x) =>
    [-0.55, 0.55].flatMap((y) => [
      box(x, y, 0, 0.16, 0.16, 0.04, 'wood_dark'),
      cyl(x, y, 0.04, 0.035, 4.56, 'steel', 6),
      ...[0.18, 1.96, 3.96].map((z) => box(x, y, z, 0.1, 0.1, 0.08, 'iron')),
    ]),
  ),
  ...spread([-1.75, 0, 1.75], (x) => tube(x, 0, 0.22, 0.025, 1.1, 'steel', 'Y', 6)),
  ...spread([2, 4], deck),
  strut([-1.75, 0.57, 0.22], [0, 0.57, 1.94], 0.04, 'iron'),
  strut([0, 0.57, 0.22], [1.75, 0.57, 1.94], 0.04, 'iron'),
  strut([0, 0.57, 2.22], [-1.75, 0.57, 3.94], 0.04, 'iron'),
  strut([1.75, 0.57, 2.22], [0, 0.57, 3.94], 0.04, 'iron'),
  // Ladder to the first deck.
  ...spread([0.62, 0.98], (x) => strut([x, -0.62, 0], [x, -0.5, 2.5], 0.04, 'iron')),
  ...spread([1, 2, 3, 4, 5, 6, 7], (i) => box(0.8, -0.62 + i * 0.0144, i * 0.3, 0.36, 0.03, 0.025, 'steel')),
]

export const buildersSkip = () => [
  ...spread([-0.62, 0.62], (y) => box(0, y, 0, 2.1, 0.16, 0.1, 'iron')),
  box(0, 0, 0.09, 2.04, 1.44, 0.08, 'yellow'),
  // Sides, then the sloped ends.
  ...spread([-0.74, 0.7], (y) =>
    slab(
      [
        [-1.02, 0.1],
        [1.02, 0.1],
        [1.52, 1.14],
        [-1.52, 1.14],
      ],
      y,
      y + 0.04,
      'yellow',
    ),
  ),
  slab(
    [
      [-1.06, 0.12],
      [-0.98, 0.12],
      [-1.48, 1.14],
      [-1.56, 1.14],
    ],
    -0.72,
    0.72,
    'yellow',
  ),
  slab(
    [
      [0.98, 0.12],
      [1.06, 0.12],
      [1.56, 1.14],
      [1.48, 1.14],
    ],
    -0.72,
    0.72,
    'yellow',
  ),
  ...spread([-0.74, 0.74], (y) => box(0, y, 1.13, 3.12, 0.12, 0.08, 'iron')),
  ...spread([-1.52, 1.52], (x) => box(x, 0, 1.135, 0.12, 1.36, 0.07, 'iron')),
  ...spread([-0.755, 0.755], (y) => [
    ...[-0.7, 0, 0.7].map((x) => strut([x, y, 0.14], [x * 1.18, y, 1.13], 0.07, 'yellow')),
    box(0, y, 0.72, 2.6, 0.02, 0.04, 'charcoal'),
    ...[-1.22, 1.22].flatMap((x) => [
      box(x, y * 1.03, 0.9, 0.14, 0.03, 0.14, 'iron'),
      tube(x, y * 1.12, 0.97, 0.045, 0.12, 'steel', 'Y', 8),
    ]),
  ]),
  // Rubble, boards and a pipe thrown in.
  box(0, 0, 0.16, 2.2, 1.38, 0.7, 'stone_dark', [1.2, 1]),
  ...(
    [
      [-1.05, -0.3, 0.4, 20, 'stone'],
      [-0.65, 0.3, 0.5, -35, 'copper'],
      [-0.2, -0.28, 0.44, 50, 'stone'],
      [0.35, 0.35, 0.36, 10, 'copper'],
      [0.75, -0.3, 0.48, -15, 'stone'],
      [1.1, 0.25, 0.34, 40, 'stone'],
      [-1.15, 0.35, 0.26, -55, 'copper'],
      [0.05, 0.05, 0.3, 75, 'cream'],
    ] as const
  ).flatMap(([x, y, size, angle, color]) => shift(turned([box(0, 0, 0, size, size * 0.6, 0.22, color, [0.7, 0.6])], angle), x, y, 0.82)),
  strut([-1.1, -0.1, 0.9], [0.9, 0.12, 1.28], 0.09, 'wood'),
  strut([-0.7, 0.4, 0.92], [1.35, -0.05, 1.24], 0.07, 'wood_light'),
  tube(0.2, -0.45, 1.06, 0.07, 1.3, 'iron', 'X', 8),
]

export const trafficCone = () => {
  const radius = (z: number) => 0.15 - ((z - 0.07) / 0.63) * 0.118
  const band = (from: number, to: number, color: Color, out = 0.006) =>
    lathe(
      [
        [radius(from) + out, from],
        [radius(to) + out, to],
      ],
      12,
      color,
    )
  return [
    hull(
      [
        [-0.22, 0, 0.045, 0.16, 0.15],
        [-0.16, 0, 0.045, 0.22, 0.2],
        [0.16, 0, 0.045, 0.22, 0.2],
        [0.22, 0, 0.045, 0.16, 0.15],
      ],
      'black',
      0.012,
    ),
    ...corners(0.34, 0.34).map(([x, y]) => box(x, y, 0.045, 0.05, 0.05, 0.012, 'charcoal')),
    lathe(
      [
        [0.175, 0.045],
        [0.17, 0.08],
        [radius(0.09), 0.09],
        [radius(0.7), 0.7],
        [0.022, 0.72],
      ],
      12,
      'orange',
    ),
    band(0.25, 0.37, 'white'),
    band(0.47, 0.56, 'white'),
    band(0.09, 0.115, 'charcoal', 0.01),
    cyl(0, 0, 0.72, 0.016, 0.008, 'tyre', 8),
  ]
}

// Each stripe worn through in places.
export const crosswalk = () =>
  spread([-1.5, -0.9, -0.3, 0.3, 0.9, 1.5], (x, i) => {
    const cut = [-0.5, 0.35, -0.15, 0.6, -0.65, 0.1][i]!
    return [
      slab(
        [
          [x - 0.17, 0.005],
          [x + 0.17, 0.005],
          [x + 0.17, 0.017],
          [x - 0.17, 0.017],
        ],
        -1.2,
        cut,
        'white',
      ),
      slab(
        [
          [x - 0.17, 0.005],
          [x + 0.17, 0.005],
          [x + 0.17, 0.017],
          [x - 0.17, 0.017],
        ],
        cut + 0.035,
        1.2,
        'white',
      ),
      box(x + (i % 2 ? 0.07 : -0.07), cut + 0.018, 0.005, 0.14, 0.04, 0.01, 'white'),
      box(x + (i % 2 ? -0.05 : 0.08), -cut, 0.005, 0.09, 0.16, 0.014, 'stone'),
    ].filter((_, k) => k < 3 || Math.abs(cut) < 0.2)
  })

export const parkingBay = () => [
  ...spread([-1.22, 1.22], (x) => [box(x, -0.05, 0.005, 0.1, 4.9, 0.012, 'white'), box(x, -2.47, 0.005, 0.26, 0.06, 0.012, 'white')]),
  box(0, 2.45, 0.005, 2.54, 0.1, 0.012, 'white'),
  // Wheel stop with its warning bands.
  hull(
    [
      [1.82, 0, 0.1, 0.8, 0.74],
      [2.02, 0, 0.1, 0.8, 0.74],
    ],
    'stone',
    0.03,
  ),
  ...spread([-0.55, -0.18, 0.18, 0.55], (x) => box(x, 1.92, 0.1, 0.17, 0.14, 0.012, 'yellow')),
  ...spread([-0.6, 0.6], (x) => box(x, 1.92, 0.1, 0.05, 0.05, 0.022, 'iron')),
  // A drain at the entrance.
  box(0, -2.1, 0.002, 0.42, 0.3, 0.012, 'iron'),
  ...spread([-0.14, -0.07, 0, 0.07, 0.14], (x) => box(x, -2.1, 0.014, 0.03, 0.22, 0.008, 'tyre')),
]

const around = (count: number, make: (degrees: number) => Part[]) =>
  Array.from({ length: count }, (_, i) => (i * 360) / count).flatMap(make)
export const helipad = () => [
  cyl(0, 0, 0.004, 2.5, 0.012, 'yellow', 24),
  cyl(0, 0, 0.008, 2.3, 0.014, 'iron', 24),
  // Joints of the slab, a broken ring and the H.
  ...around(8, (degrees) => turned([box(0, 2.06, 0.02, 0.02, 0.44, 0.008, 'charcoal')], degrees + 22.5)),
  ...around(16, (degrees) => turned([box(0, 1.74, 0.018, 0.4, 0.1, 0.01, 'white')], degrees)),
  ...spread([-0.7, 0.7], (x) => box(x, 0, 0.018, 0.32, 2.4, 0.016, 'white')),
  box(0, 0, 0.018, 1.08, 0.32, 0.016, 'white'),
  // Edge lights and tie-down points.
  ...around(8, (degrees) =>
    turned([cyl(0, 2.4, 0.012, 0.09, 0.04, 'charcoal', 8, 0.07), cyl(0, 2.4, 0.052, 0.05, 0.035, 'lamp', 8, 0.025)], degrees),
  ),
  ...around(4, (degrees) =>
    turned([cyl(0, 2.02, 0.018, 0.09, 0.012, 'charcoal', 8), box(0, 2.02, 0.03, 0.1, 0.025, 0.012, 'steel')], degrees + 45),
  ),
]

// A bistro chair at the side of the table, its back away from it.
const chair = (): Part[] => [
  ...corners(0.3, 0.3).map(([x, y]) => strut([0.62 + x * 1.1, y * 1.1, 0], [0.62 + x * 0.9, y * 0.9, 0.43], 0.035, 'iron')),
  box(0.62, 0, 0.43, 0.36, 0.38, 0.025, 'iron'),
  ...spread([-0.11, 0, 0.11], (x) => box(0.62 + x, 0, 0.455, 0.095, 0.36, 0.02, 'wood')),
  ...spread([-0.16, 0.16], (y) => strut([0.76, y, 0.43], [0.8, y, 0.9], 0.03, 'iron')),
  ...spread([0.68, 0.81], (z) => box(0.775 + (z - 0.43) * 0.06, 0, z, 0.025, 0.36, 0.08, 'wood')),
]
export const cafeTable = () => [
  cyl(0, 0, 0, 0.27, 0.03, 'charcoal', 10),
  cyl(0, 0, 0.03, 0.16, 0.05, 'iron', 10, 0.06),
  cyl(0, 0, 0.08, 0.035, 2.34, 'iron', 8),
  cyl(0, 0, 0.7, 0.12, 0.03, 'iron', 10),
  cyl(0, 0, 0.73, 0.4, 0.025, 'white', 14),
  cyl(0, 0, 0.735, 0.425, 0.012, 'steel', 14),
  // Two cups and an ashtray.
  ...spread([-0.22, 0.22], (x) => [
    cyl(x, x * 0.3, 0.755, 0.07, 0.01, 'cream', 8),
    cyl(x, x * 0.3, 0.765, 0.035, 0.065, 'cream', 8, 0.045),
    cyl(x, x * 0.3, 0.83, 0.032, 0.008, 'wood_dark', 8),
  ]),
  cyl(0.03, -0.24, 0.755, 0.05, 0.03, 'pane', 8),
  ...chair(),
  ...turned(chair(), 180),
  // Parasol: canopy, ribs and a hanging edge.
  lathe(
    [
      [0.92, 2.05],
      [0.93, 2.08],
      [0.55, 2.28],
      [0.06, 2.41],
    ],
    8,
    'red',
  ),
  ...around(8, (degrees) =>
    turned(
      [
        strut([0.935, 0, 2.075], [0.552, 0, 2.285], 0.022, 'cream'),
        strut([0.552, 0, 2.285], [0.06, 0, 2.415], 0.022, 'cream'),
        strut([0.04, 0, 1.9], [0.6, 0, 2.08], 0.018, 'iron'),
      ],
      degrees,
    ),
  ),
  ...around(8, (degrees) =>
    turned([box(0, 0.853, 1.96, 0.69, 0.018, 0.11, 'red'), box(0, 0.866, 1.985, 0.5, 0.012, 0.025, 'cream')], degrees + 22.5),
  ),
  cyl(0, 0, 1.86, 0.06, 0.08, 'charcoal', 8),
  ball(0, 0, 2.45, 0.045, 'cream', 6),
]
// An outline seen from above, counterclockwise, raised from `from` to `to`.
const plate = (outline: readonly (readonly [number, number])[], from: number, to: number, color: Color) =>
  rotate(
    slab(
      outline.map(([x, y]) => [x, -y] as const),
      from,
      to,
      color,
    ),
    90,
    'X',
  )

// A hollow rectangle of bars, its outer size `w` by `d`.
const frame = (w: number, d: number, z: number, thick: number, height: number, color: Color) => [
  ...spread([-1, 1], (side) => box(0, (side * (d - thick)) / 2, z, w, thick, height, color)),
  ...spread([-1, 1], (side) => box((side * (w - thick)) / 2, 0, z, thick, d - thick * 2, height, color)),
]

export const counter = () => [
  box(0, 0.05, 0, 2.66, 0.58, 0.1, 'charcoal'),
  box(0, -0.2, 0.1, 2.7, 0.16, 0.9, 'wood_dark'),
  ...spread([-1.31, 1.31], (x) => box(x, 0.12, 0.1, 0.08, 0.5, 0.9, 'wood_dark')),
  // Raised panels, a moulding and a foot rail.
  ...spread([-0.96, -0.32, 0.32, 0.96], (x) => [
    box(x, -0.287, 0.22, 0.52, 0.015, 0.6, 'wood'),
    box(x, -0.298, 0.29, 0.38, 0.012, 0.46, 'wood_dark'),
  ]),
  box(0, -0.295, 0.88, 2.72, 0.03, 0.06, 'wood_light'),
  tube(0, -0.365, 0.16, 0.022, 2.6, 'gold', 'X', 8),
  ...spread([-1.2, -0.4, 0.4, 1.2], (x) => box(x, -0.32, 0.145, 0.04, 0.09, 0.03, 'iron')),
  // Shelves on the side of the keeper.
  ...spread([0.4, 0.68], (z) => box(0, 0.1, z, 2.54, 0.44, 0.03, 'wood')),
  ...spread([-0.45, 0.45], (x) => box(x, 0.1, 0.1, 0.04, 0.44, 0.9, 'wood_dark')),
  ...spread([-1.05, -0.88, -0.71, 0.66, 0.85], (x) => [
    cyl(x, 0.15, 0.71, 0.05, 0.14, 'pane', 6),
    cyl(x, 0.15, 0.85, 0.018, 0.07, 'pane', 6),
  ]),
  box(0, 0.15, 0.43, 0.6, 0.3, 0.18, 'khaki'),
  box(0, 0, 1, 2.8, 0.8, 0.045, 'wood_light'),
  box(0, 0, 1.045, 2.76, 0.76, 0.012, 'wood'),
  // The till.
  box(0.9, 0.08, 1.057, 0.42, 0.36, 0.1, 'iron'),
  box(0.9, 0.268, 1.075, 0.3, 0.016, 0.04, 'charcoal'),
  box(0.9, 0.08, 1.157, 0.36, 0.28, 0.1, 'iron', [0.9, 0.55]),
  ...spread([-0.1, -0.035, 0.03, 0.095], (x) => spread([0.045, 0.11], (y) => box(0.9 + x, y, 1.257, 0.04, 0.04, 0.015, 'cream'))),
  box(0.9, 0.18, 1.24, 0.2, 0.04, 0.12, 'charcoal'),
  box(0.9, 0.157, 1.28, 0.15, 0.008, 0.06, 'screen'),
  // Beer pump, bottles, glasses and a tray.
  cyl(-0.3, 0.1, 1.057, 0.05, 0.26, 'gold', 8),
  ...spread([-0.09, 0.09], (x) => [
    tube(-0.3 + x / 2, 0.1, 1.27, 0.018, 0.1, 'gold', 'X', 6),
    box(-0.3 + x, 0.1, 1.27, 0.035, 0.035, 0.12, 'black'),
  ]),
  ...spread([-1.15, -1, -0.86], (x, i) => [
    cyl(x, 0.14, 1.057, 0.05, 0.2, i % 2 ? 'leaf_dark' : 'copper', 8),
    cyl(x, 0.14, 1.257, 0.05, 0.05, i % 2 ? 'leaf_dark' : 'copper', 8, 0.018),
    cyl(x, 0.14, 1.307, 0.018, 0.07, i % 2 ? 'leaf_dark' : 'copper', 6),
  ]),
  cyl(0.28, -0.08, 1.057, 0.17, 0.015, 'steel', 12),
  ...spread([-0.07, 0.07], (x) => cyl(0.28 + x, -0.08 - x / 2, 1.072, 0.035, 0.1, 'cream', 8, 0.045)),
]

export const displayCase = () => [
  box(0, 0, 0, 1.52, 0.72, 0.08, 'charcoal'),
  box(0, 0, 0.08, 1.56, 0.76, 0.62, 'wood_dark'),
  ...spread([-1, 1], (side) => [
    ...spread([-0.38, 0.38], (x) => [
      box(x, side * 0.387, 0.18, 0.64, 0.015, 0.42, 'wood'),
      box(x, side * 0.397, 0.25, 0.48, 0.012, 0.28, 'wood_dark'),
    ]),
    box(side * 0.787, 0, 0.18, 0.015, 0.54, 0.42, 'wood'),
  ]),
  box(0, 0, 0.7, 1.6, 0.8, 0.07, 'wood'),
  // Velvet bed, glazed frame and what is on show.
  box(0, 0, 0.77, 1.46, 0.66, 0.05, 'red'),
  ...frame(1.56, 0.76, 0.77, 0.05, 0.1, 'gold'),
  ...corners(1.52, 0.72).map(([x, y]) => box(x, y, 0.87, 0.035, 0.035, 0.4, 'gold')),
  ...frame(1.56, 0.76, 1.27, 0.05, 0.045, 'gold'),
  box(0, 0, 1.28, 0.03, 0.68, 0.025, 'gold'),
  ...spread([-1, 1], (side) => [
    strut([side * 0.68, 0.35, 1.25], [side * 0.5, 0.35, 0.88], 0.012, 'glass'),
    strut([side * 0.28, -0.35, 1.25], [side * 0.14, -0.35, 0.95], 0.012, 'glass'),
  ]),
  // A crown, a cup and two jewels on cushions.
  box(-0.42, 0, 0.82, 0.34, 0.32, 0.07, 'navy', [0.85, 0.85]),
  cyl(-0.42, 0, 0.89, 0.11, 0.07, 'gold', 8, 0.12),
  ...around(4, (degrees) => shift(turned([box(0, 0.105, 0.96, 0.04, 0.025, 0.07, 'gold', [0.2, 1])], degrees), -0.42, 0)),
  cyl(0.06, 0.08, 0.82, 0.08, 0.025, 'gold', 8),
  cyl(0.06, 0.08, 0.845, 0.02, 0.1, 'gold', 6),
  cyl(0.06, 0.08, 0.945, 0.04, 0.1, 'gold', 8, 0.085),
  ...spread([0.35, 0.57], (x, i) => [
    box(x, -0.08, 0.82, 0.17, 0.28, 0.04, 'cream', [0.85, 0.9]),
    ball(x, -0.08, 0.9, 0.045, i ? 'blue' : 'green', 6),
    box(x, 0.04, 0.86, 0.1, 0.02, 0.012, 'gold'),
  ]),
  box(0, -0.393, 0.715, 0.24, 0.015, 0.04, 'gold'),
]

export const turnstile = () => [
  ...spread([-1, 1], (side) => [
    box(side * 0.75, 0, 0, 0.24, 0.96, 0.06, 'charcoal'),
    move(
      hull(
        [
          [-0.5, 0.06, 0.82, 0.12],
          [-0.36, 0.06, 0.91, 0.14],
          [0.36, 0.06, 0.91, 0.14],
          [0.5, 0.06, 0.82, 0.12],
        ],
        'steel',
        0.04,
      ),
      side * 0.75,
      0,
      0,
    ),
    box(side * 0.75, 0, 0.91, 0.3, 0.74, 0.04, 'charcoal'),
    // Reader, pass light and service door.
    box(side * 0.75, -0.24, 0.95, 0.18, 0.18, 0.02, 'iron'),
    box(side * 0.75, -0.24, 0.97, 0.11, 0.11, 0.01, 'screen'),
    box(side * 0.75, 0.2, 0.95, 0.04, 0.2, 0.012, 'lamp'),
    ...spread([-0.3, 0.3], (y) => box(side * 0.892, y, 0.14, 0.008, 0.012, 0.62, 'charcoal')),
    box(side * 0.894, 0.22, 0.55, 0.012, 0.03, 0.08, 'iron'),
    // Hub with its three arms.
    tube(side * 0.58, 0, 0.74, 0.1, 0.06, 'iron', 'X', 10),
    tube(side * 0.52, 0, 0.74, 0.055, 0.08, 'charcoal', 'X', 8),
    tube(side * 0.28, 0, 0.74, 0.028, 0.48, 'steel', 'X', 8),
    ...spread([-1, 1], (way) => strut([side * 0.5, way * 0.05, 0.74], [side * 0.36, way * 0.3, 0.34], 0.045, 'steel')),
  ]),
]

// A small swivel castor under (x, y).
const castor = (x: number, y: number): Part[] => [tube(x, y, 0.055, 0.055, 0.04, 'tyre', 'X', 8), box(x, y, 0.08, 0.07, 0.05, 0.05, 'iron')]

export const hospitalBed = () => [
  ...corners(1.84, 0.76).flatMap(([x, y]) => [...castor(x, y), box(x, y, 0.13, 0.055, 0.055, 0.31, 'steel')]),
  ...spread([-0.92, 0.92], (x) => box(x, 0, 0.22, 0.035, 0.73, 0.035, 'iron')),
  box(0, 0, 0.23, 1.82, 0.04, 0.025, 'iron'),
  box(0, 0, 0.44, 1.98, 0.84, 0.07, 'steel'),
  ...turned(
    [
      hull(
        [
          [-0.96, 0.51, 0.65, 0.4],
          [-0.92, 0.51, 0.68, 0.41],
          [0.92, 0.51, 0.68, 0.41],
          [0.96, 0.51, 0.65, 0.4],
        ],
        'white',
      ),
    ],
    90,
  ),
  // Blanket with its turned-down sheet, and pillow.
  box(0.33, 0, 0.6, 1.24, 0.85, 0.105, 'blue', [1, 0.95]),
  box(-0.22, 0, 0.6, 0.18, 0.86, 0.118, 'cream', [1, 0.95]),
  ...spread([0.35, 0.75], (x) => box(x, 0, 0.705, 0.012, 0.76, 0.008, 'navy')),
  box(-0.7, 0, 0.68, 0.38, 0.6, 0.09, 'cream', [0.75, 0.85]),
  // Head and foot boards of tubes.
  ...spread([-1.01, 1.01], (x) => {
    const top = x < 0 ? 1.02 : 0.86
    return [
      ...spread([-0.41, 0.41], (y) => box(x, y, 0.4, 0.045, 0.045, top - 0.4, 'steel')),
      tube(x, 0, top, 0.028, 0.86, 'steel', 'Y', 8),
      tube(x, 0, 0.6, 0.018, 0.82, 'steel', 'Y', 6),
      ...spread([-0.21, 0, 0.21], (y) => box(x, y, 0.6, 0.022, 0.022, top - 0.6, 'steel')),
    ]
  }),
  // Side rails and the chart.
  ...spread([-0.435, 0.435], (y) => [
    tube(-0.12, y, 0.82, 0.018, 1.1, 'steel', 'X', 6),
    ...spread([-0.65, -0.29, 0.07, 0.41], (x) => box(x, y, 0.47, 0.022, 0.022, 0.35, 'steel')),
  ]),
  box(1.043, 0.12, 0.58, 0.014, 0.22, 0.28, 'wood'),
  box(1.053, 0.12, 0.6, 0.008, 0.17, 0.22, 'white'),
]

export const filmCamera = () => [
  // A tripod on a three-armed spreader.
  ...spread([-90, 30, 150], (degrees) =>
    turned(
      [
        strut([0.4, 0, 0.04], [0.08, 0, 1.06], 0.045, 'wood'),
        box(0.4, 0, 0, 0.09, 0.08, 0.05, 'charcoal'),
        box(0.2, 0, 0.012, 0.4, 0.035, 0.025, 'iron'),
        box(0.235, 0, 0.53, 0.07, 0.07, 0.05, 'gold'),
      ],
      degrees,
    ),
  ),
  cyl(0, 0, 0.35, 0.018, 0.65, 'iron', 6),
  cyl(0, 0, 1.03, 0.13, 0.08, 'iron', 10),
  cyl(0, 0, 1.11, 0.07, 0.1, 'charcoal', 8),
  box(0, 0.02, 1.21, 0.24, 0.44, 0.04, 'iron'),
  strut([0.08, 0.2, 1.22], [0.14, 0.4, 0.92], 0.028, 'iron'),
  box(0.14, 0.41, 0.86, 0.045, 0.045, 0.1, 'tyre'),
  // The camera: body, lens, matte box, finder and crank.
  hull(
    [
      [-0.24, 1.25, 1.58, 0.15],
      [0.3, 1.25, 1.58, 0.15],
      [0.34, 1.29, 1.54, 0.12],
    ],
    'black',
    0.04,
  ),
  ...spread([-1, 1], (side) => box(side * 0.153, 0.03, 1.3, 0.008, 0.38, 0.23, 'charcoal')),
  tube(0, -0.28, 1.42, 0.085, 0.09, 'iron', 'Y', 10),
  tube(0, -0.34, 1.42, 0.065, 0.05, 'steel', 'Y', 10),
  ...shift(frame(0.3, 0.06, 1.53, 0.025, 0.025, 'charcoal'), 0, -0.405),
  box(0, -0.405, 1.29, 0.3, 0.06, 0.025, 'charcoal'),
  ...spread([-0.138, 0.138], (x) => box(x, -0.405, 1.315, 0.025, 0.06, 0.215, 'charcoal')),
  box(0, -0.38, 1.315, 0.25, 0.012, 0.215, 'pane'),
  tube(-0.19, 0.08, 1.5, 0.035, 0.36, 'charcoal', 'Y', 8),
  tube(-0.19, 0.29, 1.5, 0.048, 0.07, 'tyre', 'Y', 8),
  tube(0.175, 0.1, 1.38, 0.035, 0.05, 'steel', 'X', 8),
  strut([0.21, 0.1, 1.38], [0.22, 0.17, 1.3], 0.022, 'steel'),
  tube(0.25, 0.17, 1.3, 0.018, 0.08, 'wood_dark', 'X', 6),
  // Two spoked reels.
  ...spread(
    [
      [-0.1, 1.76],
      [0.25, 1.76],
    ],
    ([y, z]) => [
      box(0, y!, 1.57, 0.05, 0.06, 0.07, 'iron'),
      tube(0, y!, z!, 0.165, 0.07, 'charcoal', 'X', 12),
      ...spread([-1, 1], (side) => [
        tube(side * 0.04, y!, z!, 0.045, 0.02, 'steel', 'X', 8),
        ...spread([0, 120, 240], (degrees) =>
          move(rotate(box(0, 0, 0.055, 0.012, 0.055, 0.08, 'steel'), degrees, 'X'), side * 0.04, y!, z!),
        ),
      ]),
    ],
  ),
]

export const piano = () => {
  const outline = [
    [-0.73, -0.55],
    [0.73, -0.55],
    [0.73, -0.12],
    [0.48, 0.1],
    [0.3, 0.46],
    [0.06, 0.72],
    [-0.4, 0.73],
    [-0.73, 0.52],
  ] as const
  // The lid is hinged along the straight side and propped open.
  const lid = move(rotate(move(plate(outline, 0, 0.028, 'black'), 0.73, 0, 0), -24, 'Y'), -0.73, 0, 0.965)
  return [
    plate(outline, 0.64, 0.9, 'black'),
    // Soundboard, frame and strings under the lid.
    plate(
      outline.map(([x, y]) => [x * 0.9, y * 0.9 + 0.03] as const),
      0.9,
      0.915,
      'gold',
    ),
    ...spread([-0.5, -0.36, -0.22, -0.08, 0.06, 0.2], (x, i) => box(x, 0.18 - i * 0.04, 0.915, 0.012, 0.86 - i * 0.08, 0.008, 'steel')),
    box(-0.05, -0.24, 0.915, 1.2, 0.05, 0.025, 'iron'),
    ...spread([-0.7, 0.7], (x) => box(x, -0.2, 0.9, 0.045, 0.66, 0.05, 'black')),
    box(0, -0.5, 0.9, 1.44, 0.08, 0.05, 'black'),
    lid,
    strut([0.4, 0.0, 0.9], [0.18, 0.0, 1.34], 0.025, 'black'),
    // Keyboard, its cheeks and the music stand.
    box(0, -0.63, 0.66, 1.46, 0.17, 0.08, 'black'),
    ...spread([-0.69, 0.69], (x) => box(x, -0.63, 0.74, 0.08, 0.18, 0.09, 'black')),
    box(0, -0.645, 0.74, 1.3, 0.14, 0.028, 'white'),
    ...spread(
      Array.from({ length: 13 }, (_, i) => -0.6 + i * 0.1),
      (x) => box(x, -0.645, 0.768, 0.008, 0.138, 0.008, 'charcoal'),
    ),
    ...spread([0, 1, 3, 4, 5, 7, 8, 10, 11, 12], (i) => box(-0.55 + i * 0.1, -0.615, 0.768, 0.045, 0.08, 0.018, 'black')),
    strut([0, -0.45, 0.93], [0, -0.38, 1.13], 0.025, 'black'),
    box(0, -0.4, 1.02, 0.6, 0.022, 0.18, 'black'),
    box(0, -0.418, 1.035, 0.42, 0.012, 0.16, 'cream'),
    // Turned legs, pedals.
    ...spread(
      [
        [-0.62, -0.45],
        [0.62, -0.45],
        [-0.3, 0.55],
      ],
      ([x, y]) => [
        cyl(x!, y!, 0.06, 0.035, 0.46, 'black', 8, 0.07),
        cyl(x!, y!, 0.52, 0.08, 0.12, 'black', 8),
        cyl(x!, y!, 0, 0.045, 0.06, 'gold', 8),
      ],
    ),
    ...spread([-0.08, 0.08], (x) => box(x, -0.4, 0.14, 0.022, 0.022, 0.5, 'black')),
    box(0, -0.4, 0.09, 0.24, 0.06, 0.06, 'black'),
    ...spread([-0.06, 0, 0.06], (x) => box(x, -0.46, 0.1, 0.028, 0.08, 0.018, 'gold')),
  ]
}

export const rouletteTable = () => [
  ...spread([-0.75, 0.75], (x) => [
    box(x, 0, 0, 0.5, 0.7, 0.07, 'wood_dark', [0.8, 0.85]),
    cyl(x, 0, 0.07, 0.17, 0.6, 'wood_dark', 8, 0.11),
    cyl(x, 0, 0.67, 0.2, 0.06, 'gold', 8),
  ]),
  box(0, 0, 0.69, 2.4, 1.2, 0.13, 'wood_dark'),
  box(0, 0, 0.82, 2.54, 1.34, 0.035, 'leaf_dark'),
  ...frame(2.6, 1.4, 0.815, 0.09, 0.075, 'wood'),
  // The wheel in its bowl.
  cyl(-0.78, 0, 0.855, 0.46, 0.07, 'wood_dark', 16),
  cyl(-0.78, 0, 0.925, 0.4, 0.012, 'wood', 16),
  cyl(-0.78, 0, 0.937, 0.31, 0.012, 'black', 16),
  ...around(8, (degrees) => shift(turned([box(0, 0.255, 0.949, 0.1, 0.09, 0.01, 'red')], degrees), -0.78, 0)),
  cyl(-0.78, 0, 0.949, 0.2, 0.035, 'wood', 16, 0.14),
  cyl(-0.78, 0, 0.984, 0.05, 0.07, 'gold', 8, 0.025),
  ...around(4, (degrees) => shift(turned([box(0, 0.08, 1.03, 0.022, 0.13, 0.018, 'gold')], degrees), -0.78, 0)),
  ball(-0.78, 0, 1.07, 0.03, 'gold', 6),
  ball(-0.66, -0.23, 0.975, 0.022, 'white', 6),
  // The betting layout and stacks of chips.
  ...shift(frame(1.34, 0.74, 0.857, 0.018, 0.008, 'cream'), 0.44, 0.1),
  ...spread(
    Array.from({ length: 8 }, (_, i) => -0.14 + i * 0.165),
    (x, i) => spread([-0.12, 0.1, 0.32], (y, j) => box(x, y, 0.857, 0.13, 0.17, 0.008, (i + j) % 2 ? 'black' : 'red')),
  ),
  ...spread([-0.04, 0.49, 1.02], (x) => box(x, -0.41, 0.857, 0.46, 0.15, 0.008, 'leaf')),
  ...spread(
    [
      [0.02, 0.1, 0.06, 'blue'],
      [0.52, 0.32, 0.035, 'gold'],
      [0.85, -0.12, 0.08, 'white'],
      [-0.1, 0.56, 0.09, 'red'],
      [0.06, 0.56, 0.05, 'blue'],
      [0.22, 0.56, 0.07, 'black'],
    ] as const,
    ([x, y, h, color]) => [cyl(x, y, 0.865, 0.05, h, color, 8), cyl(x, y, 0.865 + h, 0.032, 0.008, 'cream', 8)],
  ),
]

export const advertColumn = () => [
  cyl(0, 0, 0, 0.5, 0.08, 'stone_dark', 12),
  cyl(0, 0, 0.08, 0.47, 0.14, 'charcoal', 8),
  lathe(
    [
      [0.44, 0.22],
      [0.41, 0.3],
      [0.41, 1.98],
      [0.47, 2.04],
      [0.49, 2.12],
    ],
    8,
    'green',
  ),
  // A poster on each face, between ribs.
  ...around(8, (degrees) => {
    const index = degrees / 45
    const color = (['cream', 'orange', 'cream', 'blue'] as const)[index % 4]!
    return turned(
      [
        box(0, -0.384, 0.46, 0.25, 0.014, 1.36, color),
        box(0, -0.394, index % 2 ? 1.3 : 0.62, 0.19, 0.012, 0.36, index % 4 === 1 ? 'navy' : 'red'),
        ...spread(index % 2 ? [0.62, 0.72, 0.82] : [1.44, 1.54, 1.64], (z) => box(0, -0.394, z, 0.18, 0.012, 0.035, 'charcoal')),
      ],
      degrees,
    )
  }),
  ...around(8, (degrees) => turned([strut([0.415, 0, 0.3], [0.415, 0, 1.98], 0.035, 'charcoal')], degrees + 22.5)),
  cyl(0, 0, 2.12, 0.53, 0.04, 'charcoal', 8),
  ...around(16, (degrees) => turned([box(0, 0.47, 2.06, 0.05, 0.04, 0.06, 'charcoal')], degrees)),
  // A scaled dome with its finial.
  lathe(
    [
      [0.45, 2.16],
      [0.45, 2.23],
      [0.38, 2.36],
      [0.24, 2.48],
      [0.07, 2.54],
    ],
    8,
    'green',
  ),
  ...around(8, (degrees) =>
    turned(
      [strut([0.45, 0, 2.225], [0.38, 0, 2.36], 0.03, 'charcoal'), strut([0.38, 0, 2.36], [0.24, 0, 2.48], 0.03, 'charcoal')],
      degrees,
    ),
  ),
  cyl(0, 0, 2.54, 0.07, 0.05, 'charcoal', 8),
  ball(0, 0, 2.64, 0.055, 'gold', 6),
]

const column = (x: number): Part[] => [
  box(x, -0.23, 0.4, 0.38, 0.34, 0.12, 'stone_dark'),
  cyl(x, -0.23, 0.52, 0.15, 2.08, 'stone', 10, 0.125),
  cyl(x, -0.23, 2.6, 0.125, 0.09, 'stone', 10, 0.18),
  box(x, -0.23, 2.69, 0.38, 0.34, 0.11, 'stone_dark'),
]

const barred = (x: number, y: number, side: number): Part[] => [
  box(x, y, 1.05, 0.72, 0.03, 1.15, 'pane'),
  ...spread([-0.4, 0.4], (dx) => box(x + dx, y + side * 0.02, 1.05, 0.09, 0.06, 1.15, 'stone')),
  box(x, y + side * 0.03, 0.94, 0.98, 0.09, 0.11, 'stone_dark'),
  box(x, y + side * 0.03, 2.2, 0.98, 0.09, 0.15, 'stone_dark'),
  box(x, y + side * 0.035, 2.2, 0.16, 0.09, 0.22, 'stone'),
  ...spread([-0.22, 0, 0.22], (dx) => box(x + dx, y + side * 0.035, 1.05, 0.025, 0.025, 1.15, 'charcoal')),
  box(x, y + side * 0.035, 1.6, 0.72, 0.022, 0.03, 'charcoal'),
]

export const arsenalFront = () => [
  box(0, 0.02, 0, 6, 0.72, 0.28, 'stone_dark'),
  box(0, 0.05, 0.28, 5.94, 0.6, 0.12, 'stone'),
  box(0, 0.08, 0.4, 5.86, 0.46, 2.4, 'cream'),
  box(0, -0.4, 0, 1.5, 0.12, 0.14, 'stone'),
  ...spread([-2.65, -0.9, 0.9, 2.65], column),
  ...spread([-1.77, 1.77], (x) => [...barred(x, -0.162, -1), ...barred(x, 0.322, 1)]),
  // Double door under a round arch.
  box(0, -0.165, 0.4, 0.94, 0.035, 1.55, 'wood_dark'),
  box(0, -0.187, 0.4, 0.016, 0.012, 1.55, 'charcoal'),
  ...spread([-0.23, 0.23], (x) => [
    ...spread([0.52, 1.24], (z) => box(x, -0.19, z, 0.32, 0.018, 0.58, 'wood')),
    box(x * 0.25, -0.21, 1.17, 0.04, 0.03, 0.09, 'gold'),
  ]),
  ...spread([-0.53, 0.53], (x) => box(x, -0.19, 0.4, 0.14, 0.09, 1.55, 'stone')),
  box(0, -0.19, 1.95, 1.22, 0.09, 0.08, 'stone_dark'),
  slab(
    [
      [-0.47, 2.03],
      [0.47, 2.03],
      [0.4, 2.27],
      [0.23, 2.43],
      [0, 2.49],
      [-0.23, 2.43],
      [-0.4, 2.27],
    ],
    -0.19,
    -0.14,
    'pane',
  ),
  ...spread([-60, -30, 0, 30, 60], (degrees) => move(rotate(box(0, 0, 0.04, 0.025, 0.018, 0.4, 'charcoal'), degrees, 'Y'), 0, -0.2, 2.03)),
  ...spread([0, 30, 60, 90, 120, 150, 180], (degrees) =>
    move(rotate(box(0.53, 0, -0.07, 0.13, 0.1, 0.14, 'stone'), -degrees, 'Y'), 0, -0.19, 2.03),
  ),
  // Entablature, dentils, parapet and pediment.
  box(0, 0.01, 2.8, 5.96, 0.72, 0.16, 'stone'),
  box(0, 0, 2.96, 6, 0.8, 0.1, 'stone_dark'),
  ...spread(
    Array.from({ length: 23 }, (_, i) => -2.75 + i * 0.25),
    (x) => box(x, -0.37, 2.88, 0.11, 0.045, 0.08, 'stone'),
  ),
  ...spread([-1.75, 1.75], (side) => [
    box(side * 1.25, 0.05, 3.06, 1.4, 0.4, 0.14, 'stone'),
    ...spread([-0.75, 0, 0.75], (x) => box(side * 1.25 + x, 0.05, 3.06, 0.2, 0.48, 0.22, 'stone_dark')),
  ]),
  slab(
    [
      [-1.25, 3.06],
      [1.25, 3.06],
      [0, 3.45],
    ],
    -0.3,
    0.3,
    'stone',
  ),
  ...spread([-1, 1], (side) => strut([side * 1.28, -0.3, 3.05], [0, -0.3, 3.44], 0.09, 'stone_dark')),
  tube(0, -0.32, 3.2, 0.11, 0.05, 'gold', 'Y', 10),
]

// A spoked wooden wheel with an iron tyre, on its axle at (x, y, z).
const cartWheel = (x: number, y: number, z: number, r: number): Part[] => {
  const at = (part: Part, degrees: number) => move(rotate(part, degrees, 'X'), x, y, z)
  return [
    ...around(12, (degrees) => [
      at(box(0, 0, r - 0.028, 0.055, r * 0.56, 0.028, 'charcoal'), degrees),
      at(box(0, 0, r - 0.075, 0.045, r * 0.52, 0.048, 'wood_dark'), degrees),
    ]),
    ...around(8, (degrees) => [at(box(0, 0, 0.03, 0.028, 0.035, r - 0.09, 'wood'), degrees)]),
    tube(x, y, z, 0.07, 0.11, 'wood_dark', 'X', 8),
    tube(x + Math.sign(x) * 0.065, y, z, 0.03, 0.03, 'iron', 'X', 8),
  ]
}

export const handcart = () => [
  ...spread([-0.44, 0.44], (x) => cartWheel(x, 0.3, 0.36, 0.36)),
  tube(0, 0.3, 0.36, 0.028, 0.9, 'iron', 'X', 8),
  ...spread([-0.25, 0.25], (x) => box(x, 0.3, 0.38, 0.07, 0.14, 0.12, 'wood_dark')),
  ...spread([-0.28, -0.14, 0, 0.14, 0.28], (x) => box(x, 0.24, 0.5, 0.13, 1.34, 0.05, 'wood')),
  // Open slatted sides.
  ...spread([-0.36, 0.36], (x) => [
    box(x, 0.24, 0.48, 0.055, 1.38, 0.08, 'wood_dark'),
    ...spread([-0.4, 0.02, 0.46, 0.88], (y) => box(x, y, 0.55, 0.035, 0.045, 0.3, 'wood_dark')),
    ...spread([0.65, 0.79], (z) => box(x, 0.24, z, 0.028, 1.36, 0.075, 'wood')),
    // Shafts running to the handle.
    strut([x * 0.9, -0.96, 0.6], [x * 0.9, -0.44, 0.48], 0.045, 'wood_dark'),
  ]),
  tube(0, -0.96, 0.62, 0.028, 0.74, 'wood', 'X', 8),
  ...spread([0.9], (y) => spread([0.56, 0.72], (z) => box(0, y, z, 0.7, 0.028, 0.11, 'wood'))),
  ...spread([-0.22, 0.22], (x) => strut([x, -0.48, 0], [x, -0.38, 0.5], 0.04, 'iron')),
  tube(0, -0.47, 0.06, 0.018, 0.44, 'iron', 'X', 6),
  // Load: a crate and two tied sacks.
  box(0.02, 0.56, 0.55, 0.5, 0.5, 0.34, 'wood_light'),
  ...frame(0.53, 0.53, 0.55, 0.05, 0.05, 'wood_dark').map((part) => move(part, 0.02, 0.56, 0)),
  ...frame(0.53, 0.53, 0.86, 0.05, 0.045, 'wood_dark').map((part) => move(part, 0.02, 0.56, 0)),
  ...spread(
    [
      [-0.14, -0.14, 20, 'sand'],
      [0.15, 0.04, -15, 'khaki'],
    ] as const,
    ([x, y, degrees, color]) =>
      shift(
        turned(
          [
            hull(
              [
                [-0.23, 0.57, 0.7, 0.09, 0.07],
                [-0.15, 0.55, 0.83, 0.16, 0.11],
                [0.12, 0.55, 0.85, 0.16, 0.11],
                [0.21, 0.57, 0.73, 0.08, 0.06],
              ],
              color,
              0.07,
            ),
            box(0, 0.23, 0.63, 0.06, 0.06, 0.07, color, [1.5, 1.2]),
          ],
          degrees,
        ),
        x,
        y - 0.1,
      ),
  ),
]

export const shopSignPost = () => [
  cyl(0, 0, 0, 0.15, 0.04, 'charcoal', 8),
  cyl(0, 0, 0.04, 0.11, 0.07, 'iron', 8, 0.05),
  cyl(0, 0, 0.11, 0.035, 1.6, 'iron', 8),
  ...spread([0.5, 1.6], (z) => cyl(0, 0, z, 0.052, 0.04, 'charcoal', 8)),
  // A double-faced sign in a moulded frame under a small roof.
  box(0, 0, 1.71, 0.26, 0.16, 0.44, 'wood_dark'),
  ...spread([-1, 1], (side) => [
    box(0, side * 0.085, 1.76, 0.2, 0.012, 0.34, 'cream'),
    // A boot, the trade of the shop.
    box(-0.025, side * 0.096, 1.85, 0.06, 0.012, 0.17, 'wood_dark'),
    box(0.015, side * 0.096, 1.82, 0.14, 0.012, 0.06, 'wood_dark'),
    ...spread([1.75, 2.1], (z) => box(0, side * 0.096, z, 0.24, 0.016, 0.022, 'gold')),
  ]),
  box(0, 0, 2.15, 0.29, 0.24, 0.035, 'charcoal'),
  box(0, 0, 2.185, 0.28, 0.23, 0.08, 'charcoal', [0.2, 0.3]),
  ball(0, 0, 2.29, 0.03, 'gold', 6),
]

// Courses of bricks laid bare on a face, each `[x, z, count]`.
const bricks = (side: number, y: number, rows: readonly (readonly [number, number, number])[]) =>
  spread(rows, ([x, z, count]) =>
    spread(
      Array.from({ length: count }, (_, i) => x + (i - (count - 1) / 2) * 0.19),
      (at, i) => box(at, side * y, z, 0.17, 0.022, 0.08, i % 2 ? 'copper' : 'wood'),
    ),
  )

export const crackedWall = () => {
  const crack = [
    [0.52, 2.5],
    [0.34, 2.12],
    [0.48, 1.78],
    [0.22, 1.45],
    [0.3, 1.1],
    [0.06, 0.82],
    [0.2, 0.52],
    [0.12, 0.3],
  ] as const
  return [
    box(0, 0, 0, 3, 0.58, 0.16, 'stone_dark'),
    box(0, 0, 0.16, 2.98, 0.52, 0.14, 'stone_dark'),
    box(0, 0, 0.3, 2.96, 0.44, 2.2, 'stone'),
    // Coping stones, one of them slipped.
    ...spread([-1.2, -0.6, 0, 1.2], (x) => box(x, 0, 2.5, 0.57, 0.58, 0.13, 'stone_dark', [1, 0.8])),
    rotate(box(0, 0, 0, 0.55, 0.57, 0.12, 'stone_dark', [1, 0.8]), 7, 'Y'),
  ]
    .map((part, i, all) => (i === all.length - 1 ? move(part, 0.6, 0, 2.52) : part))
    .concat(
      spread([-1, 1], (side) => [
        // A forked crack down to the footing.
        ...crack.slice(1).map(([x, z], i) => {
          const [px, pz] = crack[i]!
          return strut([x, side * 0.224, z], [px, side * 0.224, pz], i < 2 || i > 4 ? 0.04 : 0.07, 'charcoal')
        }),
        strut([0.62, side * 0.224, 1.22], [0.48, side * 0.224, 1.78], 0.03, 'charcoal'),
        strut([-0.14, side * 0.224, 0.55], [0.06, side * 0.224, 0.82], 0.028, 'charcoal'),
        ...bricks(side, 0.226, [
          [-0.66, 1.6, 3],
          [-0.75, 1.5, 4],
          [-0.72, 1.4, 2],
          [0.9, 0.68, 3],
          [0.85, 0.58, 2],
          [0.66, 1.88, 2],
          [-0.2, 0.42, 2],
        ]),
        // Joints of the render and the buttresses at both ends.
        ...spread([0.95, 2.05], (z) => box(-1.02, side * 0.222, z, 0.62, 0.008, 0.014, 'stone_dark')),
        ...spread([-1.36, 1.36], (x) => box(x, side * 0.245, 0.3, 0.22, 0.07, 2.05, 'stone', [1, 0.6])),
      ]),
    )
}

// A fallen block, turned and tipped.
const chunk = (x: number, y: number, size: number, yaw: number, color: Color): Part =>
  move(rotate(rotate(box(0, 0, 0, size, size * 0.7, size * 0.55, color, [0.65, 0.8]), 12, 'Y'), yaw, 'Z'), x, y, size * 0.105)

export const wallRubble = () => [
  ...spread([-1, 1], (side) => [
    box(side * 1.35, 0, 0, 0.3, 0.52, 0.18, 'stone_dark'),
    // Broken ends of the wall, stepping down to the gap.
    box(side * 1.39, 0, 0.18, 0.22, 0.44, 1.12, 'stone'),
    box(side * 1.21, 0, 0.18, 0.14, 0.44, 0.74, 'stone'),
    box(side * 1.07, 0, 0.18, 0.14, 0.44, 0.34, 'stone'),
    box(side * 1.39, 0, 1.3, 0.22, 0.46, 0.14, 'stone', [0.5, 0.9]),
    ...spread(
      [
        [1.17, 0.92],
        [1.03, 0.52],
        [1.2, 0.92],
      ],
      ([x, z], i) => box(side * x!, i === 2 ? -0.13 : 0.08, z!, 0.18, 0.2, 0.08, i % 2 ? 'wood' : 'copper'),
    ),
    ...spread([-1, 1], (face) => [
      box(side * 1.36, face * 0.228, 0.78, 0.17, 0.018, 0.08, 'copper'),
      box(side * 1.3, face * 0.228, 0.68, 0.17, 0.018, 0.08, 'wood'),
    ]),
    strut([side * 1.15, 0.1, 0.9], [side * 0.93, 0.12, 1.08], 0.022, 'iron'),
    strut([side * 0.99, -0.14, 0.5], [side * 0.8, -0.2, 0.6], 0.022, 'iron'),
    chunk(side * 1.06, 0.4, 0.46, side * 25, 'stone_dark'),
    chunk(side * 0.94, -0.44, 0.4, side * -35, 'stone'),
    chunk(side * 1.28, -0.48, 0.26, side * 50, 'stone_dark'),
    chunk(side * 0.66, 0.5, 0.28, side * 70, 'stone'),
  ]),
  // Low in the middle, where people walk.
  cyl(0, 0, 0, 0.68, 0.06, 'stone_dark', 9, 0.52),
  ...spread(
    [
      [-0.32, 0.38, 15],
      [0.26, -0.4, -40],
      [0.46, 0.14, 75],
      [-0.46, -0.16, -10],
      [0.02, 0.08, 40],
      [-0.72, 0.16, 60],
      [0.75, -0.24, 20],
      [-0.12, -0.52, -65],
      [0.18, 0.52, 5],
    ],
    ([x, y, yaw], i) => chunk(x!, y!, i % 3 ? 0.18 : 0.24, yaw!, i % 2 ? 'copper' : 'stone'),
  ),
]

export const prisonGate = () => [
  ...spread([-1, 1], (side) => [
    box(side * 1.75, 0, 0, 0.5, 0.6, 0.35, 'stone_dark'),
    box(side * 1.75, 0, 0.35, 0.48, 0.54, 2.4, 'stone'),
    // Rusticated blocks.
    ...spread([0.75, 1.35, 1.95], (z) => box(side * 1.75, 0, z, 0.5, 0.58, 0.22, 'stone_dark')),
    box(side * 1.75, 0, 2.75, 0.5, 0.6, 0.12, 'stone_dark'),
    box(side * 1.75, 0, 2.87, 0.4, 0.48, 0.2, 'stone', [0.25, 0.25]),
    // Groove of the grille and its chain.
    box(side * 1.47, 0, 0, 0.08, 0.2, 2.3, 'iron'),
    ...spread([2.5, 2.62], (z) => box(side * 1.35, -0.27, z, 0.05, 0.03, 0.09, 'charcoal')),
    // Wall lamps.
    box(side * 1.75, -0.28, 1.72, 0.04, 0.04, 0.04, 'charcoal'),
    box(side * 1.75, -0.33, 1.66, 0.13, 0.12, 0.17, 'lamp', [0.8, 0.8]),
    box(side * 1.75, -0.33, 1.83, 0.17, 0.15, 0.08, 'charcoal', [0.2, 0.2]),
    // Stepped corbels under the lintel.
    box(side * 1.36, 0, 2.14, 0.3, 0.46, 0.16, 'stone'),
  ]),
  box(0, 0, 2.3, 3.02, 0.48, 0.45, 'stone'),
  ...spread([-1.2, -0.72, -0.24, 0.24, 0.72, 1.2], (x) => box(x, 0, 2.31, 0.012, 0.496, 0.43, 'stone_dark')),
  box(0, 0, 2.75, 3, 0.58, 0.12, 'stone_dark'),
  // A blank name board.
  box(0, -0.27, 2.38, 1.24, 0.03, 0.31, 'charcoal'),
  box(0, -0.292, 2.42, 1.12, 0.018, 0.23, 'cream'),
  // The raised grille with its spikes.
  ...spread([-1.2, -0.8, -0.4, 0, 0.4, 0.8, 1.2], (x) => [
    box(x, 0, 2.02, 0.05, 0.05, 0.3, 'iron'),
    box(x, 0, 1.9, 0.014, 0.014, 0.12, 'iron', [4, 4]),
  ]),
  box(0, 0, 2.1, 2.88, 0.07, 0.05, 'charcoal'),
  // Coils of wire on top.
  ...spread([-0.17, 0.17], (y) => [
    ...spread([-1.3, -0.65, 0, 0.65, 1.3], (x) => box(x, y, 2.87, 0.035, 0.035, 0.24, 'iron')),
    tube(0, y, 3.08, 0.008, 2.75, 'steel', 'X', 4),
    ...spread(
      Array.from({ length: 12 }, (_, i) => -1.32 + i * 0.24),
      (x) => [
        strut([x - 0.07, y, 2.95], [x + 0.07, y, 3.14], 0.012, 'steel'),
        strut([x + 0.07, y, 2.95], [x - 0.07, y, 3.14], 0.012, 'steel'),
      ],
    ),
  ]),
]

export const messTable = () => [
  ...spread([-0.187, 0, 0.187], (y) => box(0, y, 0.75, 2.7, 0.178, 0.05, 'wood')),
  ...spread([-1.1, 1.1], (x) => [
    box(x, 0, 0.7, 0.09, 0.5, 0.05, 'wood_dark'),
    ...spread([-1, 1], (side) => strut([x, side * 0.25, 0], [x, side * 0.12, 0.7], 0.065, 'wood_dark')),
    // The rail that carries both benches.
    box(x, 0, 0.32, 0.07, 0.94, 0.07, 'wood_dark'),
  ]),
  box(0, 0, 0.33, 2.2, 0.05, 0.07, 'wood_dark'),
  ...spread([-0.4, 0.4], (y) => [
    box(0, y, 0.39, 2.5, 0.2, 0.06, 'wood_light'),
    ...spread([-1.1, 1.1], (x) => box(x, y, 0, 0.08, 0.14, 0.39, 'wood_dark')),
  ]),
  // Tin plates, mugs and spoons.
  ...spread([-1, -0.38, 0.38, 1], (x, i) => {
    const y = i % 2 ? 0.13 : -0.13
    return [
      cyl(x, y, 0.8, 0.09, 0.012, 'steel', 10, 0.115),
      cyl(x, y, 0.812, 0.07, 0.008, i % 3 ? 'copper' : 'iron', 10),
      cyl(x + 0.19, y * 0.6, 0.8, 0.045, 0.1, 'iron', 8),
      cyl(x + 0.19, y * 0.6, 0.9, 0.032, 0.008, 'charcoal', 8),
      box(x + 0.25, y * 0.6, 0.83, 0.04, 0.018, 0.045, 'iron'),
      box(x - 0.15, y, 0.8, 0.022, 0.16, 0.012, 'steel'),
    ]
  }),
  // The soup pot with its ladle, and a loaf.
  cyl(0, 0.02, 0.8, 0.14, 0.17, 'charcoal', 10, 0.155),
  cyl(0, 0.02, 0.97, 0.135, 0.008, 'wood', 10),
  ...spread([-0.17, 0.17], (x) => box(x, 0.02, 0.91, 0.05, 0.08, 0.022, 'iron')),
  strut([0.03, 0.02, 0.96], [0.15, -0.12, 1.12], 0.022, 'steel'),
  box(0.7, -0.06, 0.8, 0.36, 0.22, 0.015, 'wood_dark'),
  box(0.7, -0.06, 0.815, 0.24, 0.14, 0.09, 'wood_light', [0.7, 0.6]),
]

// A veranda to set against a house front: tiled roof on slender posts, railing between them.
export const colonialVillaPorch = () => [
  box(0, 0, 0, 3.96, 1.16, 0.12, 'stone'),
  ...spread([-1.86, -0.66, 0.66, 1.86], (x) => [
    box(x, -0.5, 0.12, 0.18, 0.18, 0.12, 'stone_dark'),
    cyl(x, -0.5, 0.24, 0.055, 2.08, 'cream', 8),
    box(x, -0.5, 2.32, 0.16, 0.16, 0.08, 'cream'),
  ]),
  ...spread([-1.26, 1.26], (x) => [
    box(x, -0.5, 0.92, 1.14, 0.08, 0.06, 'wood_dark'),
    ...spread([-0.4, -0.2, 0, 0.2, 0.4], (along) => box(x + along, -0.5, 0.12, 0.04, 0.04, 0.8, 'cream')),
  ]),
  box(0, -0.5, 2.4, 3.9, 0.1, 0.12, 'wood_dark'),
  box(0, 0, 2.52, 3.98, 1.18, 0.07, 'copper', [0.97, 0.72]),
  ...spread([-1.6, -1.2, -0.8, -0.4, 0, 0.4, 0.8, 1.2, 1.6], (x) => box(x, 0, 2.59, 0.08, 0.84, 0.025, 'red')),
]
