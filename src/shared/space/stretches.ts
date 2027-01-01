import { insidePolygon, type Point } from '../geometry/polygon'
import { edgesOf, lerp, meetingAt, type Segment } from '../geometry/segment'
import type { Mission } from '../mission/compile'
import { type Eye, hidingIn } from './sight'

// From how far to how far along a line.
export type Stretch = [from: number, to: number]

const EPSILON = 1e-6
const PARALLEL = 1e-9

// left, right, near and far of each polygon.
const bounds = new WeakMap<Point[], [number, number, number, number]>()

const boundsOf = (points: Point[]) => {
  let known = bounds.get(points)
  if (known) return known
  const xs = points.map(({ x }) => x)
  const ys = points.map(({ y }) => y)
  known = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  bounds.set(points, known)
  return known
}

const insideStretches = (points: Point[], ray: Segment, range: number): Stretch[] => {
  const [left, right, near, far] = boundsOf(points)
  const { a, b } = ray
  if (Math.max(a.x, b.x) < left || Math.min(a.x, b.x) > right || Math.max(a.y, b.y) < near || Math.min(a.y, b.y) > far) return []
  const cuts = edgesOf(points).flatMap((edge) => meetingAt(ray, edge) ?? [])
  const stops = [0, ...cuts, 1].sort((a, b) => a - b)
  return stops.slice(1).flatMap((stop, i): Stretch[] => {
    const start = stops[i]!
    if (stop - start < EPSILON || !insidePolygon(points, lerp(ray.a, ray.b, (start + stop) / 2))) return []
    return [[start * range, stop * range]]
  })
}

const without = (stretches: Stretch[], [from, to]: Stretch): Stretch[] =>
  stretches.flatMap(([a, b]): Stretch[] => {
    if (to <= a || from >= b) return [[a, b]]
    return ([[a, from], [to, b]] as Stretch[]).filter(([start, end]) => end - start > EPSILON) // biome-ignore format: a pair of ends
  })

// How far a target at height `aim` must be for the ray to pass at height `z` above an obstacle met at `reach`.
const distanceFor = (z: number, eye: number, aim: number, reach: number) => {
  const share = (z - eye) / (aim - eye)
  return share <= EPSILON ? Number.POSITIVE_INFINITY : reach / share
}

// Seen past an obstacle met at `reach`, the ray to a target rises from `aim`, when it stands right behind, towards the eye, when it is far.
const shadowOf = (bottom: number, top: number, eye: number, aim: number, reach: number): Stretch | null => {
  if (Math.max(eye, aim) < bottom || Math.min(eye, aim) > top) return null
  if (Math.abs(eye - aim) < EPSILON) return [reach, Number.POSITIVE_INFINITY]
  const start = aim < bottom ? distanceFor(bottom, eye, aim, reach) : aim > top ? distanceFor(top, eye, aim, reach) : reach
  const end = eye < bottom ? distanceFor(bottom, eye, aim, reach) : eye > top ? distanceFor(top, eye, aim, reach) : Number.POSITIVE_INFINITY
  return [start, end]
}

// The parts of a line of ground on which a target whose chest is `chest` above its level is visible: the same answer as `canSee`, for a whole line at once.
export const visibleStretches = (mission: Mission, eye: Eye, angle: number, level: number, chest: number, range: number): Stretch[] => {
  const ray = { a: eye, b: { x: eye.x + Math.cos(angle) * range, y: eye.y + Math.sin(angle) * range } }
  const aim = mission.levels[level]!.base + chest
  const shadows: Stretch[] = []
  const left = Math.min(ray.a.x, ray.b.x)
  const right = Math.max(ray.a.x, ray.b.x)
  const near = Math.min(ray.a.y, ray.b.y)
  const far = Math.max(ray.a.y, ray.b.y)
  const rx = ray.b.x - ray.a.x
  const ry = ray.b.y - ray.a.y
  for (const { base, barriers } of mission.levels) {
    const walls = hidingIn(barriers, left, right, near, far)
    for (let i = 0; i < walls.length; i += 5) {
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
      const t = ((ax - ray.a.x) * ey - (ay - ray.a.y) * ex) / denominator
      const u = ((ax - ray.a.x) * ry - (ay - ray.a.y) * rx) / denominator
      if (t < EPSILON || t > 1 || u < -PARALLEL || u > 1 + PARALLEL) continue
      const shadow = shadowOf(base, base + walls[i + 4]!, eye.z, aim, t * range)
      if (shadow) shadows.push(shadow)
    }
  }
  for (const { z, polygons } of mission.slabs) {
    if ((eye.z - z) * (aim - z) >= 0) continue
    const share = (z - eye.z) / (aim - eye.z)
    for (const points of polygons) {
      for (const [from, to] of insideStretches(points, ray, range)) shadows.push([from / share, to / share])
    }
  }
  const floors = mission.levels[level]!.floors.flatMap((points) => insideStretches(points, ray, range))
  return shadows.reduce(without, merged(floors))
}

const merged = (stretches: Stretch[]): Stretch[] =>
  [...stretches]
    .sort((a, b) => a[0] - b[0])
    .reduce<Stretch[]>((kept, [from, to]) => {
      const last = kept.at(-1)
      if (last && from <= last[1] + EPSILON) last[1] = Math.max(last[1], to)
      else kept.push([from, to])
      return kept
    }, [])
