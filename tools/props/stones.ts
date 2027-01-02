import { type Color, palette, spread } from './kit.ts'
import type { Part, Vec3 } from './mesh.ts'
import { jitter, limb } from './organic.ts'

type Lump = readonly [at: Vec3, radii: Vec3, color: Color]

const SIDES = 7

// Height and width of each ledge, as shares of the lump.
const LEDGES = [
  [0, 0.92],
  [0.42, 1],
  [0.5, 0.86],
  [0.92, 0.64],
] as const

// A broken stone with flat faces and ledges, half buried. It returns its flat top apart, which can bear moss or snow.
const crag = ([x, y, z]: Vec3, [rx, ry, rz]: Vec3, color: Color, seed: number) => {
  const height = z + rz
  const slope = [0.16 * jitter(seed + 1), 0.16 * jitter(seed + 2)] as const
  const rings = LEDGES.map(([share, width], k) =>
    Array.from({ length: SIDES }, (_, i): Vec3 => {
      const angle = (2 * Math.PI * i) / SIDES + 0.36 * jitter(seed * 20 + i)
      const reach = width * (0.9 + 0.17 * jitter(seed * 30 + i) + 0.11 * jitter(seed * 40 + i + k * SIDES))
      const [c, s] = [Math.cos(angle) * reach, Math.sin(angle) * reach]
      const tilt = share * (2 * (c * slope[0] + s * slope[1]) + 0.1 * jitter(seed * 50 + i) + 0.05 * jitter(seed * 60 + i + k * SIDES))
      return [x + c * rx, y + s * ry, height * (share + tilt)]
    }),
  )
  const top = rings.at(-1)!
  const crown: Vec3 = [x + 0.14 * rx * jitter(seed + 3), y, height * 1.01]
  const part: Part = {
    color: palette.index(color),
    vertices: [...rings.flat(), crown],
    faces: [
      ...rings.slice(1).flatMap((_, k) =>
        Array.from({ length: SIDES }, (_, i) => {
          const [a, b] = [k * SIDES + i, k * SIDES + ((i + 1) % SIDES)]
          return (i + k) % 2
            ? [
                [a, b, b + SIDES],
                [a, b + SIDES, a + SIDES],
              ]
            : [
                [a, b, a + SIDES],
                [b, b + SIDES, a + SIDES],
              ]
        }).flat(),
      ),
      ...Array.from({ length: SIDES }, (_, i) => {
        const first = (LEDGES.length - 1) * SIDES
        return [first + i, first + ((i + 1) % SIDES), LEDGES.length * SIDES]
      }),
    ],
  }
  return { part, top, crown }
}

// A thin layer lying over the top of a crag, ragged at its edge.
const cover = ({ top, crown }: ReturnType<typeof crag>, color: Color, seed: number): Part => {
  const spill = top.map(([px, py, pz], i): Vec3 => {
    const share = 0.88 + 0.3 * jitter(seed * 13 + i)
    return [crown[0] + (px - crown[0]) * share, crown[1] + (py - crown[1]) * share, crown[2] + (pz - crown[2]) * share + 0.016]
  })
  return {
    color: palette.index(color),
    vertices: [...spill, [crown[0], crown[1], crown[2] + 0.035]],
    faces: spill.map((_, i) => [i, (i + 1) % SIDES, SIDES]),
  }
}

// Chips fallen around the foot.
const pebbles = (spots: readonly (readonly [number, number, number])[], seed: number): Part[] =>
  spots.map(([x, y, size], i) => crag([x, y, 0], [size, size * 0.8, size * 0.8], i % 2 ? 'stone' : 'stone_dark', seed + i * 3).part)

const group = (each: readonly Lump[], seed: number): Part[] => {
  const crags = each.map(([at, radii, color], i) => crag(at, radii, color, seed * 9 + i))
  return [...crags.map(({ part }) => part), cover(crags[0]!, 'olive', seed)]
}

// biome-ignore format: a table
const ROCKS: Lump[][] = [
  [
    [[-0.05, 0.03, 0.2], [0.48, 0.44, 0.64], 'stone'],
    [[0.34, -0.26, 0.08], [0.23, 0.2, 0.26], 'stone_dark'],
  ],
  [
    [[0.08, 0, 0.18], [0.44, 0.46, 0.68], 'stone'],
    [[-0.32, 0.18, 0.12], [0.26, 0.28, 0.32], 'stone_dark'],
  ],
  [
    [[-0.12, -0.04, 0.2], [0.42, 0.44, 0.64], 'stone'],
    [[0.3, 0.12, 0.14], [0.27, 0.34, 0.38], 'stone_dark'],
  ],
]

// biome-ignore format: a table
const CHIPS: [number, number, number][][] = [
  [[-0.38, -0.36, 0.1], [0.42, 0.3, 0.08], [0.12, -0.44, 0.06]],
  [[0.4, -0.32, 0.11], [-0.2, -0.43, 0.07], [0.46, 0.24, 0.08]],
  [[-0.44, 0.26, 0.09], [0.2, -0.4, 0.1], [-0.4, -0.3, 0.06]],
]

export const rockOf = (variant: number): Part[] => [...group(ROCKS[variant]!, variant + 1), ...pebbles(CHIPS[variant]!, variant * 11 + 2)]

// biome-ignore format: a table
const BOULDERS: Lump[][] = [
  [
    [[-0.26, 0, 0.5], [0.94, 0.9, 1.3], 'stone'],
    [[0.66, 0.2, 0.28], [0.56, 0.62, 0.8], 'stone_dark'],
    [[0.5, -0.58, 0.14], [0.4, 0.36, 0.42], 'stone'],
  ],
  [
    [[0.26, 0, 0.5], [0.92, 0.9, 1.32], 'stone'],
    [[-0.64, -0.18, 0.34], [0.6, 0.68, 0.94], 'stone_dark'],
    [[-0.46, 0.62, 0.14], [0.42, 0.36, 0.44], 'stone'],
  ],
]

export const boulderOf = (variant: number): Part[] => [
  ...group(BOULDERS[variant]!, variant + 5),
  ...pebbles(
    variant
      ? [[0.5, -0.82, 0.18], [-0.9, 0.5, 0.14], [-0.3, -0.84, 0.12], [0.98, 0.52, 0.1]]
      : [[-0.86, -0.64, 0.19], [0.06, -0.86, 0.13], [-0.94, 0.56, 0.12], [1.08, -0.36, 0.1]], // biome-ignore format: a table
    variant * 13 + 4,
  ),
]

// Snow piled by the wind: a long gentle side, a sharp crest and a short steep one, with ripples.
const bank = ([x, y]: readonly [number, number], [rx, ry, rz]: Vec3, seed: number): Part => {
  const around = 16
  const widths = [1, 0.82, 0.6, 0.36, 0.14]
  const heights = [0, 0.3, 0.52, 0.86, 0.98]
  const rings = widths.map((width, k) =>
    Array.from({ length: around }, (_, i): Vec3 => {
      const angle = (2 * Math.PI * i) / around
      const reach = width * (1 + 0.14 * jitter(seed * 20 + i) * (1 - k * 0.2))
      const [c, s] = [Math.cos(angle) * reach, Math.sin(angle) * reach]
      const lee = s > 0 ? 1 - 0.3 * s : 1
      const ripple = k === 2 ? -0.08 : 0
      return [x + c * rx, y + (s * lee + 0.18 * width ** 0.5 * (1 - width)) * ry, rz * (heights[k]! + ripple * Math.max(0, -s))]
    }),
  )
  return {
    color: palette.index('snow'),
    vertices: [...rings.flat(), [x, y + 0.2 * ry, rz]],
    faces: [
      ...rings.slice(1).flatMap((_, k) =>
        Array.from({ length: around }, (_, i) => {
          const [a, b] = [k * around + i, k * around + ((i + 1) % around)]
          return [
            [a, b, b + around],
            [a, b + around, a + around],
          ]
        }).flat(),
      ),
      ...Array.from({ length: around }, (_, i) => {
        const first = (widths.length - 1) * around
        return [first + i, first + ((i + 1) % around), widths.length * around]
      }),
    ],
  }
}

// Dead grass poking through.
const tuft = (x: number, y: number, z: number, seed: number): Part[] =>
  Array.from({ length: 6 }, (_, i) => {
    const angle = i * 1.05 + jitter(seed + i)
    const reach = 0.09 + 0.04 * jitter(seed + i + 9)
    return limb(
      [
        [x, y, z, 0.012],
        [x + Math.cos(angle) * reach, y + Math.sin(angle) * reach, z + 0.2 + 0.07 * jitter(seed + i + 4), 0.008],
      ],
      i % 2 ? 'khaki' : 'wood_light',
      3,
    )
  })

const DRIFTS: (readonly [at: readonly [number, number], radii: Vec3])[][] = [
  [
    [[-0.14, 0], [0.76, 0.58, 0.5]],
    [[0.38, -0.1], [0.52, 0.44, 0.34]],
  ],
  [
    [[0.12, 0.03], [0.78, 0.56, 0.5]],
    [[-0.4, -0.12], [0.5, 0.46, 0.32]],
  ],
] // biome-ignore format: a table

export const driftOf = (variant: number): Part[] => {
  const side = variant ? -1 : 1
  return [
    ...DRIFTS[variant]!.map(([at, radii], i) => bank(at, radii, variant * 5 + i + 1)),
    ...spread(
      [
        [-0.62 * side, -0.34, 0.06],
        [0.5 * side, 0.28, 0.06],
        [0.1 * side, -0.46, 0.08],
      ] as const,
      ([x, y, z], i) => tuft(x, y, z, variant * 10 + i),
    ),
    crag([0.72 * side, -0.34, 0], [0.14, 0.12, 0.17], 'stone_dark', variant + 8).part,
    ...pebbles([[-0.76 * side, 0.22, 0.08]], variant + 20),
  ]
}
