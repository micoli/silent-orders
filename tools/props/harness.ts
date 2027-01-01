import { along, type Place, painted, type Skin } from './head.ts'
import { box, type Color, cyl, palette, spread } from './kit.ts'
import type { Part, Vec3 } from './mesh.ts'
import { limb, loft } from './organic.ts'
import { chest } from './trunk.ts'

// What is worn over a coat, following the chest.

const COARSE = [20, 0.1] as const
const panel = (upper: readonly Place[], lower: readonly Place[], color: Color, lift: number, on: Skin = chest) =>
  painted(on, upper, lower, color, lift, true, COARSE)

// A flat strap between two places.
export const strap = (from: Place, to: Place, color: Color, wide = 0.034, lift = 0.014) => {
  const line = (shift: number) => along(from[0], from[1] + shift, to[0], to[1] + shift)
  return panel(line(wide / 2), line(-wide / 2), color, lift)
}

const OVER = [[-0.132, 1.265], [-0.12, 1.335], [-0.092, 1.387], [-0.05, 1.42], [0, 1.441], [0.052, 1.42], [0.088, 1.385], [0.128, 1.24]] as const // biome-ignore format: a table
// Over one shoulder, from the chest to the back.
export const shoulderStrap = (side: number, color: Color, wide = 0.042): Part => ({
  color: palette.index(color),
  vertices: OVER.flatMap(([y, z]): Vec3[] => [
    [side * (0.138 - wide / 2), y, z + 0.003],
    [side * (0.138 + wide / 2), y * 0.97, z - 0.006],
  ]),
  faces: OVER.slice(1).map((_, i) => [i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2]),
})
export const webbing = (color: Color, down = 0.93) =>
  spread([-1, 1], (side) => [
    shoulderStrap(side, color),
    panel(along(side * 37, 1.275, side * 53, 1.275), along(side * 37, down, side * 53, down), color, 0.01),
    panel(along(side * 127, 1.275, side * 143, 1.275), along(side * 127, down, side * 143, down), color, 0.01),
  ])

// A pouch and its flap, its back against the chest.
export const pouch = (degrees: number, z: number, color: Color, flap: Color = color, tall = 0.11, lift = 0.02): Part[] => {
  const [x, y] = chest([degrees, z + tall / 2], lift)
  return [
    box(x, y, z, 0.076, 0.05, tall, color, [0.95, 0.9]),
    box(x, y - 0.003, z + tall * 0.66, 0.082, 0.054, tall * 0.38, flap, [0.97, 0.86]),
  ]
}
export const chestPockets = (color: Color) =>
  spread([-1, 1], (side) => [
    panel(along(side * 15, 1.25, side * 40, 1.25), along(side * 15, 1.16, side * 40, 1.16), color, 0.008),
    panel(along(side * 14, 1.262, side * 41, 1.262), along(side * 14, 1.232, side * 41, 1.232), color, 0.014),
  ])

const sheets = (color: Color, lift: number) => [
  panel(along(-66, 1.16, -54, 1.27, -32, 1.3, 32, 1.3, 54, 1.27, 66, 1.16), along(-66, 1, -54, 0.99, -32, 0.99, 32, 0.99, 54, 0.99, 66, 1), color, lift), // biome-ignore format: a line
  panel(along(114, 1.19, 150, 1.32, 210, 1.32, 246, 1.19), along(114, 1, 150, 1, 210, 1, 246, 1), color, lift),
]
// Straps, a front and a back, closed on the sides.
export const vest = (color: Color, edge: Color) => [
  ...sheets(color, 0.018),
  ...spread([-1, 1], (side) => [
    shoulderStrap(side, color, 0.056),
    panel(along(side * 62, 1.13, side * 118, 1.13), along(side * 62, 1.03, side * 118, 1.03), edge, 0.014),
  ]),
  strap([-36, 1.135], [36, 1.135], edge, 0.018, 0.021),
]
export const plateCarrier = (color: Color, dark: Color) => [
  ...vest(color, dark),
  ...spread([-33, 0, 33], (degrees) => pouch(degrees, 0.985, dark)),
]
export const chestRig = (color: Color) => [
  ...spread([-1, 1], (side) => shoulderStrap(side, color)),
  ...spread([-41, 41], (degrees) => strap([degrees - 9, 1.2], [degrees + 9, 1.2], color, 0.16, 0.01)),
  strap([-75, 1.03], [75, 1.03], color, 0.05, 0.01),
  ...spread([-38, -13, 13, 38], (degrees) => pouch(degrees, 0.985, color, color, 0.13, 0.014)),
]

export const grenade = (degrees: number, z: number): Part[] => {
  const [x, y] = chest([degrees, z], 0.045)
  return [
    { ...loft([[z - 0.034, 0.014, 0.014, x, y], [z - 0.016, 0.027, 0.027, x, y], [z + 0.012, 0.027, 0.027, x, y], [z + 0.028, 0.013, 0.013, x, y]], 'leaf_dark', 7), smooth: false }, // biome-ignore format: a line
    box(x, y, z + 0.027, 0.018, 0.018, 0.018, 'iron'),
    box(x + 0.014, y - 0.01, z - 0.004, 0.007, 0.03, 0.046, 'steel'),
  ]
}
export const pliers = (degrees: number, z: number): Part[] => {
  const [x, y] = chest([degrees, z], 0.03)
  return [
    ...spread([-1, 1], (side) => [
      limb([[x + side * 0.004, y, z + 0.006, 0.008], [x + side * 0.022, y, z - 0.05, 0.009]], 'red', 4), // biome-ignore format: a line
      limb([[x - side * 0.002, y, z, 0.01], [x + side * 0.015, y, z + 0.028, 0.011], [x + side * 0.004, y, z + 0.055, 0.004]], 'steel', 4), // biome-ignore format: a line
    ]),
    box(x, y - 0.01, z - 0.005, 0.014, 0.012, 0.014, 'iron'),
  ]
}
// Strapped with its handle down.
export const strappedKnife = (degrees: number, z: number, grip: Color = 'black'): Part[] => {
  const [x, y] = chest([degrees, z], 0.024)
  return [
    box(x, y, z + 0.006, 0.03, 0.014, 0.1, 'steel', [0.15, 0.5]),
    box(x, y, z - 0.004, 0.05, 0.022, 0.012, 'iron'),
    box(x, y, z - 0.07, 0.022, 0.022, 0.068, grip, [0.85, 1]),
  ]
}
export const radio = (degrees: number, z: number, screen: Color = 'screen'): Part[] => {
  const [x, y] = chest([degrees, z + 0.04], 0.03)
  return [
    box(x, y, z, 0.058, 0.034, 0.092, 'charcoal'),
    box(x, y - 0.019, z + 0.052, 0.04, 0.006, 0.026, screen),
    ...spread([-0.012, 0.012], (out) => box(x + out, y - 0.019, z + 0.022, 0.014, 0.006, 0.014, out < 0 ? 'stone' : 'red')),
    cyl(x + 0.02, y + 0.004, z + 0.092, 0.005, 0.11, 'black', 5),
  ]
}
// A belt of cartridges from the right shoulder to the left hip.
export const bandolier = (color: Color = 'wood_dark') => {
  const [from, to] = [[-44, 1.285], [34, 1.0]] as const // biome-ignore format: a line
  return [
    shoulderStrap(-1, color, 0.05),
    strap(from, to, color, 0.05, 0.01),
    ...Array.from({ length: 8 }, (_, i) => {
      const t = (i + 0.6) / 8
      const z = from[1] + (to[1] - from[1]) * t
      const [x, y] = chest([from[0] + (to[0] - from[0]) * t, z], 0.02)
      return limb([[x - 0.006, y, z - 0.03, 0.009], [x + 0.004, y, z + 0.018, 0.009], [x + 0.01, y, z + 0.036, 0.003]], 'gold', 4) // biome-ignore format: a line
    }),
  ]
}
// The strap of what is carried on the back.
export const sling = (color: Color) => [
  shoulderStrap(1, color, 0.046),
  strap([44, 1.285], [-10, 1.1], color, 0.046, 0.008),
  strap([31, 1.24], [24, 1.216], 'steel', 0.056, 0.013),
]
export const buckledHarness = (color: Color) => [
  ...webbing(color),
  strap([-70, 1.15], [70, 1.15], color, 0.036, 0.014),
  box(0, chest([0, 1.15])[1] - 0.02, 1.128, 0.05, 0.018, 0.044, 'iron'),
]
export const shoulderBoards = (color: Color) =>
  spread([-1, 1], (side): Part => {
    const corner = (x: number, y: number, z: number): Vec3 => [side * x, y, z]
    return {
      color: palette.index(color),
      vertices: [
        ...[0, 0.014].flatMap((up) => [
          corner(0.1, -0.026, 1.436 + up),
          corner(0.1, 0.026, 1.436 + up),
          corner(0.222, 0.032, 1.4 + up),
          corner(0.222, -0.032, 1.4 + up),
        ]),
      ],
      faces: [[4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]], // biome-ignore format: a line
    }
  })
export const tie = (color: Color) => panel(along(-5, 1.38, 5, 1.38), along(-9, 1.05, 9, 1.05), color, 0.008)
export const buttons = (color: Color, on: Skin = chest) =>
  spread([1.05, 1.13, 1.21], (z) => box(0.02, on([0, z])[1] - 0.006, z, 0.018, 0.012, 0.018, color))
