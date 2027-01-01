import type { Point } from '../shared/geometry/polygon'
import { distanceToSegment } from '../shared/geometry/segment'
import type { Barrier } from '../shared/mission/compile'

const STEP = 0.1
// Kept between the lens and the face of what hides.
const MARGIN = 0.15
// Lower than this, the camera looks over what it meets.
const HIDING_HEIGHT = 1.4

// How far from `from` the camera can go towards `towards`, a unit vector, before a wall gets in the way.
export const clearDistance = (barriers: Barrier[], from: Point, towards: Point, most: number): number => {
  const walls = barriers.filter((barrier) => barrier.top >= HIDING_HEIGHT && distanceToSegment(barrier, from) <= most + 1)
  for (let reach = STEP; reach <= most; reach += STEP) {
    const at = { x: from.x + towards.x * reach, y: from.y + towards.y * reach }
    if (walls.some((wall) => distanceToSegment(wall, at) < wall.half + MARGIN)) return reach - STEP
  }
  return most
}
