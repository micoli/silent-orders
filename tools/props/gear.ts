import { box, type Color, cyl, oval, spread } from './kit.ts'

// Hats are drawn above 1.42, and everything else on the trunk.
export const cap = (color: Color, peak: Color = 'black') => [
  cyl(0, 0, 1.6, 0.15, 0.06, color, 10, 0.18),
  cyl(0, 0, 1.66, 0.18, 0.04, color, 10),
  box(0, -0.18, 1.6, 0.22, 0.12, 0.025, peak),
]
export const helmet = (color: Color) => [
  oval(0, 0, 1.55, 0.175, 0.19, 0.03, color, 0.92, 12),
  oval(0, 0, 1.58, 0.158, 0.17, 0.08, color, 0.92, 12),
  oval(0, 0, 1.66, 0.145, 0.156, 0.055, color, 0.5, 12),
]
export const beret = (color: Color) => [cyl(0.02, 0, 1.61, 0.15, 0.05, color, 10, 0.19), cyl(0.04, 0, 1.66, 0.19, 0.03, color, 10, 0.1)]
export const pouches = (color: Color) => [
  ...spread([-0.13, 0.13], (x) => box(x, -0.15, 0.84, 0.13, 0.07, 0.14, color)),
  box(0, 0.19, 0.88, 0.3, 0.13, 0.32, color),
]
export const ushanka = (color: Color, fur: Color) => [
  oval(0, 0, 1.57, 0.152, 0.165, 0.13, color, 0.88),
  box(0, -0.15, 1.585, 0.24, 0.05, 0.09, fur, [0.9, 1]),
  ...spread([-0.145, 0.145], (x) => box(x, 0.02, 1.44, 0.05, 0.15, 0.22, fur)),
  box(0, 0.15, 1.46, 0.24, 0.05, 0.18, fur),
  box(0, -0.18, 1.61, 0.045, 0.012, 0.045, 'red'),
]
// Cut above the ears, which a headset covers.
export const combatHelmet = (color: Color) => [
  oval(0, 0.01, 1.57, 0.15, 0.165, 0.09, color, 0.96, 12),
  oval(0, 0.01, 1.66, 0.144, 0.158, 0.05, color, 0.55, 12),
  box(0, 0.13, 1.48, 0.22, 0.05, 0.12, color),
  ...spread([-0.14, 0.14], (x) => [box(x, 0.01, 1.45, 0.05, 0.09, 0.11, 'iron'), box(x, 0.01, 1.6, 0.03, 0.18, 0.03, 'iron')]),
  box(0, -0.165, 1.6, 0.06, 0.03, 0.05, 'iron'),
]
export const nightVision = () => [
  box(0, -0.19, 1.63, 0.05, 0.06, 0.04, 'iron'),
  ...spread([-0.04, 0.04], (x) => [box(x, -0.22, 1.65, 0.055, 0.1, 0.055, 'black'), box(x, -0.273, 1.66, 0.036, 0.01, 0.036, 'screen')]),
]
export const mask = (color: Color) => oval(0, -0.005, 1.35, 0.1, 0.108, 0.115, color, 1.22)
export const shades = () => box(0, -0.125, 1.52, 0.18, 0.03, 0.045, 'black')
export const headset = () => [
  ...spread([-0.13, 0.13], (x) => box(x, 0.01, 1.46, 0.04, 0.08, 0.1, 'black')),
  box(0.09, -0.12, 1.44, 0.09, 0.02, 0.018, 'black'),
]
export const chestRig = (color: Color) => [
  box(0, -0.14, 0.98, 0.34, 0.05, 0.06, color),
  ...spread([-0.12, 0, 0.12], (x) => box(x, -0.165, 1, 0.1, 0.07, 0.2, color)),
  ...spread([-0.12, 0.12], (x) => box(x, -0.13, 1.18, 0.04, 0.05, 0.2, color)),
]
export const plateCarrier = (color: Color, pouch: Color) => [
  box(0, 0, 0.98, 0.42, 0.34, 0.3, color),
  box(0, -0.155, 1.24, 0.26, 0.05, 0.12, color),
  box(0, 0.15, 1.24, 0.28, 0.05, 0.12, color),
  ...spread([-0.13, 0, 0.13], (x) => box(x, -0.19, 0.98, 0.1, 0.06, 0.15, pouch)),
  box(0.12, -0.18, 1.2, 0.06, 0.04, 0.12, 'black'),
]
