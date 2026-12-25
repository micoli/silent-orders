import { box, tube } from './kit.ts'
import type { Part } from './mesh.ts'
import { WAIST } from './person.ts'

// All held at the grip, the barrel to the front.
export const boltRifle: Part[] = [
  box(0, 0.14, WAIST - 0.03, 0.045, 0.24, 0.1, 'wood_dark', [0.9, 1]),
  box(0, -0.06, WAIST - 0.01, 0.05, 0.22, 0.075, 'black'),
  box(0, -0.29, WAIST, 0.045, 0.26, 0.055, 'wood_dark'),
  tube(0, -0.42, WAIST + 0.045, 0.014, 0.42, 'black', 'Y', 6),
  box(0, -0.1, WAIST - 0.12, 0.035, 0.07, 0.12, 'black'),
  box(0, -0.6, WAIST + 0.05, 0.012, 0.02, 0.04, 'black'),
]
export const assaultRifle: Part[] = [
  box(0, 0.15, WAIST - 0.04, 0.045, 0.24, 0.1, 'wood', [0.9, 1]),
  box(0, -0.06, WAIST - 0.01, 0.052, 0.26, 0.08, 'black'),
  box(0, -0.29, WAIST - 0.01, 0.055, 0.2, 0.06, 'wood'),
  tube(0, -0.32, WAIST + 0.065, 0.014, 0.22, 'iron', 'Y', 6),
  tube(0, -0.46, WAIST + 0.025, 0.014, 0.3, 'black', 'Y', 6),
  box(0, -0.11, WAIST - 0.1, 0.035, 0.08, 0.1, 'iron'),
  box(0, -0.145, WAIST - 0.19, 0.035, 0.075, 0.1, 'iron'),
  box(0, -0.58, WAIST + 0.03, 0.012, 0.02, 0.06, 'black'),
]
export const scopedRifle: Part[] = [
  ...assaultRifle,
  tube(0, -0.62, WAIST + 0.025, 0.014, 0.2, 'black', 'Y', 6),
  tube(0, -0.06, WAIST + 0.12, 0.024, 0.24, 'black', 'Y', 8),
  tube(0, -0.185, WAIST + 0.12, 0.028, 0.02, 'glass', 'Y', 8),
]
export const carbine: Part[] = [
  box(0, 0.16, WAIST - 0.03, 0.04, 0.13, 0.1, 'black', [1, 0.8]),
  tube(0, 0.08, WAIST + 0.03, 0.016, 0.12, 'iron', 'Y', 6),
  box(0, -0.06, WAIST - 0.01, 0.05, 0.22, 0.08, 'iron'),
  box(0, -0.29, WAIST, 0.055, 0.26, 0.06, 'black'),
  tube(0, -0.47, WAIST + 0.03, 0.022, 0.16, 'iron', 'Y', 8),
  box(0, -0.1, WAIST - 0.15, 0.032, 0.065, 0.15, 'black'),
  box(0, -0.33, WAIST - 0.08, 0.03, 0.03, 0.08, 'black'),
  box(0, -0.07, WAIST + 0.07, 0.04, 0.09, 0.055, 'black'),
  box(0, -0.117, WAIST + 0.08, 0.026, 0.006, 0.034, 'alert'),
]
export const sniperRifle: Part[] = [
  box(0, 0.16, WAIST - 0.04, 0.045, 0.24, 0.1, 'sand', [0.9, 1]),
  box(0, -0.12, WAIST - 0.02, 0.055, 0.36, 0.08, 'sand'),
  box(0, -0.34, WAIST, 0.05, 0.2, 0.05, 'black'),
  tube(0, -0.56, WAIST + 0.03, 0.016, 0.36, 'black', 'Y', 6),
  tube(0, -0.76, WAIST + 0.03, 0.026, 0.12, 'iron', 'Y', 8),
  tube(0, -0.06, WAIST + 0.11, 0.03, 0.28, 'black', 'Y', 8),
  tube(0, -0.205, WAIST + 0.11, 0.034, 0.02, 'glass', 'Y', 8),
  box(0, -0.1, WAIST - 0.1, 0.035, 0.08, 0.08, 'black'),
]
