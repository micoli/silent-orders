import { box, corners, cyl, shift, spread, table, tube } from '../kit.ts'

export const phoneBooth = () => [
  box(0, 0, 0, 0.95, 0.95, 0.15, 'red'),
  box(0, 0, 0.15, 0.82, 0.82, 1.95, 'glass'),
  ...corners(0.86, 0.86).map(([x, y]) => box(x, y, 0.1, 0.09, 0.09, 2.05, 'red')),
  box(0, 0, 2.1, 0.98, 0.98, 0.25, 'red', [0.9, 0.9]),
  box(0, -0.5, 2.16, 0.6, 0.02, 0.1, 'lamp'),
]
export const busShelter = () => [
  box(0, 0.55, 0.1, 3.5, 0.06, 2, 'glass'),
  ...spread([-1.7, 1.7], (x) => [box(x, 0.55, 0, 0.1, 0.1, 2.3, 'iron'), box(x, -0.5, 0, 0.08, 0.08, 2.3, 'iron')]),
  box(0, 0, 2.3, 3.7, 1.35, 0.1, 'iron'),
  box(-0.4, 0.3, 0.42, 2, 0.4, 0.06, 'wood'),
  ...spread([-1.2, 0.4], (x) => box(x, 0.3, 0, 0.08, 0.3, 0.42, 'iron')),
  box(1.25, 0.5, 0.6, 0.7, 0.04, 1.2, 'cream'),
]
export const trafficLight = () => [
  cyl(0, 0, 0, 0.13, 0.15, 'iron', 8),
  cyl(0, 0, 0.1, 0.05, 2.6, 'iron', 6),
  box(0, -0.06, 2.1, 0.28, 0.22, 0.8, 'black'),
  cyl(0, 0, 2.9, 0.04, 0.05, 'black', 6),
  tube(0, -0.18, 2.75, 0.08, 0.04, 'alert', 'Y', 8),
  tube(0, -0.18, 2.5, 0.08, 0.04, 'yellow', 'Y', 8),
  tube(0, -0.18, 2.25, 0.08, 0.04, 'screen', 'Y', 8),
]
export const billboard = () => [
  ...spread([-1.3, 1.3], (x) => box(x, 0.05, 0, 0.14, 0.14, 2.2, 'iron')),
  box(0, 0.05, 2, 3.6, 0.3, 1.7, 'iron'),
  box(0, -0.12, 2.1, 3.4, 0.04, 1.5, 'orange'),
  box(-0.8, -0.15, 2.3, 1.2, 0.02, 1.1, 'white'),
  box(0.8, -0.15, 2.9, 1.3, 0.02, 0.3, 'navy'),
  box(0.8, -0.15, 2.4, 0.9, 0.02, 0.2, 'navy'),
]
export const kiosk = () => [
  box(0, 0, 0, 1.8, 1.8, 1, 'green'),
  box(0, 0, 1, 1.7, 1.7, 1, 'glass'),
  ...corners(1.75, 1.75).map(([x, y]) => box(x, y, 1, 0.1, 0.1, 1, 'green')),
  box(0, 0, 2, 2.1, 2.1, 0.35, 'green', [0.7, 0.7]),
  box(0, -0.95, 0.95, 1.6, 0.2, 0.06, 'wood'),
  ...spread([-0.5, 0, 0.5], (x, i) => box(x, -0.92, 0.4, 0.4, 0.04, 0.5, (['cream', 'red', 'yellow'] as const)[i]!)),
]
export const cashMachine = () => [
  box(0, 0.05, 0, 0.9, 0.7, 1.7, 'navy'),
  box(0, -0.31, 1.05, 0.55, 0.04, 0.4, 'screen'),
  box(0, -0.34, 0.8, 0.6, 0.12, 0.1, 'steel'),
  box(0, -0.31, 1.5, 0.8, 0.03, 0.14, 'lamp'),
]
export const vendingMachine = () => [
  box(0, 0.02, 0, 1, 0.74, 1.9, 'red'),
  box(-0.12, -0.36, 0.6, 0.65, 0.03, 1.15, 'glass'),
  ...spread([0.7, 1.05, 1.4], (z, k) => [-0.35, -0.12, 0.11].map((x, i) => box(x, -0.38, z, 0.13, 0.02, 0.2, (['yellow', 'screen', 'orange'] as const)[(i + k) % 3]!))), // biome-ignore format: cans
  box(0.36, -0.36, 1, 0.14, 0.03, 0.3, 'lamp'),
  box(0, -0.36, 0.2, 0.7, 0.03, 0.2, 'black'),
]
export const planter = () => [
  box(0, 0, 0, 2, 0.8, 0.5, 'stone'),
  box(0, 0, 0.5, 1.8, 0.62, 0.6, 'leaf', [0.92, 0.8]),
  ...spread([-0.6, 0.1, 0.65], (x, i) => box(x, -0.1, 1.05, 0.2, 0.2, 0.14, i % 2 ? 'yellow' : 'red')),
]
export const scaffold = () => [
  ...spread([-1.75, 0, 1.75], (x) => [-0.55, 0.55].map((y) => cyl(x, y, 0, 0.05, 4.6, 'steel', 6))),
  ...spread([2, 4], (z) => [box(0, 0, z, 3.6, 1.15, 0.08, 'wood'), box(0, -0.55, z + 0.55, 3.6, 0.05, 0.05, 'steel'), box(0, 0.55, z + 0.55, 3.6, 0.05, 0.05, 'steel')]), // biome-ignore format: decks
  ...spread([-1.75, 1.75], (x) => box(x, 0, 1, 0.05, 1.1, 0.05, 'steel')),
]
export const buildersSkip = () => [
  box(0, 0, 0.1, 2.4, 1.5, 1.1, 'yellow', [1.3, 1.1]),
  box(0, 0, 1.15, 2.7, 1.4, 0.25, 'stone_dark', [0.6, 0.6]),
  ...spread([-0.9, 0.9], (x) => box(x, 0, 0, 0.2, 1.5, 0.1, 'iron')),
  box(0.4, 0.1, 1.2, 1.2, 0.14, 0.3, 'wood'),
]
export const trafficCone = () => [
  box(0, 0, 0, 0.4, 0.4, 0.05, 'black'),
  cyl(0, 0, 0.05, 0.15, 0.55, 'orange', 8, 0.03),
  cyl(0, 0, 0.25, 0.115, 0.12, 'white', 8, 0.09),
]
export const crosswalk = () => spread([-1.5, -0.9, -0.3, 0.3, 0.9, 1.5], (x) => box(x, 0, 0.005, 0.34, 2.4, 0.012, 'white'))
export const parkingBay = () => [
  ...spread([-1.22, 1.22], (x) => box(x, 0, 0.005, 0.1, 5, 0.012, 'white')),
  box(0, 2.45, 0.005, 2.5, 0.1, 0.012, 'white'),
]
export const helipad = () => [
  cyl(0, 0, 0.004, 2.5, 0.012, 'yellow', 24),
  cyl(0, 0, 0.008, 2.3, 0.014, 'iron', 24),
  ...spread([-0.7, 0.7], (x) => box(x, 0, 0.012, 0.32, 2.4, 0.018, 'white')),
  box(0, 0, 0.012, 1.2, 0.32, 0.018, 'white'),
]
export const cafeTable = () => [
  cyl(0, 0, 0, 0.25, 0.05, 'iron', 8),
  cyl(0, 0, 0, 0.04, 2.2, 'iron', 6),
  cyl(0, 0, 0.72, 0.42, 0.05, 'white', 12),
  cyl(0, 0, 2.05, 0.95, 0.4, 'red', 8, 0.08),
  ...spread([-0.62, 0.62], (x) => [box(x, 0, 0.42, 0.34, 0.36, 0.05, 'wood'), box(x * 1.22, 0, 0.45, 0.05, 0.36, 0.4, 'wood'), box(x, 0, 0, 0.28, 0.3, 0.42, 'iron', [0.6, 0.6])]), // biome-ignore format: chairs
]
export const counter = () => [
  box(0, 0.05, 0, 2.7, 0.65, 1, 'wood_dark'),
  box(0, 0, 1, 2.8, 0.8, 0.08, 'wood_light'),
  ...spread([-0.9, 0, 0.9], (x) => box(x, -0.29, 0.15, 0.75, 0.03, 0.7, 'wood')),
  box(0.9, 0.1, 1.08, 0.36, 0.34, 0.28, 'iron'),
  ...spread([-1, -0.8, -0.55], (x, i) => cyl(x, 0.15, 1.08, 0.05, 0.3, i % 2 ? 'leaf_dark' : 'copper', 6)),
]
export const displayCase = () => [
  box(0, 0, 0, 1.6, 0.8, 0.75, 'black'),
  box(0, 0, 0.75, 1.5, 0.7, 0.55, 'glass'),
  box(0, 0, 1.3, 1.56, 0.76, 0.04, 'gold'),
  box(0, 0, 0.75, 1.3, 0.55, 0.05, 'red'),
]
export const turnstile = () => [
  ...spread([-0.75, 0.75], (x) => [box(x, 0, 0, 0.28, 1, 0.95, 'steel'), box(x, -0.3, 0.95, 0.2, 0.25, 0.05, 'screen')]),
  tube(-0.35, 0, 0.8, 0.03, 0.6, 'iron', 'X', 6),
  tube(0.35, 0, 0.8, 0.03, 0.6, 'iron', 'X', 6),
]
export const hospitalBed = () => [
  ...corners(1.8, 0.8).map(([x, y]) => box(x, y, 0, 0.06, 0.06, 0.5, 'steel')),
  box(0, 0, 0.45, 2.05, 0.9, 0.08, 'steel'),
  box(0, 0, 0.53, 1.95, 0.84, 0.16, 'white'),
  box(0.3, 0, 0.69, 1.3, 0.88, 0.06, 'blue'),
  box(-0.72, 0, 0.69, 0.4, 0.6, 0.1, 'white'),
  ...spread([-1.02, 1.02], (x) => box(x, 0, 0.5, 0.05, 0.9, 0.5, 'steel')),
]
export const filmCamera = () => [
  ...spread([0, 120, 240], (a) =>
    box(Math.cos((a * Math.PI) / 180) * 0.28, Math.sin((a * Math.PI) / 180) * 0.28, 0, 0.12, 0.12, 1.1, 'iron', [0.5, 0.5]),
  ),
  cyl(0, 0, 1, 0.12, 0.25, 'black', 8),
  box(0, 0.05, 1.25, 0.32, 0.7, 0.36, 'black'),
  tube(0, -0.38, 1.44, 0.12, 0.24, 'iron', 'Y', 10),
  ...spread([-0.1, 0.26], (y) => tube(0, y, 1.76, 0.17, 0.1, 'iron', 'X', 12)),
  cyl(0, 0, 0, 0.42, 0.04, 'black', 10),
]
export const piano = () => [
  box(0, -0.35, 0.62, 1.5, 0.75, 0.32, 'black'),
  cyl(-0.12, 0.2, 0.62, 0.58, 0.32, 'black', 12),
  ...spread([-0.6, 0.6], (x) => box(x, -0.5, 0, 0.1, 0.1, 0.62, 'black')),
  box(-0.1, 0.5, 0, 0.1, 0.1, 0.62, 'black'),
  box(0, -0.68, 0.8, 1.3, 0.12, 0.05, 'white'),
  box(-0.1, 0.25, 0.94, 1.1, 0.9, 0.05, 'black'),
  box(-0.1, 0.55, 0.98, 1, 0.06, 0.6, 'black'),
]
export const rouletteTable = () => [
  ...table(2.6, 1.4, 0.85, 'wood_dark', 'wood_dark'),
  box(0.3, 0, 0.85, 1.9, 1.2, 0.03, 'leaf_dark'),
  cyl(-0.85, 0, 0.85, 0.42, 0.1, 'wood', 14),
  cyl(-0.85, 0, 0.95, 0.32, 0.03, 'red', 14),
  cyl(-0.85, 0, 0.98, 0.06, 0.12, 'gold', 6),
  ...spread([-0.1, 0.3, 0.7, 1.1], (x, i) => shift([cyl(0, 0, 0.88, 0.07, 0.08, i % 2 ? 'red' : 'blue', 8), box(0, 0.35, 0.88, 0.25, 0.25, 0.01, i % 2 ? 'black' : 'red')], x, 0)), // biome-ignore format: chips
]
export const advertColumn = () => [
  cyl(0, 0, 0, 0.5, 0.2, 'iron', 12),
  cyl(0, 0, 0.2, 0.42, 1.9, 'green', 12),
  ...spread([-1, 1], (side) => [box(0, side * 0.42, 0.6, 0.3, 0.02, 0.9, 'cream'), box(side * 0.42, 0, 0.8, 0.02, 0.3, 0.8, 'orange')]),
  cyl(0, 0, 2.1, 0.5, 0.15, 'green', 12),
  cyl(0, 0, 2.25, 0.46, 0.35, 'green', 12, 0.06),
]
export const arsenalFront = () => [
  box(0, 0, 0, 6, 0.7, 0.4, 'stone'),
  box(0, 0.05, 0.4, 5.9, 0.55, 2.5, 'cream'),
  ...spread([-2.6, -0.9, 0.9, 2.6], (x) => cyl(x, -0.24, 0.4, 0.15, 2.4, 'stone', 10)),
  ...spread([-1.75, 1.75], (x) => box(x, -0.23, 1.2, 0.8, 0.04, 1.1, 'glass')),
  box(0, -0.23, 0.4, 0.9, 0.04, 1.6, 'wood_dark'),
  box(0, 0, 2.8, 6, 0.8, 0.25, 'stone'),
  box(0, 0, 3.05, 2.4, 0.6, 0.35, 'stone', [0.2, 1]),
]
export const handcart = () => [
  box(0, 0.2, 0.5, 0.9, 1.4, 0.08, 'wood'),
  ...spread([-0.42, 0.42], (x) => [
    box(x, 0.2, 0.58, 0.06, 1.4, 0.35, 'wood_dark'),
    box(x * 0.8, -0.72, 0.55, 0.05, 0.5, 0.05, 'wood_dark'),
  ]),
  ...spread([-0.46, 0.46], (x) => tube(x, 0.3, 0.35, 0.35, 0.07, 'black', 'X', 12)),
  box(0, -0.4, 0, 0.6, 0.06, 0.5, 'iron'),
  box(0.05, 0.3, 0.58, 0.55, 0.65, 0.35, 'sand'),
]
export const shopSignPost = () => [
  cyl(0, 0, 0, 0.14, 0.1, 'iron', 8),
  cyl(0, 0, 0.1, 0.04, 2.2, 'iron', 6),
  box(0, 0, 1.75, 0.28, 0.24, 0.4, 'wood_dark'),
  box(0, -0.13, 1.82, 0.22, 0.02, 0.26, 'cream'),
]
export const crackedWall = () => [
  box(0, 0, 0, 3, 0.56, 0.3, 'stone_dark'),
  box(0, 0, 0.3, 2.96, 0.44, 2.2, 'stone'),
  box(0, 0, 2.5, 3, 0.58, 0.14, 'stone_dark'),
  // The crack runs down both faces, where bricks show through the render.
  ...spread([-1, 1], (side) => [
    ...spread([[0.5, 2.1, 0.5], [0.28, 1.7, -0.5], [0.42, 1.3, 0.6], [0.12, 0.9, -0.6], [0.25, 0.5, 0.4]], ([x, z, lean]) => box(x!, side * 0.23, z!, 0.09 + Math.abs(lean!) * 0.1, 0.03, 0.44, 'black')), // biome-ignore format: a crack
    ...spread([[-0.5, 1.5], [-0.15, 1.15], [0.85, 0.7], [-0.9, 0.6], [1, 1.8]], ([x, z]) => box(x!, side * 0.23, z!, 0.34, 0.04, 0.16, 'copper')), // biome-ignore format: bricks
  ]),
  box(-1.1, 0, 2.3, 0.5, 0.5, 0.24, 'stone_dark'),
]
export const wallRubble = () => [
  ...spread([-1, 1], (side) => [
    box(side * 1.34, 0, 0, 0.3, 0.46, 1.3, 'stone', [0.6, 0.8]),
    box(side * 1.05, 0.2, 0, 0.55, 0.6, 0.6, 'stone_dark', [0.7, 0.6]),
    box(side * 0.95, -0.42, 0, 0.45, 0.4, 0.35, 'stone', [0.8, 0.7]),
    box(side * 0.6, 0.45, 0, 0.3, 0.2, 0.16, 'copper'),
  ]),
  // Low in the middle, where people walk.
  cyl(0, 0, 0, 0.65, 0.1, 'stone_dark', 9, 0.4),
  ...spread([[-0.3, 0.4], [0.25, -0.4], [0.45, 0.1], [-0.45, -0.15]], ([x, y], i) => box(x!, y!, 0, 0.24, 0.16, 0.14, i % 2 ? 'copper' : 'stone')), // biome-ignore format: bricks
]
export const prisonGate = () => [
  ...spread([-1, 1], (side) => [
    box(side * 1.75, 0, 0, 0.5, 0.58, 2.7, 'stone'),
    box(side * 1.75, 0, 2.7, 0.5, 0.6, 0.15, 'stone_dark'),
    box(side * 1.46, 0, 0, 0.06, 0.5, 2.3, 'iron'),
  ]),
  box(0, 0, 2.3, 3.1, 0.5, 0.45, 'stone_dark'),
  box(0, -0.27, 2.4, 1.2, 0.03, 0.25, 'cream'),
  ...spread([-1.2, -0.8, -0.4, 0, 0.4, 0.8, 1.2], (x) => box(x, 0, 1.95, 0.05, 0.05, 0.35, 'iron')),
]
export const messTable = () => [
  ...table(2.7, 0.56, 0.8, 'wood', 'wood_dark'),
  ...spread([-0.4, 0.4], (y) => [box(0, y, 0.4, 2.5, 0.2, 0.06, 'wood_light'), ...spread([-1, 1], (x) => box(x, y, 0, 0.08, 0.18, 0.4, 'wood_dark'))]), // biome-ignore format: benches
  ...spread([-1, -0.35, 0.35, 1], (x, i) => [cyl(x, i % 2 ? 0.14 : -0.14, 0.8, 0.1, 0.04, 'steel', 8), cyl(x + 0.2, i % 2 ? 0.14 : -0.14, 0.8, 0.04, 0.1, 'iron', 6)]), // biome-ignore format: plates and cups
]
