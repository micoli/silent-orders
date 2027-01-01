import { insideAny, type Point } from '../geometry/polygon'
import { distanceToSegment, edgesOf, lerp, meetingAt } from '../geometry/segment'
import { type Barrier, compartmentAt, isIndoors, LEVEL_HEIGHT, type Mission } from '../mission/compile'

export interface Eye extends Point {
  // Height above the lowest level.
  z: number
}

const EPSILON = 1e-6
const PARALLEL = 1e-9
// Side, in cells, of the squares by which barriers are sorted.
const TILE = 4

// The barriers of a level which hide something, by the squares a ray spans: ax, ay, bx, by and top of each, laid flat.
const sorted = new WeakMap<Barrier[], Map<number, Float64Array>>()

export const hidingIn = (barriers: Barrier[], left: number, right: number, near: number, far: number): Float64Array => {
  const west = Math.floor(left / TILE)
  const east = Math.floor(right / TILE)
  const north = Math.floor(near / TILE)
  const south = Math.floor(far / TILE)
  const key = ((west * 64 + east) * 64 + north) * 64 + south
  let areas = sorted.get(barriers)
  if (!areas) sorted.set(barriers, (areas = new Map()))
  const known = areas.get(key)
  if (known) return known
  const [minX, maxX, minY, maxY] = [west * TILE, (east + 1) * TILE, north * TILE, (south + 1) * TILE]
  const found = Float64Array.from(
    barriers
      .filter(
        ({ a, b, top }) =>
          top && Math.max(a.x, b.x) >= minX && Math.min(a.x, b.x) <= maxX && Math.max(a.y, b.y) >= minY && Math.min(a.y, b.y) <= maxY,
      )
      .flatMap(({ a, b, top }) => [a.x, a.y, b.x, b.y, top]),
  )
  areas.set(key, found)
  return found
}

const goesThroughSlab = ({ slabs }: Mission, from: Eye, to: Eye): boolean =>
  slabs.some(({ z, polygons }) => (from.z - z) * (to.z - z) < 0 && insideAny(polygons, lerp(from, to, (z - from.z) / (to.z - from.z))))

// Exact in three dimensions: a wall stops the ray only where the ray passes below its top, and a floor only where the ray goes through it.
export const canSee = (mission: Mission, from: Eye, to: Eye, range = Number.POSITIVE_INFINITY): boolean => {
  const { levels } = mission
  if (Math.hypot(to.x - from.x, to.y - from.y) > range) return false
  if (goesThroughSlab(mission, from, to)) return false
  const rise = to.z - from.z
  const rx = to.x - from.x
  const ry = to.y - from.y
  const low = Math.min(from.z, to.z)
  const high = Math.max(from.z, to.z)
  const left = Math.min(from.x, to.x)
  const right = Math.max(from.x, to.x)
  const near = Math.min(from.y, to.y)
  const far = Math.max(from.y, to.y)
  for (let level = 0; level < levels.length; level++) {
    const { base, barriers } = levels[level]!
    if (high < base) continue
    const walls = hidingIn(barriers, left, right, near, far)
    for (let i = 0; i < walls.length; i += 5) {
      const top = walls[i + 4]!
      if (low > base + top) continue
      const ax = walls[i]!
      const ay = walls[i + 1]!
      const bx = walls[i + 2]!
      const by = walls[i + 3]!
      if ((ax < left && bx < left) || (ax > right && bx > right) || (ay < near && by < near) || (ay > far && by > far)) continue
      // As meetingAt does.
      const ex = bx - ax
      const ey = by - ay
      const denominator = rx * ey - ry * ex
      if (Math.abs(denominator) < PARALLEL) continue
      const t = ((ax - from.x) * ey - (ay - from.y) * ex) / denominator
      const u = ((ax - from.x) * ry - (ay - from.y) * rx) / denominator
      if (t < 0 || t > 1 || u < -PARALLEL || u > 1 + PARALLEL) continue
      if (t < EPSILON || t > 1 - EPSILON) continue
      const z = from.z + rise * t
      if (z >= base && z <= base + top) return false
    }
  }
  return true
}

// Where a shot passes from one room, or from the outside, to the next, as shares of its length.
const crossingsOf = ({ levels, airRooms }: Mission, from: Eye, to: Eye): number[] => {
  const ray = { a: from, b: to }
  const edges = airRooms!.flatMap(({ points }) => edgesOf(points))
  const walls = edges.map((edge) => meetingAt(ray, edge))
  const floors = levels.map(({ base }) => (base - from.z) / (to.z - from.z))
  const shares = [...walls, ...floors].filter((t): t is number => t !== null && t > EPSILON && t < 1 - EPSILON)
  return [0, ...shares.sort((a, b) => a - b), 1]
}

// Whether a railgun gets from one place to another: through walls and furniture, never through a floor or a hull.
export const canPierce = (mission: Mission, from: Eye, to: Eye): boolean => {
  if (goesThroughSlab(mission, from, to)) return false
  if (!mission.airRooms) return true
  const spotAt = (t: number) => {
    const level = Math.floor((from.z + (to.z - from.z) * t) / LEVEL_HEIGHT)
    return { level: Math.max(0, Math.min(mission.levels.length - 1, level)), ...lerp(from, to, t) }
  }
  const compartment = compartmentAt(mission, spotAt(0))
  const shares = crossingsOf(mission, from, to)
  let indoors = isIndoors(mission, spotAt(0))
  return shares.slice(1).every((end, i) => {
    if (end - shares[i]! < EPSILON) return true
    const spot = spotAt((shares[i]! + end) / 2)
    if (compartmentAt(mission, spot) !== compartment) return false
    const wasIndoors = indoors
    indoors = isIndoors(mission, spot)
    // The walls of a room that lost its air are still a hull, save where it was blown open.
    const at = spotAt(shares[i]!)
    return (
      indoors === wasIndoors ||
      !mission.levels[at.level]!.barriers.some((barrier) => barrier.kind === 'wall' && distanceToSegment(barrier, at) < EPSILON * 100)
    )
  })
}
