import type { Place, Skin } from './head.ts'
import { type Color, palette, spread } from './kit.ts'
import type { Part, Vec3 } from './mesh.ts'
import { limb, loft } from './organic.ts'

export type Hairdo = 'short' | 'spiky' | 'wet' | 'shaggy' | 'bob' | 'long'

// The lowest hair at so many degrees from the nose, the same on both sides.
type Hairline = readonly Place[]
const SHORT: Hairline = [[0, 1.642], [30, 1.645], [48, 1.622], [60, 1.6], [66, 1.556], [78, 1.55], [88, 1.604], [108, 1.604], [122, 1.53], [150, 1.49], [180, 1.485]] // biome-ignore format: a line
const PARTED: Hairline = [[0, 1.642], [40, 1.63], [58, 1.58], [75, 1.54], [180, 1.49]] // biome-ignore format: a line

const STEPS = 18
const CROWN = 1.702

const lowest = (line: Hairline, degrees: number) => {
  const away = Math.abs(degrees)
  const next = Math.max(
    1,
    line.findIndex(([at]) => at >= away),
  )
  const [[from, a], [to, b]] = [line[next - 1]!, line[next]!]
  return a + ((b - a) * (away - from)) / (to - from)
}

// How far up between the hairline and the crown, then how thick there.
const LAYERS = [[0, -0.002], [0.02, 0.008], [0.35, 0.013], [0.65, 0.013], [0.88, 0.014]] as const // biome-ignore format: a table

const crop = (skin: Skin, color: Color, line: Hairline, height: number): Part => {
  const rings = LAYERS.map(([up, lift]) =>
    Array.from({ length: STEPS }, (_, i): Vec3 => {
      const degrees = (360 * i) / STEPS - 180
      const from = lowest(line, degrees)
      const [x, y, z] = skin([degrees, from + (CROWN - from) * up], lift)
      return [x, y, z + height * up * up]
    }),
  )
  const pole = rings.length * STEPS
  return {
    color: palette.index(color),
    vertices: [...rings.flat(), [0, 0.005, CROWN + height]],
    faces: [
      ...rings.slice(1).flatMap((_, k) =>
        Array.from({ length: STEPS }, (_, i) => {
          const next = (i + 1) % STEPS
          return [k * STEPS + i, k * STEPS + next, (k + 1) * STEPS + next, (k + 1) * STEPS + i]
        }),
      ),
      ...Array.from({ length: STEPS }, (_, i) => [pole - STEPS + i, pole - STEPS + ((i + 1) % STEPS), pole]),
    ],
  }
}

// A tapering strand from a place to another.
const lock = (from: Vec3, to: Vec3, radius: number, color: Color): Part => ({
  ...limb([[...from, radius], [...to, 0.002]], color, 4), // biome-ignore format: a line
  smooth: false,
})

const spikes = (color: Color) =>
  (
    [
      [-0.055, -0.07, -0.085, -0.115, 1.7],
      [-0.022, -0.08, -0.03, -0.138, 1.728],
      [0.018, -0.08, 0.025, -0.135, 1.742],
      [0.055, -0.065, 0.082, -0.108, 1.722],
      [-0.045, -0.02, -0.075, -0.05, 1.738],
      [0, -0.02, 0.012, -0.065, 1.762],
      [0.045, -0.01, 0.08, -0.03, 1.742],
      [-0.02, 0.04, -0.03, 0.04, 1.752],
      [0.03, 0.045, 0.055, 0.05, 1.742],
    ] as const
  ).map(([x, y, tipX, tipY, tipZ]) => lock([x, y, 1.66], [tipX, tipY, tipZ], 0.042, color))

const fringe = (skin: Skin, color: Color) =>
  (
    [
      [-44, -52, 1.606],
      [-27, -36, 1.616],
      [-10, -20, 1.604],
      [6, -4, 1.622],
      [22, 12, 1.609],
      [38, 34, 1.617],
      [50, 56, 1.6],
    ] as const
  ).map(([from, to, z]) => lock(skin([from, 1.66], 0.004), skin([to, z], 0.008), 0.021, color))

const tails = (skin: Skin, color: Color) =>
  spread([-1, 1], (side) =>
    (
      [
        [62, 64, 1.51],
        [78, 74, 1.49],
        [108, 102, 1.465],
        [140, 134, 1.445],
      ] as const
    ).map(([from, to, z]) => lock(skin([side * from, 1.62], 0.004), skin([side * to, z], 0.02), 0.022, color)),
  )

// Down to the jaw, longer at the front, with a lock across the forehead.
const bob = (skin: Skin, color: Color) => {
  const angles = [44, 58, 74, 92, 112, 136, 160, 180, 200, 224, 248, 268, 286, 302, 316]
  const rows = [
    [1.7, 0.05, 0],
    [1.66, 0.115, 0],
    [1.6, 0.132, 0],
    [1.53, 0.14, 0.006],
    [1.47, 0.128, 0.012],
  ] as const
  const sheet: Part = {
    color: palette.index(color),
    vertices: rows.flatMap(([z, reach, ahead], row) =>
      angles.map((degrees, i): Vec3 => {
        const angle = (degrees * Math.PI) / 180
        const front = Math.abs(180 - degrees) / 136
        const ragged = row === rows.length - 1 ? (i % 2 ? 0.014 : 0) - 0.022 * front ** 3 : 0
        return [Math.sin(angle) * reach * 0.96, -Math.cos(angle) * reach + 0.006 - ahead * front, z + ragged]
      }),
    ),
    faces: rows.slice(1).flatMap((_, k) =>
      angles.slice(1).map((_, i) => {
        const at = k * angles.length + i
        return [at, at + 1, at + angles.length + 1, at + angles.length]
      }),
    ),
  }
  return [
    sheet,
    ...[
      [-14, 32, 1.6],
      [-18, -48, 1.572],
      [-8, 50, 1.566],
    ].map(
      (
        [from, to, z], // biome-ignore format: a table
      ) => lock(skin([from!, 1.662], 0.004), skin([to!, z!], 0.012), 0.03, color),
    ),
  ]
}

const long = (color: Color) => [
  loft(
    [
      [1.34, 0.07, 0.03, 0, 0.09],
      [1.4, 0.125, 0.065, 0, 0.07],
      [1.52, 0.13, 0.085, 0, 0.055],
      [1.63, 0.115, 0.08, 0, 0.04],
    ],
    color,
  ),
  ...spread([-1, 1], (side) =>
    loft(
      [
        [1.4, 0.014, 0.03, side * 0.11, -0.02],
        [1.47, 0.028, 0.058, side * 0.118, -0.02],
        [1.6, 0.022, 0.05, side * 0.11, -0.015],
      ],
      color,
      8,
    ),
  ),
]

export const hairOf = (skin: Skin, color: Color, hairdo: Hairdo): Part[] => {
  if (hairdo === 'long') return [crop(skin, color, PARTED, 0.01), ...long(color)]
  if (hairdo === 'bob') return [crop(skin, color, PARTED, 0.01), ...bob(skin, color)]
  const cropped = crop(skin, color, SHORT, 0.014)
  if (hairdo === 'spiky') return [cropped, ...spikes(color)]
  if (hairdo === 'wet') return [cropped, ...fringe(skin, color)]
  if (hairdo === 'shaggy') return [cropped, ...tails(skin, color)]
  return [cropped]
}
