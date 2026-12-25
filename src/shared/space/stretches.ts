import { insidePolygon, type Point } from '../geometry/polygon'
import { edgesOf, lerp, meetingAt, type Segment } from '../geometry/segment'
import type { Mission } from '../mission/compile'
import type { Eye } from './sight'

// From how far to how far along a line.
export type Stretch = [from: number, to: number]

const EPSILON = 1e-6

const insideStretches = (points: Point[], ray: Segment, range: number): Stretch[] => {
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
  for (const { base, barriers } of mission.levels) {
    for (const barrier of barriers) {
      if (!barrier.top) continue
      const t = meetingAt(ray, barrier)
      if (t === null || t < EPSILON) continue
      const shadow = shadowOf(base, base + barrier.top, eye.z, aim, t * range)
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
