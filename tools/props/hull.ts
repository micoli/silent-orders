import { type Color, palette } from './kit.ts'
import type { Part, Vec3 } from './mesh.ts'

// A cross-section at `y`, with half widths at its bottom and at its top.
export type Station = readonly [y: number, bottom: number, top: number, half: number, topHalf?: number]

const ring = ([y, bottom, top, half, topHalf = half]: Station, chamfer: number): Vec3[] => {
  const cut = Math.min(chamfer, (top - bottom) / 3)
  return [
    [cut - half, y, bottom],
    [half - cut, y, bottom],
    [half, y, bottom + cut],
    [topHalf, y, top - cut],
    [topHalf - cut, y, top],
    [cut - topHalf, y, top],
    [-topHalf, y, top - cut],
    [-half, y, bottom + cut],
  ]
}

// A chamfered body through stations ordered front to back.
export const hull = (stations: readonly Station[], color: Color, chamfer = 0.05): Part => {
  const rings = stations.map((station) => ring(station, chamfer))
  const sides = rings[0]!.length
  const last = (rings.length - 1) * sides
  const around = Array.from({ length: sides }, (_, i) => i)
  const faces = rings.slice(1).flatMap((_, k) =>
    around.map((i) => {
      const [a, b] = [k * sides, (k + 1) * sides]
      return [a + i, b + i, b + ((i + 1) % sides), a + ((i + 1) % sides)]
    }),
  )
  return {
    vertices: rings.flat(),
    faces: [...faces, around, around.map((i) => last + i).reverse()],
    color: palette.index(color),
  }
}

// A square bar between two points of a same side, such as a window pillar.
export const strut = (from: Vec3, to: Vec3, thick: number, color: Color): Part => {
  const end = ([x, y, z]: Vec3): Vec3[] => [
    [x - thick / 2, y - thick / 2, z],
    [x + thick / 2, y - thick / 2, z],
    [x + thick / 2, y + thick / 2, z],
    [x - thick / 2, y + thick / 2, z],
  ]
  return {
    vertices: [...end(from), ...end(to)],
    faces: [
      [0, 3, 2, 1],
      [4, 5, 6, 7],
      [0, 1, 5, 4],
      [1, 2, 6, 5],
      [2, 3, 7, 6],
      [3, 0, 4, 7],
    ],
    color: palette.index(color),
  }
}

// A lower body lifted over a wheel of radius `r` at `y`, which leaves its arch open.
export const lifted = (y: number, r: number, base: number, top: number, half: number): Station[] =>
  [-1, -0.87, -0.54, 0, 0.54, 0.87, 1].map((share) => {
    const reach = r + 0.07
    return [y + share * reach, Math.max(base, r + reach * Math.sqrt(1 - share ** 2)), top, half]
  })
