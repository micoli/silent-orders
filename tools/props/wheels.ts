import { box, type Color, spread, tube } from './kit.ts'

export const wheels = (x: number, ys: number[], r = 0.36, w = 0.24) =>
  spread([-x, x], (side) => ys.map((y) => tube(side, y, r, r, w, 'tyre', 'X', 12)))
export const lights = (x: number, y: number, z: number) => [
  ...spread([-x, x], (side) => box(side, y, z, 0.2, 0.05, 0.14, 'lamp')),
  ...spread([-x, x], (side) => box(side, -y, z, 0.2, 0.05, 0.1, 'red')),
]
// Round headlamps, behind the front at -y.
export const roundLights = (x: number, y: number, z: number, r = 0.12) => [
  ...spread([-x, x], (side) => [tube(side, y, z, r, 0.06, 'lamp', 'Y', 10), box(side, -y, z - 0.06, 0.18, 0.05, 0.12, 'red')]),
]
// One line of light across the front and the back.
export const lightBars = (width: number, y: number, z: number) => [
  box(0, y, z, width, 0.05, 0.06, 'lamp'),
  box(0, -y, z, width, 0.05, 0.06, 'red'),
]
// Tyres with a dished rim and a hub cap.
export const roadWheels = (x: number, ys: readonly number[], r: number, w: number, rim: Color = 'iron') =>
  spread([-1, 1], (side) =>
    ys.flatMap((y) => {
      const face = x + w / 2
      return [
        tube(side * x, y, r, r, w, 'tyre', 'X', 12),
        tube(side * (face + 0.005), y, r, r * 0.6, 0.02, rim, 'X', 10),
        tube(side * (face + 0.02), y, r, r * 0.24, 0.03, 'steel', 'X', 8),
      ]
    }),
  )
