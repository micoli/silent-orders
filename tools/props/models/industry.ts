import { box, corners, cyl, legs, spread, table, tube } from '../kit.ts'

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
