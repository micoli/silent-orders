import { type Color, palette } from './kit.ts'
import { type Part, type Vec3, weld } from './mesh.ts'

const add = (a: Vec3, b: Vec3, times = 1): Vec3 => [a[0] + b[0] * times, a[1] + b[1] * times, a[2] + b[2] * times]
const scaled = (a: Vec3, times: number): Vec3 => [a[0] * times, a[1] * times, a[2] * times]
const unit = (a: Vec3): Vec3 => scaled(a, 1 / (Math.hypot(...a) || 1))
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]

// Between -1 and 1, smooth from a place to the next.
const lump = ([x, y, z]: Vec3, seed: number) =>
  (Math.sin(x * 3.1 + seed * 1.7) + Math.sin(y * 3.7 + seed * 2.9) + Math.sin(z * 3.3 + seed * 4.3 + x * 1.9)) / 3

// Between -1 and 1, always the same for a number.
export const jitter = (seed: number) => {
  const value = Math.sin(seed * 127.1 + 11.3) * 43758.5453
  return (value - Math.floor(value)) * 2 - 1
}

const G = (1 + Math.sqrt(5)) / 2
const CORNERS: Vec3[] = [[-1, G, 0], [1, G, 0], [-1, -G, 0], [1, -G, 0], [0, -1, G], [0, 1, G], [0, -1, -G], [0, 1, -G], [G, 0, -1], [G, 0, 1], [-G, 0, -1], [-G, 0, 1]] // biome-ignore format: a table
const SIDES = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]] // biome-ignore format: a table

// An icosahedron with each face cut in four.
const SPHERE = weld({
  color: 0,
  vertices: SIDES.flatMap((side) => {
    const [a, b, c] = side.map((i) => unit(CORNERS[i]!)) as [Vec3, Vec3, Vec3]
    return [a, b, c, unit(add(a, b)), unit(add(b, c)), unit(add(c, a))]
  }),
  faces: SIDES.flatMap((_, i) =>
    [
      [0, 3, 5],
      [3, 1, 4],
      [5, 4, 2],
      [3, 4, 5],
    ].map((face) => face.map((corner) => corner + i * 6)),
  ),
})

// An uneven ball of leaves, flatter below.
export const blob = ([x, y, z]: Vec3, [rx, ry, rz]: Vec3, color: Color, seed: number, uneven = 0.16): Part => ({
  color: palette.index(color),
  smooth: true,
  faces: SPHERE.faces,
  vertices: SPHERE.vertices.map((way, i) => {
    const reach = 1 + uneven * (lump(way, seed) + 0.5 * jitter(seed * 50 + i))
    return [x + way[0] * rx * reach, y + way[1] * ry * reach, z + way[2] * rz * reach * (way[2] < 0 ? 0.7 : 1)]
  }),
})

// Without what lies on the ground, which nobody sees and which would darken the edge.
const grounded = (part: Part): Part => ({
  ...part,
  faces: part.faces.filter((face) => face.some((i) => part.vertices[i]![2] > 0)),
})

// Snow blown into a mound, whose foot spreads on the ground.
export const mound = ([x, y]: readonly [number, number], [rx, ry, rz]: Vec3, color: Color, seed: number): Part =>
  grounded({
    color: palette.index(color),
    smooth: true,
    faces: SPHERE.faces,
    vertices: SPHERE.vertices.map((way) => {
      const reach = 1 + 0.12 * lump(way, seed)
      return [x + way[0] * rx * reach, y + way[1] * ry * reach, rz * Math.max(0, way[2]) ** 1.7]
    }),
  })

// A worn stone, half buried: a ball cut by a few planes, whose edges stay soft.
export const stone = ([x, y, z]: Vec3, [rx, ry, rz]: Vec3, color: Color, seed: number): Part => {
  const cuts = Array.from({ length: 7 }, (_, i): [way: Vec3, reach: number] => {
    const angle = (2 * Math.PI * i) / 6 + 0.5 * jitter(seed * 20 + i)
    const way: Vec3 =
      i === 6
        ? [0.2 * jitter(seed), 0.2 * jitter(seed + 9), 1]
        : [Math.cos(angle), Math.sin(angle), 0.35 + 0.3 * jitter(seed * 20 + i + 10)]
    return [unit(way), 0.8 + 0.08 * jitter(seed * 20 + i + 20)]
  })
  return grounded({
    color: palette.index(color),
    smooth: true,
    faces: SPHERE.faces,
    vertices: SPHERE.vertices.map((way, i) => {
      const cut = cuts.reduce((least, [across, reach]) => {
        const along = way[0] * across[0] + way[1] * across[1] + way[2] * across[2]
        return along > 0 ? Math.min(least, reach / along) : least
      }, 1.05)
      const reach = cut * (1 + 0.035 * jitter(seed * 50 + i))
      return [x + way[0] * rx * reach, y + way[1] * ry * reach, Math.max(0, z + way[2] * rz * reach)]
    }),
  })
}

// A trunk or a branch through each point, with its radius there.
export const limb = (stations: readonly (readonly [x: number, y: number, z: number, radius: number])[], color: Color, sides = 6): Part => {
  const at = stations.map(([x, y, z]): Vec3 => [x, y, z])
  const rings = stations.flatMap(([, , , radius], k): Vec3[] => {
    const way = unit(add(at[Math.min(k + 1, at.length - 1)]!, at[Math.max(k - 1, 0)]!, -1))
    const side = unit(cross(Math.abs(way[2]) > 0.9 ? [0, 1, 0] : [0, 0, 1], way))
    const other = cross(way, side)
    return Array.from({ length: sides }, (_, i) => {
      const angle = (2 * Math.PI * i) / sides
      return add(add(at[k]!, side, Math.cos(angle) * radius), other, Math.sin(angle) * radius)
    })
  })
  const last = (stations.length - 1) * sides
  return {
    color: palette.index(color),
    smooth: true,
    vertices: rings,
    faces: [
      ...stations.slice(1).flatMap((_, k) =>
        Array.from({ length: sides }, (_, i) => {
          const next = (i + 1) % sides
          return [k * sides + i, k * sides + next, (k + 1) * sides + next, (k + 1) * sides + i]
        }),
      ),
      Array.from({ length: sides }, (_, i) => last + i),
    ],
  }
}

// A body part: elliptic rings from bottom to top, rounded as one surface.
export type Ring = readonly [z: number, rx: number, ry: number, x?: number, y?: number]
export const loft = (rings: readonly Ring[], color: Color, sides = 10): Part => {
  const count = rings.length
  return {
    color: palette.index(color),
    smooth: true,
    vertices: rings.flatMap(([z, rx, ry, x = 0, y = 0]) =>
      Array.from({ length: sides }, (_, i): Vec3 => {
        const angle = (2 * Math.PI * i) / sides
        return [x + Math.cos(angle) * rx, y + Math.sin(angle) * ry, z]
      }),
    ),
    faces: [
      ...rings.slice(1).flatMap((_, k) =>
        Array.from({ length: sides }, (_, i) => {
          const next = (i + 1) % sides
          return [k * sides + i, k * sides + next, (k + 1) * sides + next, (k + 1) * sides + i]
        }),
      ),
      Array.from({ length: sides }, (_, i) => sides - 1 - i),
      Array.from({ length: sides }, (_, i) => (count - 1) * sides + i),
    ],
  }
}

// A tier of a fir: a cone whose rim goes in and out, and hangs where it goes out.
export const skirt = ([x, y, z]: Vec3, radius: number, height: number, color: Color, seed: number, points = 8): Part => {
  const rim = Array.from({ length: points * 2 }, (_, i): Vec3 => {
    const angle = (Math.PI * i) / points + seed
    const out = i % 2 === 0
    const reach = radius * ((out ? 1 : 0.76) + 0.09 * jitter(seed * 30 + i))
    return [x + Math.cos(angle) * reach, y + Math.sin(angle) * reach, z + (out ? 0 : height * 0.14)]
  })
  const middle = rim.map((at): Vec3 => [x + (at[0] - x) * 0.45, y + (at[1] - y) * 0.45, z + height * 0.48])
  const count = rim.length
  const next = (i: number) => (i + 1) % count
  return {
    color: palette.index(color),
    smooth: true,
    vertices: [...rim, ...middle, [x, y, z + height]],
    faces: rim.flatMap((_, i) => [
      [i, next(i), count + next(i), count + i],
      [count + i, count + next(i), count * 2],
    ]),
  }
}

const FROND = 7

// A palm leaf which rises, then hangs, folded along its middle.
export const frond = (from: Vec3, angle: number, length: number, color: Color, droop: number): Part => {
  const [c, s] = [Math.cos(angle), Math.sin(angle)]
  const vertices = Array.from({ length: FROND }, (_, i): Vec3[] => {
    const t = i / (FROND - 1)
    const out = length * t * (1 - 0.18 * t * droop)
    const up = length * (0.42 * t - 0.75 * droop * t * t)
    const half = length * 0.17 * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.88)) * (i % 2 ? 1.15 : 0.8)
    const across = (side: number): Vec3 => [
      from[0] + c * out - s * side * half,
      from[1] + s * out + c * side * half,
      from[2] + up - Math.abs(side) * half * 0.55,
    ]
    return [across(-1), across(0), across(1)]
  }).flat()
  return {
    color: palette.index(color),
    smooth: true,
    vertices,
    faces: Array.from({ length: FROND - 1 }, (_, i) => i * 3).flatMap((i) => [
      [i, i + 3, i + 4, i + 1],
      [i + 1, i + 4, i + 5, i + 2],
    ]),
  }
}

// A clipped block of leaves standing on the ground, open below, its edges rounded.
export const clipped = ([sx, sy, sz]: Vec3, color: Color, seed: number, round: number, uneven: number): Part => {
  const [nx, ny, nz] = [10, 3, 4]
  const half: Vec3 = [sx / 2, sy / 2, sz]
  const shape = ([x, y, z]: Vec3): Vec3 => {
    const hold = (value: number, limit: number) => Math.min(limit - round, Math.max(round - limit, value))
    const inner: Vec3 = [hold(x, half[0]), hold(y, half[1]), Math.min(z, sz - round)]
    const way = unit(add([x, y, z], inner, -1))
    return add(inner, way, round + uneven * lump(scaled([x, y, z], 2.3), seed))
  }
  const grid = (columns: number, rows: number, place: (u: number, v: number) => Vec3): Part => ({
    color: 0,
    vertices: Array.from({ length: (columns + 1) * (rows + 1) }, (_, i) =>
      shape(place((i % (columns + 1)) / columns, Math.floor(i / (columns + 1)) / rows)),
    ),
    faces: Array.from({ length: columns * rows }, (_, i) => {
      const at = i + Math.floor(i / columns)
      return [at, at + 1, at + columns + 2, at + columns + 1]
    }),
  })
  const across = (value: number, size: number) => (value - 0.5) * size
  const sides = [
    grid(nx, nz, (u, v) => [across(u, sx), -half[1], v * sz]),
    grid(nx, nz, (u, v) => [across(1 - u, sx), half[1], v * sz]),
    grid(ny, nz, (u, v) => [half[0], across(u, sy), v * sz]),
    grid(ny, nz, (u, v) => [-half[0], across(1 - u, sy), v * sz]),
    grid(nx, ny, (u, v) => [across(u, sx), across(v, sy), sz]),
  ]
  let first = 0
  const faces = sides.flatMap((side) => {
    const own = side.faces.map((face) => face.map((i) => i + first))
    first += side.vertices.length
    return own
  })
  return { color: palette.index(color), smooth: true, vertices: sides.flatMap(({ vertices }) => vertices), faces }
}
