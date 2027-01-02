import { box as boxPart, lathe as lathePart, move, type Part, prism, rotate, type Vec3 } from './mesh.ts'
import { Palette } from './palette.ts'

// One unit is one cell, about a metre. Z is up and the front is on -Y; each model is centred on its footprint and stands on z = 0.
export const palette = new Palette([
  ['wood', '#a8743f', 0, 0.9],
  ['wood_dark', '#6b4527', 0, 0.9],
  ['wood_light', '#c99e62', 0, 0.9],
  ['red', '#b23a32', 0, 0.9],
  ['green', '#3f7350', 0, 0.9],
  ['blue', '#3d62a0', 0, 0.9],
  ['cream', '#e6dcc2', 0, 0.9],
  ['white', '#f1f1ec', 0, 0.8],
  ['black', '#26262b', 0, 0.8],
  ['gold', '#dcb044', 0.1, 0.6],
  ['copper', '#bf7446', 0.1, 0.6],
  ['steel', '#a9b1bb', 0.1, 0.6],
  ['iron', '#62666f', 0.1, 0.7],
  ['stone', '#b4aea1', 0, 1],
  ['stone_dark', '#827d72', 0, 1],
  ['leaf', '#5b8f45', 0, 1],
  ['leaf_dark', '#3d6b3a', 0, 1],
  ['olive', '#6a7044', 0, 0.9],
  ['olive_dark', '#474c30', 0, 0.9],
  ['khaki', '#a69a70', 0, 0.9],
  ['field_grey', '#6d7770', 0, 0.9],
  ['navy', '#2c3b55', 0, 0.9],
  ['orange', '#d97c33', 0, 0.9],
  ['yellow', '#e0bb3c', 0, 0.9],
  ['sand', '#cdb583', 0, 1],
  ['snow', '#eef3f6', 0, 1],
  ['glass', '#9fc6d6', 0.1, 0.3],
  ['tyre', '#202024', 0, 1],
  ['skin', '#e0b48c', 0, 0.9],
  ['eye', '#ece8e0', 0, 0.6],
  ['lip', '#b0705f', 0, 0.9],
  ['skin_shade', '#cd9a72', 0, 0.9],
  ['stubble', '#a67e5e', 0, 1],
  ['mouth', '#57302a', 0, 0.9],
  ['paint', '#4d4c37', 0, 1],
  ['hair', '#3d2c23', 0, 0.9],
  ['charcoal', '#383a42', 0, 0.9],
  ['lamp', '#ffe2a0', 0, 0.6, 1],
  ['screen', '#7fe0b0', 0, 0.5, 0.9],
  ['alert', '#ff5a40', 0, 0.5, 0.9],
  ['pane', '#3b474d', 0.3, 0.25],
])

export type Color = Parameters<typeof palette.index>[0]
type Profile = readonly (readonly [number, number])[]

export const box = (x: number, y: number, z: number, sx: number, sy: number, sz: number, color: Color, taper?: readonly [number, number]) =>
  boxPart([sx, sy, sz], [x, y, z], palette.index(color), taper)

export const cyl = (x: number, y: number, z: number, r: number, h: number, color: Color, sides = 10, top?: number) =>
  prism(sides, r, h, [x, y, z], palette.index(color), top)

// A cylinder flattened front to back.
export const oval = (x: number, y: number, z: number, rx: number, ry: number, h: number, color: Color, top = 1, sides = 10): Part => {
  const part = prism(sides, rx, h, [0, 0, 0], palette.index(color), rx * top)
  return { ...part, vertices: part.vertices.map(([px, py, pz]) => [x + px, y + (py * ry) / rx, z + pz]) }
}

export const ball = (x: number, y: number, z: number, r: number, color: Color, sides = 8) =>
  lathe(
    [-90, -45, 0, 45, 90].map((degrees) => {
      const angle = (degrees * Math.PI) / 180
      return [r * Math.cos(angle), r * Math.sin(angle)] as const
    }),
    sides,
    color,
    x,
    y,
    z,
  )

export const lathe = (profile: Profile, segments: number, color: Color, x = 0, y = 0, z = 0) =>
  lathePart(profile, segments, [x, y, z], palette.index(color))

// A cylinder lying along X or Y, centred on (x, y, z).
export const tube = (x: number, y: number, z: number, r: number, length: number, color: Color, along: 'X' | 'Y' = 'X', sides = 10) => {
  const upright = prism(sides, r, length, [0, 0, -length / 2], palette.index(color))
  return move(rotate(upright, 90, along === 'X' ? 'Y' : 'X'), x, y, z)
}

export const corners = (w: number, d: number) => [-1, 1].flatMap((sx) => [-1, 1].map((sy) => [(sx * w) / 2, (sy * d) / 2] as const))

export const legs = (w: number, d: number, h: number, color: Color = 'wood_dark', size = 0.08) =>
  corners(w - size * 1.5, d - size * 1.5).map(([x, y]) => box(x, y, 0, size, size, h, color))

export const table = (w: number, d: number, h = 0.75, top: Color = 'wood', foot: Color = 'wood_dark'): Part[] => [
  box(0, 0, h - 0.06, w, d, 0.06, top),
  ...legs(w, d, h - 0.05, foot),
]

export const shift = (parts: readonly Part[], x: number, y: number, z = 0) => parts.map((part) => move(part, x, y, z))
export const turned = (parts: readonly Part[], degrees: number) => parts.map((part) => rotate(part, degrees, 'Z'))
export const spread = <T>(values: readonly T[], make: (value: T, index: number) => Part[] | Part) => values.flatMap(make)

// Parts the game moves around a pivot: arms and legs.
export const jointed = (name: string, pivot: Vec3, parts: readonly Part[], parent?: string): Part[] =>
  parts.map((part) => ({ ...part, node: { name, pivot, parent } }))
