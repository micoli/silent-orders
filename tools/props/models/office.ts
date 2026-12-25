import { box, cyl, shift, spread, table, tube } from '../kit.ts'

const books = (x: number, y: number, z: number, w: number) => {
  const colors = ['red', 'navy', 'green', 'cream', 'olive', 'wood_dark'] as const
  const count = Math.floor(w / 0.09)
  return Array.from({ length: count }, (_, i) =>
    box(x - w / 2 + (i + 0.5) * (w / count), y, z, 0.075, 0.2, 0.26 + ((i * 7) % 4) * 0.02, colors[(i * 5) % 6]!),
  )
}
const chairAt = (x: number, y: number, side: 1 | -1) =>
  shift([box(0, 0, 0.4, 0.42, 0.42, 0.06, 'wood'), box(0, side * 0.2, 0.44, 0.42, 0.05, 0.5, 'wood'), ...spread([-0.17, 0.17], (dx) => [-0.17, 0.17].map((dy) => box(dx, dy, 0, 0.05, 0.05, 0.42, 'wood_dark')))], x, y) // biome-ignore format: a chair

export const desk = () => [
  box(0, 0, 0.7, 1.7, 0.8, 0.06, 'wood'),
  box(-0.6, 0, 0, 0.44, 0.72, 0.7, 'wood_dark'),
  box(0.78, 0, 0, 0.08, 0.72, 0.7, 'wood_dark'),
  ...spread([0.12, 0.34, 0.54], (z) => box(-0.6, -0.37, z, 0.2, 0.02, 0.04, 'gold')),
  box(0.15, -0.1, 0.76, 0.42, 0.3, 0.02, 'cream'),
  box(-0.55, 0.05, 0.76, 0.24, 0.2, 0.12, 'black'),
  cyl(0.62, 0.2, 0.76, 0.08, 0.03, 'black', 8),
  cyl(0.62, 0.2, 0.79, 0.015, 0.3, 'gold', 5),
  cyl(0.62, 0.16, 1.02, 0.12, 0.12, 'lamp', 8, 0.06),
]
export const computerDesk = () => [
  ...table(1.7, 0.8, 0.74, 'white', 'iron'),
  box(-0.35, 0.18, 0.74, 0.1, 0.1, 0.12, 'black'),
  box(-0.35, 0.16, 0.84, 0.62, 0.05, 0.38, 'black'),
  box(-0.35, 0.13, 0.87, 0.56, 0.02, 0.32, 'screen'),
  box(0.4, 0.16, 0.84, 0.62, 0.05, 0.38, 'black'),
  box(0.4, 0.13, 0.87, 0.56, 0.02, 0.32, 'screen'),
  box(0.4, 0.18, 0.74, 0.1, 0.1, 0.12, 'black'),
  box(-0.1, -0.16, 0.74, 0.46, 0.16, 0.03, 'black'),
  box(0.62, 0, 0, 0.24, 0.55, 0.5, 'black'),
]
export const bigTable = () => [
  ...table(1.9, 0.92, 0.76),
  box(-0.4, 0.05, 0.76, 0.5, 0.36, 0.01, 'cream'),
  cyl(0.5, 0, 0.76, 0.05, 0.1, 'white', 8),
]
export const mapTable = () => [
  ...table(1.9, 1.3, 0.85, 'wood_dark'),
  box(0, 0, 0.85, 1.7, 1.1, 0.02, 'sand'),
  box(-0.3, 0.1, 0.87, 0.6, 0.4, 0.01, 'leaf'),
  box(0.45, -0.2, 0.87, 0.5, 0.3, 0.01, 'blue'),
  ...spread([[-0.4, 0.2], [0.2, 0.3], [0.5, -0.3], [-0.1, -0.3]] as const, ([x, y], i) => cyl(x, y, 0.87, 0.04, 0.1, i % 2 ? 'red' : 'navy', 6, 0.01)), // biome-ignore format: flags
]
export const meetingTable = () => [
  box(0, 0, 0.7, 2.7, 1, 0.07, 'wood_dark'),
  ...spread([-0.9, 0.9], (x) => box(x, 0, 0, 0.16, 0.7, 0.7, 'wood_dark')),
  ...spread([-0.8, 0, 0.8], (x) => [chairAt(x, -0.7, -1), chairAt(x, 0.7, 1), [box(x, -0.3, 0.77, 0.22, 0.3, 0.01, 'white')]].flat()),
]
export const shelf = () => [
  box(0, 0.17, 0, 1.9, 0.04, 1.95, 'wood_dark'),
  ...spread([-0.93, 0, 0.93], (x) => box(x, 0, 0, 0.05, 0.38, 1.95, 'wood')),
  ...spread([0.05, 0.5, 0.96, 1.42, 1.91], (z) => box(0, 0, z, 1.9, 0.38, 0.04, 'wood')),
  ...spread([0.09, 0.54, 1.0, 1.46], (z, i) => [...books(-0.47, 0, z, i === 1 ? 0.5 : 0.8), ...books(0.47, 0, z, i === 2 ? 0.4 : 0.8)]),
]
export const metalShelf = () => [
  ...spread([-0.93, 0.93], (x) => [-0.2, 0.2].map((y) => box(x, y, 0, 0.05, 0.05, 1.9, 'iron'))),
  ...spread([0.12, 0.72, 1.32, 1.86], (z) => box(0, 0, z, 1.9, 0.46, 0.04, 'steel')),
  ...spread([0.16, 0.76, 1.36], (z, i) => [
    box(-0.55, 0, z, 0.6, 0.38, 0.36, i === 1 ? 'olive' : 'khaki'),
    box(0.1, 0, z, 0.4, 0.36, 0.28, i === 2 ? 'red' : 'wood_light'),
    cyl(0.62, 0, z, 0.16, 0.34, i ? 'steel' : 'blue', 8),
  ]),
]
export const cabinet = () => [
  box(0, 0, 0, 0.92, 0.5, 1.35, 'field_grey'),
  ...spread([0.05, 0.38, 0.71, 1.04], (z) => [
    box(0, -0.255, z, 0.84, 0.02, 0.28, 'steel'),
    box(0, -0.275, z + 0.13, 0.2, 0.03, 0.04, 'black'),
  ]),
]
export const lockers = () => [
  box(0, 0, 0, 1.5, 0.5, 1.85, 'navy'),
  ...spread([-0.5, 0, 0.5], (x) => [
    box(x, -0.255, 0.06, 0.45, 0.02, 1.74, 'blue'),
    ...[1.5, 1.58, 1.66].map((z) => box(x, -0.27, z, 0.24, 0.01, 0.025, 'black')),
    box(x + 0.16, -0.275, 0.9, 0.04, 0.03, 0.14, 'steel'),
  ]),
]
export const safe = () => [
  box(0, 0, 0.06, 0.86, 0.7, 1.0, 'iron'),
  box(0, -0.36, 0.14, 0.7, 0.03, 0.84, 'steel'),
  tube(0.15, -0.4, 0.6, 0.12, 0.05, 'gold', 'Y'),
  box(-0.2, -0.39, 0.5, 0.05, 0.05, 0.26, 'gold'),
  ...spread([-0.34, 0.34], (x) => [-0.26, 0.26].map((y) => box(x, y, 0, 0.12, 0.12, 0.07, 'black'))),
]
export const board = () => [
  ...spread([-0.8, 0.8], (x) => box(x, 0, 0, 0.06, 0.3, 1.9, 'wood_dark')),
  box(0, 0, 0.8, 1.7, 0.05, 1.05, 'green'),
  box(0, -0.03, 0.8, 1.76, 0.03, 0.05, 'wood'),
  ...spread([[-0.5, 1.4], [0.1, 1.5], [0.5, 1.2], [-0.2, 1.1]] as const, ([x, z]) => box(x, -0.035, z, 0.26, 0.01, 0.2, 'cream')), // biome-ignore format: papers
]
export const chair = () => chairAt(0, 0, 1)
export const armchair = () => [
  box(0, 0, 0.1, 0.8, 0.75, 0.32, 'red'),
  box(0, 0.3, 0.4, 0.8, 0.16, 0.5, 'red'),
  ...spread([-0.36, 0.36], (x) => box(x, -0.03, 0.4, 0.13, 0.68, 0.22, 'red')),
  ...spread([-0.32, 0.32], (x) => [-0.3, 0.3].map((y) => box(x, y, 0, 0.07, 0.07, 0.1, 'wood_dark'))),
]
export const sofa = () => [
  box(0, 0, 0.1, 1.9, 0.8, 0.32, 'green'),
  box(0, 0.32, 0.4, 1.9, 0.16, 0.5, 'green'),
  ...spread([-0.88, 0.88], (x) => box(x, -0.03, 0.4, 0.14, 0.74, 0.22, 'green')),
  ...spread([-0.4, 0.4], (x) => box(x, -0.08, 0.42, 0.76, 0.56, 0.08, 'leaf')),
]
export const bed = () => [
  box(0, 0, 0.22, 1.95, 0.88, 0.1, 'iron'),
  ...spread([-0.93, 0.93], (x) => [-0.4, 0.4].map((y) => box(x, y, 0, 0.06, 0.06, x < 0 ? 0.85 : 0.65, 'iron'))),
  box(0, 0, 0.32, 1.86, 0.84, 0.16, 'white'),
  box(0.25, 0, 0.47, 1.3, 0.88, 0.05, 'olive'),
  box(-0.68, 0, 0.47, 0.34, 0.62, 0.1, 'cream'),
]
export const bunk = () => [
  ...bed(),
  ...shift(bed().slice(5), 0, 0, 0.95),
  box(0, 0, 1.17, 1.95, 0.88, 0.1, 'iron'),
  ...spread([-0.93, 0.93], (x) => [-0.4, 0.4].map((y) => box(x, y, 0.6, 0.06, 0.06, 1.15, 'iron'))),
]
export const stove = () => [
  box(0, 0, 0.1, 0.8, 0.7, 0.75, 'black'),
  box(0, -0.36, 0.3, 0.5, 0.03, 0.3, 'iron'),
  box(0, -0.38, 0.36, 0.34, 0.02, 0.1, 'lamp'),
  cyl(0.2, 0.15, 0.85, 0.09, 1.1, 'iron', 8),
  cyl(-0.2, -0.05, 0.85, 0.16, 0.18, 'copper', 10),
]
export const kitchen = () => [
  box(0, 0, 0, 2.9, 0.7, 0.86, 'white'),
  box(0, 0, 0.86, 2.95, 0.74, 0.05, 'stone_dark'),
  box(-0.9, 0, 0.88, 0.6, 0.44, 0.04, 'steel'),
  ...spread([0.7, 1.15], (x) => [cyl(x, 0.1, 0.91, 0.14, 0.02, 'black', 10), cyl(x, 0.1, 0.93, 0.12, 0.16, 'steel', 10)]),
  ...spread([-1.1, -0.35, 0.4, 1.1], (x) => box(x, -0.36, 0.1, 0.64, 0.02, 0.68, 'cream')),
]
export const rug = () => [
  box(0, 0, 0.004, 2.9, 1.9, 0.012, 'red'),
  box(0, 0, 0.014, 2.6, 1.6, 0.006, 'cream'),
  box(0, 0, 0.018, 2.4, 1.4, 0.006, 'red'),
]
export const plant = () => [
  cyl(0, 0, 0, 0.17, 0.32, 'copper', 8, 0.24),
  ...spread([0, 72, 144, 216, 288], (a) => {
    const [c, s] = [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180)]
    return cyl(c * 0.14, s * 0.14, 0.3, 0.12, 0.6 + (a % 5) * 0.05, a % 144 ? 'leaf' : 'leaf_dark', 5, 0.02)
  }),
  cyl(0, 0, 0.3, 0.1, 0.95, 'leaf', 5, 0.02),
]
