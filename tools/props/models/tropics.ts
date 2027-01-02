import { camel, llamaOf, lying } from '../beasts.ts'
import { hull, strut } from '../hull.ts'
import { ball, box, type Color, corners, cyl, lathe, oval, palette, shift, spread, tube } from '../kit.ts'
import { move, type Part, rotate, type Vec3 } from '../mesh.ts'
import { blob, jitter, limb, loft, stone } from '../organic.ts'

const path = (stations: readonly Station[], color: Color, sides = 6) => limb(stations, color, sides)
type Station = readonly [x: number, y: number, z: number, radius: number]

// A single long leaf folded along its middle, rising from its foot and then hanging.
const blade = (from: Vec3, angle: number, length: number, width: number, rise: number, color: Color): Part => {
  const [c, s] = [Math.cos(angle), Math.sin(angle)]
  const at = (out: number, side: number, up: number): Vec3 => [from[0] + c * out - s * side, from[1] + s * out + c * side, from[2] + up]
  return {
    color: palette.index(color),
    vertices: [from, at(length * 0.45, -width / 2, rise), at(length * 0.5, 0, rise + width * 0.25), at(length * 0.45, width / 2, rise), at(length, 0, rise * 0.3)], // biome-ignore format: a leaf
    faces: [
      [0, 1, 2],
      [0, 2, 3],
      [2, 1, 4],
      [3, 2, 4],
    ],
  }
}

export const baobab = () => [
  loft([[0, 1.08, 1.08], [0.22, 0.94, 0.94], [0.9, 1.08, 1.06], [1.7, 1.02, 1], [2.6, 0.76, 0.78], [3.2, 0.62, 0.62], [3.5, 0.36, 0.36]], 'wood', 11), // biome-ignore format: a trunk
  ...spread([20, 95, 160, 235, 300], (degrees, i) => {
    const [c, s] = [Math.cos((degrees * Math.PI) / 180), Math.sin((degrees * Math.PI) / 180)]
    return path([[c * 0.72, s * 0.72, 0.75, 0.22], [c * 1.04, s * 1.04, 0.2, 0.15], [c * (1.34 + 0.08 * jitter(i)), s * 1.34, 0.02, 0.04]], 'wood', 5) // biome-ignore format: a root
  }),
  ...spread(
    [
      [0, 1.55, 4.15],
      [65, 1.25, 4.55],
      [135, 1.6, 4.05],
      [195, 1.3, 4.5],
      [260, 1.55, 4.2],
      [320, 1.2, 4.6],
    ] as const,
    ([degrees, reach, top], i) => {
      const [c, s] = [Math.cos((degrees * Math.PI) / 180), Math.sin((degrees * Math.PI) / 180)]
      const bend: Vec3 = [c * reach * 0.6, s * reach * 0.6, top - 0.5]
      const fork: Vec3 = [bend[0] + c * 0.2 - s * 0.45, bend[1] + s * 0.2 + c * 0.45, top - 0.1]
      return [
        path([[c * 0.3, s * 0.3, 2.9, 0.27], [...bend, 0.14], [c * reach, s * reach, top, 0.06]], 'wood', 6), // biome-ignore format: a branch
        path(
          [
            [...bend, 0.08],
            [...fork, 0.035],
          ],
          'wood',
          5,
        ),
        blob([c * reach, s * reach, top + 0.08], [0.55, 0.55, 0.28], i % 2 ? 'leaf' : 'olive', i + 3),
        blob(fork, [0.34, 0.34, 0.2], 'leaf_dark', i + 11),
      ]
    },
  ),
  path([[0, 0, 3.3, 0.24], [0.05, 0.1, 4.2, 0.12], [-0.1, 0.05, 4.8, 0.05]], 'wood', 6), // biome-ignore format: a branch
  blob([-0.1, 0.05, 4.85], [0.62, 0.62, 0.3], 'leaf', 21),
]
export const acacia = () => [
  path([[0, 0, 0, 0.22], [0, 0, 0.2, 0.15], [0.1, 0.03, 1, 0.13], [0.02, 0, 1.75, 0.11]], 'wood_dark', 7), // biome-ignore format: a trunk
  ...spread(
    [
      [15, 1.35, 2.85],
      [100, 1.1, 3.05],
      [175, 1.4, 2.75],
      [250, 1.15, 2.95],
      [320, 1.2, 2.7],
    ] as const,
    ([degrees, reach, top], i) => {
      const [c, s] = [Math.cos((degrees * Math.PI) / 180), Math.sin((degrees * Math.PI) / 180)]
      return [
        path([[0.03, 0, 1.6, 0.09], [c * reach * 0.45, s * reach * 0.45, 2.3, 0.06], [c * reach, s * reach, top, 0.025]], 'wood_dark', 5), // biome-ignore format: a branch
        blob([c * reach, s * reach, top + 0.06], [0.88, 0.82, 0.2], i % 2 ? 'leaf_dark' : 'olive', i + 5, 0.24),
      ]
    },
  ),
  path(
    [
      [0.02, 0, 1.7, 0.07],
      [-0.05, 0.05, 3.05, 0.025],
    ],
    'wood_dark',
    5,
  ),
  blob([-0.05, 0.05, 3.1], [1.05, 0.95, 0.22], 'leaf_dark', 31, 0.24),
]

// A thin wall of wood flaring from the foot of a trunk.
const buttress = (degrees: number, reach: number, height: number): Part =>
  rotate(
    {
      color: palette.index('wood_dark'),
      vertices: [[0.2, -0.09, 0], [reach, -0.025, 0], [0.24, -0.03, height], [0.2, 0.09, 0], [reach, 0.025, 0], [0.24, 0.03, height]], // biome-ignore format: a wedge
      faces: [
        [0, 1, 2],
        [3, 5, 4],
        [1, 4, 5, 2],
        [0, 2, 5, 3],
      ],
    },
    degrees,
    'Z',
  )
export const jungleTree = () => [
  path([[0, 0, 0, 0.34], [0, 0, 0.9, 0.29], [0.08, 0.02, 2.2, 0.25], [0, 0, 3.5, 0.2]], 'wood_dark', 9), // biome-ignore format: a trunk
  ...spread([0, 68, 140, 215, 290], (degrees, i) => buttress(degrees + 10, 0.66 - (i % 2) * 0.08, 1.15 + (i % 3) * 0.2)),
  ...spread(
    [
      [20, 1.25, 3.7],
      [140, 1.3, 3.55],
      [260, 1.15, 3.8],
    ] as const,
    ([degrees, reach, top]) => {
      const [c, s] = [Math.cos((degrees * Math.PI) / 180), Math.sin((degrees * Math.PI) / 180)]
      return path([[0.02, 0, 2.7, 0.13], [c * reach * 0.55, s * reach * 0.55, 3.4, 0.08], [c * reach, s * reach, top, 0.04]], 'wood_dark', 5) // biome-ignore format: a branch
    },
  ),
  ...spread(
    [
      [[1.05, 0.45, 3.85], [0.95, 0.9, 0.55], 'leaf_dark'],
      [[-1.05, 0.7, 3.7], [0.95, 0.85, 0.52], 'leaf_dark'],
      [[-0.25, -1.05, 3.9], [1, 0.9, 0.55], 'leaf'],
      [[0.95, -0.55, 4.25], [0.75, 0.75, 0.46], 'leaf'],
      [[-0.75, -0.15, 4.4], [0.8, 0.8, 0.5], 'leaf_dark'],
      [[0.15, 0.55, 4.55], [0.95, 0.9, 0.55], 'leaf'],
      [[0.05, 0, 4], [1.05, 1.05, 0.6], 'leaf_dark'],
    ] as const,
    ([at, radii, color], i) => blob(at, radii, color, i + 41, 0.22),
  ),
  ...spread(
    [
      [-1.15, -0.5, 1.5],
      [0.55, -1.25, 2.1],
      [1.4, 0.5, 1.8],
    ] as const,
    ([x, y, low]) => [
      path([[x * 0.9, y * 0.9, 3.7, 0.022], [x * 1.04, y, (low + 3.6) / 2, 0.022], [x, y * 1.03, low, 0.018]], 'olive', 3), // biome-ignore format: a creeper
      ...[0, 0.35, 0.75].map((up, k) => blade([x, y, low + up], k * 2.4 + x, 0.26, 0.15, 0.02, 'leaf')),
    ],
  ),
]

// A broad leaf on its stalk, whose halves droop from the midrib and split here and there.
const paddle = (from: Vec3, angle: number, length: number, width: number, lift: number, color: Color): Part[] => {
  const [c, s] = [Math.cos(angle), Math.sin(angle)]
  const spine = [0, 0.18, 0.36, 0.54, 0.72, 0.88, 1].map((t): Vec3 => {
    const out = length * t
    return [from[0] + c * out, from[1] + s * out, from[2] + length * (lift * t - 0.7 * t * t)]
  })
  const widths = [0.08, 0.75, 1, 0.62, 0.92, 0.6, 0.04]
  const vertices = spine.flatMap(([x, y, z], i): Vec3[] => {
    const half = (width / 2) * widths[i]!
    return [
      [x + s * half, y - c * half, z - half * 0.4],
      [x, y, z],
      [x - s * half, y + c * half, z - half * 0.4],
    ]
  })
  return [
    {
      color: palette.index(color),
      vertices,
      faces: Array.from({ length: spine.length - 1 }, (_, i) => i * 3).flatMap((i) => [
        [i, i + 3, i + 4, i + 1],
        [i + 1, i + 4, i + 5, i + 2],
      ]),
    },
    path(
      spine.slice(0, 6).map(([x, y, z], i) => [x, y, z + 0.008, 0.026 - i * 0.003] as const),
      'olive',
      4,
    ),
  ]
}
export const bananaTree = () => [
  path([[0, 0, 0, 0.19], [0, 0, 0.5, 0.14], [0.02, 0, 1.1, 0.12], [0.02, 0, 1.65, 0.08]], 'olive', 8), // biome-ignore format: a stem
  path(
    [
      [0, 0, 0, 0.2],
      [0.01, 0, 0.62, 0.15],
    ],
    'khaki',
    7,
  ),
  path(
    [
      [0.28, 0.2, 0, 0.08],
      [0.33, 0.24, 0.55, 0.045],
    ],
    'leaf_dark',
    6,
  ),
  ...paddle([0.33, 0.24, 0.5], 0.7, 0.6, 0.28, 1.5, 'leaf'),
  ...spread(Array.from({ length: 7 }), (_, i) =>
    paddle(
      [0.02, 0, 1.4 + (i % 3) * 0.14],
      (2 * Math.PI * i) / 7 + 0.25 * jitter(i + 4),
      1.4 + 0.15 * jitter(i + 9),
      0.56,
      0.75 + (i % 3) * 0.32,
      i % 2 ? 'leaf' : 'leaf_dark',
    ),
  ),
  ...paddle([0.02, 0, 1.6], 1.9, 0.7, 0.24, 2.1, 'leaf'),
  path([[0.06, -0.05, 1.62, 0.03], [0.24, -0.22, 1.68, 0.028], [0.34, -0.32, 1.35, 0.022], [0.36, -0.34, 0.95, 0.015]], 'olive', 5), // biome-ignore format: a stalk
  ...spread([0, 1, 2], (tier) =>
    spread([0, 1, 2, 3, 4], (i) => {
      const angle = (2 * Math.PI * i) / 5 + tier * 0.6
      const [x, y, z] = [0.35 + Math.cos(angle) * 0.09, -0.33 + Math.sin(angle) * 0.09, 1.34 - tier * 0.13]
      return path([[x - Math.cos(angle) * 0.05, y - Math.sin(angle) * 0.05, z, 0.036], [x + Math.cos(angle) * 0.03, y + Math.sin(angle) * 0.03, z + 0.03, 0.034], [x + Math.cos(angle) * 0.05, y + Math.sin(angle) * 0.05, z + 0.12, 0.012]], 'yellow', 5) // biome-ignore format: a fruit
    }),
  ),
  path([[0.36, -0.34, 0.95, 0.02], [0.36, -0.34, 0.86, 0.07], [0.36, -0.34, 0.72, 0.008]], 'red', 6), // biome-ignore format: the flower
]

// A jointed stem leaning a little, with a ridge at each knot.
const cane = (
  [x, y]: readonly [number, number],
  height: number,
  radius: number,
  [dx, dy]: readonly [number, number],
  color: Color,
  knots: number,
) =>
  path(
    [
      [x, y, 0, radius],
      ...Array.from({ length: knots }, (_, i) => {
        const t = (i + 1) / (knots + 1)
        const ring = (at: number, r: number): Station => [x + dx * at * at, y + dy * at * at, height * at, r]
        return [ring(t - 0.012, radius * 0.9), ring(t, radius * 1.3), ring(t + 0.012, radius * 0.9)]
      }).flat(),
      [x + dx, y + dy, height, radius * 0.55],
    ],
    color,
    5,
  )
export const bamboo = () =>
  spread(
    [
      [-0.6, -0.3, 3],
      [-0.3, 0.3, 3.4],
      [0, -0.1, 3.8],
      [0.3, 0.35, 3.1],
      [0.55, -0.3, 3.5],
      [0.1, -0.45, 2.7],
      [-0.65, 0.35, 2.6],
      [0.62, 0.15, 2.2],
      [-0.2, -0.35, 1.4],
    ] as const,
    ([x, y, h], i) => {
      const lean: [number, number] = [x * 0.35 + 0.08 * jitter(i), y * 0.35 + 0.08 * jitter(i + 20)]
      return [
        cane([x, y], h, 0.055, lean, (['olive', 'leaf', 'khaki'] as const)[i % 3]!, 4),
        ...[0.62, 0.81, 1].flatMap((share, k) =>
          [0, 1, 2, 3].map((n) =>
            blade(
              [x + lean[0] * share * share, y + lean[1] * share * share, h * share],
              n * 1.75 + k * 0.9 + i,
              0.5 - 0.08 * (n % 2),
              0.11,
              0.08 + 0.1 * jitter(i * 12 + k * 4 + n),
              (n + k) % 2 ? 'leaf' : 'leaf_dark',
            ),
          ),
        ),
      ]
    },
  )

// A column with ribs: every other point of its rings is drawn in.
const ribbed = (stations: readonly Station[], color: Color): Part => {
  const sides = 14
  const part = limb(stations, color, sides)
  return {
    ...part,
    smooth: false,
    vertices: part.vertices.map((vertex, i) => {
      if (i % 2 === 0) return vertex
      const [x, y, z] = stations[Math.floor(i / sides)]!
      return [x + (vertex[0] - x) * 0.76, y + (vertex[1] - y) * 0.76, z + (vertex[2] - z) * 0.76]
    }),
  }
}
export const cactus = () => [
  ribbed([[0, 0, 0, 0.17], [0, 0, 0.35, 0.21], [0, 0, 1.75, 0.19], [0, 0, 1.95, 0.13], [0, 0, 2.02, 0.04]], 'leaf_dark'), // biome-ignore format: a trunk
  ribbed([[0.1, 0, 0.75, 0.1], [0.3, 0, 0.79, 0.11], [0.38, 0, 0.93, 0.11], [0.39, 0, 1.4, 0.1], [0.39, 0, 1.52, 0.04]], 'leaf_dark'), // biome-ignore format: an arm
  ribbed([[-0.1, 0, 1.05, 0.09], [-0.27, 0, 1.09, 0.095], [-0.34, 0, 1.22, 0.095], [-0.35, 0, 1.58, 0.085], [-0.35, 0, 1.68, 0.03]], 'leaf_dark'), // biome-ignore format: an arm
  ...spread(
    [
      [0, 0, 2.01, 0.06],
      [0.39, 0, 1.51, 0.045],
      [-0.05, -0.07, 1.96, 0.04],
    ] as const,
    ([x, y, z, r]) => [cyl(x, y, z, r * 0.6, 0.05, 'cream', 6, r), cyl(x, y, z + 0.05, r * 0.4, 0.012, 'yellow', 6)],
  ),
  stone([0.26, -0.12, 0.02], [0.13, 0.11, 0.12], 'stone_dark', 2),
  stone([-0.24, 0.12, 0.02], [0.1, 0.1, 0.09], 'stone', 5),
]
const spire = (x: number, y: number, h: number, r: number, seed: number): Part => ({
  ...path(
    [0, 0.14, 0.32, 0.45, 0.62, 0.76, 0.9, 1].map((t, i) => {
      const radius = r * (1 - 0.8 * t) * (1 + 0.2 * jitter(seed * 9 + i)) + (i === 0 ? r * 0.18 : 0)
      return [x + 0.035 * jitter(seed + i), y + 0.035 * jitter(seed + i + 30), h * t, radius] as const
    }),
    'copper',
    8,
  ),
  smooth: false,
})
export const termiteMound = () => [
  spire(0, 0.02, 1.75, 0.44, 1),
  spire(-0.25, 0.14, 1.15, 0.24, 2),
  spire(0.28, -0.12, 0.9, 0.23, 3),
  spire(0.17, 0.22, 1.28, 0.19, 4),
  spire(-0.22, -0.24, 0.55, 0.2, 5),
  stone([0.4, 0.22, 0.01], [0.13, 0.13, 0.1], 'copper', 7),
  stone([-0.43, -0.05, 0.01], [0.11, 0.12, 0.09], 'copper', 8),
  stone([0.08, -0.42, 0.01], [0.1, 0.09, 0.08], 'wood', 9),
  ...spread(
    [
      [-0.06, -0.37, 0.34],
      [0.3, -0.31, 0.22],
    ] as const,
    ([x, y, z]) => ball(x, y, z, 0.045, 'wood_dark', 6),
  ),
]

// Leaves which would spill out of the footprint are held at its edge.
const held = (part: Part, x: number, y: number): Part => ({
  ...part,
  vertices: part.vertices.map(([px, py, pz]) => [Math.max(-x, Math.min(x, px)), Math.max(-y, Math.min(y, py)), pz]),
})
export const sugarCane = () => [
  box(0, 0, 0, 1.9, 1.1, 0.04, 'wood_dark', [0.95, 0.92]),
  ...spread([-0.8, -0.4, 0, 0.4, 0.8], (x, column) =>
    [-0.36, 0, 0.36].flatMap((y, row) => {
      const seed = column * 3 + row
      const at: [number, number] = [x + 0.07 * jitter(seed), y + 0.06 * jitter(seed + 20)]
      const lean: [number, number] = [0.12 * jitter(seed + 40), 0.1 * jitter(seed + 60)]
      const height = 1.9 + 0.25 * Math.abs(jitter(seed + 80))
      return [
        cane(at, height, 0.04, lean, seed % 3 ? 'khaki' : 'olive', 3),
        ...[1, 0.97, 0.86, 0.68, 0.5, 0.32].map((share, n) =>
          held(
            blade(
              [at[0] + lean[0] * share * share, at[1] + lean[1] * share * share, height * share],
              n * 2.4 + seed,
              n < 2 ? 0.45 : 0.55,
              0.14,
              n < 2 ? 0.42 : 0.24,
              (n + seed) % 2 ? 'leaf' : 'olive',
            ),
            1.06,
            0.65,
          ),
        ),
      ]
    }),
  ),
]
// A rounded bank of earth between two ends, along X or Y.
const bank = (length: number, x: number, y: number, along: 'X' | 'Y'): Part[] => {
  const parts = [
    hull([[-length / 2, 0, 0.13, 0.11, 0.06], [length / 2, 0, 0.13, 0.11, 0.06]], 'wood_dark', 0.03), // biome-ignore format: a bank
    hull([[-length / 2 + 0.03, 0.12, 0.16, 0.06, 0.04], [length / 2 - 0.03, 0.12, 0.16, 0.06, 0.04]], 'olive', 0.012), // biome-ignore format: grass
  ]
  return shift(along === 'X' ? parts.map((part) => rotate(part, 90, 'Z')) : parts, x, y)
}
export const paddy = () => [
  box(0, 0, 0.004, 3.86, 2.86, 0.014, 'pane'),
  ...spread([-1.89, 1.89], (x) => bank(3, x, 0, 'Y')),
  ...spread([-1.39, 1.39], (y) => bank(3.56, 0, y, 'X')),
  ...spread([-1.5, -0.9, -0.3, 0.3, 0.9, 1.5], (x, column) =>
    [-1, -0.5, 0, 0.5, 1].flatMap((y, row) => {
      const seed = column * 5 + row
      const at: Vec3 = [x + 0.05 * jitter(seed), y + 0.04 * jitter(seed + 40), 0.016]
      return [0, 1, 2, 3, 4].map((n) => blade(at, n * 1.26 + seed, 0.22, 0.08, 0.3 + 0.06 * jitter(seed * 5 + n), n % 2 ? 'leaf' : 'khaki'))
    }),
  ),
]

const facing = (radius: number, degrees: number, z: number): Vec3 => [
  radius * Math.cos((degrees * Math.PI) / 180),
  radius * Math.sin((degrees * Math.PI) / 180),
  z,
]
// A layer of straw, cut unevenly along its eave.
const thatch = (z: number, radius: number, height: number, color: Color, seed: number): Part => {
  const sides = 20
  const part = cyl(0, 0, z, radius, height, color, sides, radius * 0.25)
  return {
    ...part,
    vertices: part.vertices.map(([x, y, level], i) =>
      i < sides ? [x, y, level + (i % 2) * 0.09 + 0.03 * jitter(seed * 30 + i)] : [x, y, level],
    ),
  }
}
export const roundHut = () => [
  cyl(0, 0, 0, 1.47, 0.18, 'stone_dark', 14, 1.44),
  cyl(0, 0, 0.18, 1.38, 1.47, 'copper', 14, 1.36),
  cyl(0, 0, 0.18, 1.4, 0.32, 'wood', 14, 1.395),
  ...spread([13, 64, 116, 167, 244, 296, 348], (degrees) => strut(facing(1.41, degrees, 0.18), facing(1.4, degrees, 1.62), 0.08, 'wood_dark')), // biome-ignore format: posts
  thatch(1.52, 1.74, 0.75, 'khaki', 1),
  thatch(1.99, 1.34, 0.68, 'khaki', 2),
  thatch(2.41, 0.93, 0.55, 'khaki', 3),
  thatch(2.76, 0.54, 0.4, 'khaki', 4),
  cyl(0, 0, 3.08, 0.13, 0.14, 'wood_dark', 8, 0.1),
  cyl(0, 0, 3.22, 0.07, 0.16, 'khaki', 6, 0.012),
  // The doorway, its frame, its planks and its step.
  box(0, -1.37, 0.18, 0.82, 0.06, 1.24, 'tyre'),
  box(-0.01, -1.405, 0.2, 0.68, 0.03, 1.18, 'wood'),
  ...spread([-0.18, 0.15], (x) => box(x, -1.424, 0.2, 0.014, 0.008, 1.18, 'charcoal')),
  ...spread([0.42, 1.12], (z) => box(-0.01, -1.43, z, 0.64, 0.018, 0.08, 'wood_dark')),
  box(0.22, -1.44, 0.8, 0.05, 0.04, 0.12, 'iron'),
  ...spread([-0.43, 0.43], (x) => box(x, -1.41, 0.18, 0.11, 0.1, 1.26, 'wood_dark')),
  box(0, -1.41, 1.42, 1.08, 0.13, 0.12, 'wood_dark'),
  box(0, -1.55, 0, 0.9, 0.24, 0.1, 'stone'),
  ...spread([-1, 1], (side) => {
    const window = [box(0, -1.37, 0.92, 0.36, 0.06, 0.34, 'tyre'), box(0, -1.41, 0.86, 0.48, 0.09, 0.06, 'wood_dark'), box(0, -1.4, 1.26, 0.46, 0.08, 0.06, 'wood_dark'), box(0, -1.405, 0.92, 0.04, 0.03, 0.34, 'wood')] // biome-ignore format: a window
    return window.map((part) => rotate(part, side * 51.4, 'Z'))
  }),
]

// A block whose upright corners are cut.
const block = (x: number, y: number, z: number, sx: number, sy: number, sz: number, color: Color, cut = 0.07): Part => {
  const [a, b] = [sx / 2, sy / 2]
  const outline = [[-a + cut, -b], [a - cut, -b], [a, -b + cut], [a, b - cut], [a - cut, b], [-a + cut, b], [-a, b - cut], [-a, -b + cut]] // biome-ignore format: a table
  return {
    color: palette.index(color),
    vertices: [z, z + sz].flatMap((height) => outline.map(([u, v]): Vec3 => [x + u!, y + v!, height])),
    faces: [
      ...outline.map((_, i) => [i, (i + 1) % 8, 8 + ((i + 1) % 8), 8 + i]),
      outline.map((_, i) => i).reverse(),
      outline.map((_, i) => 8 + i),
    ],
  }
}
// A shuttered opening seen from the front, its middle at (x, y, z).
const casement = (x: number, y: number, z: number, w: number, h: number): Part[] => [
  box(x, y, z, w, 0.03, h, 'tyre'),
  box(x, y - 0.02, z, 0.035, 0.02, h, 'wood_dark'),
  box(x, y - 0.02, z + h * 0.48, w, 0.022, 0.035, 'wood_dark'),
  box(x, y - 0.035, z - 0.06, w + 0.14, 0.09, 0.06, 'wood'),
  box(x, y - 0.025, z + h, w + 0.16, 0.08, 0.08, 'wood_dark'),
  ...spread([-1, 1], (side) => box(x + side * (w / 2 + 0.025), y - 0.012, z, 0.05, 0.05, h, 'wood')),
]
export const adobeHouse = () => [
  block(0, 0, 0, 3.94, 3.34, 0.28, 'copper'),
  block(0, 0, 0.28, 3.82, 3.22, 2.32, 'sand', 0.12),
  block(0, 0, 2.6, 3.66, 3.06, 0.03, 'stone'),
  // The parapet, its coping and the raised corners.
  ...spread([-1.51, 1.51], (y) => [block(0, y, 2.6, 3.82, 0.2, 0.28, 'sand'), block(0, y, 2.88, 3.86, 0.25, 0.07, 'copper', 0.03)]),
  ...spread([-1.81, 1.81], (x) => [block(x, 0, 2.6, 0.2, 2.9, 0.26, 'sand'), block(x, 0, 2.86, 0.25, 2.84, 0.07, 'copper', 0.03)]),
  ...corners(3.62, 3.02).map(([x, y]) => block(x, y, 2.9, 0.34, 0.34, 0.16, 'sand', 0.1)),
  ...spread([-1.45, -0.87, -0.29, 0.29, 0.87, 1.45], (x) => [-1.67, 1.67].map((y) => tube(x, y, 2.4, 0.07, 0.16, 'wood_dark', 'Y', 7))),
  // The door under its lintel.
  box(-0.9, -1.62, 0.1, 0.9, 0.03, 1.8, 'wood_dark'),
  box(-0.9, -1.636, 0.1, 0.76, 0.02, 1.74, 'blue'),
  ...spread([-1.09, -0.9, -0.71], (x) => box(x, -1.65, 0.1, 0.014, 0.008, 1.74, 'charcoal')),
  box(-0.65, -1.665, 0.95, 0.05, 0.04, 0.14, 'iron'),
  ...spread([-1.38, -0.42], (x) => box(x, -1.64, 0.1, 0.1, 0.08, 1.8, 'wood')),
  box(-0.9, -1.64, 1.9, 1.24, 0.12, 0.13, 'wood_dark'),
  box(-0.9, -1.68, 0, 1.2, 0.08, 0.14, 'stone'),
  ...casement(0.5, -1.62, 1.1, 0.46, 0.6),
  ...casement(1.35, -1.62, 1.1, 0.46, 0.6),
  ...casement(0, -1.62, 1.15, 0.5, 0.55).map((part) => rotate(part, 180, 'Z')),
  ...[-90, 90].flatMap((degrees) => casement(0.2, -1.92, 1.15, 0.5, 0.55).map((part) => rotate(part, degrees, 'Z'))),
  // A rain spout, a bench and a crack where the plaster fell.
  box(1.05, -1.69, 2.58, 0.12, 0.22, 0.08, 'wood'),
  box(1.05, -1.69, 0.28, 0.95, 0.14, 0.1, 'stone'),
  box(-1.65, -1.611, 2.05, 0.28, 0.008, 0.2, 'copper', [0.6, 1]),
  // The roof: its hatch, the ladder standing out of it, jars and a drying mat.
  block(0.9, 0.5, 2.63, 0.8, 0.8, 0.14, 'wood', 0.03),
  box(0.9, 0.5, 2.77, 0.58, 0.58, 0.008, 'tyre'),
  ...spread([-0.18, 0.18], (x) => strut([0.9 + x, 0.35, 2.7], [0.9 + x, 0.72, 3.45], 0.05, 'wood_dark')),
  ...spread([0.35, 0.6, 0.85], (t) => box(0.9, 0.35 + 0.37 * t, 2.7 + 0.75 * t, 0.36, 0.04, 0.035, 'wood')),
  box(-0.8, -0.3, 2.63, 1.3, 0.95, 0.02, 'khaki'),
  ...spread([-1.2, -0.9, -0.6], (x) => box(x, -0.3, 2.652, 0.12, 0.8, 0.012, 'red')),
  ...spread(
    [
      [-1.35, 0.9, 0.2],
      [-0.9, 1.05, 0.15],
    ] as const,
    ([x, y, r]) => lathe([[r * 0.6, 0], [r, r], [r * 0.45, r * 2], [r * 0.6, r * 2.3]], 8, 'orange', x, y, 2.63), // biome-ignore format: a jar
  ),
]

// Four slopes from the eaves up to a ridge along X.
const hipped = (w: number, d: number, ridge: number, z: number, h: number, color: Color): Part => ({
  color: palette.index(color),
  vertices: [
    [-w / 2, -d / 2, z], [w / 2, -d / 2, z], [w / 2, d / 2, z], [-w / 2, d / 2, z],
    [-w / 2, -d / 2, z + 0.09], [w / 2, -d / 2, z + 0.09], [w / 2, d / 2, z + 0.09], [-w / 2, d / 2, z + 0.09],
    [-ridge / 2, 0, z + h], [ridge / 2, 0, z + h],
  ], // biome-ignore format: a roof
  faces: [[0, 3, 2, 1], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [4, 5, 9, 8], [6, 7, 8, 9], [5, 6, 9], [7, 4, 8]], // biome-ignore format: a roof
})
export const stiltHouse = () => [
  ...spread([-1.65, 0, 1.65], (x) => [-1.35, 0, 1.35].map((y) => cyl(x, y, 0, 0.11, 0.98, 'wood_dark', 7, 0.095))),
  ...spread([-1.35, 1.35], (y) => [-1.65, 0].flatMap((x) => [strut([x, y, 0.12], [x + 1.65, y, 0.9], 0.05, 'wood'), strut([x + 1.65, y, 0.12], [x, y, 0.9], 0.05, 'wood')])), // biome-ignore format: braces
  ...spread([-1.35, 0, 1.35], (y) => box(0, y, 0.86, 3.6, 0.12, 0.12, 'wood_dark')),
  ...spread(Array.from({ length: 12 }), (_, i) => box(-1.705 + i * 0.31, 0, 0.98, 0.295, 3.18, 0.09, i % 3 ? 'wood' : 'wood_light')),
  // The walls of woven panels between their posts.
  box(0, 0.22, 1.07, 3.1, 2.3, 1.22, 'khaki'),
  ...spread([-1.55, -0.95, -0.25, 0.4, 1.55], (x) => box(x, -0.93, 1.07, 0.09, 0.08, 1.22, 'wood_dark')),
  ...spread([-1.55, 0, 1.55], (x) => box(x, 1.37, 1.07, 0.09, 0.08, 1.22, 'wood_dark')),
  ...spread([-1.55, 1.55], (x) => [box(x, 0.22, 1.07, 0.08, 0.09, 1.22, 'wood_dark'), box(x, 0.22, 1.62, 0.05, 2.3, 0.06, 'wood')]),
  box(-0.6, -0.945, 1.07, 0.62, 0.03, 1.02, 'wood_dark'),
  ...spread([-0.76, -0.6, -0.44], (x) => box(x, -0.965, 1.07, 0.012, 0.008, 1.02, 'charcoal')),
  box(-0.38, -0.975, 1.55, 0.04, 0.04, 0.1, 'iron'),
  ...casement(0.97, -0.945, 1.45, 0.56, 0.5),
  ...casement(0, -1.385, 1.45, 0.56, 0.5).map((part) => rotate(part, 180, 'Z')),
  // The veranda rail, open where the ladder arrives.
  ...spread([-1.78, -1.4, -1.02, -0.18, 0.2, 0.6, 1, 1.4, 1.78], (x) => box(x, -1.52, 1.07, 0.06, 0.06, 0.5, 'wood_dark')),
  box(-1.4, -1.52, 1.57, 0.84, 0.08, 0.06, 'wood'),
  box(0.8, -1.52, 1.57, 2.04, 0.08, 0.06, 'wood'),
  ...spread([-1.78, 1.78], (x) => [box(x, -0.98, 1.57, 0.08, 1.14, 0.06, 'wood'), box(x, -1, 1.07, 0.06, 0.06, 0.5, 'wood_dark')]),
  ...spread([-0.87, -0.33], (x) => strut([x, -1.66, 0], [x, -1.57, 1.22], 0.07, 'wood_dark')),
  ...spread([0.18, 0.42, 0.66, 0.9], (z) => box(-0.6, -1.66 + z * 0.074, z, 0.54, 0.11, 0.045, 'wood_light')),
  ...spread([-1.75, 1.75], (x) => box(x, -1.52, 1.62, 0.07, 0.07, 0.72, 'wood_dark')),
  // Two courses of thatch and the bound ridge.
  hipped(4, 3.4, 2, 2.22, 0.9, 'khaki'),
  hipped(3.2, 2.5, 1.9, 2.55, 0.8, 'wood_light'),
  tube(0, 0, 3.35, 0.09, 2.1, 'wood_dark', 'X', 7),
  ...spread([-0.75, -0.25, 0.25, 0.75], (x) => [-1, 1].map((side) => strut([x, side * 0.36, 3.14], [x, -side * 0.08, 3.52], 0.05, 'wood'))),
  ...corners(4, 3.4).map(([x, y]) => strut([x * 0.98, y * 0.98, 2.31], [Math.sign(x) * 1, 0, 3.12], 0.06, 'wood')),
  lathe([[0.16, 0], [0.24, 0.18], [0.14, 0.4], [0.17, 0.45]], 8, 'copper', 1.25, -1.25, 1.07), // biome-ignore format: a jar
]

// A curved square roof of half width `out` over a wall of half width `inner`, its corners turned up.
const pagodaRoof = (z: number, out: number, inner: number, rise: number): Part[] => {
  const ring = (half: number, height: number, lift: number): Vec3[] =>
    [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]].map(([x, y]) => {
      const corner = x !== 0 && y !== 0
      const reach = half * (corner ? 1 : 0.94)
      return [x! * reach, y! * reach, z + height + (corner ? lift : 0)]
    }) // biome-ignore format: a ring
  const middle = (out + inner) / 2 - 0.08
  const rings = [ring(inner, 0, 0), ring(out, -0.04, 0.2), ring(out, 0.05, 0.22), ring(middle, rise * 0.4, 0.06), ring(inner, rise, 0)]
  const band = (from: number, color: Color): Part => ({
    color: palette.index(color),
    vertices: [...rings[from]!, ...rings[from + 1]!],
    faces: Array.from({ length: 8 }, (_, i) => [i, (i + 1) % 8, 8 + ((i + 1) % 8), 8 + i]),
  })
  const ridges = [0, 2, 4, 6].flatMap((i) => {
    const raised = (k: number): Vec3 => [rings[k]![i]![0], rings[k]![i]![1], rings[k]![i]![2] + 0.03]
    const tip = raised(2)
    return [
      strut(raised(4), raised(3), 0.09, 'charcoal'),
      strut(raised(3), tip, 0.09, 'charcoal'),
      strut(tip, [tip[0] * 1.03, tip[1] * 1.03, tip[2] + 0.16], 0.05, 'gold'),
    ]
  })
  const tiles = [-0.5, -0.17, 0.17, 0.5].flatMap((share) =>
    [0, 90, 180, 270].flatMap((degrees) =>
      [
        strut([share * inner, -inner, z + rise + 0.012], [share * middle, -middle * 0.95, z + rise * 0.4 + 0.015], 0.035, 'leaf_dark'),
        strut([share * middle, -middle * 0.95, z + rise * 0.4 + 0.015], [share * out, -out * 0.95, z + 0.065], 0.035, 'leaf_dark'),
      ].map((part) => rotate(part, degrees, 'Z')),
    ),
  )
  return [band(0, 'wood_dark'), band(1, 'gold'), band(2, 'green'), band(3, 'green'), ...ridges, ...tiles]
}
const storey = (z: number, half: number, h: number): Part[] => [
  box(0, 0, z, half * 2, half * 2, h, 'red'),
  ...corners(half * 2, half * 2).map(([x, y]) => cyl(x, y, z, 0.09, h, 'wood_dark', 8)),
  ...[0, 90, 180, 270].flatMap(
    (degrees) =>
    [
      box(0, -half - 0.012, z + h - 0.16, half * 2, 0.05, 0.09, 'gold'),
      ...(degrees === 0 && z < 1 ? [] : [
        box(0, -half - 0.008, z + 0.28, half * 0.9, 0.03, h - 0.54, 'tyre'),
        ...[-0.3, -0.1, 0.1, 0.3].map((share) => box(share * half, -half - 0.03, z + 0.28, 0.03, 0.02, h - 0.54, 'wood')),
        box(0, -half - 0.03, z + 0.22, half, 0.07, 0.06, 'wood_dark'),
      ]),
    ].map((part) => rotate(part, degrees, 'Z')), // biome-ignore format: a wall
  ),
]
export const pagoda = () => [
  box(0, 0, 0, 3.4, 3.4, 0.16, 'stone_dark'),
  box(0, 0, 0.16, 3.14, 3.14, 0.24, 'stone'),
  ...spread([0, 1], (i) => box(0, -1.66 + i * 0.07, 0.16 + i * 0.12, 0.9, 0.14, 0.12, 'stone_dark')),
  // The balustrade, open in front of the door.
  ...[0, 90, 180, 270].flatMap((degrees) =>
    (degrees === 0 ? [-1.5, -1.02, -0.54, 0.54, 1.02, 1.5] : [-1.02, -0.54, -0.06, 0.42, 0.9, 1.5])
      .map((x) => box(x, -1.5, 0.4, 0.08, 0.08, 0.3, 'stone_dark'))
      .concat(degrees === 0 ? [box(-1.02, -1.5, 0.64, 1.04, 0.06, 0.05, 'stone'), box(1.02, -1.5, 0.64, 1.04, 0.06, 0.05, 'stone')] : [box(0, -1.5, 0.64, 2.94, 0.06, 0.05, 'stone')]) // biome-ignore format: a rail
      .map((part) => rotate(part, degrees, 'Z')),
  ),
  ...storey(0.4, 1.12, 1.15),
  ...pagodaRoof(1.55, 1.68, 0.85, 0.42),
  ...storey(1.97, 0.82, 0.92),
  ...pagodaRoof(2.89, 1.34, 0.6, 0.38),
  ...storey(3.27, 0.57, 0.82),
  ...pagodaRoof(4.09, 1.04, 0.14, 0.62),
  // The double door and its gilt studs.
  box(0, -1.135, 0.4, 0.84, 0.03, 0.94, 'gold'),
  box(0, -1.155, 0.4, 0.72, 0.02, 0.86, 'wood_dark'),
  box(0, -1.167, 0.4, 0.014, 0.008, 0.86, 'charcoal'),
  ...spread([-0.09, 0.09], (x) => box(x, -1.175, 0.8, 0.05, 0.03, 0.08, 'gold')),
  lathe([[0.17, 0], [0.1, 0.12], [0.2, 0.2], [0.07, 0.3], [0.15, 0.38], [0.05, 0.48], [0.1, 0.56], [0.03, 0.66], [0.02, 0.85], [0.07, 0.92], [0, 1.05]], 8, 'gold', 0, 0, 4.66), // biome-ignore format: a finial
]
export const stoneLantern = () => [
  cyl(0, 0, 0, 0.34, 0.08, 'stone_dark', 6),
  cyl(0, 0, 0.08, 0.28, 0.08, 'stone', 6, 0.2),
  lathe([[0.15, 0], [0.12, 0.07], [0.11, 0.28], [0.15, 0.31], [0.15, 0.36], [0.11, 0.39], [0.12, 0.6]], 8, 'stone', 0, 0, 0.16), // biome-ignore format: a shaft
  cyl(0, 0, 0.74, 0.16, 0.08, 'stone', 6, 0.31),
  cyl(0, 0, 0.82, 0.31, 0.07, 'stone_dark', 6),
  // The fire box: a flame seen between four posts.
  box(0, 0, 0.89, 0.24, 0.24, 0.23, 'lamp'),
  ...corners(0.3, 0.3).map(([x, y]) => box(x, y, 0.89, 0.07, 0.07, 0.23, 'stone')),
  ...[0, 90, 180, 270].map((degrees) => rotate(box(0, -0.13, 0.89, 0.035, 0.02, 0.23, 'stone_dark'), degrees, 'Z')),
  box(0, 0, 1.115, 0.4, 0.4, 0.045, 'stone'),
  lathe([[0.22, 0], [0.34, 0.015], [0.35, 0.05], [0.19, 0.09], [0.07, 0.15], [0, 0.16]], 6, 'stone_dark', 0, 0, 1.16), // biome-ignore format: a roof
  ...[0, 60, 120, 180, 240, 300].flatMap((degrees) =>
    [strut([0.34, 0, 1.22], [0.08, 0, 1.305], 0.035, 'stone'), box(0.335, 0, 1.22, 0.045, 0.045, 0.05, 'stone', [0.4, 0.4])].map((part) =>
      rotate(part, degrees, 'Z'),
    ),
  ),
  ball(0, 0, 1.34, 0.065, 'stone', 8),
  cyl(0, 0, 1.39, 0.03, 0.05, 'stone', 6, 0.004),
  blob([0.17, 0.2, 0.15], [0.09, 0.07, 0.035], 'leaf_dark', 3),
]

// Petals standing around an oval seat.
const petals = (rx: number, ry: number, z: number, count: number): Part[] =>
  Array.from({ length: count }, (_, i) => {
    const angle = (2 * Math.PI * i) / count
    const petal = box(0, 0, 0, 0.15, 0.05, 0.17, 'copper', [0.25, 0.7])
    const turn = (Math.atan2(Math.sin(angle) / ry, Math.cos(angle) / rx) * 180) / Math.PI
    return move(rotate(petal, turn + 90, 'Z'), Math.cos(angle) * rx, Math.sin(angle) * ry, z)
  })

// A seated figure in gilt, before its halo of flames.
export const buddha = () => [
  block(0, 0, 0, 1.8, 1.5, 0.12, 'stone_dark', 0.12),
  block(0, 0, 0.12, 1.6, 1.3, 0.2, 'stone', 0.1),
  block(0, 0, 0.32, 1.72, 1.42, 0.08, 'stone_dark', 0.11),
  ...spread([-0.4, 0, 0.4], (x) => box(x, -0.655, 0.16, 0.3, 0.02, 0.12, 'stone_dark')),
  oval(0, 0, 0.4, 0.74, 0.58, 0.12, 'gold', 1.04, 16),
  ...petals(0.75, 0.59, 0.4, 22),
  // The crossed legs.
  ...spread([-1, 1], (side) => [
    limb([[side * 0.16, 0.12, 0.68, 0.18], [side * 0.6, -0.16, 0.63, 0.14], [side * 0.62, -0.3, 0.62, 0.12], [-side * 0.18, -0.4 - side * 0.04, 0.62 + side * 0.02, 0.085]], 'gold', 8), // biome-ignore format: a leg
    oval(-side * 0.22, -0.43 - side * 0.04, 0.66 + side * 0.02, 0.1, 0.07, 0.04, 'copper', 0.7, 8),
  ]),
  loft([[0.55, 0.36, 0.28, 0, 0.08], [0.85, 0.24, 0.19, 0, 0.1], [1.15, 0.3, 0.22, 0, 0.08], [1.4, 0.38, 0.2, 0, 0.08], [1.52, 0.27, 0.16, 0, 0.08], [1.6, 0.1, 0.1, 0, 0.07]], 'gold', 12), // biome-ignore format: a torso
  // The robe over one shoulder and the hem across the lap.
  path(
    [
      [0.3, 0, 1.47, 0.055],
      [0.12, -0.14, 1.28, 0.05],
      [-0.1, -0.13, 1.02, 0.045],
      [-0.24, -0.06, 0.82, 0.04],
    ],
    'copper',
  ),
  box(0, -0.5, 0.52, 0.6, 0.08, 0.06, 'copper'),
  ...spread([-1, 1], (side) => [
    limb([[side * 0.33, 0.08, 1.43, 0.105], [side * 0.47, 0, 1.08, 0.08], [side * 0.44, -0.08, 0.88, 0.07], [side * 0.14, -0.3, 0.8, 0.05]], 'gold', 8), // biome-ignore format: an arm
  ]),
  oval(0, -0.33, 0.75, 0.2, 0.12, 0.07, 'gold', 0.85, 10),
  oval(0, -0.34, 0.82, 0.13, 0.08, 0.04, 'copper', 0.7, 10),
  loft([[1.55, 0.1, 0.1, 0, 0.06], [1.65, 0.09, 0.09, 0, 0.05], [1.68, 0.13, 0.13, 0, 0.02], [1.78, 0.19, 0.19, 0, 0.02], [1.94, 0.18, 0.19, 0, 0.03], [2, 0.1, 0.12, 0, 0.04]], 'gold', 12), // biome-ignore format: a head
  loft([[1.93, 0.17, 0.18, 0, 0.05], [2.01, 0.12, 0.13, 0, 0.05], [2.05, 0.05, 0.06, 0, 0.05]], 'copper', 10), // biome-ignore format: hair
  cyl(0, 0.05, 2.04, 0.06, 0.07, 'copper', 8, 0.035),
  cyl(0, 0.05, 2.11, 0.022, 0.07, 'gold', 6, 0.004),
  box(0, -0.18, 1.72, 0.05, 0.05, 0.13, 'gold', [0.5, 0.5]),
  box(0, -0.165, 1.685, 0.09, 0.03, 0.02, 'copper'),
  ...spread([-1, 1], (side) => [
    box(side * 0.075, -0.172, 1.81, 0.07, 0.02, 0.014, 'wood_dark'),
    box(side * 0.078, -0.165, 1.855, 0.1, 0.03, 0.015, 'copper'),
    box(side * 0.195, 0.03, 1.67, 0.04, 0.08, 0.22, 'gold', [1.2, 0.8]),
  ]),
  // The halo.
  tube(0, 0.32, 1.72, 0.42, 0.05, 'copper', 'Y', 16),
  tube(0, 0.29, 1.72, 0.33, 0.02, 'gold', 'Y', 16),
  ...Array.from({ length: 9 }, (_, i) =>
    move(rotate(box(0, 0, 0.4, 0.13, 0.04, i % 2 ? 0.08 : 0.12, 'gold', [0.1, 0.6]), (i - 4) * 28, 'Y'), 0, 0.32, 1.72),
  ).filter((_, i) => i > 0 && i < 8),
  box(0, 0.33, 0.4, 0.5, 0.08, 1, 'copper', [0.6, 1]),
]

// A course of dressed stones from `from` to `to` along X, each a little out of line.
const course = (cuts: readonly number[], z: number, h: number, seed: number, depth = 0.8): Part[] =>
  cuts.slice(1).map((to, i) => {
    const from = cuts[i]!
    const color: Color = (i + seed) % 3 ? 'stone' : 'stone_dark'
    return block((from + to) / 2, 0.04 * jitter(seed * 9 + i), z, to - from - 0.02, depth + 0.06 * jitter(seed * 7 + i), h, color, 0.045)
  })

// A broken wall with an empty window, its stones fallen at its foot.
export const ruin = () => [
  block(0, 0, 0, 2.3, 1, 0.12, 'stone_dark', 0.08),
  ...course([-1.14, -0.68, -0.12, 0.42, 0.84, 1.14], 0.12, 0.29, 1),
  ...course([-1.12, -0.86, -0.34, 0.2, 0.66, 1.1], 0.42, 0.28, 2, 0.74),
  ...course([-1.1, -0.64, -0.26], 0.71, 0.29, 3, 0.7),
  ...course([0.22, 0.62, 0.94], 0.71, 0.29, 4, 0.7),
  ...course([-1.12, -0.78, -0.26], 1.01, 0.26, 5, 0.66),
  ...course([0.22, 0.6], 1.01, 0.24, 6, 0.62),
  block(-0.94, 0, 1.28, 0.34, 0.58, 0.22, 'stone', 0.06),
  block(-0.57, 0.02, 1.28, 0.3, 0.52, 0.11, 'stone_dark', 0.05),
  box(-0.02, 0, 0.7, 0.56, 0.86, 0.05, 'stone_dark'),
  // The lintel, cracked off on one side, and a stone fallen from it.
  move(rotate(block(0, 0, 0, 0.5, 0.6, 0.15, 'stone_dark', 0.04), 9, 'Y'), -0.1, 0, 1.28),
  move(rotate(block(0, 0, 0, 0.42, 0.28, 0.2, 'stone', 0.04), 14, 'Z'), -0.2, -0.45, 0.12),
  stone([0.9, -0.45, 0.14], [0.22, 0.14, 0.17], 'stone', 4),
  stone([0.52, -0.5, 0.08], [0.13, 0.1, 0.1], 'stone_dark', 8),
  stone([-0.95, 0.46, 0.12], [0.2, 0.13, 0.15], 'stone_dark', 12),
  ...([[-0.93, -0.36, 0.86, 0.17], [-0.84, -0.38, 0.62, 0.13], [-1.02, -0.4, 0.36, 0.15], [-0.62, -0.28, 1.36, 0.14], [0.72, 0.28, 1.02, 0.2], [0.98, 0.3, 0.72, 0.15], [0.4, 0.22, 1.28, 0.13]] as const).map(([x, y, z, r], i) => blob([x, y, z], [r, r * 0.55, r * 0.8], i % 2 ? 'leaf' : 'leaf_dark', i + 1, 0.3)), // biome-ignore format: creepers
]

// A squat guardian carved in one stone, under a fan of plumes.
export const idol = () => [
  block(0, 0, 0, 1.4, 1.2, 0.18, 'stone_dark', 0.1),
  block(0, 0, 0.18, 1.18, 1, 0.2, 'stone', 0.08),
  // Bent legs and feet.
  ...spread([-0.27, 0.27], (x) => [
    block(x, -0.1, 0.38, 0.34, 0.74, 0.22, 'stone', 0.08),
    box(x, -0.45, 0.6, 0.26, 0.04, 0.05, 'stone_dark'),
  ]),
  block(0, 0.08, 0.6, 0.84, 0.66, 0.56, 'stone', 0.14),
  ...spread([-1, 1], (side) => [
    limb(
      [
        [side * 0.46, 0.05, 1.14, 0.14],
        [side * 0.54, -0.1, 0.8, 0.1],
        [side * 0.14, -0.34, 0.75, 0.08],
      ],
      'stone',
      6,
    ),
    box(side * 0.11, -0.36, 0.69, 0.18, 0.14, 0.12, 'stone_dark'),
  ]),
  box(0, -0.26, 1.04, 0.4, 0.04, 0.1, 'stone_dark', [1.3, 1]),
  // The head.
  block(0, 0.04, 1.16, 1, 0.78, 0.68, 'stone', 0.14),
  box(0, -0.37, 1.66, 0.88, 0.14, 0.12, 'stone_dark', [0.92, 0.7]),
  box(0, -0.4, 1.38, 0.2, 0.16, 0.28, 'stone', [0.6, 0.5]),
  ...spread([-0.25, 0.25], (x) => [box(x, -0.355, 1.5, 0.28, 0.03, 0.16, 'charcoal'), tube(x, -0.375, 1.58, 0.055, 0.03, 'gold', 'Y', 8)]),
  box(0, -0.355, 1.21, 0.58, 0.04, 0.16, 'charcoal'),
  ...spread([-0.2, -0.07, 0.07, 0.2], (x) => box(x, -0.38, 1.3, 0.08, 0.02, 0.06, 'cream', [0.6, 1])),
  ...spread([-0.23, 0.23], (x) => box(x, -0.382, 1.215, 0.07, 0.024, 0.09, 'cream', [0.2, 1])),
  ...spread([-1, 1], (side) => [
    block(side * 0.55, 0.06, 1.28, 0.12, 0.3, 0.46, 'stone_dark', 0.03),
    tube(side * 0.6, -0.02, 1.25, 0.11, 0.08, 'gold', 'X', 10),
  ]),
  block(0, 0.04, 1.84, 1.12, 0.84, 0.12, 'stone_dark', 0.1),
  ...spread([-0.36, -0.12, 0.12, 0.36], (x) => box(x, -0.395, 1.87, 0.12, 0.03, 0.06, 'gold')),
  ...spread([-3, -2, -1, 0, 1, 2, 3], (i) =>
    move(
      rotate(box(0, 0, 0, 0.13, 0.1, i === 0 ? 0.32 : 0.28, i % 2 ? 'stone_dark' : 'stone', [1.5, 0.8]), i * 11, 'Y'),
      i * 0.14,
      0.08,
      1.93,
    ),
  ),
  blob([-0.36, 0.22, 1.95], [0.22, 0.18, 0.06], 'leaf_dark', 5),
  blob([0.48, 0.36, 0.4], [0.18, 0.14, 0.1], 'leaf_dark', 9),
  blob([0.34, -0.06, 1.17], [0.13, 0.17, 0.05], 'leaf', 2),
]

// A fluted shaft on its mouldings, cracked, with the capital still on.
export const column = () => [
  block(0, 0, 0, 0.9, 0.9, 0.14, 'stone_dark', 0.05),
  block(0, 0, 0.14, 0.78, 0.78, 0.1, 'stone', 0.04),
  lathe([[0.35, 0], [0.39, 0.04], [0.35, 0.09], [0.31, 0.11], [0.34, 0.15], [0.3, 0.18]], 14, 'stone', 0, 0, 0.24), // biome-ignore format: a base
  ribbed(
    [
      [0, 0, 0.42, 0.31],
      [0, 0, 1.18, 0.3],
    ],
    'stone',
  ),
  cyl(0, 0, 1.18, 0.27, 0.025, 'stone_dark', 14),
  ribbed(
    [
      [0, 0, 1.205, 0.3],
      [0, 0, 2.2, 0.265],
    ],
    'stone',
  ),
  lathe([[0.27, 0], [0.31, 0.04], [0.28, 0.08], [0.31, 0.11], [0.41, 0.22], [0.41, 0.26]], 14, 'stone', 0, 0, 2.2), // biome-ignore format: a capital
  block(0, 0, 2.45, 0.86, 0.86, 0.14, 'stone_dark', 0.04),
  block(0, 0, 2.59, 0.74, 0.74, 0.08, 'stone', 0.06),
  strut([0.02, -0.29, 1.2], [0.08, -0.27, 1.47], 0.018, 'charcoal'),
  strut([0.08, -0.27, 1.47], [0.04, -0.262, 1.68], 0.014, 'charcoal'),
  stone([0.33, -0.33, 0.25], [0.1, 0.09, 0.09], 'stone', 6),
  blob([-0.28, -0.22, 0.28], [0.15, 0.12, 0.09], 'leaf_dark', 4),
]

type Profile = readonly (readonly [radius: number, height: number])[]

// A fired jar `r` wide and `h` high, with a painted band and two handles.
const jar = (x: number, y: number, r: number, h: number, color: Color, band: Color): Part[] => {
  const belly: Profile = [[r * 0.55, 0], [r * 0.86, h * 0.17], [r, h * 0.42], [r * 0.92, h * 0.62], [r * 0.46, h * 0.82], [r * 0.42, h * 0.9], [r * 0.6, h * 0.96], [r * 0.58, h], [r * 0.38, h]] // biome-ignore format: a profile
  return [
    lathe(belly, 12, color, x, y),
    cyl(x, y, h - 0.012, r * 0.42, 0.016, 'tyre', 12),
    lathe([[r * 0.995, h * 0.43], [r * 1.025, h * 0.48], [r * 0.975, h * 0.55]], 12, band, x, y), // biome-ignore format: a band
    ...spread(
      [-1, 1],
      (side) =>
      path([[x + side * r * 0.5, y, h * 0.88, 0.022], [x + side * r * 0.92, y, h * 0.84, 0.022], [x + side * r * 0.86, y, h * 0.64, 0.022]], color, 5), // biome-ignore format: a handle
    ),
  ]
}
export const jars = () => [
  ...jar(-0.47, 0.02, 0.25, 0.64, 'copper', 'wood_dark'),
  ...jar(0.07, 0.06, 0.28, 0.69, 'orange', 'cream'),
  ...jar(0.53, -0.04, 0.21, 0.46, 'copper', 'navy'),
  // The lid of the small one.
  cyl(0.53, -0.04, 0.46, 0.14, 0.035, 'wood', 10),
  cyl(0.53, -0.04, 0.495, 0.03, 0.04, 'wood_dark', 6),
]
export const dromedary = camel
export const llama = llamaOf

// A flat piece turned a quarter on itself.
const diamond = (x: number, y: number, z: number, w: number, d: number, color: Color): Part => ({
  color: palette.index(color),
  vertices: [0, 0.012].flatMap((up): Vec3[] => [[x - w / 2, y, z + up], [x, y - d / 2, z + up], [x + w / 2, y, z + up], [x, y + d / 2, z + up]]), // biome-ignore format: a diamond
  faces: [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]], // biome-ignore format: a diamond
})

// A knotted rug, its field inside two borders, fringed at both ends.
const rug = (x: number, w: number, d: number, edge: Color, border: Color, field: Color): Part[] => [
  box(x, 0, 0.004, w, d, 0.016, edge),
  box(x, 0, 0.02, w - 0.14, d - 0.14, 0.008, border),
  box(x, 0, 0.028, w - 0.28, d - 0.28, 0.008, field),
  diamond(x, 0, 0.036, w * 0.5, d * 0.45, border),
  diamond(x, 0, 0.048, w * 0.26, d * 0.24, edge),
  ...spread([-1, 1], (side) => [
    ...Array.from({ length: Math.round(w / 0.09) }, (_, i) =>
      box(x - w / 2 + 0.045 + i * ((w - 0.09) / (Math.round(w / 0.09) - 1)), side * (d / 2 + 0.035), 0.004, 0.03, 0.07, 0.01, 'cream'),
    ),
    ...spread([-1, 1], (end) => diamond(x + end * (w / 2 - 0.25), side * (d / 2 - 0.25), 0.036, 0.16, 0.16, edge)),
  ]),
]
export const carpets = () => [
  ...rug(-0.42, 1.34, 1.26, 'red', 'gold', 'navy'),
  ...rug(0.66, 0.74, 1.2, 'green', 'cream', 'red'),
  // A third one still rolled.
  tube(-0.5, 0.5, 0.135, 0.085, 0.9, 'copper', 'X', 10),
  ...spread([-0.75, -0.25], (x) => tube(x, 0.5, 0.135, 0.092, 0.04, 'wood_dark', 'X', 10)),
  ...spread([-0.954, -0.046], (x) => [
    tube(x, 0.5, 0.135, 0.06, 0.012, 'cream', 'X', 10),
    tube(x, 0.5, 0.135, 0.028, 0.022, 'wood_dark', 'X', 8),
  ]),
]

// A pole of bamboo lying along X or Y.
const pole = (x: number, y: number, z: number, length: number, along: 'X' | 'Y', r = 0.045): Part =>
  tube(x, y, z, r, length, 'wood', along, 6)

export const bambooBarrack = () => [
  ...spread([-1.75, -0.6, 0.6, 1.75], (x) => [-1.2, 0, 1.2].map((y) => cyl(x, y, 0, 0.09, 0.22, 'wood_dark', 6))),
  box(0, 0, 0.18, 3.8, 2.7, 0.1, 'wood_dark'),
  box(0, 0, 0.28, 3.6, 2.46, 1.58, 'wood'),
  // Split canes side by side on the four walls.
  ...spread([-1, 1], (side) => [
    ...Array.from({ length: 22 }, (_, i) => box(-1.715 + i * 0.1633, side * 1.235, 0.28, 0.11, 0.05, 1.58, 'wood_light')),
    ...Array.from({ length: 15 }, (_, i) => box(side * 1.805, -1.12 + i * 0.16, 0.28, 0.05, 0.11, 1.58, 'wood_light')),
    ...spread([0.55, 1.72], (z) => [pole(0, side * 1.27, z, 3.74, 'X', 0.035), pole(side * 1.84, 0, z, 2.6, 'Y', 0.035)]),
  ]),
  ...corners(3.68, 2.52).map(([x, y]) => cyl(x, y, 0.28, 0.08, 1.6, 'wood', 8)),
  // The door, left ajar on the dark, and its step.
  box(-0.8, -1.28, 0.28, 0.8, 0.04, 1.3, 'tyre'),
  ...spread([-1.23, -0.37], (x) => cyl(x, -1.31, 0.28, 0.05, 1.36, 'wood_dark', 6)),
  pole(-0.8, -1.31, 1.64, 1, 'X', 0.05),
  ...[-1.06, -0.93, -0.8].map((x) => box(x, -1.315, 0.3, 0.11, 0.03, 1.26, 'wood')),
  ...spread([0.55, 1.25], (z) => box(-0.93, -1.34, z, 0.4, 0.02, 0.06, 'wood_dark')),
  box(-0.8, -1.42, 0, 0.9, 0.16, 0.12, 'wood_dark'),
  // Barred windows under their propped shutters.
  ...spread([0.35, 1.25], (x) => [
    box(x, -1.275, 0.9, 0.56, 0.03, 0.5, 'tyre'),
    ...[-0.14, 0, 0.14].map((at) => cyl(x + at, -1.3, 0.9, 0.022, 0.5, 'wood', 6)),
    box(x, -1.31, 0.85, 0.68, 0.08, 0.06, 'wood_dark'),
    box(x, -1.3, 1.4, 0.66, 0.08, 0.06, 'wood_dark'),
    strut([x - 0.26, -1.28, 1.48], [x - 0.26, -1.46, 1.55], 0.04, 'wood_dark'),
    strut([x + 0.26, -1.28, 1.48], [x + 0.26, -1.46, 1.55], 0.04, 'wood_dark'),
    move(
      hull(
        [
          [-1.49, 1.54, 1.58, 0.33],
          [-1.26, 1.6, 1.64, 0.33],
        ],
        'khaki',
        0.012,
      ),
      x,
      0,
      0,
    ),
  ]),
  // Two coats of thatch and the ridge cane.
  hipped(4, 3, 1.9, 1.78, 0.52, 'khaki'),
  hipped(3.25, 2.2, 1.9, 2.17, 0.54, 'sand'),
  pole(0, 0, 2.72, 2.2, 'X', 0.06),
  ...spread([-0.95, -0.32, 0.32, 0.95], (x) => box(x, 0, 2.64, 0.06, 0.24, 0.16, 'wood_dark', [1, 0.5])),
  ...spread([-1, 1], (side) =>
    [-1.4, -0.47, 0.47, 1.4].map((x) => strut([x, side * 1.48, 1.875], [x * 0.75, side * 0.78, 2.2], 0.04, 'wood_dark')),
  ),
]
// A spoked wheel standing along Y, iron shod.
const spoked = (x: number, y: number, r: number): Part[] => {
  const ring = (inner: number, outer: number, w: number, color: Color): Part => {
    const sides = 14
    const at = (side: number, radius: number, i: number): Vec3 => [
      x + side * (w / 2),
      y + radius * Math.cos((2 * Math.PI * i) / sides),
      r + radius * Math.sin((2 * Math.PI * i) / sides),
    ]
    const round = Array.from({ length: sides }, (_, i) => i)
    return {
      color: palette.index(color),
      vertices: [[-1, inner], [-1, outer], [1, outer], [1, inner]].flatMap(([side, radius]) => round.map((i) => at(side!, radius!, i))), // biome-ignore format: a section
      faces: [0, 1, 2, 3].flatMap((k) =>
        round.map((i) => {
          const [a, b, next] = [k * sides, ((k + 1) % 4) * sides, (i + 1) % sides]
          return [a + i, a + next, b + next, b + i]
        }),
      ),
    }
  }
  return [
    ring(r - 0.1, r - 0.03, 0.08, 'wood_dark'),
    ring(r - 0.03, r, 0.1, 'iron'),
    ...[0, 36, 72, 108, 144].map((degrees) =>
      move(rotate(box(0, 0, -(r - 0.08), 0.05, 0.05, 2 * r - 0.16, 'wood'), degrees, 'X'), x, y, r),
    ),
    tube(x, y, r, 0.11, 0.14, 'wood_dark', 'X', 10),
    tube(x * 1.1, y, r, 0.045, 0.04, 'iron', 'X', 8),
  ]
}

export const oxCart = () => [
  ...spread([-0.72, 0.72], (x) => spoked(x, 0.45, 0.55)),
  tube(0, 0.45, 0.55, 0.06, 1.44, 'wood_dark', 'X', 8),
  // The planked bed on its beams.
  ...spread([-0.45, 0.45], (x) => box(x, 0.4, 0.55, 0.1, 2.1, 0.09, 'wood_dark')),
  ...spread([-0.44, -0.22, 0, 0.22, 0.44], (x) => box(x, 0.4, 0.64, 0.205, 2, 0.05, x ? 'wood' : 'wood_light')),
  // Open racks on both sides and a tail board.
  ...spread([-0.57, 0.57], (x) => [
    ...[-0.55, 0.12, 0.8, 1.36].map((y) => box(x, y, 0.6, 0.07, 0.07, 0.46, 'wood_dark')),
    ...[0.78, 0.95].map((z) => box(x, 0.4, z, 0.04, 2.02, 0.08, 'wood_light')),
  ]),
  ...spread([0.76, 0.93], (z) => box(0, 1.39, z, 1.18, 0.04, 0.1, 'wood_light')),
  box(0, -0.62, 0.69, 1.14, 0.06, 0.22, 'wood'),
  // The draught poles up to the yoke.
  ...spread([-1, 1], (side) => strut([side * 0.34, -0.5, 0.59], [side * 0.09, -1.56, 0.74], 0.08, 'wood_dark')),
  box(0, -1.58, 0.78, 1.4, 0.11, 0.1, 'wood'),
  ...spread([-0.55, -0.25, 0.25, 0.55], (x) => box(x, -1.58, 0.54, 0.045, 0.045, 0.26, 'wood_dark')),
  ...spread([-0.4, 0.4], (x) => box(x, -1.58, 0.52, 0.3, 0.05, 0.04, 'iron')),
  // A load of sacks and a jar.
  blob([-0.24, 0.9, 0.82], [0.27, 0.34, 0.16], 'sand', 2, 0.08),
  blob([0.25, 0.75, 0.8], [0.24, 0.3, 0.14], 'khaki', 6, 0.08),
  ...shift(jar(0.24, 0.1, 0.18, 0.36, 'copper', 'wood_dark'), 0, 0, 0.69),
]

export const buffalo = (): Part[] => [
  lying(
    [
      [0.9, 0.1, 0.14, 0.86],
      [0.76, 0.3, 0.28, 0.84],
      [0.42, 0.36, 0.32, 0.8],
      [0.02, 0.4, 0.34, 0.75],
      [-0.34, 0.34, 0.36, 0.8],
      [-0.56, 0.24, 0.3, 0.85],
      [-0.68, 0.12, 0.18, 0.85],
    ],
    'charcoal',
  ),
  ...spread([-1, 1], (side) => [
    limb([[side * 0.25, -0.44, 0.06, 0.07], [side * 0.25, -0.44, 0.22, 0.055], [side * 0.25, -0.46, 0.34, 0.085], [side * 0.24, -0.42, 0.72, 0.13]], 'charcoal', 8), // biome-ignore format: a fore leg
    limb([[side * 0.25, 0.64, 0.06, 0.07], [side * 0.25, 0.66, 0.22, 0.055], [side * 0.26, 0.74, 0.4, 0.085], [side * 0.25, 0.64, 0.6, 0.12], [side * 0.22, 0.6, 0.86, 0.17]], 'charcoal', 8), // biome-ignore format: a hind leg
    ...[-0.46, 0.63].map((y) => oval(side * 0.25, y, 0, 0.1, 0.12, 0.08, 'tyre', 0.75, 8)),
    // The horns, swept out and back.
    limb([[side * 0.07, -0.88, 1.07, 0.06], [side * 0.28, -0.86, 1.08, 0.048], [side * 0.43, -0.76, 1.13, 0.032], [side * 0.46, -0.6, 1.18, 0.006]], 'sand', 7), // biome-ignore format: a horn
    limb([[side * 0.13, -0.84, 0.98, 0.04], [side * 0.24, -0.82, 0.96, 0.045], [side * 0.33, -0.81, 0.93, 0.006]], 'charcoal', 6), // biome-ignore format: an ear
    box(side * 0.125, -0.98, 0.95, 0.03, 0.045, 0.035, 'tyre'),
    box(side * 0.05, -1.125, 0.75, 0.035, 0.03, 0.035, 'tyre'),
  ]),
  limb(
    [
      [0, -0.52, 0.86, 0.23],
      [0, -0.74, 0.92, 0.16],
      [0, -0.86, 0.94, 0.12],
    ],
    'charcoal',
    10,
  ),
  limb([[0, -0.76, 0.98, 0.07], [0, -0.87, 0.99, 0.15], [0, -0.98, 0.93, 0.13], [0, -1.07, 0.82, 0.085], [0, -1.12, 0.77, 0.09]], 'charcoal', 10), // biome-ignore format: a head
  limb(
    [
      [0, -1.085, 0.8, 0.088],
      [0, -1.13, 0.755, 0.082],
    ],
    'iron',
    10,
  ),
  box(0, -0.88, 1.08, 0.18, 0.09, 0.06, 'sand', [0.7, 0.8]),
  limb(
    [
      [0, 0.86, 0.98, 0.045],
      [0, 0.98, 0.84, 0.028],
      [0, 1.01, 0.48, 0.02],
    ],
    'charcoal',
    6,
  ),
  oval(0, 1.015, 0.34, 0.045, 0.045, 0.16, 'tyre', 0.5, 8),
]

// A low earth bank between two fields, grown over, staked against the water.
export const dike = () => [
  ...[
    hull([[-0.5, 0, 0.07, 1.46], [-0.4, 0, 0.2, 1.47], [0.4, 0, 0.2, 1.47], [0.5, 0, 0.07, 1.46]], 'wood_dark', 0.04), // biome-ignore format: a footing
    hull([[-0.38, 0.14, 0.3, 1.45, 1.4], [-0.24, 0.14, 0.46, 1.42, 1.36], [0.24, 0.14, 0.46, 1.42, 1.36], [0.38, 0.14, 0.3, 1.45, 1.4]], 'wood', 0.05), // biome-ignore format: a bank
    hull([[-0.24, 0.43, 0.49, 1.38], [-0.12, 0.45, 0.54, 1.34], [0.12, 0.45, 0.54, 1.34], [0.24, 0.43, 0.49, 1.38]], 'olive', 0.03), // biome-ignore format: a path
  ],
  ...spread(
    Array.from({ length: 11 }, (_, i) => i),
    (i) => {
      const x = -1.25 + i * 0.25
      const side = i % 2 ? 1 : -1
      const foot: Vec3 = [x, side * (0.18 + 0.05 * jitter(i)), 0.47]
      return [0, 1, 2, 3, 4].map((k) => blade(foot, k * 1.26 + i, 0.15 + 0.04 * jitter(i + k), 0.035, 0.11, k % 2 ? 'leaf' : 'leaf_dark'))
    },
  ),
  ...spread(
    Array.from({ length: 8 }, (_, i) => i),
    (i) => cyl(-1.28 + i * 0.365, -0.47 + 0.012 * jitter(i), 0, 0.035, 0.28 + 0.05 * jitter(i + 3), 'wood', 6, 0.025),
  ),
  stone([-0.7, 0.36, 0.2], [0.17, 0.12, 0.13], 'stone_dark', 3),
  stone([0.35, -0.34, 0.24], [0.12, 0.1, 0.1], 'stone', 7),
  stone([1.15, 0.38, 0.16], [0.15, 0.11, 0.11], 'stone', 10),
]

// A dense dome of dark leaves low on a short trunk, with its fruit.
export const mangoTree = () => [
  path([[0, 0, 0, 0.36], [0, 0, 0.35, 0.24], [0.06, 0.02, 1.5, 0.19]], 'wood_dark', 8), // biome-ignore format: a trunk
  ...spread([30, 150, 270], (degrees) => {
    const [c, s] = [Math.cos((degrees * Math.PI) / 180), Math.sin((degrees * Math.PI) / 180)]
    return path([[0.04, 0, 1.3, 0.12], [c * 0.6, s * 0.6, 2.3, 0.07], [c * 1.05, s * 1.05, 2.9, 0.03]], 'wood_dark', 5) // biome-ignore format: a branch
  }),
  ...spread(
    [
      [[0, 0, 3], [1.35, 1.35, 0.85], 'leaf_dark'],
      [[0.9, 0.35, 2.65], [0.8, 0.75, 0.55], 'leaf'],
      [[-0.85, 0.5, 2.6], [0.82, 0.8, 0.55], 'leaf_dark'],
      [[-0.2, -0.95, 2.7], [0.85, 0.75, 0.55], 'leaf'],
      [[0.15, 0.15, 3.65], [0.85, 0.85, 0.52], 'leaf'],
    ] as const,
    ([at, radii, color], i) => blob(at, radii, color, i + 61, 0.2),
  ),
  ...spread(
    [
      [1.35, -0.4, 2.35],
      [-1.2, -0.55, 2.3],
      [-0.5, 1.3, 2.25],
      [0.6, 1.1, 2.4],
      [0.35, -1.5, 2.3],
    ] as const,
    ([x, y, z]) => [box(x, y, z + 0.14, 0.012, 0.012, 0.2, 'wood_dark'), oval(x, y, z, 0.07, 0.07, 0.15, 'orange', 0.6, 6)],
  ),
]
// A light open crown in flower over a forked trunk.
export const jacaranda = () => [
  path([[0, 0, 0, 0.2], [0, 0, 0.3, 0.13], [0.05, 0, 1.6, 0.11]], 'wood_dark', 7), // biome-ignore format: a trunk
  ...spread(
    [
      [20, 1.2, 3.1],
      [95, 0.95, 3.5],
      [170, 1.25, 3],
      [245, 1, 3.45],
      [315, 1.15, 3.2],
    ] as const,
    ([degrees, reach, top], i) => {
      const [c, s] = [Math.cos((degrees * Math.PI) / 180), Math.sin((degrees * Math.PI) / 180)]
      return [
        path([[0.04, 0, 1.45, 0.08], [c * reach * 0.5, s * reach * 0.5, 2.5, 0.05], [c * reach, s * reach, top, 0.02]], 'wood_dark', 5), // biome-ignore format: a branch
        blob([c * reach, s * reach, top + 0.08], [0.72, 0.68, 0.3], i % 2 ? 'navy' : 'blue', i + 71, 0.28),
        blob([c * reach * 0.6, s * reach * 0.6, top - 0.28], [0.4, 0.4, 0.2], 'blue', i + 81, 0.28),
      ]
    },
  ),
  blob([0, 0, 3.7], [0.7, 0.7, 0.34], 'blue', 91, 0.28),
]
