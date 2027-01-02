import { hull, strut } from '../hull.ts'
import { ball, box, type Color, corners, cyl, lathe, palette, shift, spread, table, tube, turned } from '../kit.ts'
import { move, type Part, rotate, type Vec3 } from '../mesh.ts'
import { roadWheels } from '../wheels.ts'

// A solid ribbon through `xs`, bent in depth along `depth`.
const bent = (xs: readonly number[], depth: (x: number) => number, z: number, height: number, thick: number, color: Color): Part => {
  const vertices = xs.flatMap((x): Vec3[] => {
    const y = depth(x)
    return [
      [x, y + thick / 2, z],
      [x, y - thick / 2, z],
      [x, y - thick / 2, z + height],
      [x, y + thick / 2, z + height],
    ]
  })
  const last = (xs.length - 1) * 4
  const faces = xs.slice(1).flatMap((_, k) => [0, 1, 2, 3].map((i) => [k * 4 + i, k * 4 + 4 + i, k * 4 + 4 + ((i + 1) % 4), k * 4 + ((i + 1) % 4)])) // biome-ignore format: a strip
  return { vertices, faces: [...faces, [0, 1, 2, 3], [last + 3, last + 2, last + 1, last]], color: palette.index(color) }
}

// A flat bar from one point to another, in any direction.
const bar = ([x, y, z]: Vec3, [tx, ty, tz]: Vec3, wide: number, high: number, color: Color): Part => {
  const [dx, dy, dz] = [tx - x, ty - y, tz - z]
  const flat = Math.hypot(dx, dy)
  const along = box(0, 0, -high / 2, Math.hypot(flat, dz), wide, high, color)
  const tilted = rotate(move(along, Math.hypot(flat, dz) / 2, 0, 0), (-Math.atan2(dz, flat) * 180) / Math.PI, 'Y')
  return move(rotate(tilted, (Math.atan2(dy, dx) * 180) / Math.PI, 'Z'), x, y, z)
}

// A filled sack lying along X, pinched at both ends.
const bag = (x: number, y: number, z: number, color: Color) =>
  move(
    turned(
      [
        hull(
          [
            [-0.31, 0.045, 0.16, 0.1],
            [-0.245, 0.005, 0.2, 0.17],
            [0.245, 0.005, 0.2, 0.17],
            [0.31, 0.045, 0.16, 0.1],
          ],
          color,
          0.06,
        ),
      ],
      90,
    )[0]!,
    x,
    y,
    z,
  )

export const sandbags = () =>
  spread([0, 1, 2, 3, 4], (row) =>
    Array.from({ length: row % 2 ? 2 : 3 }, (_, i) => {
      const x = (i - (row % 2 ? 0.5 : 1)) * 0.64
      const nudge = ((row * 3 + i * 5) % 4) * 0.012 - 0.018
      return [
        bag(x, nudge, row * 0.188, (row + i) % 3 ? 'sand' : 'khaki'),
        // The stitched seam along the top.
        box(x, nudge, row * 0.188 + 0.196, 0.44, 0.014, 0.012, 'wood_light'),
      ]
    }).flat(),
  )

// A slice of a striped plank, slanted unless it is cut square at an end of the plank.
const stripe = (from: number, to: number, color: Color): Part => {
  const part = box((from + to) / 2, 0, 0.7, to - from, 0.055, 0.2, color)
  const lean = (x: number, z: number) => (Math.abs(x) > 0.99 ? x : x + z - 0.8)
  return { ...part, vertices: part.vertices.map(([x, y, z]) => [lean(x, z), y, z]) }
}

export const barrier = () => [
  ...Array.from({ length: 10 }, (_, i) => stripe(-1 + i * 0.2, -0.8 + i * 0.2, i % 2 ? 'white' : 'red')),
  tube(0, 0, 0.4, 0.025, 1.64, 'iron', 'X', 8),
  ...spread([-0.8, 0.8], (x) => [
    strut([x, -0.18, 0.03], [x, -0.025, 0.93], 0.055, 'iron'),
    strut([x, 0.18, 0.03], [x, 0.025, 0.93], 0.055, 'iron'),
    box(x, 0, 0.24, 0.035, 0.27, 0.035, 'iron'),
    ...spread([-0.18, 0.18], (y) => box(x, y, 0, 0.14, 0.09, 0.04, 'charcoal')),
    box(x, 0, 0.92, 0.11, 0.1, 0.05, 'charcoal'),
    lathe([[0.05, 0], [0.05, 0.04], [0.032, 0.075], [0, 0.085]], 8, 'orange', x, 0, 0.97), // biome-ignore format: a profile
  ]),
]

export const concreteBlock = () => {
  const along = (z: number, top: number, half: number, topHalf: number, color: Color) =>
    turned(
      [
        hull(
          [
            [-0.98, z, top, half - 0.02, topHalf - 0.02],
            [-0.94, z, top, half, topHalf],
            [0.94, z, top, half, topHalf],
            [0.98, z, top, half - 0.02, topHalf - 0.02],
          ],
          color,
          0.03,
        ),
      ],
      90,
    )
  return [
    ...along(0, 0.25, 0.3, 0.29, 'stone'),
    ...along(0.24, 0.9, 0.26, 0.14, 'stone'),
    ...spread([-1, 1], (side) => [
      ...[-0.34, 0.34].map((x) => strut([x, side * 0.258, 0.27], [x, side * 0.14, 0.885], 0.016, 'stone_dark')),
      // Drain slots and the worn edge of the foot.
      ...[-0.62, 0.62].map((x) => box(x, side * 0.297, 0, 0.3, 0.014, 0.1, 'charcoal')),
      box(0, side * 0.296, 0.17, 1.84, 0.012, 0.018, 'stone_dark'),
    ]),
    // Lifting loops, and the pins that couple one block to the next.
    ...spread([-0.62, 0.62], (x) => [
      box(x, 0, 0.895, 0.24, 0.1, 0.012, 'stone_dark'),
      ...[-0.06, 0.06].map((dx) => box(x + dx, 0, 0.9, 0.022, 0.022, 0.05, 'iron')),
      box(x, 0, 0.945, 0.15, 0.024, 0.022, 'iron'),
    ]),
    ...spread([-0.985, 0.985], (x) => [box(x, 0, 0.35, 0.03, 0.1, 0.42, 'stone_dark'), cyl(x, 0, 0.44, 0.02, 0.26, 'iron', 6)]),
  ]
}

// An I-beam standing along Z, centred on the origin.
const girder = (half: number): Part[] => [
  box(0, 0, -half, 0.022, 0.1, half * 2, 'iron'),
  ...spread([-0.054, 0.054], (y) => box(0, y, -half, 0.095, 0.016, half * 2, 'iron')),
  ...spread([-half + 0.1, -0.22, 0.22, half - 0.1], (z) => [-1, 1].map((side) => tube(side * 0.016, 0, z, 0.018, 0.02, 'steel', 'X', 6))),
]
export const hedgehog = () => {
  const half = 0.87
  const beams = [girder(half), girder(half).map((part) => rotate(part, 90, 'Y')), girder(half).map((part) => rotate(part, 90, 'X'))].flat()
  const gussets = [
    box(0, 0, -0.009, 0.32, 0.32, 0.018, 'stone_dark'),
    box(0, -0.009, -0.16, 0.32, 0.018, 0.32, 'stone_dark'),
    box(-0.009, 0, -0.16, 0.018, 0.32, 0.32, 'stone_dark'),
  ]
  // Turned so that the three beams stand on one end each.
  return shift(
    [...beams, ...gussets].map((part) => rotate(rotate(part, -45, 'Z'), -54.74, 'Y')),
    0,
    0,
    half * 0.577 + 0.045,
  )
}

// A knob on a face looking to -y.
const knob = (x: number, y: number, z: number, r: number, color: Color = 'black') => [
  tube(x, y, z, r, 0.035, color, 'Y', 8),
  box(x, y - 0.019, z, 0.01, 0.008, r * 1.6, 'cream'),
]

export const radio = () => [
  ...table(1.4, 0.7, 0.72),
  ...spread([-0.28, 0.28], (y) => box(0, y, 0.61, 1.2, 0.025, 0.07, 'wood_dark')),
  box(0.35, -0.3, 0.6, 0.4, 0.04, 0.08, 'wood'),
  box(0.35, -0.325, 0.63, 0.1, 0.015, 0.018, 'steel'),
  // The transceiver.
  ...shift(
    turned(
      [
        hull(
          [
            [-0.36, 0.72, 1.22, 0.2],
            [0.36, 0.72, 1.22, 0.2],
          ],
          'olive',
          0.035,
        ),
      ],
      90,
    ),
    -0.27,
    0.1,
  ),
  box(-0.27, -0.103, 0.75, 0.66, 0.012, 0.43, 'olive_dark'),
  box(-0.4, -0.113, 1.01, 0.32, 0.012, 0.11, 'lamp'),
  box(-0.37, -0.121, 1.015, 0.01, 0.008, 0.1, 'red'),
  ...[-0.5, -0.36, -0.22].flatMap((x) => knob(x, -0.122, 0.86, 0.045)),
  ...[0, 1, 2, 3, 4].map((i) => box(-0.07, -0.113, 0.8 + i * 0.045, 0.18, 0.012, 0.018, 'tyre')),
  ...[-0.11, -0.04].flatMap((x) => knob(x, -0.122, 1.08, 0.027)),
  ...spread([-0.47, -0.07], (x) => box(x, 0.1, 1.2, 0.03, 0.03, 0.055, 'steel')),
  box(-0.27, 0.1, 1.25, 0.43, 0.035, 0.022, 'steel'),
  ...[0.02, 0.1, 0.18].map((y) => box(-0.27, y + 0.08, 1.218, 0.4, 0.02, 0.01, 'charcoal')),
  // The power pack and its whip.
  box(0.4, 0.12, 0.72, 0.36, 0.32, 0.28, 'field_grey'),
  box(0.4, 0.12, 0.995, 0.38, 0.34, 0.025, 'iron'),
  ...[0.31, 0.49].flatMap((x) => knob(x, -0.055, 0.86, 0.035)),
  box(0.4, -0.045, 0.93, 0.03, 0.02, 0.03, 'alert'),
  cyl(0.5, 0.2, 1.02, 0.03, 0.06, 'black', 6),
  cyl(0.5, 0.2, 1.08, 0.009, 0.75, 'steel', 5),
  // Morse key, headphones and the log.
  box(0.18, -0.21, 0.72, 0.15, 0.1, 0.025, 'black'),
  box(0.18, -0.21, 0.755, 0.15, 0.022, 0.014, 'steel'),
  cyl(0.23, -0.21, 0.765, 0.028, 0.025, 'black', 8),
  ...spread([-0.5, -0.32], (x) => [cyl(x, -0.23, 0.72, 0.065, 0.045, 'black', 10), cyl(x, -0.23, 0.765, 0.04, 0.012, 'iron', 8)]),
  bar([-0.5, -0.18, 0.765], [-0.41, -0.13, 0.765], 0.025, 0.018, 'charcoal'),
  bar([-0.41, -0.13, 0.765], [-0.32, -0.18, 0.765], 0.025, 0.018, 'charcoal'),
  box(0.5, -0.19, 0.72, 0.2, 0.26, 0.016, 'cream'),
  box(0.48, -0.19, 0.741, 0.014, 0.2, 0.014, 'red'),
]

// A tape reel facing -y, with three spokes over the wound tape.
const reel = (x: number, z: number, wound: number): Part[] => [
  tube(x, -0.305, z, wound, 0.025, 'wood_dark', 'Y', 16),
  tube(x, -0.33, z, 0.1, 0.02, 'steel', 'Y', 10),
  ...[0, 120, 240].map((degrees) => move(rotate(box(0, 0, 0.07, 0.06, 0.016, 0.19, 'steel'), degrees, 'Y'), x, -0.338, z)),
  tube(x, -0.355, z, 0.04, 0.025, 'black', 'Y', 8),
]

export const tapeRecorder = () => [
  box(0, 0.02, 0, 1.34, 0.54, 0.1, 'charcoal'),
  hull(
    [
      [-0.28, 0.1, 1.7, 0.7],
      [0.3, 0.1, 1.7, 0.7],
    ],
    'field_grey',
    0.05,
  ),
  box(0, -0.283, 0.9, 1.28, 0.012, 0.72, 'iron'),
  ...reel(-0.34, 1.32, 0.23),
  ...reel(0.34, 1.32, 0.16),
  // The tape and the head block it runs through.
  bar([-0.34, -0.312, 1.09], [-0.12, -0.312, 0.97], 0.012, 0.012, 'wood_dark'),
  bar([0.34, -0.312, 1.16], [0.12, -0.312, 0.97], 0.012, 0.012, 'wood_dark'),
  box(0, -0.312, 0.93, 0.28, 0.05, 0.09, 'steel'),
  ...[-0.12, 0.12].map((x) => tube(x, -0.33, 0.97, 0.025, 0.06, 'black', 'Y', 8)),
  ...[-0.05, 0.05].map((x) => box(x, -0.342, 0.945, 0.05, 0.012, 0.06, 'charcoal')),
  // Meters, lamps and keys.
  ...spread([-0.4, -0.13], (x) => [
    box(x, -0.29, 0.66, 0.22, 0.024, 0.17, 'charcoal'),
    box(x, -0.305, 0.68, 0.18, 0.01, 0.12, 'cream'),
    move(rotate(box(0, 0, 0, 0.01, 0.008, 0.095, 'red'), 28, 'Y'), x, -0.313, 0.695),
  ]),
  ...spread([0.09, 0.18, 0.27, 0.36, 0.45], (x, i) => [box(x, -0.3, 0.66, 0.06, 0.05, 0.05, i ? 'cream' : 'red')]),
  ...spread([0.14, 0.4], (x, i) => box(x, -0.295, 0.77, 0.045, 0.025, 0.045, i ? 'alert' : 'screen')),
  box(0, -0.29, 0.605, 1.22, 0.02, 0.018, 'steel'),
  // The louvred lower door.
  box(0, -0.285, 0.17, 1.2, 0.016, 0.38, 'iron'),
  ...[0, 1, 2, 3, 4].map((i) => box(-0.1, -0.297, 0.22 + i * 0.065, 0.8, 0.014, 0.022, 'charcoal')),
  box(0.47, -0.305, 0.3, 0.03, 0.03, 0.16, 'steel'),
  // Vents on the top and the flanks.
  ...[-0.4, -0.2, 0, 0.2, 0.4].map((x) => box(x, 0.06, 1.697, 0.09, 0.32, 0.012, 'charcoal')),
  box(0, -0.18, 1.697, 1.2, 0.016, 0.014, 'steel'),
  ...spread([-0.702, 0.702], (x) => [0.3, 0.38, 0.46, 1.3, 1.38, 1.46].map((z) => box(x, 0.02, z, 0.008, 0.34, 0.025, 'charcoal'))),
]

// A four-sided lattice narrowing from `low` to `high` half widths.
const lattice = (from: number, to: number, low: number, high: number, bays: number, color: Color): Part[] => {
  const at = (i: number) => [from + ((to - from) * i) / bays, low + ((high - low) * i) / bays] as const
  return [
    ...corners(1, 1).map(([x, y]) => strut([x * 2 * low, y * 2 * low, from], [x * 2 * high, y * 2 * high, to], 0.06, color)),
    ...Array.from({ length: bays }, (_, i) => {
      const [[z0, a], [z1, b]] = [at(i), at(i + 1)]
      return [0, 90, 180, 270].flatMap(
        (degrees) =>
        turned([strut([i % 2 ? a : -a, -a, z0], [i % 2 ? -b : b, -b, z1], 0.028, 'iron'), box(0, -b, z1 - 0.02, b * 2, 0.03, 0.035, 'white')], degrees), // biome-ignore format: a face
      )
    }).flat(),
  ]
}

export const antenna = () => [
  box(0, 0, 0, 1.3, 1.3, 0.14, 'stone_dark'),
  box(0, 0, 0.14, 1.05, 1.05, 0.08, 'stone', [0.94, 0.94]),
  ...corners(0.84, 0.84).map(([x, y]) => box(x, y, 0.21, 0.13, 0.13, 0.04, 'iron')),
  ...lattice(0.22, 2.4, 0.42, 0.24, 4, 'red'),
  // The equipment cabinet at the foot.
  box(0, 0, 0.2, 0.34, 0.26, 0.5, 'field_grey'),
  box(0, -0.133, 0.26, 0.26, 0.012, 0.38, 'iron'),
  box(0.08, -0.145, 0.44, 0.025, 0.02, 0.08, 'steel'),
  box(0, 0, 2.38, 0.86, 0.86, 0.05, 'iron'),
  ...corners(0.8, 0.8).map(([x, y]) => box(x, y, 2.42, 0.035, 0.035, 0.34, 'steel')),
  ...[0, 90, 180, 270].flatMap((degrees) => turned([box(0, -0.4, 2.74, 0.83, 0.03, 0.03, 'steel')], degrees)),
  ...[0, 1, 2, 3, 4, 5].map((i) => cyl(0, 0, 2.4 + i * 0.5, 0.075 - i * 0.007, 0.5, i % 2 ? 'white' : 'red', 8, 0.068 - i * 0.007)),
  // Crossed arms carrying rods.
  ...[3.1, 3.8, 4.5].flatMap((z, i) => {
    const half = 0.68 - i * 0.14
    return [
      box(0, 0, z, half * 2, 0.04, 0.04, 'steel'),
      ...[-1, -0.6, 0.6, 1].map((share) => box(share * half, 0, z - 0.13, 0.024, 0.024, 0.3, 'steel')),
    ]
  }),
  tube(0.24, -0.43, 2.62, 0.2, 0.08, 'white', 'Y', 12),
  tube(0.24, -0.485, 2.62, 0.05, 0.04, 'iron', 'Y', 8),
  cyl(0, 0, 5.38, 0.06, 0.04, 'charcoal', 8),
  ball(0, 0, 5.47, 0.065, 'alert', 8),
]

export const radar = () => {
  const curve = (x: number) => -0.24 * (x / 1.1) ** 2
  const span = [-1.1, -0.82, -0.52, -0.2, 0.2, 0.52, 0.82, 1.1]
  return [
    hull(
      [
        [-0.84, 0.1, 0.7, 0.8, 0.76],
        [-0.76, 0.06, 0.7, 0.85, 0.8],
        [0.76, 0.06, 0.7, 0.85, 0.8],
        [0.84, 0.1, 0.7, 0.8, 0.76],
      ],
      'olive',
      0.05,
    ),
    ...corners(1.45, 1.45).map(([x, y]) => box(x, y, 0, 0.22, 0.22, 0.07, 'iron')),
    // Doors, louvres and the top hatches.
    ...spread([-0.35, 0.35], (x) => [
      box(x, -0.843, 0.16, 0.6, 0.012, 0.46, 'olive_dark'),
      ...[0.42, 0.47, 0.52].map((z) => box(x, -0.853, z, 0.4, 0.012, 0.022, 'charcoal')),
      box(x * 0.35, -0.858, 0.3, 0.03, 0.025, 0.09, 'steel'),
    ]),
    ...spread([-0.55, 0.55], (x) => [
      box(x, -0.4, 0.698, 0.4, 0.5, 0.02, 'olive_dark'),
      box(x, -0.55, 0.718, 0.16, 0.03, 0.022, 'steel'),
      ...[0.1, 0.22, 0.34, 0.46].map((y) => box(x, y, 0.698, 0.38, 0.05, 0.012, 'charcoal')),
    ]),
    cyl(0, 0, 0.7, 0.38, 0.1, 'iron', 14),
    cyl(0, 0, 0.8, 0.3, 0.24, 'olive_dark', 12, 0.24),
    cyl(0, 0.04, 1.04, 0.11, 0.55, 'iron', 8),
    box(0, 0.07, 1.5, 0.6, 0.16, 0.18, 'olive_dark'),
    // The open reflector: slats on ribs.
    ...[1.3, 1.46, 1.62, 1.78, 1.94, 2.1, 2.26].map((z) => bent(span, curve, z, 0.085, 0.03, 'steel')),
    ...[-1.08, -0.54, 0, 0.54, 1.08].map((x) => box(x, curve(x) + 0.035, 1.26, 0.05, 0.05, 1.13, 'iron')),
    bent(span, curve, 2.38, 0.04, 0.06, 'iron'),
    bent(span, curve, 1.24, 0.04, 0.06, 'iron'),
    ...spread([-0.54, 0.54], (x) => bar([0, 0.07, 1.57], [x, curve(x) + 0.05, 2.15], 0.05, 0.05, 'iron')),
    // The feed horn out in front.
    bar([0, 0, 1.3], [0, -0.7, 1.74], 0.045, 0.045, 'iron'),
    ...spread([-1, 1], (side) => bar([side * 0.54, curve(0.54), 1.27], [0, -0.68, 1.73], 0.022, 0.022, 'iron')),
    box(0, -0.72, 1.72, 0.17, 0.12, 0.13, 'black', [0.6, 0.7]),
    box(0, -0.785, 1.74, 0.12, 0.012, 0.09, 'charcoal'),
  ]
}

// A spoked gun wheel in the Y-Z plane.
const gunWheel = (x: number, y: number, r: number): Part[] => {
  const side = Math.sign(x)
  const spokes = [0, 45, 90, 135].map((degrees) =>
    move(rotate(box(0, 0, -r * 0.66, 0.035, 0.05, r * 1.32, 'olive'), degrees, 'X'), x + side * 0.02, y, r),
  )
  const rim = Array.from({ length: 12 }, (_, i) => {
    const plank = box(0, 0, r - 0.1, 0.1, r * 0.53, 0.1, 'tyre', [1, 1.12])
    return move(rotate(plank, i * 30, 'X'), x, y, r)
  })
  return [
    ...rim,
    ...spokes,
    tube(x + side * 0.04, y, r, 0.09, 0.1, 'olive_dark', 'X', 10),
    tube(x + side * 0.1, y, r, 0.035, 0.04, 'steel', 'X', 8),
  ]
}

export const fieldGun = () => {
  const lain = (part: Part, z: number) => move(rotate(part, 90, 'X'), 0, 0, z)
  return [
    // Barrel with its muzzle brake, from the breech forward.
    lain(lathe([[0, -0.3], [0.13, -0.3], [0.13, 0.05], [0.1, 0.1], [0.075, 1.25], [0.105, 1.27], [0.105, 1.48], [0.055, 1.48], [0, 1.4]], 10, 'olive_dark'), 0.9), // biome-ignore format: a profile
    ...[-1.33, -1.41].map((y) => box(0, y, 0.87, 0.225, 0.035, 0.06, 'tyre')),
    box(0, 0.38, 0.76, 0.26, 0.2, 0.28, 'iron'),
    box(0.16, 0.4, 0.86, 0.06, 0.04, 0.14, 'steel'),
    tube(0, -0.25, 0.75, 0.07, 1, 'olive', 'Y', 8),
    box(0, 0.12, 0.66, 0.24, 0.62, 0.1, 'olive_dark'),
    // Shield, sloped back at the top, with its hinged lower flap.
    ...spread([-0.4, 0.4], (x) => [
      box(x, -0.08, 0.5, 0.52, 0.045, 0.52, 'olive'),
      box(x, -0.075, 1.02, 0.52, 0.045, 0.22, 'olive', [0.82, 1]),
      box(x, -0.09, 0.22, 0.5, 0.025, 0.25, 'olive_dark'),
      box(x, -0.105, 0.99, 0.48, 0.02, 0.02, 'charcoal'),
      ...[-0.18, 0.18].flatMap((dx) => [0.58, 0.9].map((z) => box(x + dx, -0.108, z, 0.03, 0.012, 0.03, 'steel'))),
    ]),
    box(0, -0.08, 0.5, 0.29, 0.04, 0.3, 'olive'),
    box(-0.32, -0.104, 0.82, 0.14, 0.01, 0.07, 'tyre'),
    tube(0, 0.08, 0.38, 0.05, 1.22, 'iron', 'X', 8),
    ...gunWheel(-0.65, 0.08, 0.38),
    ...gunWheel(0.65, 0.08, 0.38),
    // Laying handwheel and sight.
    tube(-0.28, 0.35, 0.7, 0.11, 0.025, 'iron', 'X', 10),
    tube(-0.2, 0.35, 0.7, 0.02, 0.18, 'steel', 'X', 6),
    box(-0.22, 0.16, 0.9, 0.06, 0.16, 0.08, 'black'),
    // Split trails ending in spades.
    ...spread([-1, 1], (side) => [
      bar([side * 0.16, 0.2, 0.42], [side * 0.5, 1.5, 0.1], 0.11, 0.13, 'olive'),
      box(side * 0.515, 1.53, 0, 0.26, 0.06, 0.2, 'iron'),
      bar([side * 0.42, 1.18, 0.23], [side * 0.54, 1.3, 0.23], 0.028, 0.028, 'steel'),
      bar([side * 0.27, 0.62, 0.38], [side * 0.34, 0.9, 0.31], 0.14, 0.04, 'olive_dark'),
    ]),
    box(0, 0.24, 0.36, 0.44, 0.14, 0.1, 'olive_dark'),
  ]
}

export const missile = () => {
  const lain = (part: Part) => move(rotate(part, 90, 'X'), 0, 0, 1.08)
  const band = (from: number, to: number, r: number, color: Color) => lain(lathe([[r, from], [r, to]], 14, color)) // biome-ignore format: a ring
  const fin = (degrees: number) => {
    const plate = box(0, 0, 0.3, 0.035, 0.7, 0.36, 'iron', [1, 0.42])
    const swept: Part = { ...plate, vertices: plate.vertices.map(([x, y, z]) => [x, y + (z - 0.3) * 0.5, z]) }
    return move(rotate(move(swept, 0, 1.72, 0), degrees, 'Y'), 0, 0, 1.08)
  }
  return [
    // The trailer: a chassis on four axles, its deck and drawbar.
    ...spread([-0.4, 0.4], (x) => box(x, 0, 0.3, 0.14, 4.3, 0.22, 'olive_dark')),
    box(0, 0.05, 0.5, 1.1, 4.3, 0.09, 'olive'),
    ...[-1.4, -0.7, 0, 0.7, 1.4].map((y) => box(0, y, 0.588, 1.06, 0.012, 0.01, 'charcoal')),
    ...roadWheels(0.66, [-1.65, -0.94, 0.94, 1.65], 0.32, 0.22, 'olive'),
    ...spread([-1.65, -0.94, 0.94, 1.65], (y) => tube(0, y, 0.32, 0.05, 1.12, 'iron', 'X', 6)),
    ...spread([-0.68, 0.68], (x) => [-1.295, 1.295].map((y) => box(x, y, 0.62, 0.3, 1.46, 0.05, 'olive_dark'))),
    ...spread([-0.57, 0.57], (x) => [
      box(x, 0, 0.36, 0.08, 0.9, 0.2, 'field_grey'),
      ...[-0.2, 0.2].map((y) => box(x * 1.07, y, 0.44, 0.012, 0.02, 0.09, 'steel')),
      box(x, -2.14, 0.45, 0.12, 0.08, 0.08, 'red'),
      box(x, 2.22, 0.45, 0.16, 0.06, 0.08, 'red'),
    ]),
    ...spread([-1, 1], (side) => bar([side * 0.36, -2.1, 0.4], [0, -2.36, 0.4], 0.08, 0.08, 'iron')),
    tube(0, -2.37, 0.4, 0.06, 0.06, 'iron', 'Y', 8),
    // Saddles and straps.
    ...spread([-1, 0.95], (y) => [
      box(0, y, 0.58, 0.8, 0.22, 0.2, 'olive_dark', [0.75, 1]),
      ...spread([-0.34, 0.34], (x) => box(x, y, 0.76, 0.1, 0.2, 0.16, 'olive_dark')),
      band(-y - 0.05, -y + 0.05, 0.383, 'charcoal'),
    ]),
    // The missile, from its nozzle to its nose.
    lain(lathe([[0, -1.95], [0.2, -2.18], [0.25, -2.18], [0.2, -1.95]], 14, 'charcoal')), // biome-ignore format: a profile
    lain(lathe([[0.22, -1.97], [0.37, -1.75], [0.37, 1.4], [0.33, 1.75], [0.23, 2.08], [0.11, 2.3], [0, 2.36]], 14, 'white')), // biome-ignore format: a profile
    lain(
      lathe(
        [
          [0.236, 2.085],
          [0.116, 2.31],
          [0, 2.372],
        ],
        14,
        'red',
      ),
    ),
    band(1.28, 1.44, 0.378, 'red'),
    band(-1.6, -1.44, 0.378, 'red'),
    ...[-0.5, 0.35].map((at) => band(at, at + 0.018, 0.376, 'iron')),
    box(0, -0.1, 1.44, 0.2, 0.5, 0.018, 'iron'),
    ...[45, 135, 225, 315].map(fin),
  ]
}

export const tent = () => {
  const along = (parts: readonly Part[]) => turned(parts, 90)
  const slope = (y: number) => 2.08 - (Math.abs(y) / 1.5) * 0.98
  return [
    ...along([
      hull(
        [
          [-1.88, 0, 1.18, 1.4, 1.36],
          [1.88, 0, 1.18, 1.4, 1.36],
        ],
        'olive',
        0.02,
      ),
      hull(
        [
          [-1.95, 1.08, 2.1, 1.5, 0.06],
          [1.95, 1.08, 2.1, 1.5, 0.06],
        ],
        'olive_dark',
        0.03,
      ),
    ]),
    // Ridge, roof seams and the eaves.
    box(0, 0, 2.08, 3.94, 0.12, 0.05, 'khaki'),
    ...spread([-1.3, -0.65, 0, 0.65, 1.3], (x) => [-1.5, 1.5].map((y) => strut([x, y, 1.115], [x, y * 0.05, 2.09], 0.03, 'olive'))),
    ...spread([-1.485, 1.485], (y) => box(0, y, 1.08, 3.92, 0.04, 0.06, 'khaki')),
    // Windows with their flaps rolled up.
    ...spread([-1, 1], (side) =>
      [-1.2, 0, 1.2].flatMap((x) => [
        box(x, side * 1.395, 0.45, 0.48, 0.02, 0.4, 'khaki'),
        box(x, side * 1.409, 0.49, 0.38, 0.012, 0.31, 'pane'),
        box(x, side * 1.418, 0.49, 0.022, 0.012, 0.31, 'khaki'),
        tube(x, side * 1.415, 0.88, 0.045, 0.52, 'khaki', 'X', 8),
      ]),
    ),
    ...spread([-1, 1], (side) => box(0, side * 1.41, 0, 3.74, 0.05, 0.09, 'olive_dark')),
    // The door, its flaps tied back.
    box(1.945, 0, 0, 0.025, 0.9, 1.6, 'tyre', [1, 0.5]),
    ...spread([-1, 1], (side) => [
      strut([1.97, side * 0.52, 0.02], [1.97, side * 0.25, 1.6], 0.07, 'khaki'),
      box(1.97, side * 0.46, 0.75, 0.085, 0.14, 0.06, 'wood_dark'),
      box(1.9, side * 1.37, 0, 0.08, 0.08, 1.1, 'wood_dark'),
    ]),
    ...[-1.93, 1.93].map((x) => box(x, 0, 2.08, 0.06, 0.06, 0.16, 'wood_dark')),
    // Gable vent at the back.
    box(-1.955, 0, 1.4, 0.02, 0.42, 0.3, 'khaki', [1, 0.5]),
    // Guy ropes and pegs.
    ...spread([-1.82, -0.65, 0.65, 1.82], (x) =>
      [-1, 1].flatMap((side) => [
        strut([x, side * 1.57, 0.04], [x, side * 1.48, 1.12], 0.018, 'khaki'),
        box(x, side * 1.575, 0, 0.05, 0.05, 0.1, 'wood_dark'),
      ]),
    ),
    // Stove pipe.
    cyl(-1.1, 0.55, slope(0.55) - 0.06, 0.085, 0.45, 'iron', 8),
    cyl(-1.1, 0.55, slope(0.55) + 0.39, 0.14, 0.07, 'charcoal', 8, 0.02),
  ]
}

export const generator = () => [
  // The skid.
  ...spread([-0.37, 0.37], (y) => box(0, y, 0, 1.68, 0.1, 0.1, 'iron')),
  ...spread([-0.72, 0, 0.72], (x) => box(x, 0, 0.04, 0.1, 0.84, 0.08, 'iron')),
  hull(
    [
      [-0.4, 0.11, 0.9, 0.79, 0.76],
      [0.4, 0.11, 0.9, 0.79, 0.76],
    ],
    'yellow',
    0.08,
  ),
  box(0, 0, 0.895, 1.4, 0.64, 0.035, 'charcoal'),
  box(0, 0, 0.925, 1.34, 0.58, 0.022, 'yellow'),
  // Louvred door and control panel.
  box(-0.38, -0.401, 0.24, 0.62, 0.012, 0.56, 'charcoal'),
  ...[0, 1, 2, 3, 4, 5].map((i) => box(-0.38, -0.413, 0.29 + i * 0.08, 0.52, 0.016, 0.03, 'iron')),
  box(0.38, -0.41, 0.34, 0.54, 0.03, 0.46, 'field_grey'),
  ...spread([0.24, 0.42], (x) => [
    tube(x, -0.43, 0.68, 0.065, 0.015, 'charcoal', 'Y', 10),
    tube(x, -0.44, 0.68, 0.05, 0.01, 'cream', 'Y', 10),
    box(x + 0.012, -0.449, 0.675, 0.012, 0.008, 0.045, 'black'),
  ]),
  box(0.57, -0.432, 0.66, 0.06, 0.02, 0.06, 'alert'),
  ...knob(0.24, -0.44, 0.48, 0.04),
  ...[0.4, 0.52].map((x) => tube(x, -0.432, 0.45, 0.035, 0.018, 'black', 'Y', 8)),
  tube(0.52, -0.445, 0.45, 0.022, 0.06, 'red', 'Y', 8),
  bar([0.52, -0.475, 0.45], [0.74, -0.47, 0.1], 0.028, 0.028, 'black'),
  // The rear, the radiator end and the lifting frame.
  ...[-0.4, 0.4].map((x) => box(x, 0.403, 0.24, 0.58, 0.012, 0.55, 'charcoal')),
  ...[-0.4, 0.4].map((x) => box(x + 0.18, 0.418, 0.48, 0.03, 0.025, 0.09, 'steel')),
  ...[-0.24, -0.12, 0, 0.12, 0.24].map((y) => box(-0.792, y, 0.28, 0.016, 0.05, 0.46, 'charcoal')),
  box(0.794, 0, 0.3, 0.012, 0.5, 0.42, 'charcoal'),
  ...spread([-0.5, 0.5], (x) => [box(x, 0, 0.94, 0.03, 0.03, 0.07, 'iron'), box(x, 0, 1, 0.13, 0.035, 0.022, 'iron')]),
  // Filler cap and exhaust.
  cyl(0.18, 0.08, 0.94, 0.06, 0.04, 'black', 8),
  cyl(-0.3, 0.16, 0.94, 0.055, 0.28, 'iron', 8),
  cyl(-0.3, 0.16, 1.2, 0.075, 0.09, 'charcoal', 8),
]

export const alarm = () => [
  cyl(0, 0, 0, 0.17, 0.04, 'iron', 8),
  ...corners(0.18, 0.18).map(([x, y]) => cyl(x, y, 0.035, 0.018, 0.02, 'steel', 6)),
  cyl(0, 0, 0.03, 0.05, 1.14, 'iron', 8),
  tube(0, -0.055, 0.6, 0.014, 0.02, 'steel', 'Y', 6),
  box(0, -0.06, 0.08, 0.025, 0.025, 1.08, 'charcoal'),
  hull(
    [
      [-0.12, 1.15, 1.6, 0.21],
      [0.12, 1.15, 1.6, 0.21],
    ],
    'red',
    0.035,
  ),
  box(0, -0.01, 1.595, 0.46, 0.29, 0.022, 'iron'),
  // The bell behind its button plate.
  tube(0, -0.133, 1.42, 0.115, 0.03, 'steel', 'Y', 12),
  tube(0, -0.155, 1.42, 0.07, 0.03, 'white', 'Y', 10),
  tube(0, -0.175, 1.42, 0.022, 0.02, 'iron', 'Y', 8),
  ...[1.19, 1.23, 1.27].map((z) => box(0, -0.124, z, 0.24, 0.012, 0.018, 'charcoal')),
  ...[-0.214, 0.214].map((x) => box(x, 0.02, 1.25, 0.012, 0.05, 0.25, 'iron')),
  cyl(0, 0, 1.61, 0.1, 0.035, 'charcoal', 10),
  lathe([[0.075, 0], [0.07, 0.07], [0.045, 0.11], [0, 0.125]], 10, 'alert', 0, 0, 1.645), // biome-ignore format: a profile
]

export const flag = () => {
  // Cloth rippling more the further it is from the pole.
  const wave = (x: number) => Math.sin((x - 0.05) * 7) * 0.09 * Math.min(1, x)
  const cloth = [0.05, 0.25, 0.45, 0.65, 0.85, 1.1]
  return [
    cyl(0, 0, 0, 0.22, 0.08, 'stone_dark', 8),
    cyl(0, 0, 0.08, 0.15, 0.09, 'stone', 8, 0.12),
    cyl(0, 0, 0.16, 0.065, 0.14, 'iron', 8),
    cyl(0, 0, 0.28, 0.042, 3.64, 'steel', 8, 0.03),
    ball(0, 0, 3.97, 0.065, 'gold', 8),
    ...(['green', 'gold', 'green'] as const).map((color, i) => bent(cloth, wave, 3 + i * 0.28, 0.28, 0.016, color)),
    box(0.05, 0, 2.98, 0.03, 0.035, 0.88, 'cream'),
    box(0.052, -0.02, 1.15, 0.012, 0.012, 1.85, 'cream'),
    box(0.04, -0.01, 1.1, 0.08, 0.025, 0.03, 'iron'),
  ]
}

export const searchlight = () => {
  const lain = (part: Part) => move(rotate(part, 90, 'X'), 0, 0, 1.45)
  return [
    ...corners(1, 1).flatMap(([x, y]) => [
      strut([x * 0.76, y * 0.76, 0.02], [x * 0.52, y * 0.52, 1], 0.065, 'iron'),
      box(x * 0.76, y * 0.76, 0, 0.14, 0.14, 0.035, 'charcoal'),
    ]),
    ...[0, 90, 180, 270].flatMap(
      (degrees) =>
      turned([box(0, -0.33, 0.4, 0.66, 0.03, 0.035, 'iron'), strut([-0.33, -0.33, 0.42], [0.28, -0.28, 0.96], 0.025, 'iron')], degrees), // biome-ignore format: a face
    ),
    box(0, 0, 0.98, 0.72, 0.72, 0.06, 'iron'),
    cyl(0, 0, 1.04, 0.2, 0.06, 'charcoal', 12),
    // Yoke.
    box(0, 0, 1.08, 0.78, 0.14, 0.05, 'olive_dark'),
    ...spread([-0.375, 0.375], (x) => [
      box(x, 0, 1.1, 0.045, 0.12, 0.4, 'olive_dark'),
      tube(x * 1.07, 0, 1.45, 0.06, 0.05, 'steel', 'X', 8),
    ]),
    // Drum, from its rear cap to the bezel around the lens.
    lain(lathe([[0, -0.36], [0.17, -0.33], [0.28, -0.24], [0.33, -0.2], [0.33, 0.25], [0.355, 0.26], [0.355, 0.33], [0.3, 0.33], [0.3, 0.29]], 14, 'field_grey')), // biome-ignore format: a profile
    lain(
      lathe(
        [
          [0.3, 0.29],
          [0.18, 0.32],
          [0, 0.335],
        ],
        14,
        'lamp',
      ),
    ),
    ...[-0.12, 0, 0.12].map((y) => tube(0, y, 1.45, 0.342, 0.03, 'iron', 'Y', 14)),
    ...spread([-0.14, 0.14], (x) => box(x, -0.335, 1.18, 0.018, 0.012, 0.54, 'iron')),
    box(0, 0.06, 1.76, 0.2, 0.26, 0.07, 'iron'),
    ...[-0.01, 0.06, 0.13].map((y) => box(0, y, 1.828, 0.16, 0.028, 0.012, 'charcoal')),
    // Aiming handle and supply cable.
    ...spread([-0.14, 0.14], (x) => bar([x, 0.28, 1.4], [x, 0.43, 1.3], 0.028, 0.028, 'steel')),
    tube(0, 0.43, 1.3, 0.022, 0.34, 'black', 'X', 8),
    bar([0.15, 0.3, 1.02], [0.28, 0.4, 0.04], 0.03, 0.03, 'black'),
  ]
}

const shell = (x: number, y: number) => [
  cyl(x, y, 0, 0.022, 0.05, 'iron', 6),
  lathe([[0.022, 0], [0.045, 0.08], [0.045, 0.15], [0.018, 0.23], [0, 0.24]], 8, 'olive', x, y, 0.04), // biome-ignore format: a profile
  cyl(x, y, 0.15, 0.047, 0.02, 'yellow', 8),
]

export const mortar = () => {
  const aimed = (part: Part) => move(rotate(part, 30, 'X'), 0, 0.22, 0.09)
  return [
    cyl(0, 0.2, 0, 0.23, 0.04, 'iron', 10),
    cyl(0, 0.2, 0.04, 0.17, 0.025, 'olive_dark', 10),
    ...[0, 60, 120].map((degrees) => move(rotate(box(0, 0, 0.06, 0.38, 0.03, 0.018, 'iron'), degrees, 'Z'), 0, 0.2, 0)),
    cyl(0, 0.22, 0.05, 0.05, 0.07, 'charcoal', 8),
    aimed(lathe([[0, -0.03], [0.1, 0], [0.105, 0.14], [0.082, 0.18], [0.076, 0.94], [0.095, 0.96], [0.095, 1.02], [0.06, 1.02], [0.06, 0.96], [0, 0.96]], 10, 'olive_dark')), // biome-ignore format: a profile
    // Bipod, collar and elevating screw.
    aimed(cyl(0, 0, 0.58, 0.098, 0.07, 'iron', 10)),
    ...spread([-1, 1], (side) => [
      strut([side * 0.31, -0.37, 0.02], [side * 0.03, -0.16, 0.53], 0.035, 'iron'),
      box(side * 0.31, -0.37, 0, 0.09, 0.07, 0.03, 'charcoal'),
    ]),
    bar([-0.19, -0.28, 0.24], [0.19, -0.28, 0.24], 0.025, 0.025, 'steel'),
    strut([0, -0.28, 0.24], [0, -0.17, 0.56], 0.035, 'steel'),
    tube(0, -0.31, 0.3, 0.035, 0.025, 'black', 'Y', 8),
    box(-0.13, -0.1, 0.54, 0.06, 0.07, 0.1, 'black'),
    box(-0.09, -0.1, 0.57, 0.05, 0.025, 0.025, 'iron'),
    ...shell(0.27, 0.12),
    ...shell(0.3, 0.25),
  ]
}

export const watchtower = () => [
  ...corners(1, 1).flatMap(([x, y]) => [
    strut([x * 2, y * 2, 0.08], [x * 1.86, y * 1.86, 2.62], 0.15, 'wood_dark'),
    box(x * 2, y * 2, 0, 0.26, 0.26, 0.1, 'stone_dark'),
  ]),
  // Cross braces, but for the front where the ladder stands.
  ...[90, 180, 270].flatMap((degrees) =>
    turned(
      [
        strut([-0.98, -0.98, 0.35], [0.94, -0.94, 2.4], 0.07, 'wood_dark'),
        strut([0.98, -1.005, 0.35], [-0.94, -0.965, 2.4], 0.07, 'wood_dark'),
      ],
      degrees,
    ),
  ),
  ...[0, 90, 180, 270].flatMap((degrees) => turned([box(0, -0.94, 2.4, 2, 0.08, 0.14, 'wood_dark')], degrees)),
  // Deck of planks.
  ...[-4, -3, -2, -1, 0, 1, 2, 3, 4].map((i) => box(i * 0.244, 0, 2.6, 0.232, 2.2, 0.1, i % 2 ? 'wood' : 'wood_light')),
  box(0, 0, 2.56, 2.14, 2.14, 0.045, 'wood_dark'),
  // Boarded parapet under a handrail, open above and at the head of the ladder.
  ...[0, 90, 180, 270].flatMap((degrees) =>
    turned(
      (degrees
        ? [[-1.04, 1.04]]
        : [
            [-1.04, -0.32],
            [0.32, 1.04],
          ]
      ).flatMap(([from, to]) => {
        const [middle, length] = [(from! + to!) / 2, to! - from!]
        return [
          box(middle, -1.045, 2.78, length, 0.04, 0.2, 'wood_light'),
          box(middle, -1.05, 3.02, length, 0.04, 0.2, 'wood'),
          box(middle, -1.05, 3.34, length + 0.06, 0.09, 0.06, 'wood_dark'),
        ]
      }),
      degrees,
    ),
  ),
  ...spread([-0.34, 0.34], (x) => box(x, -1.05, 2.7, 0.08, 0.08, 0.68, 'wood_dark')),
  ...corners(2.1, 2.1).map(([x, y]) => box(x, y, 2.7, 0.11, 0.11, 1.55, 'wood_dark')),
  // Roof with its hips and eaves.
  ...[0, 90, 180, 270].flatMap((degrees) => turned([box(0, -1.13, 4.17, 2.34, 0.08, 0.1, 'wood_dark')], degrees)),
  box(0, 0, 4.2, 2.3, 2.3, 0.6, 'khaki', [0.1, 0.1]),
  ...corners(1, 1).map(([x, y]) => bar([x * 2.3, y * 2.3, 4.22], [x * 0.23, y * 0.23, 4.81], 0.07, 0.06, 'wood_dark')),
  box(0, 0, 4.78, 0.3, 0.3, 0.08, 'wood_dark', [0.4, 0.4]),
  // Ladder.
  ...spread([-0.24, 0.24], (x) => strut([x, -1.16, 0], [x, -1.09, 2.86], 0.06, 'wood_dark')),
  ...[0.3, 0.6, 0.9, 1.2, 1.5, 1.8, 2.1, 2.4].map((z) => box(0, -1.16 + z * 0.0245, z, 0.46, 0.045, 0.045, 'wood')),
  // A lamp under the eaves.
  box(0.6, -1.08, 3.98, 0.16, 0.12, 0.16, 'iron', [0.7, 0.7]),
  box(0.6, -1.08, 3.95, 0.11, 0.08, 0.035, 'lamp'),
]
