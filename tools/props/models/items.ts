import { box, cyl, oval, spread, tube } from '../kit.ts'

export const documents = () => [
  box(0, 0, 0.02, 0.42, 0.32, 0.05, 'khaki'),
  box(0.02, -0.01, 0.07, 0.36, 0.28, 0.02, 'white'),
  box(0, 0, 0.09, 0.08, 0.33, 0.01, 'red'),
]
export const briefcase = () => [
  box(0, 0, 0, 0.5, 0.16, 0.36, 'wood_dark'),
  box(0, 0, 0.36, 0.16, 0.04, 0.06, 'black'),
  ...spread([-0.14, 0.14], (x) => box(x, -0.085, 0.24, 0.06, 0.02, 0.06, 'gold')),
]
export const tapes = () => spread([[0, 0, 0], [0.05, 0.03, 0.06], [-0.03, 0.02, 0.12]] as const, ([x, y, z]) => [cyl(x, y, z, 0.22, 0.05, 'black', 14), cyl(x, y, z + 0.05, 0.07, 0.01, 'steel', 8)]) // biome-ignore format: reels
export const laptop = () => [
  box(0, 0, 0, 0.46, 0.32, 0.03, 'steel'),
  box(0, 0.16, 0.02, 0.46, 0.03, 0.32, 'black'),
  box(0, 0.14, 0.05, 0.4, 0.01, 0.26, 'screen'),
]
export const codebook = () => [
  box(0, 0, 0, 0.36, 0.28, 0.09, 'navy'),
  box(0.02, 0, 0.015, 0.34, 0.26, 0.06, 'cream'),
  box(0, 0, 0.09, 0.2, 0.05, 0.005, 'gold'),
]
export const vial = () => [
  box(0, 0, 0, 0.4, 0.24, 0.12, 'steel'),
  ...spread([-0.12, 0, 0.12], (x) => cyl(x, 0, 0.1, 0.04, 0.22, 'screen', 8)),
]
export const painting = () => [
  box(0, 0, 0.02, 0.9, 0.08, 0.7, 'gold'),
  box(0, -0.045, 0.09, 0.76, 0.01, 0.56, 'blue'),
  box(0, -0.05, 0.09, 0.76, 0.01, 0.2, 'leaf'),
]
export const key = () => [
  tube(0, 0, 0.06, 0.04, 0.34, 'gold', 'X', 6),
  cyl(-0.2, 0, 0.03, 0.1, 0.06, 'gold', 8),
  box(0.14, -0.06, 0.04, 0.05, 0.1, 0.04, 'gold'),
]
export const steak = () => [oval(0, 0, 0, 0.18, 0.13, 0.06, 'red', 0.95), box(0.06, 0.02, 0.06, 0.06, 0.06, 0.012, 'cream')]
export const steaks = () => [
  box(0, 0, 0, 0.44, 0.32, 0.08, 'cream'),
  oval(-0.08, 0, 0.08, 0.13, 0.1, 0.05, 'red'),
  oval(0.1, 0.02, 0.08, 0.13, 0.1, 0.05, 'red'),
]
// What the sapper leaves behind.
export const trap = () => [
  cyl(0, 0, 0, 0.3, 0.05, 'iron', 10),
  ...spread([0, 60, 120, 180, 240, 300], (a) =>
    cyl(Math.cos((a * Math.PI) / 180) * 0.26, Math.sin((a * Math.PI) / 180) * 0.26, 0.05, 0.05, 0.14, 'steel', 4, 0.005),
  ),
]
export const charge = () => [
  ...spread([-0.1, 0, 0.1], (x) => tube(x, 0, 0.09, 0.06, 0.36, 'red', 'Y', 8)),
  box(0, 0, 0.12, 0.2, 0.16, 0.08, 'black'),
  box(0, -0.03, 0.2, 0.08, 0.05, 0.02, 'alert'),
]
// What the technician leaves of an alarm: its wires hanging out.
export const cutWire = () => [
  box(0, 0, 0.38, 0.22, 0.22, 0.18, 'black'),
  ...spread([-0.12, 0, 0.12], (x) => cyl(x, -0.17, -0.3, 0.025, 0.36, x ? 'gold' : 'screen', 5)),
]
export const grenade = () => [cyl(0, 0, 0, 0.08, 0.16, 'olive_dark', 8), cyl(0, 0, 0.16, 0.04, 0.05, 'steel', 6)]
export const rubble = () => [
  cyl(0, 0, 0, 0.8, 0.25, 'stone_dark', 7, 0.4),
  box(0.4, 0.2, 0.1, 0.5, 0.12, 0.3, 'iron'),
  box(-0.3, -0.3, 0.05, 0.3, 0.4, 0.3, 'black'),
  box(-0.1, 0.4, 0.05, 0.2, 0.5, 0.2, 'iron'),
]
export const film = () => [
  tube(0, 0, 0.22, 0.22, 0.05, 'steel', 'Y', 14),
  tube(0, -0.03, 0.22, 0.17, 0.03, 'black', 'Y', 14),
  box(0.25, 0, 0, 0.3, 0.06, 0.04, 'black'),
]
export const sweets = () => [
  box(0, 0, 0, 0.44, 0.34, 0.12, 'red'),
  box(0, 0, 0.12, 0.47, 0.37, 0.04, 'cream'),
  box(0, 0, 0.16, 0.06, 0.38, 0.012, 'gold'),
  box(0, 0, 0.165, 0.48, 0.06, 0.012, 'gold'),
]
export const gold = () => [
  ...spread([-0.14, 0.14], (y) => box(0, y, 0, 0.5, 0.22, 0.13, 'gold', [0.85, 0.7])),
  box(0, 0, 0.13, 0.5, 0.22, 0.13, 'gold', [0.85, 0.7]),
]
export const medicine = () => [
  box(0, 0, 0, 0.5, 0.3, 0.34, 'white'),
  box(0, -0.155, 0.12, 0.2, 0.01, 0.07, 'red'),
  box(0, -0.155, 0.055, 0.07, 0.01, 0.2, 'red'),
  box(0, 0, 0.34, 0.2, 0.05, 0.05, 'iron'),
]
export const mask = () => [
  box(0, 0, 0, 0.36, 0.12, 0.6, 'wood_dark', [1.3, 1]),
  ...spread([-0.1, 0.1], (x) => box(x, -0.07, 0.38, 0.11, 0.02, 0.05, 'cream')),
  box(0, -0.08, 0.2, 0.06, 0.06, 0.22, 'copper'),
  box(0, -0.07, 0.08, 0.16, 0.02, 0.06, 'red'),
  box(0, 0, 0.6, 0.3, 0.08, 0.16, 'gold', [0.4, 1]),
]
export const drive = () => [
  box(0, 0, 0, 0.42, 0.3, 0.08, 'black'),
  box(0, 0, 0.08, 0.34, 0.22, 0.01, 'steel'),
  box(0.14, -0.155, 0.02, 0.05, 0.01, 0.03, 'screen'),
]
export const diamonds = () => [
  box(0, 0, 0, 0.44, 0.34, 0.06, 'navy'),
  ...spread(
    [
      [-0.1, 0.05],
      [0.08, 0.08],
      [0, -0.08],
      [0.14, -0.05],
    ] as const,
    ([x, y]) => cyl(x, y, 0.06, 0.03, 0.08, 'glass', 6, 0.06),
  ),
]
export const blueprints = () => [
  tube(0, 0, 0.07, 0.07, 0.6, 'blue', 'X', 8),
  tube(0.03, 0.12, 0.06, 0.06, 0.55, 'white', 'X', 8),
  tube(0, 0.05, 0.17, 0.06, 0.58, 'blue', 'X', 8),
]
// A small surveillance drone, its camera hanging in front.
export const quadcopter = () => [
  box(0, 0, 0.1, 0.24, 0.34, 0.12, 'black', [0.8, 0.85]),
  box(0, -0.16, 0, 0.12, 0.12, 0.11, 'iron'),
  box(0, -0.225, 0.03, 0.06, 0.02, 0.05, 'alert'),
  ...spread([-0.26, 0.26], (x) =>
    [-0.26, 0.26].flatMap((y) => [
      box(x / 2, y / 2, 0.15, 0.3, 0.05, 0.04, 'iron'),
      box(x, y, 0.1, 0.06, 0.06, 0.12, 'iron'),
      cyl(x, y, 0.22, 0.19, 0.015, 'steel', 12),
    ]),
  ),
]
