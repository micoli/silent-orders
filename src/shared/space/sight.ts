import { insideAny, type Point } from '../geometry/polygon'
import { lerp, meetingAt } from '../geometry/segment'
import type { Mission } from '../mission/compile'

export interface Eye extends Point {
  // Height above the lowest level.
  z: number
}

const EPSILON = 1e-6

// Exact in three dimensions: a wall stops the ray only where the ray passes below its top, and a floor only where the ray goes through it.
export const canSee = ({ levels, slabs }: Mission, from: Eye, to: Eye, range = Number.POSITIVE_INFINITY): boolean => {
  if (Math.hypot(to.x - from.x, to.y - from.y) > range) return false
  const rise = to.z - from.z
  for (const { z, polygons } of slabs) {
    if ((from.z - z) * (to.z - z) >= 0) continue
    if (insideAny(polygons, lerp(from, to, (z - from.z) / rise))) return false
  }
  const ray = { a: from, b: to }
  const [low, high] = [Math.min(from.z, to.z), Math.max(from.z, to.z)]
  const [left, right] = [Math.min(from.x, to.x), Math.max(from.x, to.x)]
  const [near, far] = [Math.min(from.y, to.y), Math.max(from.y, to.y)]
  for (const { base, barriers } of levels) {
    if (high < base) continue
    for (const barrier of barriers) {
      const { a, b, top } = barrier
      if (!top || low > base + top) continue
      if ((a.x < left && b.x < left) || (a.x > right && b.x > right) || (a.y < near && b.y < near) || (a.y > far && b.y > far)) continue
      const t = meetingAt(ray, barrier)
      if (t === null || t < EPSILON || t > 1 - EPSILON) continue
      const z = from.z + rise * t
      if (z >= base && z <= base + top) return false
    }
  }
  return true
}
