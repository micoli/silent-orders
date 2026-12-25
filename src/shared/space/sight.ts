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
  return levels.every(({ base, barriers }) =>
    barriers.every((barrier) => {
      if (!barrier.top) return true
      if (Math.max(from.z, to.z) < base || Math.min(from.z, to.z) > base + barrier.top) return true
      const t = meetingAt(ray, barrier)
      if (t === null || t < EPSILON || t > 1 - EPSILON) return true
      const z = from.z + rise * t
      return z < base || z > base + barrier.top
    }),
  )
}
