import { box, corners, cyl, lathe, legs, spread, table, tube } from '../kit.ts'

const rack = (x: number, lights: boolean) => [
  box(x, 0, 0, 0.8, 0.9, 2, 'black'),
  ...spread([0.2, 0.45, 0.7, 0.95, 1.2, 1.45, 1.7], (z, i) => [
    box(x, -0.46, z, 0.68, 0.02, 0.18, 'iron'),
    ...(lights
      ? [
          box(x - 0.24, -0.475, z + 0.07, 0.05, 0.02, 0.05, i % 3 ? 'screen' : 'alert'),
          box(x - 0.12, -0.475, z + 0.07, 0.05, 0.02, 0.05, 'screen'),
        ]
      : []),
  ]),
]

export const servers = () => [...rack(-0.85, true), ...rack(0, true), ...rack(0.85, true)]
export const fuseBox = () => [
  box(0, 0.05, 0.1, 0.9, 0.4, 1.6, 'field_grey'),
  box(0, -0.16, 0.6, 0.76, 0.03, 1, 'steel'),
  box(0, -0.18, 1.2, 0.24, 0.02, 0.22, 'yellow'),
  ...spread([-0.3, 0.3], (x) => cyl(x, 0.1, 1.7, 0.05, 0.6, 'iron', 6)),
]
export const console = () => [
  box(0, 0.1, 0, 2.7, 0.7, 0.75, 'field_grey'),
  box(0, 0.22, 0.75, 2.7, 0.45, 0.65, 'field_grey', [1, 0.6]),
  ...spread([-0.9, 0, 0.9], (x) => box(x, -0.04, 0.88, 0.62, 0.05, 0.36, 'screen')),
  ...spread([-1.1, -0.7, -0.3, 0.3, 0.7, 1.1], (x, i) => box(x, -0.16, 0.75, 0.14, 0.1, 0.04, i % 2 ? 'alert' : 'yellow')),
]
export const machine = () => [
  box(0, 0, 0, 1.9, 1.1, 0.2, 'iron'),
  box(-0.45, 0, 0.2, 0.8, 0.9, 1.2, 'green'),
  tube(0.45, 0, 0.75, 0.4, 0.8, 'steel', 'Y', 12),
  tube(0, 0, 1.15, 0.08, 1.1, 'copper', 'X', 8),
  box(-0.45, -0.46, 0.8, 0.4, 0.03, 0.4, 'field_grey'),
  tube(-0.45, -0.5, 1, 0.1, 0.04, 'white', 'Y', 10),
]
export const boiler = () => [
  tube(0, 0, 0.95, 0.75, 2.5, 'copper', 'X', 14),
  ...spread([-0.9, 0, 0.9], (x) => tube(x, 0, 0.95, 0.79, 0.08, 'iron', 'X', 14)),
  ...spread([-0.9, 0.9], (x) => box(x, 0, 0, 0.3, 1.2, 0.4, 'stone_dark')),
  cyl(0.6, 0, 1.6, 0.14, 1.2, 'iron', 8),
  tube(-1.3, 0, 0.9, 0.35, 0.08, 'black', 'X', 10),
]
export const tankFuel = () => [
  cyl(0, 0, 0, 1.4, 2.4, 'white', 16),
  cyl(0, 0, 2.4, 1.4, 0.3, 'steel', 16, 0.2),
  ...spread([0.6, 1.5], (z) => cyl(0, 0, z, 1.43, 0.1, 'red', 16)),
  box(0, -1.4, 0.2, 0.5, 0.2, 0.5, 'iron'),
]
export const pipes = () => [
  ...spread([-0.9, 0.9], (x) => box(x, 0, 0, 0.12, 0.7, 0.75, 'iron')),
  tube(0, -0.2, 0.55, 0.14, 2.9, 'copper', 'X', 8),
  tube(0, 0.15, 0.55, 0.18, 2.9, 'steel', 'X', 8),
  tube(0.2, -0.2, 0.55, 0.19, 0.12, 'red', 'X', 8),
]
export const workbench = () => [
  ...table(1.9, 0.8, 0.86, 'wood_light', 'iron'),
  box(-0.6, 0.1, 0.86, 0.34, 0.24, 0.2, 'red'),
  box(0.2, 0, 0.86, 0.5, 0.06, 0.04, 'steel'),
  box(0.65, 0.05, 0.86, 0.22, 0.3, 0.22, 'iron'),
  box(0, 0.36, 0.86, 1.8, 0.05, 0.6, 'wood'),
  ...spread([-0.6, -0.2, 0.2, 0.6], (x) => box(x, 0.32, 1.1, 0.05, 0.03, 0.26, 'steel')),
]
export const turbine = () => [
  box(0, 0, 0, 2.8, 1.7, 0.4, 'stone_dark'),
  tube(-0.3, 0, 1, 0.75, 1.9, 'blue', 'X', 14),
  tube(1, 0, 1, 0.5, 0.7, 'steel', 'X', 12),
  ...spread([-1.1, -0.3, 0.5], (x) => tube(x, 0, 1, 0.8, 0.1, 'navy', 'X', 14)),
  box(-0.3, -0.7, 1.2, 0.5, 0.2, 0.3, 'yellow'),
]
export const reactor = () => [
  cyl(0, 0, 0, 1.35, 0.4, 'stone', 12),
  cyl(0, 0, 0.4, 0.95, 1.7, 'steel', 12),
  cyl(0, 0, 2.1, 0.95, 0.4, 'steel', 12, 0.4),
  ...spread([0.8, 1.4], (z) => cyl(0, 0, z, 1, 0.12, 'yellow', 12)),
  ...corners(1.7, 1.7).map(([x, y]) => cyl(x, y, 0.3, 0.12, 1.9, 'copper', 8)),
]
export const crane = () => [
  box(0, 0, 0, 1.7, 1.7, 0.4, 'stone'),
  ...legs(1.1, 1.1, 5.4, 'yellow', 0.12),
  ...spread([1, 2.2, 3.4, 4.6], (z) => [box(0, -0.46, z, 1, 0.07, 0.07, 'yellow'), box(0, 0.46, z, 1, 0.07, 0.07, 'yellow'), box(-0.46, 0, z, 0.07, 1, 0.07, 'yellow'), box(0.46, 0, z, 0.07, 1, 0.07, 'yellow')]), // biome-ignore format: braces
  box(0, 0, 5.4, 1.2, 1.2, 0.9, 'yellow'),
  box(0, -2.4, 6, 0.3, 4.6, 0.3, 'yellow'),
  box(0, -4.2, 4.6, 0.04, 0.04, 1.4, 'black'),
]
export const camera = () => [
  cyl(0, 0, 0, 0.12, 0.1, 'iron', 8),
  cyl(0, 0, 0, 0.05, 2.4, 'iron', 6),
  box(0, -0.12, 2.35, 0.18, 0.42, 0.18, 'white'),
  box(0, -0.34, 2.38, 0.12, 0.03, 0.12, 'black'),
]
export const solarPanel = () => [
  ...spread([-0.7, 0.7], (x) => box(x, 0.1, 0, 0.08, 0.08, 0.8, 'steel')),
  ...spread([0, 1, 2, 3], (i) => box(0, -0.42 + i * 0.28, 0.45 + i * 0.16, 1.9, 0.28, 0.05, i % 2 ? 'navy' : 'blue')),
]
export const satelliteDish = () => [
  box(0, 0, 0, 1.2, 1.2, 0.4, 'stone'),
  cyl(0, 0, 0.4, 0.16, 1, 'steel', 8),
  tube(0, -0.15, 1.75, 0.5, 0.14, 'white', 'Y', 14),
  tube(0, -0.28, 1.75, 0.95, 0.14, 'white', 'Y', 14),
  box(0, -0.8, 1.73, 0.05, 0.9, 0.05, 'iron'),
  box(0, -1.2, 1.68, 0.16, 0.16, 0.16, 'alert'),
]
export const silo = () => [
  cyl(0, 0, 0, 1.6, 4.4, 'steel', 14),
  cyl(0, 0, 4.4, 1.6, 0.8, 'iron', 14, 0.3),
  ...spread([1.1, 2.2, 3.3], (z) => cyl(0, 0, z, 1.63, 0.08, 'iron', 14)),
  ...spread([-0.2, 0.2], (x) => box(x, -1.66, 0, 0.05, 0.05, 4.4, 'yellow')),
]
export const coolingTower = () => [
  lathe(
    [
      [3, 0],
      [2.4, 2],
      [2, 4],
      [1.95, 5],
      [2.15, 6.4],
    ],
    20,
    'stone',
  ),
  cyl(0, 0, 6.4, 1.9, 0.02, 'black', 20),
  cyl(0, 0, 5.9, 2.13, 0.25, 'red', 20, 2.17),
]
export const chimney = () => [
  box(0, 0, 0, 2, 2, 0.9, 'stone_dark'),
  cyl(0, 0, 0.9, 0.85, 6.6, 'orange', 12, 0.55),
  cyl(0, 0, 6.9, 0.62, 0.3, 'white', 12),
  cyl(0, 0, 5.9, 0.68, 0.3, 'white', 12),
]
export const conveyor = () => [
  ...spread([-2.2, 0, 2.2], (x) => [box(x, -0.4, 0, 0.1, 0.1, 0.75, 'iron'), box(x, 0.4, 0, 0.1, 0.1, 0.75, 'iron')]),
  box(0, 0, 0.75, 5, 0.85, 0.12, 'black'),
  ...spread([-0.48, 0.48], (y) => box(0, y, 0.7, 5, 0.08, 0.24, 'yellow')),
  ...spread([-1.6, 0.1, 1.7], (x) => box(x, 0, 0.87, 0.6, 0.55, 0.4, 'wood_light')),
]
export const robotArm = () => [
  cyl(0, 0, 0, 0.62, 0.3, 'iron', 12),
  cyl(0, 0, 0.3, 0.42, 0.5, 'orange', 12),
  box(0, 0, 0.75, 0.3, 0.36, 1.3, 'orange'),
  tube(0, 0, 2, 0.24, 0.5, 'iron', 'X', 10),
  box(0, -0.65, 1.88, 0.24, 1.4, 0.26, 'orange'),
  box(0, -1.35, 1.35, 0.14, 0.14, 0.6, 'steel'),
  ...spread([-0.1, 0.1], (x) => box(x, -1.35, 1.1, 0.06, 0.16, 0.3, 'black')),
]
export const vat = () => [
  ...corners(1.5, 1.5).map(([x, y]) => box(x, y, 0, 0.14, 0.14, 0.6, 'iron')),
  cyl(0, 0, 0.4, 0.6, 0.4, 'copper', 14, 1.15),
  cyl(0, 0, 0.8, 1.15, 1.2, 'copper', 14),
  cyl(0, 0, 2, 1.15, 0.5, 'copper', 14, 0.3),
  cyl(0, 0, 2.5, 0.14, 0.6, 'steel', 8),
  cyl(0, 0, 1.3, 1.18, 0.1, 'steel', 14),
]
export const transformer = () => [
  box(0, 0, 0, 2.4, 1.8, 0.2, 'stone_dark'),
  box(0, 0, 0.2, 1.6, 1.1, 1.4, 'field_grey'),
  ...spread([-1, 1], (side) => [-0.4, -0.2, 0, 0.2, 0.4].map((y) => box(side * 0.95, y, 0.35, 0.3, 0.06, 1.1, 'field_grey'))),
  ...spread([-0.5, 0, 0.5], (x) => [cyl(x, 0, 1.6, 0.13, 0.55, 'copper', 8), cyl(x, 0, 1.8, 0.2, 0.06, 'copper', 8), cyl(x, 0, 2, 0.2, 0.06, 'copper', 8)]), // biome-ignore format: insulators
  box(0, -0.57, 0.8, 0.4, 0.03, 0.4, 'yellow'),
]
export const scrapHeap = () => [
  cyl(0, 0, 0, 1.3, 0.8, 'iron', 9, 0.9),
  box(-0.9, 0.3, 0, 1.4, 1.6, 0.7, 'stone_dark', [0.7, 0.7]),
  box(0.9, -0.3, 0, 1.5, 1.5, 0.6, 'copper', [0.7, 0.6]),
  box(0.2, 0.1, 0.7, 1.4, 0.9, 0.5, 'blue', [0.8, 0.7]),
  box(-0.4, -0.2, 0.8, 0.9, 1.1, 0.7, 'red', [0.6, 0.8]),
  box(0.5, 0.3, 1.1, 0.9, 0.2, 0.5, 'steel'),
  tube(0.3, -0.7, 0.8, 0.12, 1.8, 'steel', 'X', 8),
  cyl(-1.1, -0.7, 0, 0.36, 0.5, 'tyre', 10),
]
export const cableReel = () => [
  ...spread([-0.42, 0.42], (y) => tube(0, y, 0.72, 0.72, 0.1, 'wood', 'Y', 14)),
  tube(0, 0, 0.72, 0.5, 0.78, 'black', 'Y', 14),
  tube(0, 0, 0.72, 0.1, 1, 'iron', 'Y', 8),
]
export const press = () => [
  box(0, 0, 0, 2.4, 1.9, 0.6, 'green'),
  ...spread([-0.95, 0.95], (x) => box(x, 0, 0.6, 0.4, 1.3, 1.3, 'green')),
  box(0, 0, 1.9, 2.3, 1.5, 0.7, 'green'),
  box(0, 0, 1.3, 1.3, 1, 0.6, 'steel'),
  box(0, -0.77, 2.1, 1.2, 0.03, 0.25, 'yellow'),
  box(0, 0, 0.6, 1.3, 1, 0.15, 'iron'),
]
export const paperRoll = () => [tube(0, 0, 0.7, 0.7, 1.35, 'cream', 'X', 16), tube(0, 0, 0.7, 0.15, 1.4, 'wood_dark', 'X', 8)]
export const hvac = () => [
  box(0, 0, 0.1, 1.9, 1.5, 1.1, 'white'),
  ...spread([-0.8, 0.8], (x) => box(x, 0, 0, 0.14, 1.4, 0.1, 'iron')),
  ...spread([-0.45, 0.45], (x) => [cyl(x, 0, 1.2, 0.4, 0.1, 'iron', 12), cyl(x, 0, 1.3, 0.3, 0.02, 'black', 10)]),
  ...spread([0.3, 0.5, 0.7, 0.9], (z) => box(0, -0.755, z, 1.6, 0.02, 0.08, 'steel')),
]
export const derrick = () => [
  ...corners(2.2, 2.2).map(([x, y]) => box(x, y, 0, 0.2, 0.2, 0.3, 'stone_dark')),
  ...spread([0, 1, 2, 3], (i) =>
    corners(2.1 - i * 0.5, 2.1 - i * 0.5).map(([x, y]) => box(x * 0.94, y * 0.94, 0.2 + i * 1.6, 0.12, 0.12, 1.65, 'iron')),
  ),
  ...spread([0, 1, 2, 3], (i) => {
    const size = 2.1 - i * 0.5
    return [-1, 1].flatMap((side) => [box(0, (side * size) / 2.1, 1.75 + i * 1.6, size, 0.08, 0.08, 'iron'), box((side * size) / 2.1, 0, 1.75 + i * 1.6, 0.08, size, 0.08, 'iron')]) // biome-ignore format: braces
  }),
  box(0, 0, 6.6, 0.8, 0.8, 0.3, 'red'),
  cyl(0, 0, 0, 0.12, 6.6, 'steel', 8),
]
export const pumpJack = () => [
  box(0, 0.2, 0, 1.5, 4, 0.2, 'stone_dark'),
  ...spread([-0.4, 0.4], (x) => box(x, -0.2, 0.2, 0.14, 1, 1.9, 'red', [1, 0.2])),
  box(0, -0.2, 2.05, 0.22, 3.8, 0.3, 'red'),
  box(0, -2, 1.75, 0.3, 0.35, 0.8, 'red'),
  cyl(0, -1.95, 0.2, 0.05, 1.6, 'steel', 6),
  box(0, 1.3, 0.2, 1.1, 1.2, 1.05, 'olive_dark'),
  tube(0.5, 1.3, 1, 0.5, 0.14, 'iron', 'X', 12),
]
export const mineCart = () => [
  ...spread([-0.45, 0.45], (x) => [-0.5, 0.5].map((y) => tube(x, y, 0.2, 0.2, 0.08, 'iron', 'X', 10))),
  box(0, 0, 0.3, 0.8, 1.3, 0.7, 'iron', [1.4, 1.25]),
  box(0, 0, 0.98, 1, 1.45, 0.25, 'copper', [0.5, 0.6]),
]
export const furnace = () => [
  cyl(0, 0, 0, 1.5, 0.6, 'stone_dark', 12),
  cyl(0, 0, 0.6, 1.35, 1.6, 'iron', 12, 1.15),
  cyl(0, 0, 2.2, 1.15, 0.8, 'iron', 12, 0.7),
  cyl(0, 0, 3, 0.4, 1, 'copper', 10),
  box(0, -1.32, 0.6, 0.7, 0.2, 0.6, 'alert'),
  ...spread([1.1, 1.8], (z) => cyl(0, 0, z, 1.38, 0.1, 'copper', 12)),
  box(0, -1.4, 0.3, 0.4, 0.2, 0.2, 'orange'),
]
export const windBlade = () => [
  ...spread([-4, 3.5], (y) => box(0, y, 0, 1.4, 0.4, 0.5, 'iron')),
  tube(0, -5.4, 0.85, 0.45, 1, 'white', 'Y', 12),
  box(0, -1.9, 0.45, 1.3, 6.4, 0.8, 'white', [0.7, 1]),
  box(0, 3.5, 0.45, 0.9, 4.6, 0.55, 'white', [0.6, 0.98]),
  box(0, 5.2, 0.5, 0.92, 0.5, 0.52, 'red', [0.6, 1]),
]
