import { box, type Color, cyl, shift, spread, tube } from '../kit.ts'
import { halo } from '../rings.ts'
import { lightBars } from '../wheels.ts'

// Big open wheels for loose ground, their hubs lit.
const bigWheels = (x: number, ys: number[], r: number, w: number, hub: Color = 'steel') =>
  spread([-1, 1], (side) =>
    ys.flatMap((y) => [
      tube(side * x, y, r, r, w, 'tyre', 'X', 10),
      tube(side * (x + w / 2 + 0.008), y, r, r * 0.52, 0.016, hub, 'X', 8),
      tube(side * (x + w / 2 + 0.022), y, r, r * 0.16, 0.012, 'screen', 'X', 6),
    ]),
  )

const tracks = (x: number, length: number, width: number, plate: Color) =>
  spread([-x, x], (side) => [
    box(side, 0, 0.04, width, length - 0.3, 0.68, 'tyre', [1, 1.06]),
    ...[-0.36, -0.12, 0.12, 0.36].map((share) => tube(side * 1.02, share * length, 0.36, 0.28, width, 'iron', 'X', 8)),
    box(side, 0, 0.74, width + 0.05, length - 0.2, 0.09, plate),
  ])

// Skids that float over the rail, on their glow.
const maglev = (ys: number[], x: number) =>
  spread([-x, x], (side) =>
    ys.flatMap((y) => [
      box(y, side, 0.04, 1.1, 0.38, 0.09, 'screen'),
      box(y, side, 0.14, 1.3, 0.5, 0.34, 'iron', [0.9, 0.85]),
      box(y, side, 0.48, 0.5, 0.26, 0.2, 'black'),
    ]),
  )

export const car2350 = () => [
  box(0, 0, 0.42, 1.2, 3.2, 0.24, 'black'),
  box(0, -1.25, 0.66, 1.3, 1.2, 0.3, 'white', [0.8, 0.6]),
  box(0, 0.35, 0.66, 1.34, 2.1, 0.4, 'white'),
  box(0, 0.05, 1.06, 1.2, 1.4, 0.36, 'glass', [0.66, 0.52]),
  box(0, 0.05, 1.42, 0.82, 0.76, 0.05, 'white'),
  box(0, 1.55, 1.06, 1.1, 0.5, 0.16, 'iron'),
  ...spread([-0.68, 0.68], (x) => box(x, 0.35, 0.78, 0.014, 2.05, 0.07, 'orange')),
  ...lightBars(0.9, -1.88, 0.66),
  ...bigWheels(0.74, [-1.35, 1.35], 0.46, 0.26),
]
export const blackCar2350 = () => [
  box(0, 0, 0.4, 1.2, 3.4, 0.22, 'iron'),
  box(0, 0.05, 0.62, 1.36, 3.7, 0.46, 'black', [0.96, 0.96]),
  box(0, 0.25, 1.08, 1.26, 2.7, 0.36, 'black', [0.74, 0.8]),
  box(0, 0.25, 1.44, 0.9, 2.1, 0.04, 'navy'),
  ...spread([-0.585, 0.585], (x) => spread([-0.45, 0.95], (y) => box(x, y, 1.14, 0.03, 0.85, 0.2, 'glass'))),
  box(0, -1.05, 1.14, 0.95, 0.06, 0.2, 'glass'),
  ...spread([-0.62, 0.62], (x) => box(x, 0.05, 1.085, 0.05, 3.4, 0.035, 'steel')),
  box(-0.4, -1.55, 1.08, 0.03, 0.03, 0.26, 'steel'),
  box(-0.34, -1.55, 1.24, 0.14, 0.012, 0.09, 'red'),
  ...lightBars(1.1, -1.82, 0.84),
  ...bigWheels(0.76, [-1.33, 0, 1.33], 0.42, 0.24),
]
// Open, its seats where riders sit.
export const jeep2350 = () => [
  box(0, 0, 0.52, 1.06, 2.7, 0.18, 'iron'),
  box(0, -1.05, 0.7, 1.1, 0.8, 0.26, 'white', [0.8, 0.65]),
  ...spread([-0.35, 0.35], (x) => [box(x, 0.1, 0.72, 0.46, 0.45, 0.14, 'orange'), box(x, 0.37, 0.72, 0.46, 0.1, 0.6, 'orange')]),
  box(0, 1.05, 0.7, 1.16, 0.46, 0.18, 'orange'),
  box(0, 1.34, 0.7, 1.16, 0.1, 0.56, 'orange'),
  ...spread([-0.62, 0.62], (x) => [
    box(x, 0.3, 0.6, 0.08, 1.3, 0.18, 'white'),
    box(x, -0.5, 0.72, 0.06, 0.06, 1, 'steel'),
    box(x, 1.45, 0.72, 0.06, 0.06, 1, 'steel'),
    box(x, 0.475, 1.71, 0.07, 2.02, 0.06, 'steel'),
  ]),
  box(0, -0.5, 1.72, 1.2, 0.07, 0.07, 'lamp'),
  box(0, -0.62, 0.96, 0.7, 0.05, 0.18, 'screen'),
  cyl(0.5, 1.45, 1.76, 0.015, 0.45, 'steel', 5),
  ...halo(0.5, 1.45, 2.3, 0.14, 0.035, 'white', 'Y'),
  ...lightBars(0.8, -1.55, 0.74),
  ...bigWheels(0.74, [-1.05, 1.05], 0.5, 0.28, 'orange'),
]
export const truck2350 = () => [
  ...tracks(0.76, 5.4, 0.46, 'iron'),
  box(0, 0, 0.56, 1.02, 5.3, 0.32, 'black'),
  box(0, -2.05, 0.9, 1.96, 1.4, 0.8, 'yellow', [1, 0.9]),
  box(0, -2.0, 1.7, 1.8, 1.2, 0.68, 'yellow', [0.72, 0.62]),
  box(0, -2.56, 1.78, 1.3, 0.1, 0.42, 'glass', [0.9, 1]),
  box(0, 0.8, 0.9, 1.9, 3.9, 0.16, 'iron'),
  // Ore tanks in a cradle.
  ...spread([-0.45, 0.45], (x) => [
    tube(x, 0.8, 1.55, 0.48, 3.5, 'white', 'Y', 10),
    ...spread([-0.6, 0.8, 2.2], (y) => tube(x, y, 1.55, 0.51, 0.16, 'orange', 'Y', 10)),
  ]),
  box(0, 0.8, 1.96, 0.3, 3.4, 0.08, 'iron'),
  cyl(0, -1.8, 2.38, 0.09, 0.08, 'alert', 8),
  ...lightBars(1.6, -2.78, 1.1),
]
export const van2350 = () => [
  box(0, 0, 0.42, 1.3, 4.1, 0.2, 'black'),
  box(0, 0.45, 0.62, 1.54, 3.3, 0.62, 'white'),
  box(0, 0.45, 1.24, 1.54, 3.3, 0.72, 'white', [0.62, 0.9]),
  box(0, -1.65, 0.62, 1.5, 1, 0.6, 'white', [0.9, 0.8]),
  box(0, -1.5, 1.22, 1.3, 0.7, 0.6, 'glass', [0.6, 0.4]),
  ...spread([-0.775, 0.775], (x) => box(x, 0.45, 1.02, 0.02, 3.2, 0.2, 'blue')),
  box(0, 0.6, 1.96, 0.7, 1.9, 0.14, 'iron'),
  cyl(0, 1.5, 2.1, 0.22, 0.06, 'steel', 10, 0.34),
  ...lightBars(1.2, -2.18, 0.82),
  ...bigWheels(0.82, [-1.5, 0.1, 1.6], 0.42, 0.24),
]
export const armoured2350 = () => [
  box(0, 0, 0.5, 1.3, 4.2, 0.34, 'black'),
  box(0, 0.1, 0.84, 1.62, 4.2, 0.56, 'field_grey', [1.18, 1]),
  box(0, 0.25, 1.4, 1.9, 3.5, 0.44, 'field_grey', [0.66, 0.8]),
  box(0, -2.05, 0.6, 1.5, 0.5, 0.5, 'iron', [1, 0.4]),
  box(0, -1.2, 1.5, 0.95, 0.12, 0.14, 'glass'),
  cyl(0, 0.3, 1.84, 0.5, 0.14, 'iron', 8),
  box(0, 0.3, 1.98, 0.6, 0.62, 0.22, 'field_grey', [0.8, 0.8]),
  ...spread([-0.09, 0.09], (x) => box(x, -0.4, 2.06, 0.05, 0.85, 0.06, 'steel')),
  box(0, 0.3, 2.2, 0.16, 0.2, 0.1, 'screen'),
  ...spread([-0.96, 0.96], (x) => box(x, 0.25, 1.36, 0.05, 2.8, 0.06, 'lamp')),
  ...lightBars(1.2, -2.32, 0.92),
  ...bigWheels(0.92, [-1.75, -0.6, 0.6, 1.75], 0.5, 0.3, 'iron'),
]
export const tank2350 = () => [
  ...tracks(1.08, 4.9, 0.52, 'sand'),
  box(0, 0, 0.45, 1.64, 4.9, 0.5, 'sand', [1, 0.9]),
  box(0, 0.05, 0.95, 2.5, 4.3, 0.24, 'sand', [0.9, 0.9]),
  box(0, 0.4, 1.19, 2, 2.4, 0.5, 'sand', [0.62, 0.72]),
  box(0, 0.5, 1.69, 0.9, 1, 0.2, 'khaki', [0.8, 0.8]),
  // Its gun is a pair of rails wound with coils.
  ...spread([-0.14, 0.14], (x) => box(x, -1.9, 1.36, 0.09, 2.9, 0.14, 'iron')),
  ...spread([-1.2, -2, -2.8], (y) => [box(0, y, 1.33, 0.46, 0.24, 0.2, 'khaki'), box(0, y, 1.535, 0.3, 0.08, 0.014, 'screen')]),
  box(0.55, 0.9, 1.7, 0.2, 0.2, 0.28, 'black'),
  box(0.55, 0.79, 1.84, 0.14, 0.016, 0.1, 'glass'),
  cyl(-0.6, 1.3, 1.7, 0.014, 0.9, 'black', 5),
  ...lightBars(1.5, -2.47, 0.72),
]
export const forklift2350 = () =>
  shift(
    [
      ...spread([-0.45, 0.45], (x) => [box(x, 0.35, 0.02, 0.2, 1.55, 0.36, 'tyre', [1, 0.85])]),
      box(0, 0.45, 0.38, 0.86, 1.2, 0.3, 'yellow'),
      box(0, 0.78, 0.68, 0.8, 0.5, 0.48, 'yellow', [0.85, 0.7]),
      box(0, 0.3, 0.68, 0.46, 0.42, 0.16, 'black'),
      // A loading frame with two jointed arms in place of a mast.
      ...spread([-0.4, 0.4], (x) => [
        box(x, -0.08, 0.6, 0.11, 0.13, 1.35, 'iron'),
        box(x, -0.34, 1.82, 0.1, 0.56, 0.11, 'yellow'),
        box(x, -0.6, 0.55, 0.07, 0.07, 1.3, 'steel'),
        box(x * 0.72, -0.9, 0.34, 0.13, 0.82, 0.06, 'steel'),
        box(x, -0.6, 0.42, 0.16, 0.14, 0.16, 'black'),
      ]),
      box(0, -0.08, 1.95, 0.92, 0.15, 0.1, 'yellow'),
      box(0, -0.16, 1.97, 0.5, 0.016, 0.06, 'lamp'),
      cyl(0, 0.82, 1.16, 0.06, 0.1, 'alert', 8),
    ],
    0,
    0.15,
  )
export const wagon2350 = () => [
  box(0, 0, 0.68, 6.9, 1.7, 0.2, 'iron'),
  // Two ore hoppers, heaped full.
  ...spread([-1.72, 1.72], (x) => [
    box(x, 0, 0.88, 2.9, 1.5, 1.4, 'white', [1.14, 1.42]),
    box(x, 0, 2.28, 3.34, 2.18, 0.14, 'orange'),
    box(x - 0.35, 0, 2.42, 2.3, 1.6, 0.52, 'stone_dark', [0.3, 0.3]),
    box(x + 0.6, 0.15, 2.425, 1.5, 1.3, 0.38, 'stone', [0.3, 0.3]),
  ]),
  box(0, 0, 0.9, 0.3, 0.9, 0.4, 'black'),
  ...maglev([-2.4, 2.4], 0.82),
]
export const locomotive2350 = () => [
  box(0, 0, 0.64, 6.3, 1.8, 0.3, 'black'),
  box(0, 0, 0.94, 5.4, 2.14, 1.1, 'white'),
  box(0, 0, 2.04, 5.4, 2.14, 0.66, 'white', [0.94, 0.6]),
  // A long nose at each end, the crew behind the glass.
  ...spread([-1, 1], (side) => [
    box(side * 3.05, 0, 0.82, 0.8, 1.98, 0.74, 'white', [0.62, 0.8]),
    box(side * 2.9, 0, 1.56, 0.5, 1.72, 0.66, 'glass', [0.3, 0.7]),
    box(side * 3.42, 0, 1.02, 0.08, 1.3, 0.1, 'lamp'),
  ]),
  box(0, 0, 1.62, 5.42, 2.16, 0.14, 'blue'),
  ...spread([-1.4, 0, 1.4], (x) => box(x, 0, 2.7, 0.9, 1, 0.14, 'iron')),
  ...spread([-0.7, 0.7], (x) => box(x, 0, 2.7, 0.3, 0.7, 0.2, 'orange')),
  ...maglev([-2.3, 0, 2.3], 0.84),
]
// A sled with a thruster behind, for those who cross the void or the ice.
export const boat2350 = () => [
  ...spread([-0.66, 0.66], (x) => [
    box(x, 0, 0, 0.26, 3.9, 0.16, 'iron', [0.8, 0.95]),
    box(x, -2.02, 0.08, 0.22, 0.34, 0.2, 'iron', [0.6, 0.4]),
    box(x, -0.9, 0.16, 0.1, 0.1, 0.2, 'steel'),
    box(x, 1, 0.16, 0.1, 0.1, 0.2, 'steel'),
  ]),
  box(0, 0, 0.36, 1.5, 3.3, 0.14, 'white'),
  box(0, -1.75, 0.36, 1.2, 0.5, 0.28, 'white', [0.6, 0.5]),
  box(0, -0.75, 0.5, 0.8, 0.3, 0.36, 'iron', [0.9, 0.7]),
  box(0, -0.75, 0.86, 0.6, 0.06, 0.14, 'glass'),
  ...spread([-0.05, 0.6], (y) => box(0, y, 0.5, 0.6, 0.34, 0.16, 'orange')),
  ...spread([-0.34, 0.34], (x) => [
    tube(x, 1.6, 0.76, 0.27, 0.9, 'iron', 'Y', 10),
    tube(x, 2.1, 0.76, 0.21, 0.1, 'black', 'Y', 10),
    tube(x, 2.16, 0.76, 0.12, 0.02, 'screen', 'Y', 8),
  ]),
  ...lightBars(0.6, -2.02, 0.45),
]
// A short hop between domes: four thrusters in place of a rotor.
export const helicopter2350 = () => [
  box(0, -0.2, 0.6, 1.02, 3.5, 0.62, 'white', [1.06, 1]),
  box(0, -0.2, 1.22, 1.08, 3.3, 0.5, 'white', [0.62, 0.78]),
  box(0, -2.05, 0.66, 0.8, 0.4, 0.5, 'white', [0.6, 0.5]),
  box(0, -1.55, 1.3, 0.84, 0.7, 0.46, 'glass', [0.55, 0.4]),
  box(0, 1.85, 0.8, 0.8, 0.62, 0.7, 'iron', [0.7, 0.8]),
  box(0, 0.1, 1.72, 0.5, 1.6, 0.14, 'orange', [0.8, 0.9]),
  box(0, 0.9, 1.86, 0.07, 0.6, 0.3, 'orange', [1, 0.5]),
  ...spread([-0.62, 0.62], (x) =>
    spread([-1.05, 1.15], (y) => [
      box(x * 0.87, y, 0.92, 0.28, 0.24, 0.16, 'iron'),
      cyl(x * 1.06, y, 0.72, 0.23, 0.6, 'orange', 10, 0.19),
      cyl(x * 1.06, y, 1.32, 0.15, 0.07, 'black', 8),
      cyl(x * 1.06, y, 0.62, 0.16, 0.1, 'black', 10, 0.21),
      cyl(x * 1.06, y, 0.6, 0.11, 0.02, 'screen', 8),
    ]),
  ),
  // Legs splayed to land on.
  ...spread([-0.55, 0.55], (x) =>
    spread([-1.5, 1.55], (y) => [box(x, y, 0.06, 0.09, 0.09, 0.58, 'steel'), box(x * 1.14, y, 0, 0.3, 0.4, 0.07, 'black')]),
  ),
  ...lightBars(0.5, -2.27, 0.8),
]
