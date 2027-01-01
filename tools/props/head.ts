import { type Color, palette, spread } from './kit.ts'
import type { Part, Vec3 } from './mesh.ts'
import { limb } from './organic.ts'

export interface Look {
  // Width of the jaw, 1 by default.
  jaw?: number
  beard?: 'stubble' | 'full'
  mood?: 'stern' | 'smile' | 'grin'
  iris?: Color
  // Dark stripes across the cheeks.
  warPaint?: boolean
  // Over the right eye.
  eyepatch?: boolean
  cigar?: boolean
  chinStrap?: boolean
}

// Half a section of the head, from the middle of the face to the nape; `jaw` is how much it follows the width of the jaw.
type Section = readonly [z: number, jaw: number, half: readonly (readonly [x: number, y: number])[]]

const SECTIONS: readonly Section[] = [
  [1.444, 1, [[0, -0.1], [0.018, -0.097], [0.034, -0.086], [0.046, -0.05], [0.05, -0.012], [0.04, 0.032], [0, 0.046]]],
  [1.456, 1, [[0, -0.114], [0.024, -0.11], [0.044, -0.096], [0.06, -0.055], [0.066, -0.01], [0.05, 0.038], [0, 0.056]]],
  [1.478, 0.95, [[0, -0.115], [0.028, -0.11], [0.056, -0.094], [0.079, -0.05], [0.087, -0.002], [0.062, 0.05], [0, 0.07]]],
  [1.505, 0.75, [[0, -0.113], [0.032, -0.109], [0.065, -0.093], [0.088, -0.047], [0.095, 0.004], [0.07, 0.064], [0, 0.086]]],
  [1.532, 0.4, [[0, -0.111], [0.036, -0.108], [0.073, -0.094], [0.094, -0.046], [0.099, 0.008], [0.077, 0.078], [0, 0.1]]],
  [1.556, 0.15, [[0, -0.112], [0.038, -0.106], [0.078, -0.096], [0.099, -0.045], [0.103, 0.01], [0.081, 0.085], [0, 0.11]]],
  [1.577, 0, [[0, -0.113], [0.038, -0.101], [0.077, -0.091], [0.098, -0.042], [0.104, 0.012], [0.083, 0.09], [0, 0.117]]],
  [1.602, 0, [[0, -0.124], [0.041, -0.12], [0.08, -0.101], [0.099, -0.045], [0.105, 0.012], [0.085, 0.092], [0, 0.121]]],
  [1.648, 0, [[0, -0.114], [0.04, -0.11], [0.073, -0.092], [0.093, -0.042], [0.099, 0.012], [0.078, 0.086], [0, 0.113]]],
  [1.688, 0, [[0, -0.077], [0.028, -0.074], [0.05, -0.06], [0.065, -0.027], [0.07, 0.012], [0.053, 0.063], [0, 0.082]]],
  [1.702, 0, [[0, -0.028], [0.01, -0.027], [0.019, -0.02], [0.026, -0.008], [0.028, 0.01], [0.019, 0.028], [0, 0.034]]],
] // biome-ignore format: a table

// A Catmull-Rom point between each pair, so that the outline has no corner.
const rounded = (ring: readonly Vec3[]): Vec3[] =>
  ring.flatMap((b, i) => {
    const [a, c, d] = [-1, 1, 2].map((step) => ring[(i + step + ring.length) % ring.length]!) as [Vec3, Vec3, Vec3]
    const between = (axis: 0 | 1 | 2) => (9 * (b[axis] + c[axis]) - a[axis] - d[axis]) / 16
    return [b, [between(0), between(1), between(2)] as const]
  })

const ringsOf = (jaw: number) =>
  SECTIONS.map(([z, follows, half]) => {
    const scale = 1 + (jaw - 1) * follows
    const right = half.map(([x, y]): Vec3 => [x * scale, y, z])
    const left = half
      .slice(1, -1)
      .reverse()
      .map(([x, y]): Vec3 => [-x * scale, y, z])
    return rounded([...right, ...left])
  })

// A place on the head: degrees from the nose, positive on its left, then the height.
export type Place = readonly [degrees: number, z: number]
// Where a place is, a little above the skin.
export type Skin = (place: Place, lift?: number) => Vec3

const reachOf = (ring: readonly Vec3[], angle: number) => {
  const way = [Math.sin(angle), -Math.cos(angle)] as const
  const reaches = ring.flatMap(([ax, ay], i) => {
    const [bx, by] = ring[(i + 1) % ring.length]!
    const [dx, dy] = [bx - ax, by - ay]
    const across = way[0] * dy - way[1] * dx
    const along = (ax * way[1] - ay * way[0]) / across
    return along >= -1e-6 && along <= 1 + 1e-6 ? [(ax * dy - ay * dx) / across] : []
  })
  return Math.max(...reaches)
}

export const jawOf = ({ jaw }: Look, woman: boolean) => jaw ?? (woman ? 0.76 : 1)

export const skinOf = (jaw: number): Skin => {
  const rings = ringsOf(jaw)
  const top = SECTIONS.length - 1
  return ([degrees, z], lift = 0) => {
    const angle = (degrees * Math.PI) / 180
    const above = SECTIONS.findIndex(([height]) => height >= z)
    const k = above < 0 ? top : Math.max(1, above)
    const [from, to] = [SECTIONS[k - 1]![0], SECTIONS[k]![0]]
    const t = Math.min(1, Math.max(0, (z - from) / (to - from)))
    const reach = reachOf(rings[k - 1]!, angle) * (1 - t) + reachOf(rings[k]!, angle) * t + lift
    return [Math.sin(angle) * reach, -Math.cos(angle) * reach, z]
  }
}

// Closer together on the face.
const AROUND = [0, 11, 22, 33, 45, 58, 72, 88, 106, 128, 154, 180, 206, 232, 254, 272, 288, 302, 315, 327, 338, 349]

const skull = (skin: Skin, color: Color): Part => {
  const sides = AROUND.length
  return {
    color: palette.index(color),
    smooth: true,
    vertices: SECTIONS.flatMap(([z]) => AROUND.map((degrees) => skin([degrees, z]))),
    faces: [
      ...SECTIONS.slice(1).flatMap((_, k) =>
        Array.from({ length: sides }, (_, i) => {
          const next = (i + 1) % sides
          return [k * sides + i, k * sides + next, (k + 1) * sides + next, (k + 1) * sides + i]
        }),
      ),
      // No underside: its normal would darken the chin like a beard.
      Array.from({ length: sides }, (_, i) => (SECTIONS.length - 1) * sides + i),
    ],
  }
}

// How far apart the points of what is painted are, in degrees and in height.
const FINE = [12, 0.024] as const
const mixed = (a: Place, b: Place, t: number): Place => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]

// What is painted on the skin between two lines of as many points; a thick one stands out of it, with edges.
export const painted = (
  skin: Skin,
  upper: readonly Place[],
  lower: readonly Place[],
  color: Color,
  lift = 0.002,
  thick = false,
  grain: readonly [number, number] = FINE,
): Part => {
  const columns = upper.slice(1).flatMap((_, i) => {
    const steps = Math.max(1, ...[upper, lower].map((line) => Math.ceil(Math.abs(line[i + 1]![0] - line[i]![0]) / grain[0])))
    return Array.from({ length: steps }, (_, step) => [i, step / steps] as const)
  })
  const line = (points: readonly Place[]) => [...columns.map(([i, t]) => mixed(points[i]!, points[i + 1]!, t)), points.at(-1)!]
  const [top, bottom] = [line(upper), line(lower)]
  const rows = Math.max(1, ...top.map((place, i) => Math.ceil(Math.abs(place[1] - bottom[i]![1]) / grain[1])))
  const grid = Array.from({ length: rows + 1 }, (_, row) => top.map((place, i) => skin(mixed(place, bottom[i]!, row / rows), lift)))
  const edge = (places: readonly Place[]) => places.map((place) => skin(place, -0.002))
  const sheets = thick ? [edge(top), ...grid, edge(bottom)] : grid
  const wide = top.length
  const sides = thick ? [0, wide - 1].map((i) => [i, ...grid.map((_, row) => (row + 1) * wide + i), (rows + 2) * wide + i]) : []
  return {
    color: palette.index(color),
    smooth: !thick,
    vertices: sheets.flat(),
    faces: [
      ...sheets
        .slice(1)
        .flatMap((_, k) =>
          Array.from({ length: wide - 1 }, (_, i) => [k * wide + i, (k + 1) * wide + i, (k + 1) * wide + i + 1, k * wide + i + 1]),
        ),
      ...sides,
    ],
  }
}

// Places given one after the other, degrees then height.
export const along = (...numbers: number[]): Place[] =>
  Array.from({ length: numbers.length / 2 }, (_, i) => [numbers[i * 2]!, numbers[i * 2 + 1]!])
const mirrored = (places: readonly Place[], side: number) => places.map(([degrees, z]): Place => [degrees * side, z])
const BOTH = [-1, 1] as const

const nose = (color: Color, woman: boolean): Part[] => {
  const [wing, tip] = woman ? [0.015, -0.133] : [0.022, -0.14]
  const vertices: Vec3[] = [
    [-0.01, -0.114, 1.598],
    [0.01, -0.114, 1.598],
    [0, -0.123, 1.597],
    [-wing, -0.107, 1.531],
    [wing, -0.107, 1.531],
    [0, tip, 1.54],
    [0, tip + 0.01, 1.528],
  ]
  return [
    {
      color: palette.index(color),
      vertices,
      faces: [
        [0, 2, 1],
        [0, 3, 5, 2],
        [2, 5, 4, 1],
      ],
    },
    {
      color: palette.index('skin_shade'),
      vertices,
      faces: [
        [3, 6, 5],
        [6, 4, 5],
        [3, 4, 6],
      ],
    },
  ]
}

const eye = (skin: Skin, side: number, woman: boolean, iris: Color): Part[] => {
  const on = (upper: readonly Place[], lower: readonly Place[], color: Color, lift: number) =>
    painted(skin, mirrored(upper, side), mirrored(lower, side), color, lift)
  const tall = woman ? 0.0025 : 0
  const upper: Place[] = along(11, 1.571, 17, 1.58 + tall, 25, 1.581 + tall, 32, 1.575 + tall)
  const lower: Place[] = along(11, 1.57, 17, 1.567, 25, 1.566, 32, 1.573)
  const lid: Place[] = along(10, 1.573, 17, 1.585 + tall, 25, 1.586 + tall, woman ? 37 : 34, 1.577 + tall * 2)
  return [
    ...(woman ? [] : [on(along(8, 1.592, 22, 1.597, 36, 1.59), along(9, 1.562, 22, 1.558, 36, 1.566), 'skin_shade', 0.0015)]),
    on(upper, lower, 'eye', 0.003),
    on(along(18, 1.5805 + tall, 25, 1.5805 + tall), along(18.5, 1.567, 24.5, 1.567), iris, 0.004),
    on(lid, upper, 'black', 0.0045),
  ]
}

// The upper line of an eyebrow, then the lower one.
const BROWS = {
  woman: [along(9, 1.599, 26, 1.611, 38, 1.6), along(9, 1.594, 26, 1.605, 38, 1.599)],
  calm: [along(8, 1.606, 27, 1.612, 38, 1.603), along(8, 1.596, 27, 1.601, 38, 1.599)],
  frown: [along(6, 1.598, 27, 1.612, 38, 1.604), along(7, 1.586, 27, 1.599, 38, 1.6)],
} as const

const brow = (skin: Skin, side: number, woman: boolean, mood: Look['mood'], color: Color): Part => {
  const [upper, lower] = BROWS[woman ? 'woman' : mood === 'stern' || mood === 'grin' ? 'frown' : 'calm']
  return painted(skin, mirrored(upper, side), mirrored(lower, side), color, woman ? 0.005 : 0.009, true)
}

const mouth = (skin: Skin, woman: boolean, mood: Look['mood']): Part[] => {
  if (mood === 'grin')
    return [
      painted(skin, along(-20, 1.512, 0, 1.51, 20, 1.516), along(-20, 1.508, 0, 1.49, 20, 1.511), 'mouth', 0.003),
      painted(skin, along(-17, 1.509, 0, 1.507, 17, 1.512), along(-17, 1.507, 0, 1.495, 17, 1.509), 'white', 0.0045),
      painted(skin, along(-12, 1.492, 0, 1.488, 12, 1.493), along(-8, 1.486, 0, 1.483, 8, 1.486), 'lip', 0.004),
    ]
  const corner = mood === 'smile' ? 1.508 : woman ? 1.505 : mood === 'stern' ? 1.499 : 1.503
  const wide = woman ? 13 : 15
  const lips = woman ? 'red' : 'lip'
  const end = corner + (woman ? 0.002 : 0)
  const [bow, dip] = woman ? [1.512, 1.51] : [1.508, 1.507]
  return [
    painted(
      skin,
      along(-wide, corner, -4, bow, 0, dip, 4, bow, wide, end),
      along(-wide, corner, -4, 1.502, 0, 1.502, 4, 1.502, wide, end),
      lips,
      0.003,
    ),
    painted(skin, along(-wide, corner, 0, 1.503, wide, end), along(-wide, corner - 0.002, 0, 1.498, wide, end - 0.002), 'mouth', 0.0055),
    painted(skin, along(2 - wide, corner - 0.001, 0, 1.5, wide - 2, corner - 0.001), along(-6, 1.492, 0, 1.491, 6, 1.492), lips, 0.004),
    ...(woman ? [] : [painted(skin, along(-8, 1.489, 0, 1.488, 8, 1.489), along(-5, 1.483, 0, 1.482, 5, 1.483), 'skin_shade')]),
  ]
}

const beardOf = (skin: Skin, beard: Look['beard'], hair: Color): Part[] => {
  if (!beard) return []
  const color = beard === 'full' ? hair : 'stubble'
  const lift = beard === 'full' ? 0.005 : 0.003
  return [
    painted(
      skin,
      along(-84, 1.56, -60, 1.525, -34, 1.508, -20, 1.497, 0, 1.487, 20, 1.497, 34, 1.508, 60, 1.525, 84, 1.56),
      along(-84, 1.49, -60, 1.46, -34, 1.447, -20, 1.446, 0, 1.446, 20, 1.446, 34, 1.447, 60, 1.46, 84, 1.49),
      color,
      lift,
    ),
    painted(
      skin,
      along(-32, 1.509, -16, 1.521, 0, 1.521, 16, 1.521, 32, 1.509),
      along(-22, 1.494, -16, 1.508, 0, 1.511, 16, 1.508, 22, 1.494),
      color,
      lift,
    ),
  ]
}

export const moustache = (skin: Skin, hair: Color) =>
  painted(
    skin,
    along(-20, 1.508, -7, 1.522, 0, 1.52, 7, 1.522, 20, 1.508),
    along(-21, 1.501, -7, 1.509, 0, 1.511, 7, 1.509, 21, 1.501),
    hair,
    0.009,
    true,
  )

const hollowCheeks = (skin: Skin) =>
  spread(BOTH, (side) =>
    painted(
      skin,
      mirrored(along(28, 1.526, 52, 1.546, 84, 1.566), side),
      mirrored(along(28, 1.524, 54, 1.503, 84, 1.55), side),
      'skin_shade',
      0.0012,
    ),
  )

const warPaint = (skin: Skin) => [
  painted(skin, along(-20, 1.64, -2, 1.642), along(-34, 1.612, -16, 1.612), 'paint', 0.0035),
  painted(skin, along(14, 1.64, 36, 1.64), along(8, 1.613, 24, 1.612), 'paint', 0.0035),
  ...spread(BOTH, (side) => [
    painted(
      skin,
      mirrored(along(12, 1.564, 34, 1.566, 62, 1.575), side),
      mirrored(along(17, 1.55, 34, 1.546, 62, 1.55), side),
      'paint',
      0.0035,
    ),
    painted(skin, mirrored(along(26, 1.534, 62, 1.536), side), mirrored(along(34, 1.508, 54, 1.512), side), 'paint', 0.0035),
  ]),
  painted(skin, along(-16, 1.478, 6, 1.48), along(-10, 1.456, 14, 1.458), 'paint', 0.0035),
]

const eyepatch = (skin: Skin) => [
  painted(
    skin,
    along(-37, 1.584, -31, 1.598, -13, 1.598, -8, 1.586),
    along(-37, 1.574, -28, 1.553, -17, 1.553, -8, 1.574),
    'black',
    0.012,
    true,
  ),
  painted(skin, along(-12, 1.599, 0, 1.615, 45, 1.65), along(-12, 1.592, 0, 1.608, 45, 1.643), 'black', 0.01, true),
  painted(skin, along(-90, 1.604, -34, 1.59), along(-90, 1.597, -34, 1.583), 'black', 0.006, true),
]

const chinStrap = (skin: Skin) =>
  spread(BOTH, (side) =>
    painted(
      skin,
      mirrored(along(72, 1.61, 68, 1.54, 52, 1.49, 0, 1.456), side),
      mirrored(along(84, 1.61, 80, 1.53, 58, 1.475, 0, 1.444), side),
      'olive_dark',
      0.005,
    ),
  )

const cigar = () => [
  limb(
    [
      [0.03, -0.112, 1.501, 0.01],
      [0.072, -0.172, 1.494, 0.011],
    ],
    'wood',
    7,
  ),
  limb(
    [
      [0.07, -0.169, 1.494, 0.0115],
      [0.082, -0.186, 1.492, 0.0105],
    ],
    'stone_dark',
    7,
  ),
]

export const face = (skin: Skin, color: Color, hair: Color, woman: boolean, look: Look): Part[] => [
  skull(skin, color),
  ...nose(color, woman),
  ...BOTH.flatMap((side) => (look.eyepatch && side < 0 ? [] : eye(skin, side, woman, look.iris ?? 'wood_dark'))),
  ...BOTH.map((side) => brow(skin, side, woman, look.mood, hair)),
  ...(woman || look.beard ? [] : hollowCheeks(skin)),
  ...beardOf(skin, look.beard, hair),
  ...mouth(skin, woman, look.mood),
  ...(look.warPaint ? warPaint(skin) : []),
  ...(look.eyepatch ? eyepatch(skin) : []),
  ...(look.chinStrap ? chinStrap(skin) : []),
  ...(look.cigar ? cigar() : []),
]
