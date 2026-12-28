import { box, type Color, palette, shift } from './kit.ts'
import type { Part, Vec3 } from './mesh.ts'
import { limb, loft } from './organic.ts'
import { WAIST } from './person.ts'

// The wrist of `person.ts`.
const WRIST = 0.82

// One ring of a shell, open at the front by `open` degrees on each side.
export type Row = readonly [z: number, rx: number, ry: number, open: number, y?: number]

const at = ([z, rx, ry, , y = 0]: Row, degrees: number): Vec3 => {
  const angle = (degrees * Math.PI) / 180
  return [rx * Math.sin(angle), y - ry * Math.cos(angle), z]
}

// A helmet or a hood around the head; a band of it, such as a visor, when every row stays open at the back.
export const shell = (rows: readonly Row[], color: Color, segments = 14): Part => ({
  color: palette.index(color),
  smooth: segments > 9,
  vertices: rows.flatMap((row) => Array.from({ length: segments + 1 }, (_, i) => at(row, row[3] + ((360 - 2 * row[3]) * i) / segments))),
  faces: rows.slice(1).flatMap((_, k) =>
    Array.from({ length: segments }, (_, i) => {
      const first = k * (segments + 1) + i
      return [first, first + 1, first + segments + 2, first + segments + 1]
    }),
  ),
})

export const visor = (rows: readonly (readonly [z: number, rx: number, ry: number, half: number])[], color: Color, segments = 6): Part => ({
  color: palette.index(color),
  vertices: rows.flatMap(([z, rx, ry, half]) =>
    Array.from({ length: segments + 1 }, (_, i) => at([z, rx, ry, 0], -half + (2 * half * i) / segments)),
  ),
  faces: rows.slice(1).flatMap((_, k) =>
    Array.from({ length: segments }, (_, i) => {
      const first = k * (segments + 1) + i
      return [first, first + 1, first + segments + 2, first + segments + 1]
    }),
  ),
})

// The frame of an opening, from one side of the chin to the other over the brow.
export const rim = (rows: readonly Row[], color: Color, thick = 0.014): Part => {
  const open = rows.filter((row) => row[3] > 0)
  const side = (sign: 1 | -1) =>
    open.map((row) => {
      const [x, y, z] = at(row, sign * row[3])
      return [x, y, z, thick] as const
    })
  return limb([...side(1), ...side(-1).reverse()], color, 5)
}

// The ring a helmet locks on, which tells a suit.
export const collar = (color: Color, edge: Color, wide = 1) => [
  loft(
    [
      [1.37, 0.155 * wide, 0.125 * wide],
      [1.425, 0.14 * wide, 0.12 * wide],
    ],
    color,
    12,
  ),
  loft(
    [
      [1.425, 0.147 * wide, 0.127 * wide],
      [1.452, 0.128 * wide, 0.11 * wide],
    ],
    edge,
    12,
  ),
]

// Hats are drawn 5 cm above where they are given.
export const worn = (parts: readonly Part[]) => shift(parts, 0, 0, -0.05)

export const redrawn = (parts: readonly Part[], name: string, drawing: readonly Part[]): Part[] => {
  const node = parts.find((part) => part.node?.name === name)?.node
  if (!node) return [...parts]
  return [...parts.filter((part) => part.node?.name !== name), ...drawing.map((part) => ({ ...part, node }))]
}

export const added = (parts: readonly Part[], name: string, extra: readonly Part[]): Part[] => {
  const node = parts.find((part) => part.node?.name === name)!.node
  return [...parts, ...extra.map((part) => ({ ...part, node }))]
}

// Held in the right hand, the barrel to the front once the arm is raised.
export const coilPistol = [
  box(-0.222, -0.05, WRIST - 0.2, 0.035, 0.055, 0.12, 'black'),
  box(-0.222, -0.02, WRIST - 0.25, 0.055, 0.17, 0.065, 'iron'),
  box(-0.222, -0.02, WRIST - 0.262, 0.024, 0.14, 0.012, 'screen'),
]

export const pulseCarbine: Part[] = [
  box(0, 0.17, WAIST - 0.035, 0.055, 0.12, 0.11, 'iron', [1, 0.8]),
  box(0, -0.06, WAIST - 0.02, 0.07, 0.34, 0.095, 'black'),
  box(0, -0.34, WAIST - 0.01, 0.085, 0.24, 0.08, 'iron'),
  box(0, -0.34, WAIST + 0.07, 0.03, 0.2, 0.018, 'lamp'),
  box(0, -0.52, WAIST + 0.01, 0.04, 0.12, 0.04, 'black'),
  box(0, -0.11, WAIST - 0.15, 0.04, 0.08, 0.13, 'iron'),
  box(0, -0.07, WAIST + 0.075, 0.03, 0.12, 0.035, 'black'),
]

// Two rails and the coils around them, longer than any rifle.
export const railgun: Part[] = [
  box(0, 0.18, WAIST - 0.045, 0.055, 0.18, 0.12, 'olive_dark', [1, 0.8]),
  box(0, -0.05, WAIST - 0.025, 0.07, 0.3, 0.1, 'iron'),
  box(0, -0.53, WAIST - 0.012, 0.03, 0.72, 0.024, 'steel'),
  box(0, -0.53, WAIST + 0.058, 0.03, 0.72, 0.024, 'steel'),
  ...[-0.28, -0.46, -0.64].flatMap((y) => [
    box(0, y, WAIST - 0.035, 0.085, 0.065, 0.14, 'olive'),
    box(0, y, WAIST + 0.105, 0.05, 0.035, 0.012, 'screen'),
  ]),
  box(0, -0.9, WAIST - 0.02, 0.06, 0.04, 0.11, 'black'),
  box(0, -0.1, WAIST - 0.13, 0.04, 0.08, 0.1, 'black'),
  box(0, -0.05, WAIST + 0.085, 0.04, 0.16, 0.05, 'black'),
  box(0, -0.133, WAIST + 0.093, 0.028, 0.008, 0.032, 'screen'),
]
