import { type Color, palette, spread } from './kit.ts'
import type { Part, Vec3 } from './mesh.ts'
import { blob, clipped, jitter, limb, skirt } from './organic.ts'

const add = (a: Vec3, b: Vec3, times = 1): Vec3 => [a[0] + b[0] * times, a[1] + b[1] * times, a[2] + b[2] * times]
const unit = (a: Vec3): Vec3 => add([0, 0, 0], a, 1 / (Math.hypot(...a) || 1))
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const toward = (angle: number, reach: number, z: number): Vec3 => [Math.cos(angle) * reach, Math.sin(angle) * reach, z]

// A limb shaded in facets.
const wood = (stations: Parameters<typeof limb>[0], color: Color, sides = 5): Part => ({ ...limb(stations, color, sides), smooth: false })

// A closed blade around an outline which turns anticlockwise seen from above.
const blade = (outline: readonly Vec3[], above: Vec3, below: Vec3 | undefined, color: Color): Part => {
  const count = outline.length
  return {
    color: palette.index(color),
    vertices: below ? [...outline, above, below] : [...outline, above],
    faces: outline.flatMap((_, i) => {
      const next = (i + 1) % count
      return [[i, next, count], ...(below ? [[next, i, count + 1]] : [])]
    }),
  }
}

// A pointed leaf from its stalk to its tip.
const leaf = (from: Vec3, tip: Vec3, half: number, color: Color): Part => {
  const along = add(tip, from, -1)
  const side = unit(cross(along, [0, 0, 1]))
  const normal = unit(cross(side, along))
  const middle = add(from, along, 0.42)
  return {
    color: palette.index(color),
    vertices: [from, add(middle, side, half), tip, add(middle, side, -half), add(middle, normal, -half * 0.5)],
    faces: [
      [0, 1, 2, 3],
      [1, 0, 4],
      [2, 1, 4],
      [3, 2, 4],
      [0, 3, 4],
    ],
  }
}

type Tuft = readonly [at: Vec3, radii: Vec3, color: Color]

// Clumps of leaves in facets, with single leaves breaking their outline.
const foliage = (each: readonly Tuft[], seed: number, sprigs: number, size: number): Part[] =>
  each.flatMap(([at, radii, color], i) => [
    { ...blob(at, radii, color, seed * 7 + i, 0.24), smooth: false },
    ...Array.from({ length: sprigs }, (_, k) => {
      const salt = seed * 100 + i * 17 + k
      const angle = (2 * Math.PI * k) / sprigs + jitter(salt)
      const climb = 0.25 + 0.4 * jitter(salt + 3)
      const way: Vec3 = [Math.cos(angle) * Math.cos(climb), Math.sin(angle) * Math.cos(climb), Math.sin(climb)]
      const surface: Vec3 = [at[0] + way[0] * radii[0] * 0.86, at[1] + way[1] * radii[1] * 0.86, at[2] + way[2] * radii[2] * 0.86]
      const tip = add(surface, [way[0], way[1], way[2] - 0.25], size)
      return leaf(surface, tip, size * 0.42, k % 2 ? 'leaf' : color)
    }),
  ])

const CROWNS: Tuft[][] = [
  [
    [[0.02, 0, 2.0], [0.62, 0.6, 0.46], 'leaf_dark'],
    [[-0.6, 0.14, 1.86], [0.46, 0.44, 0.34], 'leaf_dark'],
    [[0.58, -0.2, 2.02], [0.48, 0.45, 0.36], 'leaf'],
    [[0.14, 0.52, 2.18], [0.46, 0.43, 0.36], 'leaf_dark'],
    [[-0.18, -0.48, 2.22], [0.44, 0.42, 0.34], 'olive'],
    [[-0.34, 0.16, 2.5], [0.46, 0.46, 0.36], 'leaf_dark'],
    [[0.24, 0.02, 2.68], [0.44, 0.42, 0.36], 'leaf'],
  ],
  [
    [[0, 0.04, 1.82], [0.55, 0.57, 0.44], 'leaf_dark'],
    [[0.42, -0.1, 2.14], [0.46, 0.45, 0.38], 'olive'],
    [[-0.4, -0.22, 2.08], [0.42, 0.44, 0.36], 'leaf_dark'],
    [[0.02, 0.34, 2.38], [0.48, 0.44, 0.4], 'leaf_dark'],
    [[-0.16, -0.14, 2.6], [0.45, 0.43, 0.4], 'olive'],
    [[0.14, 0.06, 2.98], [0.38, 0.36, 0.36], 'leaf'],
  ],
  [
    [[-0.62, 0.08, 1.84], [0.5, 0.52, 0.34], 'leaf_dark'],
    [[0.64, 0.18, 1.96], [0.48, 0.46, 0.36], 'olive'],
    [[0.06, -0.6, 1.9], [0.48, 0.44, 0.34], 'leaf_dark'],
    [[0, 0.5, 2.08], [0.46, 0.44, 0.34], 'leaf_dark'],
    [[-0.34, -0.14, 2.3], [0.52, 0.5, 0.36], 'olive'],
    [[0.34, -0.04, 2.38], [0.5, 0.48, 0.34], 'leaf_dark'],
    [[-0.04, 0.08, 2.6], [0.46, 0.44, 0.3], 'leaf'],
  ],
] // biome-ignore format: a table

const roots = (reach: number, thick: number, seed: number) =>
  spread(Array.from({ length: 5 }), (_, i) => {
    const angle = (2 * Math.PI * i) / 5 + 0.4 * jitter(seed + i)
    return wood([[...toward(angle, 0.04, 0.24), thick], [...toward(angle, reach * 0.9, 0.02), 0.028]], 'wood_dark', 4)
  }) // biome-ignore format: a table

export const broadleaf = (variant: number): Part[] => {
  const crown = CROWNS[variant]!
  return [
    wood([[0, 0, 0, 0.17], [0.02, 0, 0.3, 0.12], [0.06 * jitter(variant), 0.04, 0.95, 0.1], [0, 0, 1.5, 0.08], [0.02, 0, 2.2, 0.03]], 'wood_dark', 7),
    ...roots(0.28, 0.06, variant * 9),
    ...spread(crown.slice(1, 5), ([[x, y, z]], i) => {
      const from = 0.85 + i * 0.16
      return wood([[0, 0, from, 0.06], [x * 0.45, y * 0.45, from + (z - from) * 0.6, 0.04], [x * 0.9, y * 0.9, z - 0.1, 0.018]], 'wood_dark')
    }),
    wood([[0.03, 0.02, 0.72, 0.03], [0.24, -0.14, 0.94, 0.02]], 'wood_dark', 4),
    ...foliage(crown, variant + 1, 4, 0.27),
  ]
} // biome-ignore format: a table

const FIRS = [
  { height: 3.4, radius: 0.88, tiers: 6 },
  { height: 3.7, radius: 0.76, tiers: 7 },
  { height: 3.05, radius: 0.94, tiers: 5 },
]

// A flat branch which leaves the trunk and droops to its tip.
const bough = (z: number, angle: number, reach: number, drop: number, color: Color, open = false): Part => {
  const point = (along: number, across: number, up: number): Vec3 => {
    const [c, s] = [Math.cos(angle), Math.sin(angle)]
    return [c * along * reach - s * across * reach, s * along * reach + c * across * reach, z + up]
  }
  return blade(
    [
      point(0.04, 0, 0),
      point(0.5, -0.4, -drop * 0.6),
      point(0.66, -0.15, -drop * 0.65),
      point(1, 0, -drop),
      point(0.66, 0.15, -drop * 0.65),
      point(0.5, 0.4, -drop * 0.6),
    ],
    point(0.46, 0, -drop * 0.15),
    open ? undefined : point(0.46, 0, -drop * 0.8),
    color,
  )
}

export const fir = (variant: number, snowy = false): Part[] => {
  const { height, radius, tiers } = FIRS[variant]!
  const seed = variant * 31 + 1
  const boughs = 8
  return [
    wood([[0, 0, 0, 0.15], [0, 0, 0.3, 0.1], [0, 0, height * 0.94, 0.02]], 'wood_dark', 6),
    ...roots(0.26, 0.05, seed),
    ...spread(Array.from({ length: tiers }), (_, i) => {
      const t = i / tiers
      const at = height * (0.24 + t * 0.64)
      const reach = radius * (1 - t * 0.72)
      const drop = reach * 0.42
      return Array.from({ length: boughs }, (_, k) => {
        const angle = (2 * Math.PI * k) / boughs + i * 0.4 + 0.18 * jitter(seed + i * 11 + k)
        const length = reach * (1 + 0.12 * jitter(seed + i * 13 + k))
        const z = at + 0.06 * jitter(seed + i * 5 + k)
        return [
          bough(z, angle, length, drop, (i + k) % 3 ? 'leaf_dark' : 'olive_dark'),
          ...(snowy ? [bough(z + 0.075 + t * 0.02, angle, length * 0.74, drop * 0.62, 'snow', true)] : []),
        ]
      }).flat()
    }),
    ...spread([0, 1, 2, 3, 4], (k) => bough(height * 0.93, k * 1.257, radius * 0.24, radius * 0.22, snowy ? 'snow' : 'leaf_dark')),
    { ...skirt([0, 0, height * 0.82], radius * 0.25, height * 0.18, snowy ? 'snow' : 'leaf_dark', seed, 6), smooth: false },
  ]
} // biome-ignore format: a table

export const bareTree = (variant: number): Part[] => {
  const branches: [from: number, angle: number, length: number, rise: number][] = variant
    ? [[1.0, 0.4, 0.75, 0.55], [1.35, 2.7, 0.8, 0.6], [1.65, 4.6, 0.6, 0.65], [2.0, 1.6, 0.45, 0.5]]
    : [[1.1, 1.2, 0.7, 0.5], [1.4, 3.6, 0.75, 0.7], [1.75, 5.4, 0.55, 0.5], [2.05, 2.4, 0.42, 0.45]] // biome-ignore format: a table
  return [
    wood(
      [
        [0, 0, 0, 0.2],
        [0.02, 0, 0.3, 0.14],
        [0.08, 0.03, 0.9, 0.12],
        [0.08, 0.03, 1.3, 0.1],
        [0, 0.08, 2, 0.06],
        [0.1, 0, 2.6, 0.012],
      ],
      'wood_dark',
      7,
    ),
    ...roots(0.34, 0.07, variant * 7 + 2),
    ...spread(branches, ([from, angle, length, rise], i) => {
      const [c, s] = [Math.cos(angle), Math.sin(angle)]
      const bend: Vec3 = [0.05 + c * length * 0.55, 0.04 + s * length * 0.55, from + rise * 0.35]
      const end: Vec3 = [c * length, s * length, from + rise]
      const fork: Vec3 = [bend[0] - s * 0.28, bend[1] + c * 0.28, bend[2] + 0.3]
      return [
        wood([[0.05, 0.03, from, 0.065], [...bend, 0.038], [...end, 0.01]], 'wood_dark'),
        wood([[...bend, 0.028], [...fork, 0.008]], 'wood_dark', 4),
        wood([[...add(bend, add(end, bend, -1), 0.5), 0.018], [end[0] + s * 0.2, end[1] - c * 0.2, end[2] - 0.04 + 0.06 * jitter(i), 0.008]], 'wood_dark', 4),
      ] // biome-ignore format: a table
    }),
    // A limb broken off, and the hollow it left on the other side.
    wood(
      [
        [0.07, 0.02, 0.72, 0.07],
        [variant ? -0.2 : 0.34, -0.16, 0.9, 0.05],
      ],
      'wood',
      5,
    ),
    { ...blob([0.07, -0.085, 1.2], [0.045, 0.035, 0.11], 'charcoal', variant + 2, 0.15), smooth: false },
  ]
}

const FRONDS = 9

const frond = (from: Vec3, angle: number, length: number, droop: number, color: Color, leaflets = [0.15, 0.36, 0.57, 0.78]): Part[] => {
  const [c, s] = [Math.cos(angle), Math.sin(angle)]
  const spine = (t: number): Vec3 => {
    const out = length * t * (1 - 0.18 * t * droop)
    return [from[0] + c * out, from[1] + s * out, from[2] + length * (0.45 * t - 0.75 * droop * t * t)]
  }
  return [
    wood(
      [
        [...spine(0), 0.028],
        [...spine(0.5), 0.018],
        [...spine(0.9), 0.008],
      ],
      'olive',
      3,
    ),
    ...spread(leaflets, (t) =>
      [-1, 1].map((side) => {
        const reach = length * 0.27 * (1 - 0.45 * t)
        const end = spine(t + 0.23)
        return leaf(spine(t), [end[0] - s * side * reach, end[1] + c * side * reach, end[2] - reach * 0.4], length * 0.075, color)
      }),
    ),
    leaf(spine(0.82), spine(1.08), length * 0.05, color),
  ]
}

export const palmTree = (variant: number): Part[] => {
  const [lean, height] = variant ? [-0.34, 2.95] : [0.26, 2.7]
  const top: Vec3 = [lean, 0, height]
  const segments = 9
  const trunk = (i: number): Vec3 => [lean * (i / segments) ** 2, 0, (height * i) / segments]
  const girth = (i: number) => (i === 0 ? 0.18 : 0.13 - (0.045 * i) / segments)
  return [
    // Each ring of scars flares over the one below.
    ...spread(Array.from({ length: segments }), (_, i) =>
      wood(
        [
          [...trunk(i), girth(i) * 0.82],
          [...trunk(i + 1), girth(i) * 1.12],
        ],
        i % 2 ? 'wood' : 'wood_dark',
        7,
      ),
    ),
    ...roots(0.24, 0.05, variant + 3),
    wood(
      [
        [...add(top, [0, 0, -0.06]), 0.1],
        [...add(top, [0, 0, 0.14]), 0.12],
        [...add(top, [0, 0, 0.34]), 0.02],
      ],
      'olive',
      7,
    ),
    ...spread(Array.from({ length: FRONDS }), (_, i) =>
      frond(
        add(top, [0, 0, i % 2 ? 0.16 : 0.08]),
        (2 * Math.PI * i) / FRONDS + 0.22 * jitter(variant * 20 + i),
        1.3 + 0.16 * jitter(variant * 20 + i + 40),
        (i % 2 ? 0.8 : 1.1) + 0.15 * jitter(variant * 20 + i + 80),
        i % 2 ? 'leaf' : 'leaf_dark',
      ),
    ),
    // Dead leaves hanging under the crown.
    ...spread([0.9, 3.2, 5.1], (angle) => frond(add(top, [0, 0, -0.08]), angle + variant, 0.75, 1.9, 'khaki', [0.3, 0.65])),
    ...spread([0, 2.1, 4.2], (angle, i) => [
      { ...blob(add(top, toward(angle, 0.14, -0.1)), [0.09, 0.09, 0.11], 'wood_dark', i, 0), smooth: false },
    ]),
  ]
}

const SHRUBS: Tuft[][] = [
  [
    [[-0.22, 0.04, 0.24], [0.3, 0.28, 0.32], 'leaf_dark'],
    [[0.22, -0.08, 0.2], [0.28, 0.27, 0.28], 'olive'],
    [[0.06, 0.15, 0.27], [0.27, 0.22, 0.34], 'leaf_dark'],
    [[-0.04, -0.14, 0.18], [0.24, 0.2, 0.24], 'leaf'],
  ],
  [
    [[0.02, 0.02, 0.28], [0.32, 0.3, 0.38], 'leaf_dark'],
    [[-0.28, -0.06, 0.18], [0.23, 0.24, 0.26], 'olive'],
    [[0.29, 0.05, 0.17], [0.22, 0.24, 0.24], 'leaf_dark'],
    [[0.06, -0.18, 0.15], [0.22, 0.18, 0.2], 'leaf'],
  ],
  [
    [[-0.25, 0, 0.21], [0.27, 0.3, 0.3], 'leaf_dark'],
    [[0.17, 0.05, 0.27], [0.3, 0.28, 0.36], 'olive'],
    [[0.04, -0.17, 0.15], [0.23, 0.19, 0.2], 'leaf'],
    [[0.34, -0.1, 0.13], [0.16, 0.18, 0.18], 'leaf_dark'],
  ],
] // biome-ignore format: a table

export const shrub = (variant: number): Part[] => [
  ...foliage(SHRUBS[variant]!, variant + 4, 11, 0.16),
  // Bare twigs sticking out.
  ...spread(
    [0.6, 2.5, 4.4],
    (angle, i) =>
    wood([[...toward(angle + variant, 0.18, 0.2), 0.018], [...toward(angle + variant, 0.44, 0.52 + 0.05 * jitter(variant + i)), 0.008]], 'wood_dark', 3), // biome-ignore format: a table
  ),
]

export const trimmedHedge = (variant: number): Part[] => {
  const seed = variant * 3 + 1
  const leaves = (count: number, salt: number, place: (u: number, v: number, turn: number) => [from: Vec3, way: Vec3]) =>
    Array.from({ length: count }, (_, i) => {
      const [from, way] = place((i + 0.5) / count, jitter(seed * salt + i), jitter(seed * salt + i + 70))
      return leaf(from, add(from, unit(way), 0.1), 0.045, i % 3 === 0 ? 'leaf' : i % 3 === 1 ? 'olive' : 'leaf_dark')
    })
  return [
    { ...clipped([1.88, 0.54, 1.13], 'leaf_dark', seed, 0.13, 0.045), smooth: false },
    ...leaves(40, 11, (u, v, turn) => [
      [(u - 0.5) * 1.7, v * 0.2, 1.11],
      [turn, jitter(u * 90), 0.45],
    ]),
    ...spread([-1, 1], (side) =>
      leaves(28, 13 + side, (u, v, turn) => [
        [(u - 0.5) * 1.74, side * 0.235, 0.62 + v * 0.42],
        [turn, side, 0.2],
      ]),
    ),
    ...spread([-1, 1], (side) =>
      leaves(7, 17 + side, (u, v, turn) => [
        [side * 0.9, v * 0.2, 0.25 + u * 0.8],
        [side, turn, 0.3],
      ]),
    ),
    ...spread([-0.62, 0.05, 0.7], (x, i) => [
      wood(
        [
          [x, -0.29, 0, 0.022],
          [x + 0.06 * jitter(seed + i), -0.27, 0.34, 0.012],
        ],
        'wood_dark',
        4,
      ),
    ]),
  ]
}
